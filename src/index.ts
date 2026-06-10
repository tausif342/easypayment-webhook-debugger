/**
 * @easypayment/webhook-debugger
 *
 * A powerful webhook debugger for the Easy Payment Gateway.
 * Real-time dashboard, signature verification, event replay, and more.
 *
 * @example
 * ```ts
 * import { WebhookDebugger } from '@easypayment/webhook-debugger';
 *
 * const debugger_ = new WebhookDebugger({
 *   port: 3100,
 *   secret: 'whsec_your_secret_key',
 * });
 *
 * await debugger_.start();
 * ```
 */

// Main class
export { WebhookDebugger } from './WebhookDebugger';

// Models
export { WebhookEvent } from './models/WebhookEvent';

// Services
export { SignatureVerifier } from './services/SignatureVerifier';
export { EventLogger } from './services/EventLogger';
export { PayloadDiffer } from './services/PayloadDiffer';
export { CurlGenerator } from './services/CurlGenerator';

// Servers
export { ExpressServer } from './server/ExpressServer';
export { WebSocketServer } from './server/WebSocketServer';

// UI
export { Dashboard } from './ui/Dashboard';

// Types
export type {
  WebhookEventType,
  PaymentStatus,
  PaymentMethod,
  EasyPaymentWebhookPayload,
  HttpHeaders,
  SignatureVerificationResult,
  PayloadDiff,
  WebhookDebuggerOptions,
  DashboardEvent,
  CurlOptions,
} from './types';
