/**
 * Express Middleware Example — @easypayment/webhook-debugger
 *
 * This example shows how to use the webhook debugger as middleware
 * in an existing Express application, instead of running a standalone server.
 *
 * Run: npx ts-node examples/express-middleware.ts
 */

import express from 'express';
import { WebhookDebugger } from '../src/index';

const app = express();
const PORT = 3000;

// ── Create the debugger instance ──────────────────────────────────────
const webhookDebugger = new WebhookDebugger({
  secret: 'whsec_your_webhook_secret_here',
  verbose: true,
  // Note: port is not needed when using middleware mode
});

// ── Parse raw body for signature verification ─────────────────────────
app.use(
  express.json({
    verify: (_req, _res, buf) => {
      // Store raw body for HMAC signature verification
      (_req as any).rawBody = buf.toString('utf8');
    },
  })
);

// ── Mount the debugger middleware on your webhook route ───────────────
// The middleware will intercept POST requests, verify signatures,
// log events, and broadcast them via WebSocket.
app.use('/webhook', webhookDebugger.middleware());

// ── Your other routes work as normal ──────────────────────────────────
app.get('/', (_req, res) => {
  res.json({ message: 'My API is running' });
});

app.get('/api/pay/create', (_req, res) => {
  res.json({ message: 'Create payment endpoint' });
});

// ── Access debugger history programmatically ──────────────────────────
app.get('/debug/events', (_req, res) => {
  res.json(webhookDebugger.getHistory());
});

app.delete('/debug/events', (_req, res) => {
  const count = webhookDebugger.clearHistory();
  res.json({ cleared: count });
});

// ── Start the server ──────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Webhook endpoint: http://localhost:${PORT}/webhook`);
  console.log(`Event history:    http://localhost:${PORT}/debug/events`);
});
