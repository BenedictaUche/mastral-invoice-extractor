export interface LineItem {
  description: string;
  quantity: number | null;
  rate: number | null;
  amount: number | null;
}

export type InvoiceStatus = 'approved' | 'needs_review' | 'failed';

export interface InvoiceData {
  documentType: 'invoice';
  vendorName: string;
  invoiceNumber: string;
  invoiceDate: string;
  customerName: string;
  phone: string;
  email: string;
  currency: string;
  subtotal: number | null;
  tax: number | null;
  total: number | null;
  lineItems: LineItem[];
  status: InvoiceStatus;
  issues: string[];
}

/** what the /api/extract endpoint returns */
export interface ExtractResponse {
  success: boolean;
  data?: InvoiceData;
  rawOcrText?: string;
  error?: string;
}
