import { test, expect } from '@playwright/test';

test('Dues keeps all three bill actions on screen at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(() => localStorage.setItem('token', 'dues-fixture'));
  const company = { id: 1, name: 'Demo Store', currency_code: 'INR', is_active: true };
  const ledger = { id: 1, name: 'Meera Shah', phone_number: '9876543210' };
  const bill = {
    id: 1, invoice_number: 'INV-001', voucher_type: 'sales', status: 'active',
    ledger_id: ledger.id, ledger_name: ledger.name, ledger,
    payment_status: 'unpaid', total_amount: 800, outstanding_amount: 800,
    due_date: '2026-03-05', due_in_days: 0,
  };
  const invoices = { items: [bill], total: 1, total_pages: 1 };
  const responses: Record<string, unknown> = {
    '/api/auth/me': { id: 1, email: 'dues@example.test', role: 'admin', active_company_id: 1 },
    '/api/company': company,
    '/api/company/companies': [company],
    '/api/company/companies/capability': { can_create_company: false },
    '/api/financial-years': [],
    '/api/marketplace/connection': { status: 'disconnected' },
    '/api/ledgers': { items: [ledger], total: 1, total_pages: 1 },
    '/api/invoices': invoices,
    '/api/invoices/dues': invoices,
    '/api/invoices/dues/ageing': {
      as_of_date: bill.due_date, total_invoice_count: 1, total_remaining: 800,
      buckets: [{ key: 'not_yet_due', label: 'Not yet due', invoice_count: 1, total_remaining: 800 }],
    },
  };
  await page.route((url) => url.pathname.startsWith('/api/'), (route) => {
    const path = new URL(route.request().url()).pathname.replace(/\/$/, '');
    return path in responses ? route.fulfill({ json: responses[path] }) : route.fulfill({ status: 404 });
  });

  await page.goto('/invoice-dues');
  const reminder = page.getByRole('link', { name: /WhatsApp reminder/ });
  const payment = page.getByRole('button', { name: /Payment received/ });
  const view = page.getByRole('button', { name: 'View bill' });
  await expect(reminder).toBeVisible();
  await expect(payment).toBeVisible();
  await expect(view).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  const rowWidth = (await reminder.boundingBox())!.width;
  const actions = payment.or(view);
  await expect(actions).toHaveText(['Payment received', 'View bill']);
  // Measure both buttons in the same frame while the page slides into place.
  const [first, second] = await actions.evaluateAll((buttons) =>
    buttons.map((button) => {
      const { width, height, top, bottom } = button.getBoundingClientRect();
      return { width, height, top, bottom };
    }),
  );
  expect(first.width).toBe(rowWidth);
  expect(second.width).toBe(rowWidth);
  expect(first.height).toBeGreaterThanOrEqual(44);
  expect(second.height).toBeGreaterThanOrEqual(44);
  expect(second.top - first.bottom).toBe(8);
});

test('Bills to pay lists the supplier bills, keeps the choice in the address and reminds nobody', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('token', 'dues-fixture'));
  const company = { id: 1, name: 'Demo Store', currency_code: 'INR', is_active: true };
  const bill = (voucher_type: string, ledger_name: string, amount: number) => ({
    id: amount, invoice_number: `${voucher_type}-1`, voucher_type, status: 'active',
    ledger_id: amount, ledger_name, payment_status: 'unpaid', total_amount: amount, outstanding_amount: amount,
    due_date: '2026-03-05', due_in_days: -42,
  });
  const sale = bill('sales', 'Meera Shah', 800);
  const purchase = bill('purchase', 'Shakti Traders', 40000);
  await page.route((url) => url.pathname.startsWith('/api/'), (route) => {
    const url = new URL(route.request().url());
    const due = url.searchParams.get('voucher_type') === 'purchase' ? purchase : sale;
    const responses: Record<string, unknown> = {
      '/api/auth/me': { id: 1, email: 'dues@example.test', role: 'admin', active_company_id: 1 },
      '/api/company': company,
      '/api/company/companies': [company],
      '/api/company/companies/capability': { can_create_company: false },
      '/api/financial-years': [],
      '/api/marketplace/connection': { status: 'disconnected' },
      '/api/ledgers': { items: [], total: 0, total_pages: 1 },
      '/api/invoices': { items: [sale], total: 1, total_pages: 1 },
      '/api/invoices/dues': url.searchParams.get('search') ? { items: [], total: 0, total_pages: 1 } : { items: [due], total: 1, total_pages: 1 },
      '/api/invoices/dues/ageing': {
        as_of_date: '2026-04-16', total_invoice_count: 1, total_remaining: due.total_amount,
        buckets: [{ key: '31_60', label: '31 to 60 days overdue', invoice_count: 1, total_remaining: due.total_amount }],
      },
    };
    const path = url.pathname.replace(/\/$/, '');
    return path in responses ? route.fulfill({ json: responses[path] }) : route.fulfill({ status: 404 });
  });

  await page.goto('/invoice-dues?sort=amount-desc');
  const row = page.locator('.invoice-row--dues');
  await expect(row).toContainText('₹800.00 due');
  await page.getByRole('tab', { name: 'Bills to pay' }).click();
  await expect(row).toContainText('₹40,000.00 to pay');
  await expect(row).toContainText('42 days overdue');
  await expect(page.getByLabel('Payables ageing summary')).toContainText('₹40,000.00');
  await expect(page).toHaveURL(/\?sort=amount-desc&tab=payable$/);
  await expect(page.getByText(/WhatsApp|Payment received|Send reminders/)).toHaveCount(0);

  await page.getByPlaceholder('Bill number or supplier').fill('nobody');
  await page.getByRole('button', { name: 'Apply search' }).click();
  await expect(page.getByText('No bills match your due filters.')).toBeVisible();

  await page.reload();
  await expect(row).toContainText('₹40,000.00 to pay');
  await page.getByRole('tab', { name: 'Customers owe you' }).click();
  await expect(row).toContainText('₹800.00 due');
  await expect(page).toHaveURL(/\?sort=amount-desc$/);
});

