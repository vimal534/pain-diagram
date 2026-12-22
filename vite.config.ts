import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { guard } from './server/auth';

/** `npm run dev:auth` puts the same sign-in in front of the dev server that Vercel runs live. */
function signIn(mode: string): Plugin {
  const env = loadEnv(mode, process.cwd(), ''); // stays on the server; nothing here reaches the page
  return {
    name: 'sign-in',
    configureServer(server) {
      server.middlewares.use(async (req, res, nextStep) => {
        try {
          const headers = new Headers();
          for (const [k, v] of Object.entries(req.headers)) if (v) headers.set(k, Array.isArray(v) ? v.join(', ') : v);
          let body: string | undefined;
          if (req.method === 'POST' && req.url?.startsWith('/api/auth/')) {
            body = '';
            for await (const chunk of req) body += chunk;
          }
          const reply = await guard(new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers, body }), env);
          if (!reply) return nextStep();
          res.statusCode = reply.status;
          reply.headers.forEach((v, k) => { if (k !== 'set-cookie') res.setHeader(k, v); });
          const cookies = reply.headers.getSetCookie();
          if (cookies.length) res.setHeader('set-cookie', cookies);
          res.end(await reply.text());
        } catch (e) { nextStep(e); }
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [mode === 'auth' && signIn(mode), react()],
}));
