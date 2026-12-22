import React from 'react';
import { AmbientDeliveryBackground } from './cinematic/AmbientDeliveryBackground';

interface AuthBackdropProps {
  children: React.ReactNode;
}

export function AuthBackdrop({ children }: AuthBackdropProps) {
  return (
    <div className="relative isolate min-h-screen overflow-x-hidden flex items-center justify-center p-4 sm:p-6">
      <AmbientDeliveryBackground />
      <div className="relative z-10 flex w-full justify-center">{children}</div>
    </div>
  );
}
