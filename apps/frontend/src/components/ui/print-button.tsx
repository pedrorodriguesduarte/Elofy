'use client';

export function PrintButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="no-print inline-flex min-h-11 items-center bg-gold px-4 text-sm font-semibold text-background hover:bg-gold-highlight"
    >
      {label}
    </button>
  );
}
