export function MedoraMark({ size = 28, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="12" fill="#4295A1" />
      <path
        d="M20 9.5C18.62 9.5 17.5 10.62 17.5 12V17.5H12C10.62 17.5 9.5 18.62 9.5 20C9.5 21.38 10.62 22.5 12 22.5H17.5V28C17.5 29.38 18.62 30.5 20 30.5C21.38 30.5 22.5 29.38 22.5 28V22.5H28C29.38 22.5 30.5 21.38 30.5 20C30.5 18.62 29.38 17.5 28 17.5H22.5V12C22.5 10.62 21.38 9.5 20 9.5Z"
        fill="#FFFFFF"
      />
      <circle cx="28.5" cy="11.5" r="2.5" fill="#DBEFED" />
    </svg>
  );
}

export default function MedoraLogo({
  variant = 'default',
  size = 'md',
  showSubtitle = false,
  className = '',
}) {
  const iconSize = size === 'sm' ? 24 : size === 'lg' ? 34 : 28;
  const textSize =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg';

  const content = (
    <span className="inline-flex items-center gap-2.5">
      <MedoraMark size={iconSize} />
      <span className="flex flex-col leading-tight">
        <span
          className={`font-display font-semibold tracking-tight text-[#222222] dark:text-[#F1F5F9] ${textSize}`}
        >
          Medora
        </span>
        {showSubtitle && (
          <span className="text-[11px] font-medium text-[#71717A] dark:text-[#94A3B8]">
            Hospital Management
          </span>
        )}
      </span>
    </span>
  );

  if (variant === 'pill') {
    return (
      <div
        className={`inline-flex items-center rounded-full bg-white px-4 py-2 border border-[#CCE5E7]/80 shadow-xs dark:bg-[#1B2933] dark:border-[#30434D] ${className}`}
      >
        {content}
      </div>
    );
  }

  return <div className={`inline-flex items-center ${className}`}>{content}</div>;
}
