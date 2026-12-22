// Vercel runs this before every request to the site: pages, scripts, images and previews alike.
import { next } from '@vercel/functions';
import { guard, type AuthEnv } from './server/auth';

declare const process: { env: AuthEnv };

export default async function middleware(request: Request): Promise<Response> {
  // Private, so no shared cache keeps a copy of a page that needs a login.
  return (await guard(request, process.env)) ?? next({ headers: { 'Cache-Control': 'private, no-cache' } });
}
