'use client';

import { useCallback, useState } from 'react';

interface Props {
  onFile: (file: File) => void;
  disabled: boolean;
}

const ACCEPTED = '.pdf,.jpg,.jpeg,.png,.webp,.tiff';

export default function UploadZone({ onFile, disabled }: Props) {
  const [dragging, setDragging] = useState(false);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setDragging(false);
      if (disabled) return;
      const file = e.dataTransfer.files[0];
      if (file) onFile(file);
    },
    [disabled, onFile]
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onFile(file);
  };

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); if (!disabled) setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`
        relative border-2 border-dashed rounded-sm p-12 text-center cursor-pointer
        transition-all duration-200
        ${dragging ? 'border-[var(--accent)] bg-[var(--accent-light)] scale-[1.01]' : 'border-[var(--rule)] hover:border-[var(--ink)]'}
        ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
      `}
    >
      <input
        id="file-input"
        type="file"
        accept={ACCEPTED}
        className="absolute inset-0 opacity-0 cursor-pointer disabled:cursor-not-allowed"
        onChange={handleChange}
        disabled={disabled}
      />

      {/* Upload icon — simple SVG arrow */}
      <svg
        className={`mx-auto mb-4 transition-transform duration-200 ${dragging ? '-translate-y-1' : ''}`}
        width="40" height="40" viewBox="0 0 40 40" fill="none"
      >
        <rect x="0.5" y="0.5" width="39" height="39" rx="3.5" stroke="currentColor" strokeDasharray="6 3" className="text-[var(--rule)]" />
        <path d="M20 27V13M20 13L14 19M20 13L26 19" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--ink)]" />
        <path d="M13 29H27" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="text-[var(--accent)]" />
      </svg>

      <p className="text-base font-semibold tracking-tight">
        Drop invoice here or <span className="text-[var(--accent)] underline underline-offset-2">browse</span>
      </p>
      <p className="mt-1.5 text-xs text-gray-400 font-mono tracking-wide">
        PDF · JPG · PNG · WEBP · TIFF &nbsp;·&nbsp; max 8 MB
      </p>
    </div>
  );
}
