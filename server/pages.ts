// The sign-in screens, sent by the server before the app loads. Plain HTML with the app's
// colors, type and phone frame.

import { colors, radius } from '../components/PainDiagram/tokens';

type PageOptions =
  | { kind: 'signin'; loginHref: string; domain: string }
  | { kind: 'refused'; loginHref: string; domain: string; email?: string }
  | { kind: 'failed'; loginHref: string }
  | { kind: 'unavailable' };

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const GOOGLE_G = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';

function content(o: PageOptions): { title: string; body: string; action?: { href: string; label: string } } {
  switch (o.kind) {
    case 'signin':
      return {
        title: 'Sign in to Pain Diagram',
        body: `Use your ${esc(o.domain)} Google account.`,
        action: { href: o.loginHref, label: 'Continue with Google' },
      };
    case 'refused':
      return {
        title: `Use your ${esc(o.domain)} account`,
        body: `${o.email ? `You signed in as <strong>${esc(o.email)}</strong>. ` : ''}Only ${esc(o.domain)} accounts can open Pain Diagram.`,
        action: { href: o.loginHref, label: 'Choose another account' },
      };
    case 'failed':
      return {
        title: 'Sign-in didn’t finish',
        body: 'It was canceled, or it took too long. Please try again.',
        action: { href: o.loginHref, label: 'Try again with Google' },
      };
    case 'unavailable':
      return { title: 'Sign-in isn’t ready yet', body: 'Pain Diagram can’t be opened until sign-in is set up. Please contact the site’s administrator.' };
  }
}

export function authPage(o: PageOptions): string {
  const { title, body, action } = content(o);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<title>${title}</title>
<link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{background:${colors.page};font-family:Roboto,system-ui,sans-serif;color:${colors.text};-webkit-font-smoothing:antialiased}
.stage,.device{height:100%}
.screen{height:100%;background:${colors.surface};display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:32px 24px;overflow:auto}
img{height:28px;margin-bottom:40px}
h1{margin:0;font-size:22px;line-height:1.3;font-weight:700;text-wrap:balance}
p{margin:12px 0 0;font-size:16px;line-height:1.5;color:${colors.textMuted};overflow-wrap:anywhere}
p strong{font-weight:500;color:${colors.text}}
a{margin-top:32px;width:100%;max-width:320px;min-height:48px;padding:0 20px;display:flex;align-items:center;justify-content:center;gap:12px;border:1px solid ${colors.checkboxOff};border-radius:${radius.control}px;background:${colors.surface};color:${colors.text};font-size:16px;font-weight:500;text-decoration:none}
a:hover{background:${colors.surfaceSubtle}}
a:focus-visible{outline:2px solid ${colors.primaryText};outline-offset:2px}
@media (min-width:520px) and (min-height:600px){
.stage{display:flex;align-items:center;justify-content:center;padding:16px 24px}
.device{width:390px;height:min(844px,calc(100vh - 32px));border-radius:${radius.frame}px;background:${colors.bezel};padding:10px;box-shadow:0 30px 60px -20px rgba(20,22,40,.35)}
.screen{border-radius:${radius.screen}px}
}
</style>
</head>
<body>
<div class="stage"><div class="device"><main class="screen">
<img src="/healthpro-logo.png" alt="Healthpro Clinic">
<h1>${title}</h1>
<p>${body}</p>
${action ? `<a href="${esc(action.href)}">${GOOGLE_G}${action.label}</a>` : ''}
</main></div></div>
</body>
</html>`;
}
