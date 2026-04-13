import type { ReactNode } from 'react';

export function StatCard({ label, value, hint, icon }: { label: string; value: string; hint?: string; icon?: ReactNode }) {
  return (
    <div className="rounded-[1.6rem] bg-surface-container-lowest p-5 shadow-[0_24px_50px_rgba(10,20,40,0.08)]">
      <div className="mb-3 flex items-center justify-between text-on-surface-variant">
        <span className="text-xs font-bold uppercase tracking-[0.16em]">{label}</span>
        {icon}
      </div>
      <p className="font-headline text-2xl font-extrabold tracking-tight text-on-surface">{value}</p>
      {hint ? <p className="mt-2 text-xs text-on-surface-variant">{hint}</p> : null}
    </div>
  );
}
