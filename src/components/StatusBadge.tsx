'use client';

import { InvoiceStatus } from '@/types/invoice';

interface Props {
  status: InvoiceStatus;
}

// Maps status to visual config
const CONFIG: Record<InvoiceStatus, { label: string; bg: string; text: string; dot: string }> = {
  approved: {
    label: ' Approved',
    bg: 'bg-[var(--green-light)]',
    text: 'text-[var(--green)]',
    dot: 'bg-[var(--green)]',
  },
  needs_review: {
    label: ' Needs Review',
    bg: 'bg-[var(--amber-light)]',
    text: 'text-[var(--amber)]',
    dot: 'bg-[var(--amber)]',
  },
  failed: {
    label: ' Failed',
    bg: 'bg-[var(--accent-light)]',
    text: 'text-[var(--accent)]',
    dot: 'bg-[var(--accent)]',
  },
};

export default function StatusBadge({ status }: Props) {
  const { label, bg, text, dot } = CONFIG[status];
  return (
    <span className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-sm text-sm font-semibold tracking-wide ${bg} ${text}`}>
      <span className={`w-2 h-2 rounded-full ${dot}`} />
      {label}
    </span>
  );
}
