import React from 'react';

interface AuthBackdropProps {
  children: React.ReactNode;
}

export function AuthBackdrop({ children }: AuthBackdropProps) {
  return (
    <div className="min-h-screen bg-[#F9FAFB] flex items-center justify-center p-4 sm:p-6 dark:bg-[#0f0f10]">
      <div className="w-full flex justify-center">{children}</div>
    </div>
  );
}
