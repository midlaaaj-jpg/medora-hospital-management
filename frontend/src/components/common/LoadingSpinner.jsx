import { Loader2 } from 'lucide-react';
import { MedoraMark } from './MedoraLogo';

export function LoadingSpinner({ size = 'md', label = 'Loading...', className = '' }) {
  const sizeClass =
    size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-8 w-8' : 'h-6 w-6';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-2.5 text-sm text-[#71717A] dark:text-[#94A3B8] ${className}`}
    >
      <Loader2
        className={`${sizeClass} animate-spin text-[#4295A1] dark:text-[#80C5CD]`}
        aria-hidden="true"
      />
      {label && <span>{label}</span>}
    </div>
  );
}

export function FullPageLoader({ label = 'Preparing Medora workspace...' }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7FAFA] px-4 dark:bg-[#101A20]">
      <div className="flex flex-col items-center gap-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#DBEFED] dark:bg-[#1B2933] border border-[#CCE5E7] dark:border-[#30434D]">
          <MedoraMark size={32} />
        </div>
        <LoadingSpinner size="sm" label={label} />
      </div>
    </div>
  );
}

export default LoadingSpinner;
