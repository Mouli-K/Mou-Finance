import type { ReactNode } from 'react';

export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return (
    <div className="rounded-[1.75rem] bg-surface-container-low p-6 text-center">
      <p className="font-headline text-lg font-bold text-on-surface">{title}</p>
      <p className="mt-2 text-sm leading-6 text-on-surface-variant">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
