// Email sign-in: who may use it, and sending the link through Resend (https://resend.com/docs/api-reference/emails).

export interface EmailSettings { apiKey: string; from: string }

/** One plain address in lowercase, or null. Strict on purpose: lists, names and quotes are refused. */
export function parseEmail(value: unknown): string | null {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return email.length <= 254 && /^[a-z0-9._%+'-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(email) ? email : null;
}

/** ALLOWED_EMAILS: addresses outside the domain that were given test access, separated by commas, spaces or lines. */
export const parseGuests = (list = '') => new Set(list.split(/[\s,;]+/).map(parseEmail).filter((e): e is string => !!e));

// A brake on repeated requests. Each server instance counts for itself, so it slows abuse rather than ruling it out.
const WAIT_MS = 60_000;
const HOUR_MS = 3_600_000;
const HOURLY_MAX = 5;
const sentAt = new Map<string, number[]>();

export function maySend(email: string, at = Date.now()): boolean {
  for (const [k, times] of sentAt) if (at - times[times.length - 1] > HOUR_MS) sentAt.delete(k);
  const key = email.replace(/\+.*@/, '@'); // sam+1@ and sam+2@ are the same inbox
  const recent = (sentAt.get(key) ?? []).filter(t => at - t < HOUR_MS);
  if (recent.length >= HOURLY_MAX || (recent.length && at - recent[recent.length - 1] < WAIT_MS)) return false;
  sentAt.set(key, [...recent, at]);
  return true;
}

export async function sendLink(to: string, link: string, minutes: number, settings: EmailSettings): Promise<boolean> {
  const href = link.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${settings.apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: settings.from,
      to: [to],
      subject: 'Your sign-in link for Pain Diagram',
      text: `Use this link to sign in to Pain Diagram:\n\n${link}\n\nIt works for ${minutes} minutes. If you didn't ask for it, you can ignore this email.`,
      html: `<div style="font-family:Inter,Arial,sans-serif;max-width:400px;margin:0 auto;padding:32px 16px;color:#6B7480;font-size:15px;line-height:22px">
<h1 style="margin:0 0 8px;font-size:24px;line-height:32px;color:#16283C">Sign in to Yosi</h1>
<p style="margin:0 0 24px">Use this link to open Pain Diagram. It works for ${minutes} minutes.</p>
<a href="${href}" style="display:block;padding:14px 16px;border-radius:10px;background:#000;color:#fff;font-weight:600;text-align:center;text-decoration:none">Sign in</a>
<p style="margin:24px 0 0;font-size:13px;line-height:20px">If you didn't ask for this email, you can ignore it.</p>
</div>`,
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) console.error('Sign-in email was not accepted:', res.status);
  return res.ok;
}
