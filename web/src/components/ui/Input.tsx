import { forwardRef, InputHTMLAttributes, useState } from 'react';
import { Eye, EyeOff, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightAddon?: React.ReactNode;
  fullWidth?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, hint, leftIcon, rightAddon, fullWidth, className, type, id, ...props },
  ref
) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const resolvedType = isPassword ? (showPassword ? 'text' : 'password') : type;
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className={cn('flex flex-col gap-1.5', fullWidth && 'w-full')}>
      {label && (
        <label htmlFor={inputId} className={cn('text-[13px] font-medium', error ? 'text-danger' : 'text-neutral-700')}>
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="absolute left-3 text-neutral-400 pointer-events-none">{leftIcon}</span>
        )}
        <input
          ref={ref}
          id={inputId}
          type={resolvedType}
          className={cn(
            'w-full h-11 rounded-btn border bg-white text-[15px] text-neutral-900 placeholder:text-neutral-400',
            'transition-all duration-150 outline-none',
            'focus:border-primary focus:ring-2 focus:ring-primary/15',
            error
              ? 'border-danger focus:border-danger focus:ring-danger/15'
              : 'border-neutral-200 hover:border-neutral-300',
            leftIcon ? 'pl-10' : 'pl-3',
            (isPassword || rightAddon) ? 'pr-10' : 'pr-3',
            className
          )}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setShowPassword((v) => !v)}
            className="absolute right-3 text-neutral-400 hover:text-neutral-600 transition-colors"
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
        {!isPassword && rightAddon && (
          <span className="absolute right-3 text-neutral-400">{rightAddon}</span>
        )}
      </div>
      {error ? (
        <p className="flex items-center gap-1 text-[12px] text-danger">
          <AlertCircle size={12} />
          {error}
        </p>
      ) : hint ? (
        <p className="text-[12px] text-neutral-400">{hint}</p>
      ) : null}
    </div>
  );
});
