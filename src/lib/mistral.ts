import { Mistral } from '@mistralai/mistralai';
import { InvoiceData } from '@/types/invoice';

const apiKey = process.env.MISTRAL_API_KEY ?? '';
const mistral = new Mistral({apiKey: apiKey});
// const mistral = new Mistral({ apiKey: process.env.MISTRAL_API_KEY ?? '' });

// Step 1: OCR
// instead of posting a raw base64 data URL (which causes 411 because the
// SDK doesn't set Content-Length on that payload), we:
//   a) Upload via mistral.files.upload()      — multipart, proper headers
//   b) Get a signed URL via getSignedUrl()    — short-lived HTTPS URL
//   c) Pass the signed URL to ocr.process()  — no size issue
//   d) Delete the file from Mistral storage   — cleanup in finally block
export async function runOcr(
  base64Data: string,
  mimeType: string,
  originalFileName: string = 'invoice'
): Promise<string> {
  // Convert base64 → Blob so the SDK can compute Content-Length
  const buffer = Buffer.from(base64Data, 'base64');
  const blob = new Blob([buffer], { type: mimeType });

  const ext =
    mimeType === 'application/pdf' ? '.pdf' :
    mimeType === 'image/png'       ? '.png' :
    mimeType === 'image/webp'      ? '.webp' :
    mimeType === 'image/tiff'      ? '.tiff' : '.jpg';

  const uploadName = originalFileName.includes('.') ? originalFileName : `${originalFileName}${ext}`;

  const uploadedFile = await mistral.files.upload({
    file: { fileName: uploadName, content: blob },
    purpose: 'ocr' as never, // SDK types may not expose ocr yet
  });

  const fileId = uploadedFile.id;
  console.log(`[ocr] Uploaded file to Mistral. fileId=${fileId}`);

  try {
    // short-lived signed URL for the uploaded file
    const signed = await mistral.files.getSignedUrl({ fileId });

    // Run OCR against the signed URL
    const isPdf = mimeType === 'application/pdf';
    const response = await mistral.ocr.process({
      model: 'mistral-ocr-latest',
      document: isPdf
        ? { type: 'document_url', documentUrl: signed.url }
        : { type: 'image_url',   imageUrl: signed.url },
    });

    const pages = response.pages ?? [];
    const fullText = pages
      .map((p: { markdown?: string }) => p.markdown ?? '')
      .join('\n\n---\n\n');

    if (!fullText.trim()) {
      throw new Error('Mistral OCR returned empty text. The document may be unreadable.');
    }

    return fullText;
  } finally {
    // clean up
    try {
      await mistral.files.delete({ fileId });
    } catch {
      console.warn(`[ocr] Could not delete uploaded file ${fileId}. It will expire automatically.`);
    }
  }
}

// Step 2: Structured Extraction
export async function extractInvoiceFields(
  ocrText: string
): Promise<Omit<InvoiceData, 'status' | 'issues'>> {
  const systemPrompt = `You are an invoice data extraction assistant.
Your job is to parse raw OCR text from an invoice and return a single JSON object.

RULES:
- Return ONLY valid JSON. No markdown, no backticks, no explanation.
- Use null for any field you cannot find.
- currency should be a 3-letter ISO code (e.g. "CAD", "USD"). Infer from context (HST = Canadian).
- invoiceDate should be formatted as YYYY-MM-DD if possible.
- lineItems is an array of objects: { description, quantity, rate, amount }
- quantity, rate, amount, subtotal, tax, total must be numbers (not strings).

JSON SCHEMA (return exactly this shape):
{
  "documentType": "invoice",
  "vendorName": "",
  "invoiceNumber": "",
  "invoiceDate": "",
  "customerName": "",
  "phone": "",
  "email": "",
  "currency": "",
  "subtotal": null,
  "tax": null,
  "total": null,
  "lineItems": [
    { "description": "", "quantity": null, "rate": null, "amount": null }
  ]
}`;

  const response = await mistral.chat.complete({
    model: 'mistral-large-latest',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `Extract invoice data from this OCR text:\n\n${ocrText}` },
    ],
    responseFormat: { type: 'json_object' },
    temperature: 0,
  });

  const rawJson = response.choices?.[0]?.message?.content ?? '';
  const text = typeof rawJson === 'string' ? rawJson : JSON.stringify(rawJson);
  const clean = text.replace(/```json|```/g, '').trim();

  try {
    return JSON.parse(clean);
  } catch {
    throw new Error(`Failed to parse structured JSON from Mistral: ${clean.slice(0, 200)}`);
  }
}
