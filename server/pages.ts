// The sign-in screens, sent by the server before the app loads. Plain HTML: the Yosi logo above
// one centered card that holds a single action.

const SUPPORT_EMAIL = 'support@yosicare.com';

// Neutral on purpose: the logo is the only brand color on these pages.
const colors = {
  page: '#F5F5F6', surface: '#FFFFFF', title: '#18181B', muted: '#5F6068', border: '#E3E3E6', link: '#18181B',
  outline: '#A1A1AA', hover: '#F5F5F6', warning: '#B45309', warningSoft: '#FFF6E0',
};

type PageOptions =
  | { kind: 'signin'; loginHref: string; domain: string }
  | { kind: 'refused'; loginHref: string; domain: string; email?: string }
  | { kind: 'failed'; loginHref: string }
  | { kind: 'unavailable' };

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const WARNING = '<svg class="problem" width="48" height="48" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M24 14.5L34 32H14z"/><path d="M24 21.5v5M24 29.2v.1"/></svg>';

const GOOGLE_G = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';

function content(o: PageOptions): { title: string; body: string; action?: { href: string; label: string }; note?: string; problem?: boolean } {
  switch (o.kind) {
    case 'signin':
      return {
        title: 'Sign in to Pain Diagram',
        body: 'Use your Yosi Google account to continue.',
        action: { href: o.loginHref, label: 'Continue with Google' },
        note: `Only ${esc(o.domain)} accounts have access.`,
      };
    case 'refused':
      return {
        problem: true,
        title: `Use your ${esc(o.domain)} account`,
        body: `${o.email ? `You signed in as <strong>${esc(o.email)}</strong>. ` : ''}Only ${esc(o.domain)} accounts can open Pain Diagram.`,
        action: { href: o.loginHref, label: 'Choose another account' },
      };
    case 'failed':
      return {
        problem: true,
        title: 'Sign-in didn’t finish',
        body: 'It was canceled, or it took too long. Please try again.',
        action: { href: o.loginHref, label: 'Try again with Google' },
      };
    case 'unavailable':
      return { problem: true, title: 'Sign-in isn’t ready yet', body: 'Pain Diagram can’t be opened until sign-in is set up. Please contact support.' };
  }
}

export function authPage(o: PageOptions): string {
  const { title, body, action, note, problem } = content(o);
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
.page{min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px 16px}
.logo{display:block;height:52px;margin-bottom:32px}
main{width:100%;max-width:440px;padding:32px 24px;border:1px solid ${colors.border};border-radius:16px;background:${colors.surface};box-shadow:0 16px 40px -16px rgba(24,24,27,.16);text-align:center}
.problem{display:block;margin:0 auto 20px;border-radius:50%;background:${colors.warningSoft};color:${colors.warning}}
h1{margin:0;font-size:24px;line-height:32px;font-weight:600;letter-spacing:-.4px;color:${colors.title};text-wrap:balance}
p{margin:0;font-size:14px;line-height:20px;text-wrap:balance;overflow-wrap:anywhere}
.lead{margin-top:8px;font-size:16px;line-height:24px}
.lead strong{font-weight:500;color:${colors.title}}
.button{margin-top:32px;min-height:52px;padding:8px 16px;display:flex;align-items:center;justify-content:center;gap:12px;border:1px solid ${colors.outline};border-radius:10px;background:${colors.surface};color:${colors.title};font-size:16px;line-height:24px;font-weight:600;text-decoration:none;transition:background .15s}
.button:hover,.button:active{background:${colors.hover}}
.note{margin-top:16px}
.support{margin-top:24px}
.support a{font-weight:600;color:${colors.link}}
.support a:hover{text-decoration:none}
a:focus-visible{outline:2px solid ${colors.title};outline-offset:3px;border-radius:4px}
.button:focus-visible{border-radius:10px}
@media (min-width:480px){main{padding:40px 48px}}
@media (prefers-reduced-motion:reduce){.button{transition:none}}
</style>
</head>
<body>
<div class="page">
<header><img class="logo" src="/yosi-logo.svg" alt="Yosi Health"></header>
<main>
${problem ? WARNING : ''}
<h1>${title}</h1>
<p class="lead">${body}</p>
${action ? `<a class="button" href="${esc(action.href)}">${GOOGLE_G}${action.label}</a>` : ''}
${note ? `<p class="note">${note}</p>` : ''}
</main>
<footer><p class="support">Trouble signing in? <a href="mailto:${SUPPORT_EMAIL}">Contact support</a></p></footer>
</div>
</body>
</html>`;
}
