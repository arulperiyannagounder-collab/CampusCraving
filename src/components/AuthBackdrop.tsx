import React from 'react';

interface AuthBackdropProps {
  children: React.ReactNode;
}

export function AuthBackdrop({ children }: AuthBackdropProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FFFBF5] via-[#FFF1E0] to-[#FFEDD5] flex items-center justify-center p-4 sm:p-6 dark:from-[#16110d] dark:via-[#1c140f] dark:to-[#221710]">
      <div className="w-full flex justify-center">{children}</div>
    </div>
  );
}
