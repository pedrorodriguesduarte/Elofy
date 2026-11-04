import type { ReactNode } from 'react';

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="border border-dashed border-line px-6 py-12 text-center">
      <p className="text-base font-medium text-ink">{title}</p>
      {children && <div className="mx-auto mt-2 max-w-xl text-sm text-ink-muted">{children}</div>}
    </div>
  );
}
