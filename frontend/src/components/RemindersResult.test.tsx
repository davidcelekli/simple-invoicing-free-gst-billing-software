import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { describe, expect, it } from 'vitest';
import { emailNotSetUpOutcome, type RemindersOutcome } from '../utils/remindersOutcome';
import RemindersResult from './RemindersResult';

const render = (outcome: RemindersOutcome, canSetUpEmail = true) => renderToStaticMarkup(
  <StaticRouter location="/invoice-dues"><RemindersResult outcome={outcome} canSetUpEmail={canSetUpEmail} /></StaticRouter>,
);

const SUCCESS = 'var(--success-color)';
const DANGER_TEXT = 'var(--text-on-danger-tint)';
const DANGER_BORDER = 'border-color:rgb(var(--rgb-danger) / 0.28)';

describe('RemindersResult', () => {
  it('is green, with no alert, when some went out', () => {
    const html = render({ heading: 'Reminders sent to 1 customer', tone: 'sent', lines: ['First group.', 'Second group.'] });
    expect(html).toContain(`<p class="eyebrow" style="color:${SUCCESS}">Reminders sent to 1 customer</p>`);
    expect(html).toContain('<p class="muted-text">First group.</p><p class="muted-text">Second group.</p>');
    expect(html).not.toContain('role="alert"');
    expect(html).not.toContain(DANGER_BORDER);
    expect(html).not.toContain('Set up email');
  });

  it('is a red alert when none went out and some failed', () => {
    const html = render({ heading: 'No reminders sent', tone: 'failed', lines: ['Not sent to 1: Ravi Stores. Why.'] });
    expect(html).toContain('<div class="summary-box" role="alert"');
    expect(html).toContain(DANGER_BORDER);
    expect(html).toContain(`<p class="eyebrow" style="color:${DANGER_TEXT}">No reminders sent</p>`);
    expect(html).not.toContain(SUCCESS);
    expect(html).not.toContain('/settings/email');
    expect(html).not.toContain('Ask your admin');
  });

  it('is plain when everyone was skipped', () => {
    const html = render({ heading: 'No reminders sent', tone: 'none', lines: ['Skipped 1 (no email): Meena Kirana.'] });
    expect(html).toContain('<div class="summary-box"><p class="eyebrow">No reminders sent</p>');
    expect(html).not.toContain('danger');
    expect(html).not.toContain(SUCCESS);
  });

  it('offers the email settings only to someone who can open them', () => {
    const outcome = emailNotSetUpOutcome('Add your email account, then send again.');
    const admin = render(outcome);
    expect(admin).toContain('role="alert"');
    expect(admin).toContain('<p class="muted-text">Add your email account, then send again.</p>');
    expect(admin).toMatch(/<a class="link-button link-button--tap"[^>]* href="\/settings\/email">Set up email<\/a>/);
    expect(admin).not.toContain('Ask your admin');

    const manager = render(outcome, false);
    expect(manager).toContain('role="alert"');
    expect(manager).toContain('<p class="muted-text">Ask your admin to set up email.</p>');
    expect(manager).not.toContain('<a ');
  });
});
