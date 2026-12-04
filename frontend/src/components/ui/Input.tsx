import type { InputHTMLAttributes } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export default function Input({
  id,
  label,
  error,
  hint,
  className = "",
  ...props
}: InputProps) {
  return (
    <div>
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-neutral-700 mb-1.5">
          {label}
        </label>
      )}
      <input
        id={id}
        className={`block w-full rounded-lg border-neutral-300 text-sm focus:border-neutral-900 focus:ring-neutral-900 ${className}`}
        {...props}
      />
      {hint && <p className="mt-1 text-[11px] text-neutral-400">{hint}</p>}
      {error && <p className="mt-1.5 text-xs font-medium text-red-700">{error}</p>}
    </div>
  );
}
