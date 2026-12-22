// Google sign-in for the whole site, limited to one Google Workspace domain.
// Runs on the server in front of every page and file (see middleware.ts). Anything that isn't
// clearly allowed is refused, including when the settings are missing.

import { authPage } from './pages';

export interface AuthEnv {
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  SESSION_SECRET?: string;
  ALLOWED_DOMAIN?: string;
}

interface Session { kind: 'session'; email: string; name: string; exp: number }
interface Pending { kind: 'pending'; state: string; nonce: string; verifier: string; returnTo: string; exp: number }

const SESSION_SECONDS = 8 * 60 * 60;
const PENDING_SECONDS = 10 * 60;
const CALLBACK = '/api/auth/callback';
// The only file served without a login: the sign-in page shows it.
const PUBLIC_PATHS = new Set(['/healthpro-logo.png']);

const now = () => Math.floor(Date.now() / 1000);

// ─── Encoding and signing ─────────────────────────────────────────────────────

const toB64 = (bytes: Uint8Array) =>
  btoa(Array.from(bytes, b => String.fromCharCode(b)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const utf8 = (s: string) => new TextEncoder().encode(s);
const random = () => toB64(crypto.getRandomValues(new Uint8Array(32)));

const hmacKey = (secret: string) =>
  crypto.subtle.importKey('raw', utf8(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);

export async function seal(data: Session | Pending, secret: string): Promise<string> {
  const body = toB64(utf8(JSON.stringify(data)));
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(secret), utf8(body));
  return `${body}.${toB64(new Uint8Array(sig))}`;
}

/** The signed data, or null if it was changed, has expired or is the other kind. */
async function unseal<K extends 'session' | 'pending'>(value: string | undefined, kind: K, secret: string) {
  if (!value) return null;
  try {
    const [body, sig, extra] = value.split('.');
    if (!body || !sig || extra !== undefined) return null;
    if (!(await crypto.subtle.verify('HMAC', await hmacKey(secret), fromB64(sig), utf8(body)))) return null;
    const data = JSON.parse(new TextDecoder().decode(fromB64(body))) as Session | Pending;
    if (data.kind !== kind || typeof data.exp !== 'number' || data.exp <= now()) return null;
    return data as Extract<Session | Pending, { kind: K }>;
  } catch {
    return null;
  }
}

// ─── Cookies ──────────────────────────────────────────────────────────────────

// "__Host-" makes browsers insist on https and on this exact host; plain names are for localhost.
const cookieName = (url: URL, kind: 'session' | 'pending') => (url.protocol === 'https:' ? '__Host-' : '') + 'pd_' + kind;

const readCookie = (request: Request, name: string) =>
  request.headers.get('cookie')?.split(';').map(c => c.trim()).find(c => c.startsWith(name + '='))?.slice(name.length + 1);

const setCookie = (url: URL, kind: 'session' | 'pending', value: string, maxAge: number) =>
  `${cookieName(url, kind)}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${url.protocol === 'https:' ? '; Secure' : ''}`;

// ─── Responses ────────────────────────────────────────────────────────────────

function redirect(location: string, cookies: string[] = [], status = 302) {
  const headers = new Headers({ Location: location, 'Cache-Control': 'no-store' });
  cookies.forEach(c => headers.append('Set-Cookie', c));
  return new Response(null, { status, headers });
}

function page(status: number, opts: Parameters<typeof authPage>[0], cookies: string[] = []) {
  const headers = new Headers({
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Security-Policy':
      "default-src 'none'; img-src 'self'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; base-uri 'none'; frame-ancestors 'none'",
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  });
  cookies.forEach(c => headers.append('Set-Cookie', c));
  return new Response(authPage(opts), { status, headers });
}

/** Only paths on this site, so a sign-in link can't send people somewhere else. */
export function safeReturnTo(value: string | null, origin: string): string {
  if (!value || !value.startsWith('/')) return '/';
  try {
    const u = new URL(value, origin);
    return u.origin === origin && !u.pathname.startsWith('/api/auth') && !u.pathname.startsWith('//') ? u.pathname + u.search : '/';
  } catch {
    return '/';
  }
}

const loginPath = (returnTo: string) => `/api/auth/login?returnTo=${encodeURIComponent(returnTo)}`;

// ─── Google ───────────────────────────────────────────────────────────────────

interface IdClaims { iss?: string; aud?: string; exp?: number; nonce?: string; email?: string; email_verified?: boolean; hd?: string; name?: string }

/** Swaps Google's one-time code for the person's identity. Null if anything about it is off. */
async function identityFrom(code: string, pending: Pending, origin: string, env: Required<AuthEnv>): Promise<IdClaims | null> {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: origin + CALLBACK,
      grant_type: 'authorization_code',
      code_verifier: pending.verifier,
    }).toString(),
  });
  if (!res.ok) return null;
  const { id_token } = (await res.json()) as { id_token?: string };
  // The token comes straight from Google over TLS in exchange for our secret, so its origin is
  // already proven; the claims still have to be meant for this app and this sign-in.
  const claims = JSON.parse(new TextDecoder().decode(fromB64((id_token ?? '').split('.')[1] ?? ''))) as IdClaims;
  const ok = (claims.iss === 'https://accounts.google.com' || claims.iss === 'accounts.google.com')
    && claims.aud === env.GOOGLE_CLIENT_ID
    && typeof claims.exp === 'number' && claims.exp > now()
    && claims.nonce === pending.nonce;
  return ok ? claims : null;
}

