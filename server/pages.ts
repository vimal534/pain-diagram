// The sign-in screens, sent by the server before the app loads. Plain HTML: sign-in on the left,
// the product showcase on the right (wide screens only).
import { SHOWCASE } from './showcase';

const SUPPORT_EMAIL = 'support@yosicare.com';

const colors = {
  surface: '#FFFFFF', title: '#0B1328', muted: '#4B5768', border: '#D5DAE1', hover: '#F6F7F9', link: '#00606B',
  tealSoft: '#DFF5F4', teal: '#00525C', tealDot: '#07858C', infoBg: '#F2F4F7', warning: '#B45309', warningSoft: '#FFF6E0',
};

type PageOptions =
  | { kind: 'signin'; loginHref: string }
  | { kind: 'refused'; loginHref: string; domain: string; email?: string }
  | { kind: 'failed'; loginHref: string }
  | { kind: 'unavailable' };

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const WARNING = '<svg class="problem" width="48" height="48" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M24 14.5L34 32H14z"/><path d="M24 21.5v5M24 29.2v.1"/></svg>';

const CHIP = `<p class="chip"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="9" fill="${colors.tealDot}"/><path d="M7 5.6v6.8L12.4 9z" fill="#fff"/></svg>Sales Demo</p>`;

const DEMO_NOTE = `<p class="info"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 11v5.5M12 7.4v.1"/></svg>This is a demo environment with sample data for sales and product discussions.</p>`;

const GOOGLE_G = '<svg width="24" height="24" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';

function content(o: PageOptions): { title: string; body: string; action?: { href: string; label: string }; problem?: boolean } {
  switch (o.kind) {
    case 'signin':
      return {
        title: 'Access the Yosi Product Demo',
        body: 'Explore how Yosi Health simplifies intake, scheduling and patient communication.',
        action: { href: o.loginHref, label: 'Continue with Google' },
      };
    case 'refused':
      return {
        problem: true,
        title: `Use your ${esc(o.domain)} account`,
        body: `${o.email ? `You signed in as <strong>${esc(o.email)}</strong>. ` : ''}Only ${esc(o.domain)} accounts can open this demo.`,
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
      return { problem: true, title: 'Sign-in isn’t ready yet', body: 'This demo can’t be opened until sign-in is set up. Please contact support.' };
  }
}

export function authPage(o: PageOptions): string {
  const { title, body, action, problem } = content(o);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<title>${title}</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{background:${colors.surface};font-family:Inter,system-ui,sans-serif;color:${colors.muted};-webkit-font-smoothing:antialiased}
p,h1,h2,ul{margin:0;padding:0}
.page{min-height:100%;display:flex}
main{flex:1;width:100%;max-width:468px;margin:0 auto;padding:40px 24px 32px;display:flex;flex-direction:column;gap:32px}
.logo{display:block;height:52px;align-self:flex-start}
.ask{margin:auto 0}
.chip{display:inline-flex;align-items:center;gap:12px;height:36px;padding:0 16px 0 14px;border-radius:10px;background:${colors.tealSoft};color:${colors.teal};font-size:16px;font-weight:600}
.problem{display:block;border-radius:50%;background:${colors.warningSoft};color:${colors.warning}}
h1{margin-top:24px;font-size:36px;line-height:1.13;font-weight:700;letter-spacing:-.03em;color:${colors.title};text-wrap:balance}
.lead{margin-top:16px;font-size:16px;line-height:1.55;text-wrap:pretty;overflow-wrap:anywhere}
.lead strong{font-weight:600;color:${colors.title}}
.button{margin-top:40px;min-height:56px;padding:8px 16px;display:flex;align-items:center;justify-content:center;gap:12px;border:1px solid ${colors.border};border-radius:10px;background:${colors.surface};color:${colors.title};font-size:17px;font-weight:600;text-decoration:none;box-shadow:0 1px 2px rgba(11,19,40,.05);transition:background .15s}
.button:hover,.button:active{background:${colors.hover}}
.info{display:flex;gap:16px;padding:18px;border-radius:10px;background:${colors.infoBg};color:#1F2A3D;font-size:14.5px;line-height:1.5}
.info svg{flex:none}
.support{font-size:14px;line-height:20px}
.support a{font-weight:600;color:${colors.link}}
.support a:hover{text-decoration:none}
a:focus-visible{outline:2px solid ${colors.link};outline-offset:3px;border-radius:4px}
.button:focus-visible{border-radius:10px}
.show{display:none}
@media (min-width:960px){
main{flex:0 0 34%;min-width:400px;max-width:600px;margin:0;padding:clamp(28px,14vh - 50px,104px) clamp(28px,2.7vw,52px) clamp(28px,16vh - 52px,112px) clamp(36px,4.8vw,92px);gap:24px}
.ask{margin:clamp(0px,11vh - 57px,56px) 0 auto}
.button{margin-top:clamp(20px,6vh,64px)}
.logo{height:clamp(52px,4.5vw,72px)}
h1{font-size:clamp(32px,3.1vw,54px)}
.lead{font-size:clamp(16px,1.25vw,22px)}
.show{position:sticky;top:0;flex:1;height:100vh;min-width:0;display:flex;flex-direction:column;align-items:center;gap:4cqh;overflow:hidden;background:linear-gradient(170deg,#004F5A 20%,#006570);color:#fff;container-type:size;padding:0}
.waves{position:absolute;inset:0;width:100%;height:100%}
.pitch{position:relative;flex:none;width:min(82cqw,122cqh);padding-top:9.5cqh}
h2{font-size:min(6.3cqw,8cqh);line-height:1.15;font-weight:700;letter-spacing:-.025em}
.pitch p{margin-top:1.8cqh;max-width:27em;font-size:min(2.7cqw,3.5cqh);line-height:1.4}
.pitch ul{list-style:none;display:flex;margin-top:3.6cqh;font-size:min(1.95cqw,2.5cqh);font-weight:500;white-space:nowrap}
.pitch li{display:flex;align-items:center;gap:.7em;padding:.5em 1.5em;border-left:1px solid rgba(255,255,255,.28)}
.pitch li:first-child{padding-left:0;border:0}
.pitch li svg{width:1.7em;height:1.7em}
.laptop{position:relative;flex:1;min-height:0;width:88cqw;margin-bottom:6cqh}
.laptop text{font-family:Inter,system-ui,sans-serif}
}
@media (prefers-reduced-motion:reduce){.button{transition:none}}
</style>
</head>
<body>
<div class="page">
<main>
<img class="logo" src="/yosi-logo.svg" alt="Yosi Health">
<div class="ask">
${problem ? WARNING : CHIP}
<h1>${title}</h1>
<p class="lead">${body}</p>
${action ? `<a class="button" href="${esc(action.href)}">${GOOGLE_G}${action.label}</a>` : ''}
</div>
${problem ? `<p class="support">Trouble signing in? <a href="mailto:${SUPPORT_EMAIL}">Contact support</a></p>` : DEMO_NOTE}
</main>
${SHOWCASE}
</div>
</body>
</html>`;
}
