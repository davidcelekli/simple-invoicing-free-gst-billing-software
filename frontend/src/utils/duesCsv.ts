import type { Invoice } from '../types/api';
import type { CsvValue } from './csv';

/** The Dues page's Export CSV: what customers owe, or with `toPay` the supplier bills to pay. */
export function duesCsv(items: Invoice[], toPay: boolean): { name: string; headers: string[]; rows: CsvValue[][] } {
  return {
    name: toPay ? 'bills_to_pay' : 'invoice_dues',
    headers: [
      toPay ? 'Supplier' : 'Customer',
      'Invoice number',
      ...(toPay ? ['Supplier invoice number'] : []),
      'Invoice date',
      'Due date',
      'Total',
      'Amount due',
    ],
    rows: items.map((invoice) => [
      invoice.ledger_name ?? '',
      invoice.invoice_number ?? `#${invoice.id}`,
      ...(toPay ? [invoice.supplier_invoice_number ?? ''] : []),
      invoice.invoice_date,
      invoice.due_date ?? '',
      invoice.total_amount,
      invoice.outstanding_amount,
    ]),
  };
}
