import { InvoiceData, InvoiceStatus } from '@/types/invoice';

const TOLERANCE = 0.05; // allow 5% rounding difference between sum and total

export function validateInvoice(
  data: Omit<InvoiceData, 'status' | 'issues'>
): { status: InvoiceStatus; issues: string[] } {
  const issues: string[] = [];
  let status: InvoiceStatus = 'approved';

  // ── Rule 1: total is required
  if (data.total === null || data.total === undefined) {
    issues.push('Total amount is missing.');
    return { status: 'failed', issues };
  }

  // Rule 2: vendor name required
  if (!data.vendorName || data.vendorName.trim() === '') {
    issues.push('Vendor name could not be extracted.');
    status = 'needs_review';
  }

  // Rule 3: invoice date required
  if (!data.invoiceDate || data.invoiceDate.trim() === '') {
    issues.push('Invoice date could not be extracted.');
    status = 'needs_review';
  }

  // Rule 4: at least one line item
  if (!data.lineItems || data.lineItems.length === 0) {
    issues.push('No line items were found.');
    status = 'needs_review';
  }

  // Rule 5: line items + tax should roughly equal total
  if (data.lineItems && data.lineItems.length > 0 && data.total !== null) {
    const lineSum = data.lineItems.reduce((acc, item) => acc + (item.amount ?? 0), 0);
    const taxAmount = data.tax ?? 0;
    const computed = lineSum + taxAmount;

    if (computed > 0) {
      const diff = Math.abs(computed - data.total) / data.total;
      if (diff > TOLERANCE) {
        issues.push(
          `Computed total (${computed.toFixed(2)}) does not match extracted total (${data.total.toFixed(2)}). Difference: ${(diff * 100).toFixed(1)}%.`
        );
        status = 'needs_review';
      }
    }
  }

  return { status, issues };
}
