'use client';

import { LineItem } from '@/types/invoice';

interface Props {
  items: LineItem[];
  currency: string;
}

// Format a number as currency, or show '—' if null
function fmt(val: number | null, currency: string): string {
  if (val === null || val === undefined) return '—';
  const sym = currency === 'USD' ? '$' : currency === 'CAD' ? 'CA$' : currency ? `${currency} ` : '$';
  return `${sym}${val.toFixed(2)}`;
}

export default function LineItemsTable({ items, currency }: Props) {
  if (!items || items.length === 0) {
    return (
      <p className="text-sm italic text-gray-400 font-mono">No line items extracted.</p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse font-mono">
        <thead>
          <tr className="border-b-2 border-[var(--ink)] text-left">
            <th className="py-2 pr-4 font-semibold text-xs uppercase tracking-widest">Description</th>
            <th className="py-2 px-4 font-semibold text-xs uppercase tracking-widest text-right">Qty</th>
            <th className="py-2 px-4 font-semibold text-xs uppercase tracking-widest text-right">Rate</th>
            <th className="py-2 pl-4 font-semibold text-xs uppercase tracking-widest text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, i) => (
            <tr key={i} className="border-b border-[var(--rule)] hover:bg-[var(--paper-dark)] transition-colors">
              <td className="py-2.5 pr-4 text-[var(--ink)]">{item.description || '—'}</td>
              <td className="py-2.5 px-4 text-right text-gray-500">{item.quantity ?? '—'}</td>
              <td className="py-2.5 px-4 text-right text-gray-500">{fmt(item.rate, currency)}</td>
              <td className="py-2.5 pl-4 text-right font-medium">{fmt(item.amount, currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
