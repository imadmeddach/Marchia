import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { getSql } from './db';
import type { AppBindings, AppVariables } from './env';
import { chatRouter } from './routes/chat';
import { telegramRouter } from './routes/telegram';
import { tendersRouter } from './routes/tenders';
import { userRouter } from './routes/user';

const app = new Hono<{ Bindings: AppBindings; Variables: AppVariables }>();

app.use('*', async (c, next) => {
  const rawOrigin = c.env.ALLOWED_ORIGIN || '*';
  const origins = rawOrigin === '*' ? '*' : rawOrigin.split(',').map((s) => s.trim()).filter(Boolean);
  const handler = cors({
    origin: origins,
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
    credentials: rawOrigin !== '*',
  });
  return handler(c, next);
});

app.use('*', async (c, next) => {
  await next();
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('X-Frame-Options', 'DENY');
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
});

app.get('/api/health', async (c) => {
  const sql = getSql(c.env);
  const rows = await sql`SELECT COUNT(*)::int AS tenders_count FROM tenders`;
  return c.json({ ok: true, service: 'marchia-api', tenders_count: rows[0]?.tenders_count ?? 0 });
});

app.route('/api/telegram', telegramRouter);
app.route('/api/chat', chatRouter);
app.route('/api', tendersRouter);
app.route('/api', userRouter);

app.notFound((c) => c.json({ error: 'Not found' }, 404));

app.onError((err, c) => {
  console.error(JSON.stringify({ level: 'error', message: err.message, path: c.req.path }));
  return c.json({ error: 'Internal server error' }, 500);
});

export default app;
