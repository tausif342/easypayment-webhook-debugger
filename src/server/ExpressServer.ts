import express, { type Request, type Response, type NextFunction } from 'express';
import { WebhookEvent } from '../models/WebhookEvent';
import { SignatureVerifier } from '../services/SignatureVerifier';
import { EventLogger } from '../services/EventLogger';
import type { WebhookDebuggerOptions } from '../types';

/**
 * Express server that receives webhook POST requests and logs them.
 *
 * Provides:
 *  - POST `/webhook` (or custom path) — receives and records webhook events
 *  - GET  `/`                        — serves the dashboard UI
 *  - GET  `/api/events`              — returns stored events as JSON
 *  - DELETE `/api/events`            — clears stored events
 */
export class ExpressServer {
  public readonly app: express.Application;
  private readonly logger: EventLogger;
  private readonly verifier: SignatureVerifier | null;
  private readonly webhookPath: string;
  private readonly maxHistory: number;

  /** In-memory event store (newest first) */
  private events: WebhookEvent[] = [];

  /** Callback invoked whenever a new event is received. */
  public onEvent: ((event: WebhookEvent) => void) | null = null;

  /** Callback invoked when history is cleared. */
  public onClear: (() => void) | null = null;

  constructor(
    options: WebhookDebuggerOptions,
    logger: EventLogger,
    dashboardHtml: string,
  ) {
    this.app = express();
    this.logger = logger;
    this.webhookPath = options.webhookPath ?? '/webhook';
    this.maxHistory = options.maxHistory ?? 1000;

    // Create signature verifier only if a secret is configured
    this.verifier = options.secret
      ? new SignatureVerifier(options.secret, options.signatureHeader)
      : null;

    // ── Middleware ──
    this.app.use(express.json({ verify: (_req: Request, _res: Response, buf: Buffer) => {
      // Store raw body on the request for signature verification
      (_req as Request & { rawBody?: string }).rawBody = buf.toString('utf8');
    }}));
    this.app.use(express.text({ type: 'text/plain' }));

    // ── Routes ──
    this.setupRoutes(dashboardHtml, options);
  }

  // ─────────────────────────────────────────────────────────────────────
  // Public API
  // ─────────────────────────────────────────────────────────────────────

  /** Return a copy of the stored events. */
  getEvents(): WebhookEvent[] {
    return [...this.events];
  }

  /** Clear all stored events. */
  clearEvents(): number {
    const count = this.events.length;
    this.events = [];
    this.onClear?.();
    return count;
  }

  /** Return the Express middleware that can be mounted in an external app. */
  middleware(): (req: Request, res: Response, next: NextFunction) => void {
    return (req: Request, res: Response, next: NextFunction) => {
      if (req.method !== 'POST') {
        return next();
      }
      this.handleWebhook(req, res, next);
    };
  }

  // ─────────────────────────────────────────────────────────────────────
  // Private helpers
  // ─────────────────────────────────────────────────────────────────────

  private setupRoutes(dashboardHtml: string, options: WebhookDebuggerOptions): void {
    // Dashboard UI
    if (options.enableUI !== false) {
      this.app.get('/', (_req: Request, res: Response) => {
        res.type('html').send(dashboardHtml);
      });
    }

    // Webhook receiver
    this.app.post(this.webhookPath, (req: Request, res: Response, next: NextFunction) => {
      this.handleWebhook(req, res, next);
    });

    // API: list events
    this.app.get('/api/events', (_req: Request, res: Response) => {
      res.json(this.events.map((e) => e.toJSON()));
    });

    // API: clear events
    this.app.delete('/api/events', (_req: Request, res: Response) => {
      const count = this.clearEvents();
      this.logger.cleared(count);
      res.json({ cleared: count });
    });

    // Health check
    this.app.get('/health', (_req: Request, res: Response) => {
      res.json({ status: 'ok', events: this.events.length });
    });
  }

  private handleWebhook(req: Request, res: Response, _next: NextFunction): void {
    const startTime = Date.now();
    const rawBody = (req as Request & { rawBody?: string }).rawBody ?? JSON.stringify(req.body);

    // Build the event
    const event = new WebhookEvent({
      headers: req.headers as Record<string, string | string[] | undefined>,
      body: req.body,
      raw: rawBody,
      method: req.method,
      path: req.path,
      sourceIp: req.ip ?? req.socket.remoteAddress ?? 'unknown',
    });

    // Verify signature
    if (this.verifier) {
      const signature = this.verifier.extractSignature(
        req.headers as Record<string, string | string[] | undefined>,
      );
      const result = this.verifier.verify(rawBody, signature);
      event.verified = result.valid;

      if (result.valid) {
        this.logger.verified(event);
      } else if (result.error === 'MISSING_SIGNATURE') {
        this.logger.warning(event, 'Missing signature header');
      } else {
        this.logger.invalid(event, result.details);
      }
    } else {
      this.logger.warning(event, 'No secret configured — signature verification skipped');
    }

    event.processingTime = Date.now() - startTime;

    // Store the event
    this.events.unshift(event);
    if (this.events.length > this.maxHistory) {
      this.events = this.events.slice(0, this.maxHistory);
    }

    // Notify listeners
    this.onEvent?.(event);

    // Respond 200 OK to the sender
    res.status(200).json({
      received: true,
      eventId: event.id,
      verified: event.verified,
    });
  }
}
