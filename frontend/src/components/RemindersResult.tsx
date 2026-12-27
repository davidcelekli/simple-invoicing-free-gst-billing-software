import { Link } from 'react-router-dom';
import type { RemindersOutcome } from '../utils/remindersOutcome';

const HEADING_COLOR: Record<RemindersOutcome['tone'], string | undefined> = {
  sent: 'var(--success-color)',
  failed: 'var(--text-on-danger-tint)',
  none: undefined,
};

type RemindersResultProps = {
  outcome: RemindersOutcome;
  /** Whether this user can open Settings → Email; it sends everyone else away. */
  canSetUpEmail: boolean;
};

/** What "Send reminders to all" did: how many went out, who was left out and why (#1953). */
export default function RemindersResult({ outcome, canSetUpEmail }: RemindersResultProps) {
  const { heading, tone, lines, emailNotSetUp } = outcome;
  const failed = tone === 'failed';
  return (
    <div
      className="summary-box"
      role={failed ? 'alert' : undefined}
      style={failed ? { borderColor: 'rgb(var(--rgb-danger) / 0.28)' } : undefined}
    >
      <p className="eyebrow" style={{ color: HEADING_COLOR[tone] }}>{heading}</p>
      <div style={{ display: 'grid', gap: '4px' }}>
        {lines.map((line) => <p key={line} className="muted-text">{line}</p>)}
        {emailNotSetUp && !canSetUpEmail ? <p className="muted-text">Ask your admin to set up email.</p> : null}
      </div>
      {emailNotSetUp && canSetUpEmail ? (
        <Link className="link-button link-button--tap" style={{ marginTop: '8px' }} to="/settings/email">Set up email</Link>
      ) : null}
    </div>
  );
}
