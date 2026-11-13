'use client';

import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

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
        className="inline-flex min-h-11 items-center gap-2 border border-arc/50 px-4 text-sm text-ink hover:border-gold"
        onClick={() => {
          void navigator.clipboard?.writeText(value).then(() => {
            setDone(true);
            toast.success(copied);
          });
        }}
      >
        {done ? <Check aria-hidden size={16} /> : <Copy aria-hidden size={16} />}
        {done ? copied : label}
      </button>
    </div>
  );
}
