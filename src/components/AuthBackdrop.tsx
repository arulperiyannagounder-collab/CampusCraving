import React from 'react';

interface AuthBackdropProps {
  children: React.ReactNode;
}

export function AuthBackdrop({ children }: AuthBackdropProps) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#f8f9fa] flex items-center justify-center p-4 sm:p-6 dark:bg-[#0f0f10]">
      {/* Faint minimalist dot-grid pattern */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-30 dark:opacity-15"
        style={{
          backgroundImage: 'radial-gradient(#94a3b8 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      {/* Light mode ambient radial glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 -top-32 h-[480px] w-[480px] rounded-full blur-3xl dark:hidden"
        style={{ background: 'radial-gradient(circle, rgba(252, 128, 25, 0.12) 0%, transparent 70%)' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -right-32 h-[520px] w-[520px] rounded-full blur-3xl dark:hidden"
        style={{ background: 'radial-gradient(circle, rgba(255, 190, 120, 0.15) 0%, transparent 70%)' }}
      />

      {/* Dark mode subtle orange ambient glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden dark:block absolute -left-32 -top-32 h-[520px] w-[520px] rounded-full blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(252, 128, 25, 0.08) 0%, transparent 70%)' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none hidden dark:block absolute -bottom-32 -right-32 h-[520px] w-[520px] rounded-full blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(252, 128, 25, 0.08) 0%, transparent 70%)' }}
      />

      <div className="relative z-10 flex w-full justify-center">{children}</div>
    </div>
  );
}
