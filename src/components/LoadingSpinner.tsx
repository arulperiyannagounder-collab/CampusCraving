import { Loader2 } from 'lucide-react';

interface LoadingSpinnerProps {
  label?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function LoadingSpinner({ label = 'Loading...', size = 'md' }: LoadingSpinnerProps) {
  const sizeClass = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-8 w-8' : 'h-6 w-6';
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-8 text-swiggy-muted">
      <Loader2 className={`${sizeClass} animate-spin text-swiggy-orange`} />
      {label && <span className="text-sm font-medium">{label}</span>}
    </div>
  );
}
