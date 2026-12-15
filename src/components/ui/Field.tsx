import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

interface FieldWrapProps { label?: ReactNode; error?: string; hint?: ReactNode; children: (id: string) => ReactNode; className?: string }

export function FieldWrap({ label, error, hint, children, className }: FieldWrapProps) {
  const id = useId();
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && <label htmlFor={id} className="text-xs font-medium text-fg-muted">{label}</label>}
      {children(id)}
      {error ? <p className="text-xs text-danger" role="alert">{error}</p> : hint ? <p className="text-xs text-fg-subtle">{hint}</p> : null}
    </div>
  );
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> { label?: ReactNode; error?: string; hint?: ReactNode; suffix?: ReactNode }

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ label, error, hint, suffix, className, ...rest }, ref) {
  return (
    <FieldWrap label={label} error={error} hint={hint} className={className}>
      {(id) => (
        <div className="relative">
          <input ref={ref} id={id} aria-invalid={!!error} className={cn('field', error && 'border-danger/60', suffix ? 'pr-12' : '')} {...rest} />
          {suffix && <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-fg-subtle">{suffix}</span>}
        </div>
      )}
    </FieldWrap>
  );
});

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> { label?: ReactNode; error?: string; options: { value: string; label: string }[] }

export function Select({ label, error, options, className, ...rest }: SelectProps) {
  return (
    <FieldWrap label={label} error={error} className={className}>
      {(id) => (
        <select id={id} className={cn('field appearance-none bg-[length:16px] bg-[right_12px_center] bg-no-repeat pr-9', error && 'border-danger/60')}
          style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23a3a3a0' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }}
          {...rest}>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      )}
    </FieldWrap>
  );
}
