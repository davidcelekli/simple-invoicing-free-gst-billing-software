import { describe, expect, it } from 'vitest';
import type { DueRemindersResponse } from '../api/emailLogs';
import { emailNotSetUpOutcome, remindersOutcome } from './remindersOutcome';

const LIMIT = 'Daily email limit reached (50 per 24 hours). Please try again later.';
const SMTP = 'Could not send the email. Check the SMTP settings.';

const person = (ledger_name: string) => ({ ledger_id: ledger_name.length, ledger_name, email: 'someone@example.com' });
const failed = (ledger_name: string, reason: string) => ({ ...person(ledger_name), reason });
const skipped = (ledger_name: string, reason_code: 'no_email' | 'net_payable_offset') => ({
  ledger_id: ledger_name.length, ledger_name, reason: 'not shown', reason_code,
});
const response = (parts: Partial<DueRemindersResponse>): DueRemindersResponse => ({
  message: 'Due reminders sent to 0 ledgers', sent: [], skipped: [], failed: [], ...parts,
});

describe('remindersOutcome', () => {
  it('names one customer, then several', () => {
    expect(remindersOutcome(response({ sent: [person('Ravi Stores')] })))
      .toEqual({ heading: 'Reminders sent to 1 customer', tone: 'sent', lines: [] });
    expect(remindersOutcome(response({ sent: [person('Ravi Stores'), person('Sai Provision')] })).heading)
      .toBe('Reminders sent to 2 customers');
  });

  it('stays a success when some went out, and says who was left out, in order', () => {
    expect(remindersOutcome(response({
      sent: [person('Ravi Stores')],
      skipped: [skipped('Shakti Traders', 'net_payable_offset'), skipped('Meena Kirana', 'no_email')],
      failed: [failed('Sai Provision', LIMIT), failed('Asha Textiles', LIMIT)],
    }))).toEqual({
      heading: 'Reminders sent to 1 customer',
      tone: 'sent',
      lines: [
        `Not sent to 2: Sai Provision, Asha Textiles. ${LIMIT}`,
        'Skipped 1 (no email): Meena Kirana.',
        'Skipped 1 (you owe them as much as they owe you): Shakti Traders.',
      ],
    });
  });

  it('gives each distinct reason its own line, even when the reasons alternate', () => {
    expect(remindersOutcome(response({
      failed: [failed('Ravi Stores', SMTP), failed('Sai Provision', LIMIT), failed('Asha Textiles', SMTP)],
    }))).toEqual({
      heading: 'No reminders sent',
      tone: 'failed',
      lines: [`Not sent to 2: Ravi Stores, Asha Textiles. ${SMTP}`, `Not sent to 1: Sai Provision. ${LIMIT}`],
    });
  });

  it('is neither a success nor a failure when everyone was skipped', () => {
    expect(remindersOutcome(response({ skipped: [skipped('Meena Kirana', 'no_email')] })))
      .toEqual({ heading: 'No reminders sent', tone: 'none', lines: ['Skipped 1 (no email): Meena Kirana.'] });
  });

  it('says so when nobody owes anything', () => {
    expect(remindersOutcome(response({})))
      .toEqual({ heading: 'No reminders sent', tone: 'none', lines: ['No reminders needed.'] });
  });
});

it('emailNotSetUpOutcome shows what the server said, as a failure', () => {
  expect(emailNotSetUpOutcome("Email isn't set up yet."))
    .toEqual({ heading: 'No reminders sent', tone: 'failed', lines: ["Email isn't set up yet."], emailNotSetUp: true });
});
