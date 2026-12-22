// Email sign-in links, run against a stand-in for the email service. `npm test`
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const load = async file => {
  const out = await build({ entryPoints: [file], bundle: true, format: 'esm', write: false });
  return import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));
};
const { guard, seal } = await load('server/auth.ts');
const { maySend, parseEmail } = await load('server/email.ts');

const ORIGIN = 'https://pain.test';
const env = {
  GOOGLE_CLIENT_ID: 'client-1', GOOGLE_CLIENT_SECRET: 'g-secret', SESSION_SECRET: 's'.repeat(44), ALLOWED_DOMAIN: 'yosicare.com',
  RESEND_API_KEY: 'mail-key', EMAIL_FROM: 'Yosi <sign-in@yosicare.com>', ALLOWED_EMAILS: 'Tester@clinic.test, other@clinic.test',
};
const sec = () => Math.floor(Date.now() / 1000);
const jar = res => res.headers.getSetCookie().map(c => c.split(';')[0]).filter(c => !c.endsWith('=')).join('; ');
const get = (path, { cookie = '', e = env } = {}) => guard(new Request(ORIGIN + path, { headers: { accept: 'text/html', cookie } }), e);
const post = (path, fields, { site = 'same-origin', e = env } = {}) =>
  guard(new Request(ORIGIN + path, { method: 'POST', headers: { accept: 'text/html', 'sec-fetch-site': site }, body: new URLSearchParams(fields) }), e);

let mails, mailStatus;
beforeEach(() => {
  mails = []; mailStatus = 200;
  globalThis.fetch = async (url, init) => {
    assert.equal(url, 'https://api.resend.com/emails');
    assert.equal(init.headers.Authorization, 'Bearer mail-key');
    mails.push(JSON.parse(init.body));
    return Response.json({}, { status: mailStatus });
  };
});
const linkIn = mail => mail.text.match(/https:\S+/)[0].slice(ORIGIN.length);
const tokenIn = link => new URL(ORIGIN + link).searchParams.get('token');

test('the email box shows only when sending is set up', async () => {
  const html = await (await get('/')).text();
  assert.match(html, /Email me a sign-in link/);
  assert.match(html, /Continue with Google/);
  for (const k of ['RESEND_API_KEY', 'EMAIL_FROM']) {
    const e = { ...env, [k]: '' };
    assert.doesNotMatch(await (await get('/', { e })).text(), /Email me a sign-in link/);
    assert.equal((await post('/api/auth/email', { email: 'sam@yosicare.com' }, { e })).status, 401);
    const token = await seal({ kind: 'link', email: 'sam@yosicare.com', returnTo: '/', exp: sec() + 60 }, env.SESSION_SECRET);
    assert.equal((await post('/api/auth/link', { token }, { e })).status, 401);
  }
  assert.equal(mails.length, 0);
});

test('team members and invited testers get a link that signs them in', async () => {
  for (const email of ['ann@yosicare.com', 'tester@clinic.test']) {
    mails = [];
    const res = await post('/api/auth/email', { email: ` ${email.toUpperCase()} `, returnTo: '/?qa=1' });
    assert.equal(res.status, 200);
    assert.equal(jar(res), '');
    assert.deepEqual(mails.map(m => m.to), [[email]]);
    const link = linkIn(mails[0]);
    const opened = await get(link);
    assert.equal(opened.status, 200);
    assert.equal(jar(opened), '', 'opening the link alone must not sign in');
    const done = await post('/api/auth/link', { token: tokenIn(link) });
    assert.equal(done.status, 303);
    assert.equal(done.headers.get('location'), '/?qa=1');
    for (const flag of ['__Host-', 'HttpOnly', 'Secure', 'SameSite=Lax']) assert.ok(done.headers.get('set-cookie').includes(flag), flag);
    assert.equal(await get('/', { cookie: jar(done) }), null);
    assert.equal((await (await get('/api/auth/me', { cookie: jar(done) })).json()).email, email);
  }
});

