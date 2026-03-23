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
  // Convert base64 → Buffer
  const buffer = Buffer.from(base64Data, 'base64');

  const ext =
    mimeType === 'application/pdf' ? '.pdf' :
    mimeType === 'image/png'       ? '.png' :
    mimeType === 'image/webp'      ? '.webp' :
    mimeType === 'image/tiff'      ? '.tiff' : '.jpg';

  const uploadName = originalFileName.includes('.') ? originalFileName : `${originalFileName}${ext}`;

  // For OCR, pass the image/pdf directly to the ocr.process endpoint
  // instead of uploading to files API first
  const blob = new Blob([buffer], { type: mimeType });

  // Convert to data URL
  const arrayBuffer = await blob.arrayBuffer();
  const base64String = Buffer.from(arrayBuffer).toString('base64');
  const dataUrl = `data:${mimeType};base64,${base64String}`;

  try {
    const isPdf = mimeType === 'application/pdf';
    const response = await mistral.ocr.process({
      model: 'mistral-ocr-latest',
      document: isPdf
        ? { type: 'document_url', documentUrl: dataUrl }
        : { type: 'image_url', imageUrl: dataUrl },
    });

    const pages = response.pages ?? [];
    const fullText = pages
      .map((p: { markdown?: string }) => p.markdown ?? '')
      .join('\n\n---\n\n');

    if (!fullText.trim()) {
      throw new Error('Mistral OCR returned empty text. The document may be unreadable.');
    }

    return fullText;
  } catch (error) {
    throw new Error(`OCR processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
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
