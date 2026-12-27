export default function Card({
  children,
  className = '',
  padding = 'md',
  ...props
}) {
  const padClass =
    padding === 'none'
      ? ''
      : padding === 'sm'
        ? 'p-4 sm:p-5'
        : padding === 'lg'
          ? 'p-6 sm:p-8'
          : 'p-5 sm:p-6';

  return (
    <div
      className={`rounded-2xl border border-[#E5E7EB] bg-white dark:border-[#30434D] dark:bg-[#1B2933] ${padClass} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
