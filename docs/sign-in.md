# Sign-in

The whole site needs a sign-in: Google, limited to one Google Workspace domain (`ALLOWED_DOMAIN`), or a link sent by email.
`middleware.ts` runs on Vercel before every page and file; the rules are in `server/auth.ts` and the
sign-in screens in `server/pages.ts`. The pain diagram component itself has no sign-in, so the intake
app can use it as before.

## Set up, in this order

1. **Google Cloud Console** (signed in with a work account): create or pick a project.
2. **Consent screen**: audience **Internal**. Google then refuses outside accounts too.
3. **OAuth client**, type **Web application**, with these redirect URIs:
   - `https://pain-diagram-ten.vercel.app/api/auth/callback`
   - `http://localhost:3000/api/auth/callback`
4. **Vercel** > Project > Settings > Environment Variables, for Production: the first four names in `.env.example`.
   Create `SESSION_SECRET` with `openssl rand -base64 32`.
5. Deploy. If a setting is missing, the site stays closed and says sign-in isn't ready.

Vercel preview links have their own addresses. Google sign-in works there only if that exact address,
plus `/api/auth/callback`, is also a redirect URI and the settings are enabled for Preview.

## Email sign-in links

The email box shows only when `RESEND_API_KEY` and `EMAIL_FROM` are both set; until then the page offers Google only.

1. **Resend**: add the sending domain and the DNS records it lists, wait for "Verified", then create an API key with sending access only.
2. **Vercel**: add `RESEND_API_KEY`, `EMAIL_FROM` (for example `Yosi <sign-in@yosicare.com>`) and, for testers
   outside the company, `ALLOWED_EMAILS` (separated by commas). Then redeploy.

- Links go only to `ALLOWED_DOMAIN` addresses and to `ALLOWED_EMAILS`. Any other address sees the same "Check your email" page and gets nothing.
- A link works for 15 minutes. Nothing is stored, so it can be used more than once in that time; don't forward it.
- Opening the link shows a button; pressing it signs in. Mail scanners that open links can't sign in by accident.
- Taking someone off `ALLOWED_EMAILS` and redeploying ends their access, even if they are signed in.
- One email a minute and five an hour per address, counted per server instance. For a firm limit, add a Vercel Firewall
  rate limit on `/api/auth/email`.

## Good to know

- A login lasts 8 hours. Changing `SESSION_SECRET` signs everyone out.
- Google asks which account to use at every sign-in. It may not ask for the password again if the browser is
  still signed in to Google; on a shared computer, sign out of Google too.
- An account removed from Google Workspace keeps access until its current login ends, at most 8 hours.
- Local: put the four settings in `.env.local`, then `npm run dev:auth`. Plain `npm run dev` has no sign-in.
- `npm test` checks the rules against a stand-in for Google.