test('other addresses get the same answer but no email', async () => {
  const text = async email => (await (await post('/api/auth/email', { email })).text()).replaceAll(email, 'X');
  const known = await text('bob@yosicare.com');
  assert.equal(mails.length, 1);
  for (const email of ['sam@gmail.com', 'sam@notyosicare.com', 'sam@yosicare.com.evil.com', 'sam@sub.yosicare.com']) assert.equal(await text(email), known);
  assert.equal(mails.length, 1);
});

test('lists, names and junk are not addresses', async () => {
  for (const v of ['', 'sam', 'a@evil.com,b@yosicare.com', 'a@evil.com b@yosicare.com', '"a@evil.com"@yosicare.com', 'a@evil.com\nb@yosicare.com', 'Sam <sam@yosicare.com>', 'a'.repeat(250) + '@yosicare.com', null]) {
    assert.equal(parseEmail(v), null, String(v));
  }
  const res = await post('/api/auth/email', { email: '"><script>x' });
  assert.equal(res.status, 400);
  assert.ok(!(await res.text()).includes('<script>'));
  assert.equal(mails.length, 0);
});

test('changed, expired and mislabeled links do not work', async () => {
  const t = { kind: 'link', email: 'sam@yosicare.com', returnTo: '/', exp: sec() + 60 };
  const good = await seal(t, env.SESSION_SECRET);
  for (const token of [
    '', 'junk', good.slice(0, -3) + 'abc', await seal({ ...t, exp: sec() - 1 }, env.SESSION_SECRET), await seal(t, 'other'.repeat(10)),
    await seal({ ...t, kind: 'session', name: '' }, env.SESSION_SECRET), await seal({ ...t, email: 'sam@gmail.com' }, env.SESSION_SECRET),
  ]) {
    for (const res of [await get('/api/auth/link?token=' + token), await post('/api/auth/link', { token })]) {
      assert.equal(res.status, 400);
      assert.equal(jar(res), '');
    }
  }
  assert.equal((await get('/', { cookie: '__Host-pd_session=' + good })).status, 401, 'a link is not a session');
});

test('taking a tester off the list ends their access', async () => {
  const token = await seal({ kind: 'link', email: 'tester@clinic.test', returnTo: '/', exp: sec() + 60 }, env.SESSION_SECRET);
  const cookie = jar(await post('/api/auth/link', { token }));
  assert.equal(await get('/', { cookie }), null);
  const e = { ...env, ALLOWED_EMAILS: '' };
  assert.equal((await get('/', { cookie, e })).status, 401);
  assert.equal((await post('/api/auth/link', { token }, { e })).status, 400);
});

test('forms on other sites are refused, and links return to this site only', async () => {
  assert.equal((await post('/api/auth/email', { email: 'cat@yosicare.com' }, { site: 'cross-site' })).status, 400);
  assert.equal(mails.length, 0);
  await post('/api/auth/email', { email: 'cat@yosicare.com', returnTo: '//evil.test' });
  assert.equal((await post('/api/auth/link', { token: tokenIn(linkIn(mails[0])) })).headers.get('location'), '/');
});

test('a failed send says so', async () => {
  mailStatus = 500;
  const res = await post('/api/auth/email', { email: 'dan@yosicare.com' });
  assert.equal(res.status, 502);
  assert.match(await res.text(), /couldn’t send the email/);
});

test('one email a minute and five an hour per inbox', () => {
  const at = 1e12, min = 60_000;
  assert.ok(maySend('eve@yosicare.com', at));
  assert.ok(!maySend('eve@yosicare.com', at + 1000));
  assert.ok(!maySend('eve+2@yosicare.com', at + 1000));
  for (let i = 1; i < 5; i++) assert.ok(maySend('eve@yosicare.com', at + i * 2 * min));
  assert.ok(!maySend('eve@yosicare.com', at + 20 * min));
  assert.ok(maySend('eve@yosicare.com', at + 70 * min));
});
