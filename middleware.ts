// Vercel runs this before every request to the site: pages, scripts, images and previews alike.
import { next } from '@vercel/functions';
import { guard, type AuthEnv } from './server/auth';

declare const process: { env: AuthEnv };

// Named one by one so the build can see which settings are used.
const settings = (): AuthEnv => ({
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
  SESSION_SECRET: process.env.SESSION_SECRET,
  ALLOWED_DOMAIN: process.env.ALLOWED_DOMAIN,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  EMAIL_FROM: process.env.EMAIL_FROM,
  ALLOWED_EMAILS: process.env.ALLOWED_EMAILS,
});

export default async function middleware(request: Request): Promise<Response> {
  // Private, so no shared cache keeps a copy of a page that needs a login.
  return (await guard(request, settings())) ?? next({ headers: { 'Cache-Control': 'private, no-cache' } });
}
