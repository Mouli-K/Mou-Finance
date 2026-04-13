import { forwardRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

import { cn } from '@/lib/utils';

export function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-[0.18em] text-outline">{label}</span>
        {hint ? <span className="text-xs text-on-surface-variant">{hint}</span> : null}
      </div>
      {children}
      {error ? <p className="text-sm text-error">{error}</p> : null}
    </label>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  (props, ref) => {
    return <input {...props} ref={ref} className={cn(baseFieldClassName, props.className)} />;
  }
);

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  (props, ref) => {
    return <select {...props} ref={ref} className={cn(baseFieldClassName, props.className)} />;
  }
);

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  (props, ref) => {
    return <textarea {...props} ref={ref} className={cn(`${baseFieldClassName} min-h-24 resize-none`, props.className)} />;
  }
);

const baseFieldClassName =
  'w-full rounded-[1.15rem] border border-outline-variant/20 bg-surface px-4 py-3 text-sm text-on-surface outline-none transition placeholder:text-outline focus:border-primary/30 focus:bg-surface-bright focus:ring-4 focus:ring-primary/10';
