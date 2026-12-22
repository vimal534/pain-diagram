// The sign-in screens, sent by the server before the app loads. Plain HTML that matches the
// Yosi sign-in page (Inter, centered 400px column), not the patient screens behind it.

const SUPPORT_EMAIL = 'support@yosicare.com';

const colors = { page: '#F8FAFB', surface: '#FFFFFF', surfaceHover: '#F8FAFB', title: '#16283C', text: '#334155', muted: '#6B7480', border: 'rgba(107,116,128,.35)', link: '#2C67B1', button: '#000000', error: '#B42318' };

type PageOptions =
  | { kind: 'signin'; loginHref: string; domain: string; returnTo: string; email: boolean; typed?: string; error?: string }
  | { kind: 'sent'; email: string; minutes: number; backHref: string }
  | { kind: 'confirm'; email: string; token: string }
  | { kind: 'expired'; backHref: string }
  | { kind: 'refused'; loginHref: string; domain: string; email?: string; backHref?: string }
  | { kind: 'failed'; loginHref: string }
  | { kind: 'unavailable' };

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const GOOGLE_G = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';

type Content = { title: string; body: string; form?: string; action?: { href: string; label: string }; note?: string };

const emailForm = (o: Extract<PageOptions, { kind: 'signin' }>) => `<form method="post" action="/api/auth/email">
<input type="hidden" name="returnTo" value="${esc(o.returnTo)}">
<label for="email">Email address</label>
<input id="email" name="email" type="email" required maxlength="254" autocomplete="email" autocapitalize="none" spellcheck="false" placeholder="you@example.com" value="${esc(o.typed ?? '')}"${o.error ? ' aria-invalid="true" aria-describedby="email-error" autofocus' : ''}>
${o.error ? `<p class="error" id="email-error" role="alert">${esc(o.error)}</p>` : ''}
<button class="primary" type="submit">Email me a sign-in link</button>
</form>
<div class="or">or</div>`;

const back = (href: string, label: string) => `<a href="${esc(href)}">${label}</a>`;

function content(o: PageOptions): Content {
  switch (o.kind) {
    case 'signin':
      return {
        title: 'Sign in to Yosi',
        body: o.email ? 'Sign in with your Yosi account, or use the email your test access was sent to.' : 'Sign in with your Yosi Google account to open Pain Diagram.',
        form: o.email ? emailForm(o) : undefined,
        action: { href: o.loginHref, label: 'Continue with Google' },
        note: `For Yosi team members with a ${esc(o.domain)} account.`,
      };
    case 'sent':
      return {
        title: 'Check your email',
        body: `If <strong>${esc(o.email)}</strong> has access, a sign-in link is on its way. It works for ${o.minutes} minutes. If you don’t see it, check your spam folder.`,
        note: back(o.backHref, 'Use a different email'),
      };
    case 'confirm':
      return {
        title: 'Sign in to Yosi',
        body: `You’re signing in as <strong>${esc(o.email)}</strong>.`,
        form: `<form method="post" action="/api/auth/link"><input type="hidden" name="token" value="${esc(o.token)}"><button class="primary" type="submit">Open Pain Diagram</button></form>`,
      };
    case 'expired':
      return {
        title: 'This link no longer works',
        body: 'Sign-in links stop working after a few minutes. Go back to get a new one.',
        note: back(o.backHref, 'Back to sign in'),
      };
    case 'refused':
      return {
        title: `Use your ${esc(o.domain)} account`,
        body: `${o.email ? `You signed in as <strong>${esc(o.email)}</strong>. ` : ''}Only ${esc(o.domain)} accounts can open Pain Diagram.`,
        action: { href: o.loginHref, label: 'Choose another account' },
        note: o.backHref && back(o.backHref, 'Use an email link instead'),
      };
    case 'failed':
      return {
        title: 'Sign-in didn’t finish',
        body: 'It was canceled, or it took too long. Please try again.',
        action: { href: o.loginHref, label: 'Try again with Google' },
      };
    case 'unavailable':
      return { title: 'Sign-in isn’t ready yet', body: 'Pain Diagram can’t be opened until sign-in is set up. Please contact support.' };
  }
}

export function authPage(o: PageOptions): string {
  const { title, body, form, action, note } = content(o);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<title>${title}</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{background:${colors.page};font-family:Inter,system-ui,sans-serif;color:${colors.muted};-webkit-font-smoothing:antialiased}
.page{min-height:100%;display:flex;flex-direction:column;align-items:center;padding:48px 24px 32px}
.logo{display:block;height:48px}
main{flex:1;width:100%;max-width:400px;display:flex;flex-direction:column;justify-content:center;padding:40px 0}
h1{margin:0;font-size:30px;line-height:38px;font-weight:600;letter-spacing:-.6px;color:${colors.title};text-wrap:balance}
p{margin:0;font-size:14px;line-height:21px;text-wrap:pretty;overflow-wrap:anywhere}
.lead{margin-top:8px;font-size:15px;line-height:22px}
.lead strong{font-weight:500;color:${colors.title}}
.button{margin-top:28px;min-height:52px;padding:0 16px;display:flex;align-items:center;justify-content:center;gap:12px;border:1px solid ${colors.border};border-radius:10px;background:${colors.surface};color:${colors.text};font-size:16px;line-height:24px;font-weight:500;text-decoration:none}
.button:hover{background:${colors.surfaceHover};border-color:${colors.muted}}
.note{margin-top:12px;text-align:center}
.lead+.note{margin-top:28px;text-align:left}
form{margin-top:28px}
label{display:block;font-size:14px;line-height:20px;font-weight:500;color:${colors.title}}
input[type=email]{display:block;width:100%;height:52px;margin-top:8px;padding:0 16px;border:1px solid ${colors.border};border-radius:10px;background:${colors.surface};color:${colors.title};font:400 15px/22px Inter,system-ui,sans-serif}
input::placeholder{color:${colors.muted};opacity:1}
input[aria-invalid]{border-color:${colors.error}}
.error{margin-top:8px;color:${colors.error}}
.primary{display:block;width:100%;min-height:52px;margin-top:28px;padding:0 16px;border:0;border-radius:10px;background:${colors.button};color:#fff;font:600 16px/24px Inter,system-ui,sans-serif;cursor:pointer}
/* Faded until something is typed; pressing it then asks for the address. */
form:has(input:placeholder-shown) .primary{opacity:.5}
.or{display:flex;align-items:center;gap:12px;margin-top:28px;font-size:14px;line-height:20px}
.or::before,.or::after{content:"";flex:1;height:1px;background:${colors.border}}
@media (max-width:639px){input[type=email]{font-size:16px}}
.support a,.note a{font-weight:600;color:${colors.link};text-decoration:none}
.support a:hover,.note a:hover{text-decoration:underline}
a:focus-visible,input:focus-visible,.primary:focus-visible{outline:2px solid ${colors.link};outline-offset:2px}
@media (min-width:640px) and (min-height:700px){.page{padding:72px 24px 48px}}
</style>
</head>
<body>
<div class="page">
<img class="logo" src="/yosi-logo.svg" alt="Yosi Health">
<main>
<h1>${title}</h1>
<p class="lead">${body}</p>
${form ?? ''}
${action ? `<a class="button" href="${esc(action.href)}">${GOOGLE_G}${action.label}</a>` : ''}
${note ? `<p class="note">${note}</p>` : ''}
</main>
<p class="support">Trouble signing in? <a href="mailto:${SUPPORT_EMAIL}">Contact support</a></p>
</div>
</body>
</html>`;
}
