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

describe('Dues tabs', () => {
  it.each(['/invoice-dues', '/invoice-dues?tab=other', '/invoice-dues?sort=amount-desc'])('%s shows what customers owe', (location) => {
    const html = render(location);
    expect(selectedTab(html)).toBe('Customers owe you');
    expect(html).toContain('Receivables ageing');
    expect(html).toContain('Send reminders to all');
    expect(html).toContain('Customer name: A–Z');
  });

  it('?tab=payable shows the bills to pay, with nobody to remind', () => {
    const html = render('/invoice-dues?tab=payable');
    expect(selectedTab(html)).toBe('Bills to pay');
    expect(html).toContain('Payables ageing');
    expect(html).toContain('Supplier name: A–Z');
    expect(html).toContain('Export CSV');
    expect(html).not.toContain('Send reminders to all');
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
