'use client';

import { useState } from 'react';

export function CopyLink({
  value,
  label,
  copied,
}: {
  value: string;
  label: string;
  copied: string;
}) {
  const [done, setDone] = useState(false);
  return (
    <div className="flex w-full max-w-xl gap-2 mobile:flex-col">
      <input
        readOnly
        value={value}
        aria-label={label}
        className="min-h-11 flex-1 border border-line bg-surface px-3 text-xs text-ink-muted"
        onFocus={(e) => e.currentTarget.select()}
      />
      <button
        type="button"
        className="min-h-11 border border-arc/50 px-4 text-sm text-ink hover:border-gold"
        onClick={() => {
          void navigator.clipboard?.writeText(value).then(() => setDone(true));
        }}
      >
        {done ? copied : label}
      </button>
    </div>
  );
}
