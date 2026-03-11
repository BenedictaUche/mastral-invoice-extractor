'use client';

import { useState } from 'react';
import { InvoiceData } from '@/types/invoice';
import StatusBadge from './StatusBadge';
import LineItemsTable from './LineItemsTable';

interface Props {
  data: InvoiceData;
  rawOcrText?: string;
}

// Currency symbol helper
function sym(currency: string): string {
  if (currency === 'USD') return '$';
  if (currency === 'CAD') return 'CA$';
  return currency ? `${currency} ` : '$';
}

// Render a summary row
function Row({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="flex justify-between items-baseline gap-4 py-2 border-b border-[var(--rule)] last:border-0">
      <span className="text-xs uppercase tracking-widest text-gray-400 font-mono shrink-0">{label}</span>
      <span className="text-sm font-medium text-right font-mono break-all">
        {value || <span className="text-gray-300 italic font-normal">not found</span>}
      </span>
    </div>
  );
}

export default function InvoiceResult({ data, rawOcrText }: Props) {
  const [showJson, setShowJson] = useState(false);
  const [showOcr, setShowOcr] = useState(false);

  const currency = data.currency || '';

  return (
    <div className="fade-up space-y-6">
      {/* ── Status ──────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="text-xl font-bold tracking-tight">Extraction Result</h2>
        <StatusBadge status={data.status} />
      </div>

      {/* ── Issues ──────────────────────────────────────────────────────── */}
      {data.issues && data.issues.length > 0 && (
        <div className="bg-[var(--amber-light)] border border-[#e8c080] rounded-sm p-4 space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-widest text-[var(--amber)]">Issues Found</p>
          <ul className="space-y-1">
            {data.issues.map((issue, i) => (
              <li key={i} className="text-sm font-mono text-[var(--ink)] flex gap-2">
                <span className="text-[var(--amber)] shrink-0">›</span>
                {issue}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* ── Summary card ────────────────────────────────────────────────── */}
      <div className="bg-white border border-[var(--rule)] rounded-sm p-5 shadow-[2px_2px_0_var(--rule)]">
        <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-4">Invoice Summary</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
          <div>
            <Row label="Vendor"         value={data.vendorName} />
            <Row label="Invoice #"      value={data.invoiceNumber} />
            <Row label="Date"           value={data.invoiceDate} />
            <Row label="Customer"       value={data.customerName} />
          </div>
          <div>
            <Row label="Phone"          value={data.phone} />
            <Row label="Email"          value={data.email} />
            <Row label="Currency"       value={data.currency} />
            <Row label="GST/HST No."    value={data.vendorName ? undefined : undefined} />
          </div>
        </div>

        {/* Totals */}
        <div className="mt-5 pt-4 border-t-2 border-[var(--ink)] space-y-1.5 text-sm font-mono text-right">
          {data.subtotal !== null && (
            <div className="flex justify-end gap-8">
              <span className="text-gray-400">Subtotal</span>
              <span className="w-24">{sym(currency)}{data.subtotal?.toFixed(2)}</span>
            </div>
          )}
          {data.tax !== null && (
            <div className="flex justify-end gap-8">
              <span className="text-gray-400">Tax</span>
              <span className="w-24">{sym(currency)}{data.tax?.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-end gap-8 text-base font-bold pt-1 border-t border-[var(--rule)]">
            <span>Total</span>
            <span className="w-24">
              {data.total !== null
                ? `${sym(currency)}${data.total.toFixed(2)}`
                : <span className="text-[var(--accent)]">missing</span>}
            </span>
          </div>
        </div>
      </div>

      {/* ── Line Items ──────────────────────────────────────────────────── */}
      <div className="bg-white border border-[var(--rule)] rounded-sm p-5 shadow-[2px_2px_0_var(--rule)]">
        <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-4">
          Line Items ({data.lineItems?.length ?? 0})
        </p>
        <LineItemsTable items={data.lineItems ?? []} currency={currency} />
      </div>

      {/* ── Raw JSON toggle ─────────────────────────────────────────────── */}
      <div className="border border-[var(--rule)] rounded-sm overflow-hidden">
        <button
          onClick={() => setShowJson(!showJson)}
          className="w-full flex justify-between items-center px-5 py-3 bg-[var(--paper-dark)] hover:bg-[var(--rule)] transition-colors text-left"
        >
          <span className="text-xs font-bold uppercase tracking-widest">Extracted JSON</span>
          <span className="text-lg leading-none text-gray-400">{showJson ? '−' : '+'}</span>
        </button>
        {showJson && (
          <pre className="p-5 bg-[#1a1a1a] text-[#d4d0c4] text-xs font-mono overflow-x-auto leading-relaxed max-h-96">
            {JSON.stringify(data, null, 2)}
          </pre>
        )}
      </div>

      {/* ── Raw OCR text toggle ─────────────────────────────────────────── */}
      {rawOcrText && (
        <div className="border border-[var(--rule)] rounded-sm overflow-hidden">
          <button
            onClick={() => setShowOcr(!showOcr)}
            className="w-full flex justify-between items-center px-5 py-3 bg-[var(--paper-dark)] hover:bg-[var(--rule)] transition-colors text-left"
          >
            <span className="text-xs font-bold uppercase tracking-widest">Raw OCR Text</span>
            <span className="text-lg leading-none text-gray-400">{showOcr ? '−' : '+'}</span>
          </button>
          {showOcr && (
            <pre className="p-5 bg-[#1a1a1a] text-[#9ca3af] text-xs font-mono overflow-x-auto leading-relaxed max-h-64 whitespace-pre-wrap">
              {rawOcrText}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
