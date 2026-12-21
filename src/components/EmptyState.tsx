import React from 'react';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-white px-6 py-12 text-center shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d]">
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-swiggy-orange dark:bg-orange-500/15">
        {icon}
      </div>
      <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-gray-500 dark:text-gray-400">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
