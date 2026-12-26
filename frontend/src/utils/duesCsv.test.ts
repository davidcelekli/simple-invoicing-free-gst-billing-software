import { expect, test } from 'vitest';
import type { Invoice } from '../types/api';
import { duesCsv } from './duesCsv';

const row = {
  id: 9,
  invoice_number: null,
  supplier_invoice_number: 'ST/114',
  ledger_name: 'Shakti Traders',
  invoice_date: '2026-10-15T00:00:00',
  due_date: '2026-11-14T00:00:00',
  total_amount: 40000,
  outstanding_amount: 25000,
} as unknown as Invoice;

test('the customer export has the columns it always had', () => {
  expect(duesCsv([row], false)).toEqual({
    name: 'invoice_dues',
    headers: ['Customer', 'Invoice number', 'Invoice date', 'Due date', 'Total', 'Amount due'],
    rows: [['Shakti Traders', '#9', '2026-10-15T00:00:00', '2026-11-14T00:00:00', 40000, 25000]],
  });
});

test("bills to pay add the number on the supplier's own bill", () => {
  expect(duesCsv([row], true)).toEqual({
    name: 'bills_to_pay',
    headers: ['Supplier', 'Invoice number', 'Supplier invoice number', 'Invoice date', 'Due date', 'Total', 'Amount due'],
    rows: [['Shakti Traders', '#9', 'ST/114', '2026-10-15T00:00:00', '2026-11-14T00:00:00', 40000, 25000]],
  });
});
