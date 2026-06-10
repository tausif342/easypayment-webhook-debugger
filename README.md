# @easypayment/webhook-debugger

> A powerful webhook debugger for the **Easy Payment Gateway** — real-time dashboard, signature verification, event replay, payload diffing, and more.

![Node.js](https://img.shields.io/badge/Node.js-%3E%3D16-green)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)
![License](https://img.shields.io/badge/License-MIT-yellow)

---

## ✨ Features

- **Real-time Dashboard** — Beautiful dark-themed UI with live WebSocket updates
- **Signature Verification** — HMAC-SHA256 verification with detailed error messages
- **Event Replay** — Re-send any stored webhook event to test your handler
- **Payload Diffing** — Compare two webhook payloads side-by-side
- **Curl Generation** — Copy curl commands from any event for terminal replay
- **Color-Coded Console** — Green (verified), red (invalid), yellow (warning)
- **In-Memory History** — Stores up to 1,000 events
- **CLI Tool** — Start from the command line with `--port`, `--secret`, `--ngrok`, `--no-ui`
- **Express Middleware** — Use alongside your existing Express app
- **ngrok Integration** — Get a public HTTPS URL for local testing

---

## 📦 Installation

```bash
# Install globally for CLI usage
npm install -g @easypayment/webhook-debugger

# Or install as a project dependency
npm install @easypayment/webhook-debugger

# Or use with npx (no install required)
npx @easypayment/webhook-debugger --secret whsec_abc123
```

---

## 🚀 CLI Usage

```bash
# Basic usage with signature verification
easypayment-webhook-debugger --secret whsec_abc123

# Custom port
easypayment-webhook-debugger --port 8080 --secret whsec_abc123

# With ngrok tunnel for a public URL
easypayment-webhook-debugger --secret whsec_abc123 --ngrok

# Headless mode (no dashboard UI)
easypayment-webhook-debugger --secret whsec_abc123 --no-ui

# Verbose mode — log full headers and body
easypayment-webhook-debugger --secret whsec_abc123 --verbose
```

### CLI Options

| Flag | Description | Default |
|------|-------------|---------|
| `--port <number>` | HTTP server port | `3100` |
| `--secret <string>` | HMAC-SHA256 webhook secret | — |
| `--ngrok` | Start ngrok tunnel for public URL | `false` |
| `--no-ui` | Disable the web dashboard | `false` |
| `--verbose` | Log full headers and body to console | `false` |
| `--help` | Show help message | — |
| `--version` | Show version number | — |

### Environment Variables

| Variable | Description |
|----------|-------------|
| `EASYPAYMENT_WEBHOOK_SECRET` | Webhook secret (alternative to `--secret`) |
| `EASYPAYMENT_WEBHOOK_PORT` | Server port (alternative to `--port`) |

---

## 🖥️ Dashboard Features

When you start the debugger, a web dashboard is available at `http://localhost:3100`.

### What you see

- **Sidebar** — Live list of received webhook events with event type, transaction ID, and verification status
- **Detail Panel** — Full event details: payload (syntax-highlighted JSON), headers, signature, timestamps
- **Search** — Filter events by any keyword
- **Real-time Updates** — WebSocket pushes new events to the dashboard instantly
- **Copy curl** — One click to copy a curl command for any event
- **Compare** — Diff the current event against the previous one

### Supported Event Types

| Event | Color |
|-------|-------|
| `payment.created` | Blue |
| `payment.completed` | Green |
| `payment.failed` | Red |
| `payment.refunded` | Purple |
| `payment.cancelled` | Orange |
| `payment.pending` | Yellow |
| `payment.expired` | Gray |

---

## 🔐 Signature Verification

The Easy Payment Gateway signs every webhook request with HMAC-SHA256. The signature is sent in the `x-easypayment-signature` header.

### How it works

1. The debugger computes `HMAC-SHA256(rawBody, secret)` for every incoming request
2. The computed signature is compared (timing-safe) against the header value
3. Results are shown in both the console and the dashboard

### Without a secret

If no `--secret` is provided, the debugger logs a warning for each event: *"No secret configured — signature verification skipped"*.

### Custom signature header

```ts
const debugger_ = new WebhookDebugger({
  secret: 'whsec_abc123',
  signatureHeader: 'x-custom-signature', // default: 'x-easypayment-signature'
});
```

### Programmatic verification

```ts
import { SignatureVerifier } from '@easypayment/webhook-debugger';

const verifier = new SignatureVerifier('whsec_abc123');
const result = verifier.verify(rawBody, signatureHeader);

console.log(result.valid);       // true | false
console.log(result.algorithm);   // 'hmac-sha256'
console.log(result.error);       // 'MISSING_SIGNATURE' | 'INVALID_SIGNATURE' | undefined
console.log(result.details);     // Human-readable explanation
```

---

## 🔄 Replaying Events

### From the Dashboard

Click the **📋 Copy curl** button on any event to get a ready-to-run curl command.

### Programmatically

```ts
const debugger_ = new WebhookDebugger({ secret: 'whsec_abc123' });
await debugger_.start();

// Later, replay an event by ID
const result = await debugger_.replay('event-uuid-here');
console.log(result.success, result.message);

// Replay to a custom URL
await debugger_.replay('event-uuid-here', 'https://api.example.com/webhook');
```

### Generate curl

```ts
const curl = debugger_.generateCurl('event-uuid-here');
console.log(curl); // Full curl command string
```

---

## 🌐 ngrok Setup

ngrok gives you a public HTTPS URL that tunnels to your local debugger — perfect for receiving webhooks from the Easy Payment sandbox.

### Step 1 — Install ngrok

```bash
npm install -g ngrok
ngrok config add-authtoken YOUR_AUTH_TOKEN
```

### Step 2 — Start with ngrok

```bash
easypayment-webhook-debugger --secret whsec_abc123 --ngrok
```

The debugger will print the ngrok URL:

```
✔ ngrok tunnel active: https://abc123.ngrok.io/webhook
```

### Step 3 — Configure Easy Payment

Use the ngrok URL as your webhook endpoint in the Easy Payment developer dashboard.

> **Tip:** The free ngrok plan generates a new URL each time. For a stable URL, upgrade to a paid plan or use ngrok's reserved domains.

---

## 🔌 Express Middleware

Use the debugger as middleware in an existing Express application:

```ts
import express from 'express';
import { WebhookDebugger } from '@easypayment/webhook-debugger';

const app = express();
const debugger_ = new WebhookDebugger({ secret: 'whsec_abc123' });

// Parse raw body (required for signature verification)
app.use(express.json({
  verify: (_req, _res, buf) => {
    (_req as any).rawBody = buf.toString('utf8');
  },
}));

// Mount on your webhook route
app.use('/webhook', debugger_.middleware());

// Your other routes work as normal
app.get('/api/pay/create', (req, res) => {
  // ...
});

app.listen(3000);
```

### Access history in your routes

```ts
app.get('/debug/events', (_req, res) => {
  res.json(debugger_.getHistory());
});

app.delete('/debug/events', (_req, res) => {
  res.json({ cleared: debugger_.clearHistory() });
});
```

---

## 📖 API Reference

### `WebhookDebugger`

Main class — orchestrates all services.

#### Constructor

```ts
new WebhookDebugger(options?: WebhookDebuggerOptions)
```

#### Methods

| Method | Returns | Description |
|--------|---------|-------------|
| `start()` | `Promise<void>` | Start the HTTP + WebSocket servers |
| `stop()` | `Promise<void>` | Stop all servers |
| `getHistory()` | `WebhookEvent[]` | Get all stored events |
| `replay(eventId, url?)` | `Promise<{success, message}>` | Replay an event |
| `clearHistory()` | `number` | Clear all events, returns count |
| `verifySignature(rawBody, signature)` | `SignatureVerificationResult` | Verify a signature |
| `diff(oldPayload, newPayload)` | `PayloadDiff[]` | Compare two payloads |
| `generateCurl(eventId, url?)` | `string \| null` | Generate a curl command |
| `middleware()` | Express middleware | Get middleware for existing apps |

#### Properties

| Property | Type | Description |
|----------|------|-------------|
| `isRunning` | `boolean` | Whether the debugger is currently running |

### `WebhookDebuggerOptions`

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `port` | `number` | `3100` | HTTP server port |
| `secret` | `string` | `''` | HMAC-SHA256 webhook secret |
| `signatureHeader` | `string` | `'x-easypayment-signature'` | Header containing the signature |
| `maxHistory` | `number` | `1000` | Max events stored in memory |
| `enableUI` | `boolean` | `true` | Enable the web dashboard |
| `ngrok` | `boolean` | `false` | Start an ngrok tunnel |
| `wsPort` | `number` | `port + 1` | WebSocket server port |
| `webhookPath` | `string` | `'/webhook'` | Webhook endpoint path |
| `verbose` | `boolean` | `false` | Verbose console logging |

### `SignatureVerifier`

| Method | Returns | Description |
|--------|---------|-------------|
| `verify(rawBody, signature)` | `SignatureVerificationResult` | Full verification result |
| `isValid(rawBody, signature)` | `boolean` | Quick boolean check |
| `computeSignature(rawBody)` | `string` | Compute HMAC-SHA256 digest |
| `extractSignature(headers)` | `string \| null` | Extract signature from headers |

### `PayloadDiffer`

| Method | Returns | Description |
|--------|---------|-------------|
| `diff(oldPayload, newPayload)` | `PayloadDiff[]` | Compute differences |
| `format(diffs)` | `string` | Format diffs as readable string |

### `CurlGenerator`

| Method | Returns | Description |
|--------|---------|-------------|
| `generate(event, options?)` | `string` | Generate a curl command |
| `generateReplay(event, baseUrl?)` | `string` | Generate a replay curl for Easy Payment API |

### `WebhookEvent`

| Property | Type | Description |
|----------|------|-------------|
| `id` | `string` | Unique event ID |
| `timestamp` | `string` | ISO 8601 received time |
| `headers` | `HttpHeaders` | Request headers |
| `body` | `object` | Parsed webhook payload |
| `raw` | `string` | Raw request body |
| `signature` | `string \| null` | Extracted signature |
| `verified` | `boolean` | Signature verification result |
| `method` | `string` | HTTP method |
| `path` | `string` | Request path |
| `sourceIp` | `string` | Sender IP address |
| `eventType` | `string` | Webhook event type |
| `trxId` | `string` | Transaction ID |
| `processingTime` | `number` | Processing time in ms |

### Easy Payment Webhook Payload

```json
{
  "event": "payment.completed",
  "data": {
    "trxId": "txn_abc123",
    "amount": 99.99,
    "method": "credit_card",
    "status": "completed",
    "customerName": "Jane Doe",
    "customerEmail": "jane@example.com"
  },
  "timestamp": "2024-01-15T10:30:00Z",
  "signature": "a1b2c3d4…"
}
```

### Easy Payment API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/pay/create` | POST | Create a payment |
| `/api/pay/verify/{trxId}` | GET | Verify a payment status |

---

## 🏗️ Architecture

```
┌──────────────────────────────────────────────┐
│                Easy Payment Gateway           │
│         (sends webhook POST requests)         │
└──────────────┬───────────────────────────────┘
               │ POST /webhook
               ▼
┌──────────────────────────────────────────────┐
│            Express Server (:3100)             │
│  ┌──────────┐  ┌──────────┐  ┌───────────┐  │
│  │ Dashboard│  │  /webhook│  │  /api/     │  │
│  │    /     │  │  receiver│  │  events    │  │
│  └──────────┘  └────┬─────┘  └───────────┘  │
│                     │                         │
│  ┌──────────────────▼──────────────────────┐ │
│  │         SignatureVerifier               │ │
│  └──────────────────┬──────────────────────┘ │
│                     │                         │
│  ┌──────────────────▼──────────────────────┐ │
│  │           EventLogger                   │ │
│  └──────────────────┬──────────────────────┘ │
└─────────────────────┼────────────────────────┘
                      │
                      ▼
┌──────────────────────────────────────────────┐
│          WebSocket Server (:3101)             │
│    (broadcasts events to dashboard clients)   │
└──────────────────────────────────────────────┘
```

---

## 📄 License

MIT © Easy Payment
