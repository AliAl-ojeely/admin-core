import { useId } from 'react';
import type { InputHTMLAttributes, ReactNode } from 'react';
export function TextField({
  label,
  error,
  id,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }) {
  const generated = useId();
  const fieldId = id ?? generated;
  const description =
    [props['aria-describedby'], error ? `${fieldId}-error` : undefined].filter(Boolean).join(' ') ||
    undefined;
  return (
    <div className="gad-field">
      <label htmlFor={fieldId}>{label}</label>
      <input
        {...props}
        id={fieldId}
        aria-invalid={error ? true : props['aria-invalid']}
        aria-describedby={description}
      />
      {error && (
        <span id={`${fieldId}-error`} className="gad-field-error">
          {error}
        </span>
      )}
    </div>
  );
}
export function FormField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="gad-field">
      <span>{label}</span>
      {children}
    </div>
  );
}
