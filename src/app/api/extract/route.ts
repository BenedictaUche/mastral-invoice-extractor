import { NextRequest, NextResponse } from 'next/server';
import { runOcr, extractInvoiceFields } from '@/lib/mistral';
import { validateInvoice } from '@/lib/validation';
import { ExtractResponse, InvoiceData } from '@/types/invoice';

// Max file size: 8 MB
const MAX_BYTES = 8 * 1024 * 1024;

// Accepted MIME types
const ALLOWED_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/tiff',
];

export async function POST(req: NextRequest): Promise<NextResponse<ExtractResponse>> {
  try {
    // 1. Parse multipart form
    const form = await req.formData();
    const file = form.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ success: false, error: 'No file uploaded.' }, { status: 400 });
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { success: false, error: `Unsupported file type: ${file.type}. Upload a PDF or image.` },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { success: false, error: `File too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Max is 8 MB.` },
        { status: 400 }
      );
    }

    // 2. Convert file to base64
    const arrayBuffer = await file.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');

    // 3. run mistral
    const ocrText = await runOcr(base64, file.type, file.name);

    // 4. Extract structured fields
    const extracted = await extractInvoiceFields(ocrText);

    // 5. Validate
    const { status, issues } = validateInvoice(extracted);

    // 6. Assemble final response
    const invoiceData: InvoiceData = {
      ...extracted,
      documentType: 'invoice', // always set
      status,
      issues,
    };

    return NextResponse.json({ success: true, data: invoiceData, rawOcrText: ocrText });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown server error.';
    console.error('[extract] Error:', message);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
