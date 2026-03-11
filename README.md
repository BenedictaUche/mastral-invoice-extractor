# Invoice Extractor — Mistral AI POC

A proof-of-concept web application that uses **Mistral AI OCR** and **document understanding** to extract structured data from invoice PDFs and images.

Built to demonstrate Mistral AI's capabilities to engineers and non-technical stakeholders.

---

## 1. Project Summary

This app takes an uploaded invoice PDF or image and:

1. Sends it to **Mistral OCR** (`mistral-ocr-latest`) to extract raw text as Markdown
2. Sends that text to **Mistral Large** (`mistral-large-latest`) with a strict JSON extraction prompt
3. Applies simple **validation rules** (missing fields, total mismatch)
4. Returns a clean **status badge** (`approved` / `needs_review` / `failed`) and a visual summary


**Expected extraction results:**

| Field | Expected Value |
|---|---|
| vendorName | ALT Accounting Services |
| invoiceNumber | 16 |
| invoiceDate | 2026-03-09 |
| customerName | Tails and Trails |
| phone | 705-740-7761 |
| email | loriforbooks@gmail.com |
| currency | CAD |
| tax | 65.00 |
| total | 565.00 |
| lineItems[0] | T4 Submission — $275.00 |
| lineItems[1] | January Bank Reconciliations... — $225.00 |

**Expected status:** `approved` (all fields present, total matches: 275 + 225 + 65 = 565)

---

## Validation Rules

| Rule | Result |
|---|---|
| `total` is missing | `failed` |
| `vendorName` is missing | `needs_review` |
| `invoiceDate` is missing | `needs_review` |
| No line items found | `needs_review` |
| Computed total ≠ line items + tax (>5% diff) | `needs_review` |
| All checks pass | `approved` |

---
![Successful invoice processing](./assets/success.png)
---
![Invoice with missing fields](./assets/failed.png)
