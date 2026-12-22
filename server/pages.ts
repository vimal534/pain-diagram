// The sign-in screens, sent by the server before the app loads. Plain HTML that matches the
// Yosi sign-in page (Inter, centered 400px column), not the patient screens behind it.

const SUPPORT_EMAIL = 'support@yosicare.com';

const colors = { page: '#F8FAFB', surface: '#FFFFFF', surfaceHover: '#F8FAFB', title: '#16283C', text: '#334155', muted: '#6B7480', border: 'rgba(107,116,128,.35)', link: '#2C67B1' };

type PageOptions =
  | { kind: 'signin'; loginHref: string; domain: string }
  | { kind: 'refused'; loginHref: string; domain: string; email?: string }
  | { kind: 'failed'; loginHref: string }
  | { kind: 'unavailable' };

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const GOOGLE_G = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';

function content(o: PageOptions): { title: string; body: string; action?: { href: string; label: string }; note?: string } {
  switch (o.kind) {
    case 'signin':
      return {
        title: 'Sign in to Yosi',
        body: 'Sign in with your Yosi Google account to open Pain Diagram.',
        action: { href: o.loginHref, label: 'Continue with Google' },
        note: `For Yosi team members with a ${esc(o.domain)} account.`,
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
      return { title: 'Sign-in isn’t ready yet', body: 'Pain Diagram can’t be opened until sign-in is set up. Please contact support.' };
  }
}

export function authPage(o: PageOptions): string {
  const { title, body, action, note } = content(o);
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
.support a{font-weight:600;color:${colors.link};text-decoration:none}
.support a:hover{text-decoration:underline}
a:focus-visible{outline:2px solid ${colors.link};outline-offset:2px;border-radius:4px}
.button:focus-visible{border-radius:10px}
@media (min-width:640px) and (min-height:700px){.page{padding:72px 24px 48px}}
</style>
</head>
<body>
<div class="page">
<img class="logo" src="/yosi-logo.svg" alt="Yosi Health">
<main>
<h1>${title}</h1>
<p class="lead">${body}</p>
${action ? `<a class="button" href="${esc(action.href)}">${GOOGLE_G}${action.label}</a>` : ''}
${note ? `<p class="note">${note}</p>` : ''}
</main>
<p class="support">Trouble signing in? <a href="mailto:${SUPPORT_EMAIL}">Contact support</a></p>
</div>
</body>
</html>`;
}