/**
 * `hd` is Google's own statement that the account is managed by that Workspace. The email alone
 * isn't enough: a personal Google account can be opened with a work address.
 */
export const isAllowed = (c: Pick<IdClaims, 'email' | 'email_verified' | 'hd'>, domain: string) =>
  c.email_verified === true && c.hd?.toLowerCase() === domain && !!c.email?.toLowerCase().endsWith('@' + domain);

// ─── The gate ─────────────────────────────────────────────────────────────────

const settingProblems = (env: Required<AuthEnv>) =>
  (Object.keys(env) as (keyof AuthEnv)[]).flatMap(name =>
    !env[name] ? [`${name} missing`] : name === 'SESSION_SECRET' && env[name].length < 32 ? [`${name} too short`] : []);

/** Answers the request, or returns null when the person is signed in and may continue. */
export async function guard(request: Request, rawEnv: AuthEnv): Promise<Response | null> {
  const url = new URL(request.url);
  const path = url.pathname;
  if (PUBLIC_PATHS.has(path)) return null;

  const env: Required<AuthEnv> = {
    GOOGLE_CLIENT_ID: rawEnv.GOOGLE_CLIENT_ID?.trim() ?? '',
    GOOGLE_CLIENT_SECRET: rawEnv.GOOGLE_CLIENT_SECRET?.trim() ?? '',
    SESSION_SECRET: rawEnv.SESSION_SECRET?.trim() ?? '',
    ALLOWED_DOMAIN: rawEnv.ALLOWED_DOMAIN?.trim().toLowerCase() ?? '',
  };
  const domain = env.ALLOWED_DOMAIN;
  const problems = settingProblems(env);
  if (problems.length) {
    // Names only, never values: enough for whoever sets the site up to see what to fix.
    console.error('Sign-in settings to fix:', problems.join(', '));
    const closed = page(503, { kind: 'unavailable' });
    closed.headers.set('X-Sign-In-Setup', problems.join(', '));
    return closed;
  }

  if (path === '/api/auth/login') {
    const pending: Pending = {
      kind: 'pending', state: random(), nonce: random(), verifier: random(),
      returnTo: safeReturnTo(url.searchParams.get('returnTo'), url.origin), exp: now() + PENDING_SECONDS,
    };
    const challenge = toB64(new Uint8Array(await crypto.subtle.digest('SHA-256', utf8(pending.verifier))));
    const google = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    google.search = new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      redirect_uri: url.origin + CALLBACK,
      response_type: 'code',
      scope: 'openid email profile',
      state: pending.state,
      nonce: pending.nonce,
      code_challenge: challenge,
      code_challenge_method: 'S256',
      hd: domain, // only a hint for Google's account list; isAllowed() decides
      // Signing out here doesn't sign the browser out of Google. Without this, Google would let the
      // same person straight back in without showing anything.
      prompt: 'select_account',
    }).toString();
    return redirect(google.toString(), [setCookie(url, 'pending', await seal(pending, env.SESSION_SECRET), PENDING_SECONDS)]);
  }

  if (path === CALLBACK) {
    const clear = setCookie(url, 'pending', '', 0);
    const pending = await unseal(readCookie(request, cookieName(url, 'pending')), 'pending', env.SESSION_SECRET);
    const retry = loginPath(pending?.returnTo ?? '/');
    const code = url.searchParams.get('code');
    if (!pending || url.searchParams.get('state') !== pending.state) return page(400, { kind: 'failed', loginHref: retry }, [clear]);
    // An "Internal" Google consent screen refuses outside accounts itself or the person cancelled.
    if (!code) return page(400, { kind: 'failed', loginHref: retry }, [clear]);

    const who = await identityFrom(code, pending, url.origin, env).catch(() => null);
    if (!who) return page(400, { kind: 'failed', loginHref: retry }, [clear]);
    if (!isAllowed(who, domain)) return page(403, { kind: 'refused', loginHref: retry, domain, email: who.email }, [clear]);

    const session: Session = { kind: 'session', email: who.email!, name: who.name ?? '', exp: now() + SESSION_SECONDS };
    return redirect(pending.returnTo, [clear, setCookie(url, 'session', await seal(session, env.SESSION_SECRET), SESSION_SECONDS)]);
  }

  if (path === '/api/auth/logout') {
    // POST only, so another site can't sign people out with a link or an image.
    if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
    return redirect('/', [setCookie(url, 'session', '', 0)], 303);
  }

  const session = await unseal(readCookie(request, cookieName(url, 'session')), 'session', env.SESSION_SECRET);
  // Checked again on every request, so changing ALLOWED_DOMAIN takes effect at once.
  const signedIn = !!session && session.email.toLowerCase().endsWith('@' + domain);

  if (path === '/api/auth/me') {
    return Response.json(signedIn ? { email: session.email, name: session.name } : { error: 'Not signed in' },
      { status: signedIn ? 200 : 401, headers: { 'Cache-Control': 'no-store' } });
  }
  if (signedIn) return null;

  const wantsPage = request.method === 'GET' && (request.headers.get('accept') ?? '').includes('text/html');
  if (!wantsPage) return new Response('Sign in required', { status: 401, headers: { 'Cache-Control': 'no-store' } });
  return page(401, { kind: 'signin', loginHref: loginPath(safeReturnTo(path + url.search, url.origin)), domain });
}
