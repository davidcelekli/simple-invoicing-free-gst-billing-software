import type { DueRemindersResponse } from '../api/emailLogs';
import { plural } from './formatting';

/** What the box under the Due list header says after "Send reminders to all" (#1953). */
export type RemindersOutcome = {
  heading: string;
  /** `sent`: at least one went out. `failed`: none did, and something needs fixing. `none`: nobody to send to. */
  tone: 'sent' | 'failed' | 'none';
  /** One line per group. */
  lines: string[];
  /** This deployment has no email account yet, so the box offers the way to add one. */
  emailNotSetUp?: boolean;
};

const NONE_SENT = 'No reminders sent';

const names = (rows: { ledger_name: string }[]) => rows.map((row) => row.ledger_name).join(', ');

export function remindersOutcome({ sent, skipped, failed }: DueRemindersResponse): RemindersOutcome {
  const byReason = new Map<string, DueRemindersResponse['failed']>();
  for (const row of failed) {
    byReason.set(row.reason, [...(byReason.get(row.reason) ?? []), row]);
  }
  const lines = [...byReason].map(([reason, rows]) => `Not sent to ${rows.length}: ${names(rows)}. ${reason}`);

  const noEmail = skipped.filter((row) => row.reason_code !== 'net_payable_offset');
  if (noEmail.length > 0) {
    lines.push(`Skipped ${noEmail.length} (no email): ${names(noEmail)}.`);
  }
  const offset = skipped.filter((row) => row.reason_code === 'net_payable_offset');
  if (offset.length > 0) {
    lines.push(`Skipped ${offset.length} (you owe them as much as they owe you): ${names(offset)}.`);
  }

  if (sent.length > 0) {
    return { heading: `Reminders sent to ${plural(sent.length, 'customer')}`, tone: 'sent', lines };
  }
  if (failed.length > 0) {
    return { heading: NONE_SENT, tone: 'failed', lines };
  }
  return { heading: NONE_SENT, tone: 'none', lines: lines.length > 0 ? lines : ['No reminders needed.'] };
}

/** The server refused with `email_not_configured`; `message` is what it said. */
export function emailNotSetUpOutcome(message: string): RemindersOutcome {
  return { heading: NONE_SENT, tone: 'failed', lines: [message], emailNotSetUp: true };
}