test('Send reminders to all says why nothing went out, then who was left out', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.setItem('token', 'dues-fixture'));
  const company = { id: 1, name: 'Demo Store', currency_code: 'INR', is_active: true };
  const invoices = { items: [], total: 0, total_pages: 1 };
  const responses: Record<string, unknown> = {
    '/api/auth/me': { id: 1, email: 'dues@example.test', role: 'admin', active_company_id: 1, can_manage_platform: true },
    '/api/company': company,
    '/api/company/companies': [company],
    '/api/company/companies/capability': { can_create_company: false },
    '/api/financial-years': [],
    '/api/marketplace/connection': { status: 'disconnected' },
    '/api/ledgers': { items: [], total: 0, total_pages: 1 },
    '/api/invoices': { items: [{ id: 1 }], total: 1, total_pages: 1 },
    '/api/invoices/dues': invoices,
    '/api/invoices/dues/ageing': { as_of_date: '2026-03-05', total_invoice_count: 0, total_remaining: 0, buckets: [] },
  };
  const notSetUp = "Email isn't set up yet, so no reminders went out. Add your email account, then send again.";
  const limit = 'Daily email limit reached (50 per 24 hours). Please try again later.';
  const longNames = Array.from({ length: 12 }, (_, i) => `Sri Venkateshwara Provision Stores ${i + 1}`);
  const row = (ledger_name: string) => ({ ledger_id: 1, ledger_name, email: 'customer@example.test' });
  const answers = [
    { status: 400, json: { detail: { code: 'email_not_configured', message: notSetUp } } },
    {
      status: 200,
      json: {
        message: 'Due reminders sent to 1 ledger',
        sent: [row('Ravi Stores')],
        skipped: [{ ledger_id: 2, ledger_name: 'Meena Kirana', reason: 'No email address', reason_code: 'no_email' }],
        failed: longNames.map((name) => ({ ...row(name), reason: limit })),
      },
    },
    { status: 500, json: { detail: 'Something else broke' } },
  ];
  await page.route((url) => url.pathname.startsWith('/api/'), (route) => {
    const path = new URL(route.request().url()).pathname.replace(/\/$/, '');
    if (path === '/api/email/due-reminders') return route.fulfill(answers.shift()!);
    return path in responses ? route.fulfill({ json: responses[path] }) : route.fulfill({ status: 404 });
  });
  const sendToAll = async () => {
    await page.getByRole('button', { name: 'Send reminders to all' }).click();
    await page.getByRole('button', { name: 'Send to all', exact: true }).click();
  };

  await page.goto('/invoice-dues');
  await sendToAll();
  const alert = page.getByRole('alert').filter({ hasText: 'No reminders sent' });
  await expect(alert).toContainText(notSetUp);
  const setUp = alert.getByRole('link', { name: 'Set up email' });
  await expect(setUp).toHaveAttribute('href', '/settings/email');
  expect((await setUp.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);

  await sendToAll();
  const box = page.locator('.summary-box').filter({ hasText: 'Reminders sent to 1 customer' });
  await expect(box.locator('p')).toHaveText([
    'Reminders sent to 1 customer',
    `Not sent to 12: ${longNames.join(', ')}. ${limit}`,
    'Skipped 1 (no email): Meena Kirana.',
  ]);
  await expect(alert).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);

  await sendToAll();
  await expect(page.getByText('Something else broke')).toBeVisible();
  await expect(box).toHaveCount(0);
  await expect(alert).toHaveCount(0);
});
