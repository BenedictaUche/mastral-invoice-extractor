'use client';

import { useState, useCallback } from 'react';
import UploadZone from '@/components/UploadZone';
import InvoiceResult from '@/components/InvoiceResult';
import { ExtractResponse, InvoiceData } from '@/types/invoice';

type AppState = 'idle' | 'loading' | 'success' | 'error';

export default function HomePage() {
  const [state, setState] = useState<AppState>('idle');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewType, setPreviewType] = useState<string>('');
  const [result, setResult] = useState<InvoiceData | null>(null);
  const [rawOcr, setRawOcr] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');

  const handleFile = useCallback(async (file: File) => {
    setResult(null);
    setRawOcr('');
    setErrorMsg('');
    setFileName(file.name);

    // Generate local preview URL (images only — PDFs will show filename)
    if (file.type.startsWith('image/')) {
      setPreviewUrl(URL.createObjectURL(file));
      setPreviewType('image');
    } else {
      setPreviewUrl(null);
      setPreviewType('pdf');
    }

    setState('loading');

    // upload to api
    try {
      const form = new FormData();
      form.append('file', file);

      const res = await fetch('/api/extract', {
        method: 'POST',
        body: form,
      });

      const json: ExtractResponse = await res.json();

      if (!json.success || !json.data) {
        setErrorMsg(json.error ?? 'Extraction failed. Check server logs.');
        setState('error');
        return;
      }

      setResult(json.data);
      setRawOcr(json.rawOcrText ?? '');
      setState('success');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error.');
      setState('error');
    }
  }, []);

  const reset = () => {
    setState('idle');
    setPreviewUrl(null);
    setPreviewType('');
    setResult(null);
    setErrorMsg('');
    setFileName('');
  };

  return (
    <main className="relative z-10 min-h-screen">
      <header className="border-b-2 border-[var(--ink)] bg-[var(--paper)] sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-extrabold tracking-tight leading-none">
              INVOICE EXTRACTOR
            </h1>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-xs font-mono text-gray-400">
            Mistral OCR Latest
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div className="space-y-6">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-gray-400">Step 1</p>
            <h2 className="text-2xl font-bold tracking-tight mt-0.5">Upload Invoice</h2>
            <p className="text-sm text-gray-500 mt-1.5 leading-relaxed">
              Upload a PDF or image of an invoice. Mistral OCR will extract the text, then a language model will normalize it into structured JSON.
            </p>
          </div>
          <UploadZone onFile={handleFile} disabled={state === 'loading'} />

          {/* File preview */}
          {previewType === 'image' && previewUrl && (
            <div className="border border-[var(--rule)] rounded-sm overflow-hidden bg-white">
              <p className="text-[10px] font-mono px-3 py-2 bg-[var(--paper-dark)] border-b border-[var(--rule)] uppercase tracking-widest text-gray-400">
                Preview
              </p>
              <img src={previewUrl} alt="Invoice preview" className="w-full object-contain max-h-80" />
            </div>
          )}

          {previewType === 'pdf' && fileName && (
            <div className="border border-[var(--rule)] rounded-sm p-4 bg-white flex items-center gap-3">
              {/* PDF icon */}
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                <rect x="0.5" y="0.5" width="31" height="31" rx="2.5" stroke="var(--rule)" />
                <path d="M9 8h9l5 5v11a1 1 0 01-1 1H9a1 1 0 01-1-1V9a1 1 0 011-1z" fill="var(--accent-light)" stroke="var(--accent)" strokeWidth="1" />
                <path d="M18 8v5h5" stroke="var(--accent)" strokeWidth="1" fill="none" />
                <text x="10" y="20" fontSize="5" fill="var(--accent)" fontFamily="monospace" fontWeight="bold">PDF</text>
              </svg>
              <div>
                <p className="text-sm font-medium font-mono truncate max-w-[200px]">{fileName}</p>
                <p className="text-xs text-gray-400">PDF document</p>
              </div>
            </div>
          )}

          {/* pipeline explanation */}
          <div className="bg-[var(--paper-dark)] border border-[var(--rule)] rounded-sm p-4 text-xs font-mono space-y-2 text-gray-500">
            <p className="font-bold uppercase tracking-widest text-[var(--ink)] mb-3">Processing Pipeline</p>
            {[
              ['01', 'Upload', 'PDF or image file'],
              ['02', 'OCR', 'mistral-ocr-latest -> Markdown text'],
              ['03', 'Extract', 'mistral-large-latest -> JSON schema'],
              ['04', 'Validate', 'Business rules -> status + issues'],
            ].map(([num, step, desc]) => (
              <div key={num} className="flex items-start gap-2">
                <span className="text-[var(--accent)] shrink-0">{num}</span>
                <span className="text-[var(--ink)] font-semibold shrink-0">{step}</span>
                <span>- {desc}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right column: results */}
        <div className="space-y-6">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-gray-400">Step 2</p>
            <h2 className="text-2xl font-bold tracking-tight mt-0.5">Extracted Data</h2>
          </div>

          {/* idle state */}
          {state === 'idle' && (
            <div className="border-2 border-dashed border-[var(--rule)] rounded-sm p-12 text-center text-gray-300 text-sm font-mono">
              Upload an invoice to see results here
            </div>
          )}

          {/* loader */}
          {state === 'loading' && (
            <div className="border border-[var(--rule)] rounded-sm p-12 flex flex-col items-center gap-4 text-center">
              <svg className="spinner" width="32" height="32" viewBox="0 0 32 32" fill="none">
                <circle cx="16" cy="16" r="13" stroke="var(--rule)" strokeWidth="2.5" />
                <path d="M16 3a13 13 0 0113 13" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
              <div>
                <p className="font-semibold tracking-tight">Extracting invoice data…</p>
                <p className="text-xs font-mono text-gray-400 mt-1">Running OCR and normalizing fields</p>
              </div>
            </div>
          )}

          {/* error */}
          {state === 'error' && (
            <div className="fade-up space-y-4">
              <div className="bg-[var(--accent-light)] border border-[var(--accent)] rounded-sm p-5">
                <p className="text-sm font-bold text-[var(--accent)] mb-1">Extraction Failed</p>
                <p className="text-sm font-mono text-[var(--ink)] break-all">{errorMsg}</p>
              </div>
              <button
                onClick={reset}
                className="text-sm font-semibold underline underline-offset-2 text-[var(--accent)]"
              >
               Try again
              </button>
            </div>
          )}

          {/* success */}
          {state === 'success' && result && (
            <>
              <InvoiceResult data={result} rawOcrText={rawOcr} />
              <button
                onClick={reset}
                className="text-sm font-semibold underline underline-offset-2 text-gray-400 hover:text-[var(--ink)] transition-colors"
              >
                 Upload another invoice
              </button>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
