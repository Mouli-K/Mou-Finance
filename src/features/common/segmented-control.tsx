import { cn } from '@/lib/utils';

export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
}) {
  return (
    <div className="inline-flex rounded-full bg-surface-container p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={cn(
            'rounded-full px-4 py-2 text-sm font-semibold transition',
            value === option.value ? 'bg-primary text-on-primary shadow-lg shadow-primary/20' : 'text-on-surface-variant',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
