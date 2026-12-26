import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import api from '../api/client';
import { fetchDueInvoicePage, fetchDuesAgeing } from '../features/invoices/api';
import InvoiceDuesPage from './InvoiceDuesPage';

vi.hoisted(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} });
});

function render(location: string) {
  return renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <StaticRouter location={location}><InvoiceDuesPage /></StaticRouter>
    </QueryClientProvider>,
  );
}

const selectedTab = (html: string) => html.match(/aria-selected="true"[^>]*>([^<]+)</)?.[1];

// The same four places on each tab, and what loads under them.
const CUSTOMER_WORDS = ['>Sort invoices<', '>Invoices on page<', 'placeholder="Invoice number or ledger"', '<p class="eyebrow">Invoices</p><h2 class="nav-panel__title">Due list<', 'Loading due invoices...'];
const BILL_WORDS = ['>Sort bills<', '>Bills on page<', 'placeholder="Bill number or supplier"', '<p class="eyebrow">Bills</p><h2 class="nav-panel__title">Due list<', 'Loading bills to pay...'];

describe('Dues tabs', () => {
  it.each(['/invoice-dues', '/invoice-dues?tab=other', '/invoice-dues?sort=amount-desc'])('%s shows what customers owe', (location) => {
    const html = render(location);
    expect(selectedTab(html)).toBe('Customers owe you');
    expect(html).toContain('Receivables ageing');
    expect(html).toContain('Send reminders to all');
    expect(html).toContain('Customer name: A–Z');
    for (const words of CUSTOMER_WORDS) expect(html).toContain(words);
    for (const words of BILL_WORDS) expect(html).not.toContain(words);
  });

  it('?tab=payable shows the bills to pay, with nobody to remind', () => {
    const html = render('/invoice-dues?tab=payable');
    expect(selectedTab(html)).toBe('Bills to pay');
    expect(html).toContain('Payables ageing');
    expect(html).toContain('Supplier name: A–Z');
    expect(html).toContain('Export CSV');
    expect(html).not.toContain('Send reminders to all');
    for (const words of BILL_WORDS) expect(html).toContain(words);
    for (const words of CUSTOMER_WORDS) expect(html).not.toContain(words);
  });

  it('asks the server for purchases on that tab only', async () => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: {} });
    const list = { page: 1, pageSize: 20, search: '' };
    await fetchDueInvoicePage(list);
    await fetchDuesAgeing({ search: '' });
    await fetchDueInvoicePage({ ...list, toPay: true });
    await fetchDuesAgeing({ search: '', toPay: true });
    expect(get.mock.calls.map(([url, config]) => [url, (config?.params as { voucher_type?: string }).voucher_type])).toEqual([
      ['/invoices/dues', undefined],
      ['/invoices/dues/ageing', undefined],
      ['/invoices/dues', 'purchase'],
      ['/invoices/dues/ageing', 'purchase'],
    ]);
    get.mockRestore();
  });
});
