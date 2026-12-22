const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const {
  StreamableHTTPClientTransport,
} = require('@modelcontextprotocol/sdk/client/streamableHttp.js');

const MCP_TIMEOUT_MS = 5000;

function withTimeout(promise, ms = MCP_TIMEOUT_MS) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`MCP request timed out after ${ms}ms`)), ms)
    ),
  ]);
}

function getMcpConfig() {
  const url = (process.env.SWIGGY_MCP_URL || '').trim();
  const token = (process.env.SWIGGY_MCP_TOKEN || '').trim();
  return { url, token };
}

async function withMcpClient(fn) {
  const { url, token } = getMcpConfig();
  if (!url) {
    throw new Error('SWIGGY_MCP_URL is not configured');
  }

  const headers = {};
  if (token) {
    headers.Authorization = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
  }

  const transport = new StreamableHTTPClientTransport(new URL(url), {
    requestInit: { headers },
  });

  const client = new Client(
    { name: 'campus-craving-backend', version: '1.0.0' },
    { capabilities: {} }
  );

  try {
    await withTimeout(client.connect(transport));
    return await withTimeout(fn(client));
  } finally {
    await client.close().catch(() => null);
  }
}

async function listSwiggyMcpTools() {
  const { url } = getMcpConfig();
  if (!url) {
    return {
      connected: false,
      source: 'supabase-fallback',
      tools: [],
      message: 'SWIGGY_MCP_URL not set; using Supabase fallback.',
    };
  }

  try {
    const result = await withMcpClient(async (client) => {
      const listed = await client.listTools();
      return listed?.tools || [];
    });
    return {
      connected: true,
      source: 'swiggy-mcp',
      tools: result.map((t) => ({
        name: t.name,
        description: t.description || '',
      })),
    };
  } catch (err) {
    return {
      connected: false,
      source: 'supabase-fallback',
      tools: [],
      message: err instanceof Error ? err.message : 'Unable to reach Swiggy MCP server.',
    };
  }
}

async function getMcpStatus() {
  const { url } = getMcpConfig();
  const toolsResult = await listSwiggyMcpTools();
  return {
    connected: toolsResult.connected,
    configured: Boolean(url),
    source: toolsResult.source,
    tools: toolsResult.tools,
    ...(toolsResult.message ? { message: toolsResult.message } : {}),
  };
}

async function searchSwiggyMenu(query = '') {
  const { url } = getMcpConfig();
  if (!url) {
    return {
      connected: false,
      source: 'supabase-fallback',
      items: [],
      message: 'SWIGGY_MCP_URL not set; using Supabase fallback.',
    };
  }

  try {
    const data = await withMcpClient(async (client) => {
      const listed = await client.listTools();
      const tools = listed?.tools || [];
      const searchTool =
        tools.find((t) => /search.*menu|menu.*search|search_food|search_restaurants/i.test(t.name)) ||
        tools.find((t) => /search|menu/i.test(t.name));

      if (!searchTool) {
        throw new Error('No menu search tool exposed by Swiggy MCP server.');
      }

      const callResult = await client.callTool({
        name: searchTool.name,
        arguments: { query: String(query || '').trim() },
      });
      return callResult;
    });

    const textContent = (data?.content || [])
      .filter((c) => c.type === 'text' && c.text)
      .map((c) => c.text)
      .join('\n');

    let parsedItems = [];
    if (textContent) {
      try {
        const parsed = JSON.parse(textContent);
        if (Array.isArray(parsed)) parsedItems = parsed;
        else if (Array.isArray(parsed?.items)) parsedItems = parsed.items;
        else if (Array.isArray(parsed?.dishes)) parsedItems = parsed.dishes;
      } catch {
        parsedItems = [{ name: textContent, description: 'Swiggy MCP response' }];
      }
    }

    return {
      connected: true,
      source: 'swiggy-mcp',
      items: parsedItems,
      raw: data,
    };
  } catch (err) {
    return {
      connected: false,
      source: 'supabase-fallback',
      items: [],
      message: err instanceof Error ? err.message : 'Swiggy MCP query failed.',
    };
  }
}

module.exports = {
  getMcpStatus,
  listSwiggyMcpTools,
  searchSwiggyMenu,
};
