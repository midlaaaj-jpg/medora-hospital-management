import { useId } from 'react';

export default function Textarea({
  label,
  id,
  name,
  value,
  onChange,
  placeholder,
  rows = 3,
  error,
  helperText,
  required = false,
  disabled = false,
  className = '',
  ...props
}) {
  const generatedId = useId();
  const textareaId = id || name || generatedId;

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label
          htmlFor={textareaId}
          className="mb-1.5 block text-sm font-medium text-[#222222] dark:text-[#F1F5F9]"
        >
          {label}
          {required && <span className="ml-0.5 text-[#4295A1] dark:text-[#80C5CD]">*</span>}
        </label>
      )}

      <textarea
        id={textareaId}
        name={name}
        rows={rows}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${textareaId}-error` : helperText ? `${textareaId}-helper` : undefined}
        className={`w-full rounded-xl border bg-[#F4F4F5] px-3.5 py-2.5 text-sm text-[#222222] placeholder:text-[#71717A]/75 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#263640] dark:text-[#F1F5F9] dark:placeholder:text-[#94A3B8]/70 resize-y ${
          error
            ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 dark:border-rose-500/70'
            : 'border-transparent focus:border-[#4295A1] focus:bg-white focus:ring-2 focus:ring-[#4295A1]/15 dark:border-[#30434D] dark:focus:border-[#80C5CD] dark:focus:bg-[#1B2933]'
        } focus:outline-none`}
        {...props}
      />

      {error ? (
        <p
          id={`${textareaId}-error`}
          role="alert"
          className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
        >
          {error}
        </p>
      ) : (
        helperText && (
          <p
            id={`${textareaId}-helper`}
            className="mt-1.5 text-xs text-[#71717A] dark:text-[#94A3B8]"
          >
            {helperText}
          </p>
        )
      )}
    </div>
  );
}
