import { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export default function Input({
  label,
  id,
  name,
  type = 'text',
  value,
  onChange,
  placeholder,
  error,
  helperText,
  required = false,
  disabled = false,
  autoComplete,
  leftIcon: LeftIcon,
  className = '',
  inputClassName = '',
  ...props
}) {
  const generatedId = useId();
  const inputId = id || name || generatedId;
  const isPassword = type === 'password';
  const [showPassword, setShowPassword] = useState(false);

  const resolvedType = isPassword ? (showPassword ? 'text' : 'password') : type;

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-sm font-medium text-[#222222] dark:text-[#F1F5F9]"
        >
          {label}
          {required && <span className="ml-0.5 text-[#4295A1] dark:text-[#80C5CD]">*</span>}
        </label>
      )}

      <div className="relative flex items-center">
        {LeftIcon && (
          <LeftIcon
            className="pointer-events-none absolute left-3.5 h-[18px] w-[18px] text-[#71717A] dark:text-[#94A3B8]"
            strokeWidth={1.7}
            aria-hidden="true"
          />
        )}

        <input
          id={inputId}
          name={name}
          type={resolvedType}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined}
          className={`h-11 w-full rounded-xl border bg-[#F4F4F5] px-3.5 text-sm text-[#222222] placeholder:text-[#71717A]/75 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#263640] dark:text-[#F1F5F9] dark:placeholder:text-[#94A3B8]/70 ${
            LeftIcon ? 'pl-10' : ''
          } ${isPassword ? 'pr-11' : ''} ${
            error
              ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 dark:border-rose-500/70'
              : 'border-transparent focus:border-[#4295A1] focus:bg-white focus:ring-2 focus:ring-[#4295A1]/15 dark:border-[#30434D] dark:focus:border-[#80C5CD] dark:focus:bg-[#1B2933]'
          } focus:outline-none ${inputClassName}`}
          {...props}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            title={showPassword ? 'Hide password' : 'Show password'}
            className="absolute right-2.5 inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] hover:bg-[#E5E7EB]/60 hover:text-[#222222] dark:text-[#94A3B8] dark:hover:bg-[#30434D] dark:hover:text-[#F1F5F9] cursor-pointer"
          >
            {showPassword ? (
              <EyeOff className="h-[17px] w-[17px]" strokeWidth={1.75} />
            ) : (
              <Eye className="h-[17px] w-[17px]" strokeWidth={1.75} />
            )}
          </button>
        )}
      </div>

      {error ? (
        <p
          id={`${inputId}-error`}
          role="alert"
          className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
        >
          {error}
        </p>
      ) : (
        helperText && (
          <p
            id={`${inputId}-helper`}
            className="mt-1.5 text-xs text-[#71717A] dark:text-[#94A3B8]"
          >
            {helperText}
          </p>
        )
      )}
    </div>
  );
}
