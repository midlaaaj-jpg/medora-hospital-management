import { useId } from 'react';
import { ChevronDown } from 'lucide-react';

export default function Select({
  label,
  id,
  name,
  value,
  onChange,
  options = [],
  placeholder,
  error,
  required = false,
  disabled = false,
  className = '',
  ...props
}) {
  const generatedId = useId();
  const selectId = id || name || generatedId;

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label
          htmlFor={selectId}
          className="mb-1.5 block text-sm font-medium text-[#222222] dark:text-[#F1F5F9]"
        >
          {label}
          {required && <span className="ml-0.5 text-[#4295A1] dark:text-[#80C5CD]">*</span>}
        </label>
      )}

      <div className="relative flex items-center">
        <select
          id={selectId}
          name={name}
          value={value}
          onChange={onChange}
          required={required}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${selectId}-error` : undefined}
          className={`h-11 w-full appearance-none rounded-xl border bg-[#F4F4F5] pl-3.5 pr-10 text-sm text-[#222222] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#263640] dark:text-[#F1F5F9] ${
            error
              ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 dark:border-rose-500/70'
              : 'border-transparent focus:border-[#4295A1] focus:bg-white focus:ring-2 focus:ring-[#4295A1]/15 dark:border-[#30434D] dark:focus:border-[#80C5CD] dark:focus:bg-[#1B2933]'
          } focus:outline-none`}
          {...props}
        >
          {placeholder && (
            <option value="" disabled={required}>
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <ChevronDown
          className="pointer-events-none absolute right-3 h-4 w-4 text-[#71717A] dark:text-[#94A3B8]"
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </div>

      {error && (
        <p
          id={`${selectId}-error`}
          role="alert"
          className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
        >
          {error}
        </p>
      )}
    </div>
  );
}
