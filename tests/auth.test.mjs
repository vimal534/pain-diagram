// The sign-in rules, run against a stand-in for Google. `npm test`
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const out = await build({ entryPoints: ['server/auth.ts'], bundle: true, format: 'esm', write: false });
const { guard, seal, safeReturnTo } = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));

const ORIGIN = 'https://pain.test';
const env = { GOOGLE_CLIENT_ID: 'client-1', GOOGLE_CLIENT_SECRET: 'g-secret', SESSION_SECRET: 's'.repeat(44), ALLOWED_DOMAIN: 'yosicare.com' };
const sec = () => Math.floor(Date.now() / 1000);
const jar = res => res.headers.getSetCookie().map(c => c.split(';')[0]).filter(c => !c.endsWith('=')).join('; ');
const get = (path, { cookie = '', method = 'GET', accept = 'text/html', e = env } = {}) =>
  guard(new Request(ORIGIN + path, { method, headers: { accept, cookie } }), e);

let claims, tokenRequest, tokenStatus;
beforeEach(() => {
  claims = {}; tokenRequest = null; tokenStatus = 200;
  globalThis.fetch = async (url, init) => {
    assert.equal(url, 'https://oauth2.googleapis.com/token');
    tokenRequest = new URLSearchParams(init.body);
    return Response.json({ id_token: `h.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.s` }, { status: tokenStatus });
  };
});

async function signIn(who = {}, { returnTo = '/?qa=1', state, cookie } = {}) {
  const start = await get('/api/auth/login?returnTo=' + encodeURIComponent(returnTo));
  const google = new URL(start.headers.get('location'));
  claims = {
    iss: 'https://accounts.google.com', aud: 'client-1', exp: sec() + 3600, nonce: google.searchParams.get('nonce'),
    email: 'sam@yosicare.com', email_verified: true, hd: 'yosicare.com', name: 'Sam Ünal', ...who,
  };
  const res = await get(`/api/auth/callback?code=abc&state=${state ?? google.searchParams.get('state')}`, { cookie: cookie ?? jar(start) });
  return { res, google, start };
}

test('signed out: pages show sign-in, files and data are refused', async () => {
  const res = await get('/?preview=pdf');
  assert.equal(res.status, 401);
  assert.match(await res.text(), /Continue with Google/);
  for (const p of ['/assets/index.js', '/api/auth/me', '/anything']) assert.equal((await get(p, { accept: '*/*' })).status, 401);
  assert.equal(await get('/healthpro-logo.png'), null);
});

test('a yosicare.com account gets in and returns to the page it asked for', async () => {
  const { res, google, start } = await signIn();
  assert.equal(google.searchParams.get('redirect_uri'), ORIGIN + '/api/auth/callback');
  assert.equal(google.searchParams.get('hd'), 'yosicare.com');
  assert.equal(google.searchParams.get('prompt'), 'select_account');
  assert.ok(tokenRequest.get('code_verifier'));
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), '/?qa=1');
  for (const c of [...start.headers.getSetCookie(), ...res.headers.getSetCookie()]) {
    for (const flag of ['__Host-', 'HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/']) assert.ok(c.includes(flag), flag);
  }
  assert.equal(await get('/assets/index.js', { cookie: jar(res), accept: '*/*' }), null);
  assert.deepEqual(await (await get('/api/auth/me', { cookie: jar(res) })).json(), { email: 'sam@yosicare.com', name: 'Sam Ünal' });
});

test('other accounts are refused and get no session', async () => {
  for (const who of [
    { email: 'sam@gmail.com', hd: undefined },
    { hd: undefined },                                          // personal Google account using a work address
    { email_verified: false },
    { email: 'sam@other.com', hd: 'other.com' },
    { email: 'sam@yosicare.com.evil.com', hd: 'yosicare.com.evil.com' },
    { email: 'sam@notyosicare.com', hd: 'notyosicare.com' },
  ]) {
    const { res } = await signIn(who);
    assert.equal(res.status, 403, JSON.stringify(who));
    assert.equal(jar(res), '');
    assert.match(await res.text(), /Choose another account/);
  }
});

test('a sign-in that does not match this app or this attempt fails', async () => {
  for (const [who, opts] of [
    [{ aud: 'someone-else' }], [{ iss: 'https://evil.test' }], [{ nonce: 'x' }], [{ exp: sec() - 1 }], [{}, { state: 'x' }], [{}, { cookie: '' }],
  ]) {
    const { res } = await signIn(who, opts);
    assert.equal(res.status, 400);
    assert.equal(jar(res), '');
  }
  tokenStatus = 400;
  assert.equal((await signIn()).res.status, 400);
});

test('changed, expired, foreign and mislabeled cookies do not work', async () => {
  const name = '__Host-pd_session=';
  const s = { kind: 'session', email: 'sam@yosicare.com', name: '', exp: sec() + 60 };
  const good = await seal(s, env.SESSION_SECRET);
  assert.equal(await get('/', { cookie: name + good }), null);
  const forged = Buffer.from(JSON.stringify({ ...s, email: 'boss@yosicare.com' })).toString('base64url') + '.' + good.split('.')[1];
  for (const bad of [
    forged, good.split('.')[0], good + '.x', 'junk', '%%%.%%%',
    await seal({ ...s, exp: sec() - 1 }, env.SESSION_SECRET),
    await seal(s, 'other'.repeat(10)),
    await seal({ ...s, kind: 'pending' }, env.SESSION_SECRET),
    await seal({ ...s, email: 'sam@gmail.com' }, env.SESSION_SECRET),
  ]) assert.equal((await get('/', { cookie: name + bad })).status, 401, bad);
});

test('missing or weak settings keep the site closed', async () => {
  for (const k of Object.keys(env)) assert.equal((await get('/', { e: { ...env, [k]: '' } })).status, 503, k);
  const res = await get('/', { e: { ...env, SESSION_SECRET: 'short', ALLOWED_DOMAIN: ' ' } });
  assert.equal(res.status, 503);
  assert.equal(res.headers.get('x-sign-in-setup'), 'SESSION_SECRET too short, ALLOWED_DOMAIN missing');
});

test('sign out needs POST and clears the session', async () => {
  assert.equal((await get('/api/auth/logout')).status, 405);
  const res = await get('/api/auth/logout', { method: 'POST' });
  assert.equal(res.status, 303);
  assert.match(res.headers.get('set-cookie'), /__Host-pd_session=;.*Max-Age=0/);
});

test('return addresses stay on this site', () => {
  for (const v of ['//evil.test', '/\\evil.test', '/.//evil.test', 'https://evil.test', '/api/auth/logout', null]) assert.equal(safeReturnTo(v, ORIGIN), '/', v);
  assert.equal(safeReturnTo('/?preview=pdf&sample=edge', ORIGIN), '/?preview=pdf&sample=edge');
});

test('names from Google are shown as text, not HTML', async () => {
  const { res } = await signIn({ email: '<img src=x>@gmail.com', hd: undefined });
  assert.ok(!(await res.text()).includes('<img src=x>'));
});
