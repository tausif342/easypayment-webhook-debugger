import { createServer } from 'http';
import type { Request, Response, NextFunction } from 'express';
import { ExpressServer } from './server/ExpressServer';
import { WebSocketServer } from './server/WebSocketServer';
import { Dashboard } from './ui/Dashboard';
import { SignatureVerifier } from './services/SignatureVerifier';
import { EventLogger } from './services/EventLogger';
import { PayloadDiffer } from './services/PayloadDiffer';
import { CurlGenerator } from './services/CurlGenerator';
import { WebhookEvent } from './models/WebhookEvent';
import type {
  WebhookDebuggerOptions,
  SignatureVerificationResult,
  PayloadDiff,
} from './types';

/**
 * Main WebhookDebugger class.
 *
 * Orchestrates the Express server, WebSocket server, dashboard UI,
 * and all services (signature verification, event logging, diffing, curl generation).
 *
 * @example
 * ```ts
 * const debugger_ = new WebhookDebugger({ port: 3100, secret: 'whsec_…' });
 * await debugger_.start();
 * ```
 */
export class WebhookDebugger {
  private readonly options: Required<
    Pick<
      WebhookDebuggerOptions,
      | 'port'
      | 'signatureHeader'
      | 'maxHistory'
      | 'enableUI'
      | 'ngrok'
      | 'wsPort'
      | 'webhookPath'
      | 'verbose'
    >
  > & { secret: string };

  private readonly logger: EventLogger;
  private expressServer: ExpressServer | null = null;
  private wsServer: WebSocketServer | null = null;
  private httpServer: ReturnType<typeof createServer> | null = null;
  private readonly differ: PayloadDiffer;
  private readonly curlGenerator: CurlGenerator;
  private running = false;

  constructor(options: WebhookDebuggerOptions = {}) {
    const port = options.port ?? 3100;

    this.options = {
      port,
      secret: options.secret ?? '',
      signatureHeader: options.signatureHeader ?? 'x-easypayment-signature',
      maxHistory: options.maxHistory ?? 1000,
      enableUI: options.enableUI ?? true,
      ngrok: options.ngrok ?? false,
      wsPort: options.wsPort ?? port + 1,
      webhookPath: options.webhookPath ?? '/webhook',
      verbose: options.verbose ?? false,
    };

    this.logger = new EventLogger(this.options.verbose);
    this.differ = new PayloadDiffer();
    this.curlGenerator = new CurlGenerator();
  }

  /**
   * Start the debugger — launches both the Express server and WebSocket server.
   */
  async start(): Promise<void> {
    if (this.running) {
      throw new Error('WebhookDebugger is already running. Call stop() first.');
    }

    // Build dashboard HTML
    const dashboard = new Dashboard(this.options.wsPort, this.options.webhookPath);
    const dashboardHtml = this.options.enableUI ? dashboard.render() : '';

    // Create Express server
    this.expressServer = new ExpressServer(this.options, this.logger, dashboardHtml);

    // Wire event callbacks
    this.expressServer.onEvent = (event: WebhookEvent) => {
      this.wsServer?.broadcastEvent(event);
    };

    this.expressServer.onClear = () => {
      this.wsServer?.broadcastClear();
    };

    // Create HTTP server
    this.httpServer = createServer(this.expressServer.app);

    // Start WebSocket server on its own port
    this.wsServer = new WebSocketServer(this.options.wsPort);
    await this.wsServer.start();

    // Start HTTP server
    await new Promise<void>((resolve, reject) => {
      this.httpServer!.listen(this.options.port, () => {
        resolve();
      });
      this.httpServer!.on('error', reject);
    });

    this.running = true;

    // Print banner
    this.logger.banner({
      port: this.options.port,
      wsPort: this.options.wsPort,
      webhookPath: this.options.webhookPath,
      uiEnabled: this.options.enableUI,
      secretConfigured: !!this.options.secret,
    });

    // Optionally start ngrok
    if (this.options.ngrok) {
      await this.startNgrok();
    }
  }

  /**
   * Stop the debugger and close all servers.
   */
  async stop(): Promise<void> {
    if (!this.running) return;

    await this.wsServer?.stop();

    await new Promise<void>((resolve, reject) => {
      if (this.httpServer) {
        this.httpServer.close((err) => {
          if (err) reject(err);
          else resolve();
        });
      } else {
        resolve();
      }
    });

    this.running = false;
    this.logger.info('Webhook Debugger stopped.');
  }

  /**
   * Get the list of stored webhook events.
   */
  getHistory(): WebhookEvent[] {
    return this.expressServer?.getEvents() ?? [];
  }

  /**
   * Replay a stored webhook event by re-sending it to the webhook endpoint.
   *
   * @param eventId - The ID of the event to replay.
   * @param url     - Optional URL override (defaults to localhost).
   */
  async replay(eventId: string, url?: string): Promise<{ success: boolean; message: string }> {
    const events = this.getHistory();
    const event = events.find((e) => e.id === eventId);

    if (!event) {
      return { success: false, message: `Event ${eventId} not found.` };
    }

    const targetUrl = url ?? `http://localhost:${this.options.port}${this.options.webhookPath}`;

    try {
      const response = await fetch(targetUrl, {
        method: event.method,
        headers: this.buildReplayHeaders(event),
        body: event.raw,
      });

      if (response.ok) {
        this.logger.replay(event);
        return { success: true, message: `Replayed event ${event.eventType} (${event.trxId})` };
      }

      return {
        success: false,
        message: `Replay failed with status ${response.status}: ${response.statusText}`,
      };
    } catch (err) {
      return {
        success: false,
        message: `Replay error: ${err instanceof Error ? err.message : String(err)}`,
      };
    }
  }

  /**
   * Clear all stored events from history.
   */
  clearHistory(): number {
    const count = this.expressServer?.clearEvents() ?? 0;
    this.logger.cleared(count);
    this.wsServer?.broadcastClear();
    return count;
  }

  /**
   * Verify the signature of a raw body against a given signature.
   */
  verifySignature(rawBody: string, signature: string | null): SignatureVerificationResult {
    if (!this.options.secret) {
      return {
        valid: false,
        algorithm: 'hmac-sha256',
        expectedSignature: '',
        receivedSignature: signature ?? '',
        error: 'NO_SECRET',
        details: 'No webhook secret has been configured. Pass a secret via the constructor options or --secret flag.',
      };
    }

    const verifier = new SignatureVerifier(this.options.secret, this.options.signatureHeader);
    return verifier.verify(rawBody, signature);
  }

  /**
   * Compare two webhook payloads and return their differences.
   */
  diff(
    oldPayload: Record<string, unknown>,
    newPayload: Record<string, unknown>,
  ): PayloadDiff[] {
    return this.differ.diff(oldPayload, newPayload);
  }

  /**
   * Generate a curl command for a stored event.
   */
  generateCurl(eventId: string, url?: string): string | null {
    const event = this.getHistory().find((e) => e.id === eventId);
    if (!event) return null;
    return this.curlGenerator.generate(event, { url });
  }

  /**
   * Return Express middleware that can be mounted in an existing Express application.
   *
   * @example
   * ```ts
   * const debugger_ = new WebhookDebugger({ secret: 'whsec_…' });
   * app.use('/webhook', debugger_.middleware());
   * ```
   */
  middleware(): (req: Request, res: Response, next: NextFunction) => void {
    // Ensure ExpressServer is created even if start() hasn't been called
    if (!this.expressServer) {
      const dashboard = new Dashboard(this.options.wsPort, this.options.webhookPath);
      this.expressServer = new ExpressServer(this.options, this.logger, dashboard.render());

      this.expressServer.onEvent = (event: WebhookEvent) => {
        this.wsServer?.broadcastEvent(event);
      };

      this.expressServer.onClear = () => {
        this.wsServer?.broadcastClear();
      };
    }

    return this.expressServer.middleware();
  }

  /**
   * Whether the debugger is currently running.
   */
  get isRunning(): boolean {
    return this.running;
  }

  // ── Private helpers ──────────────────────────────────────────────────

  private buildReplayHeaders(event: WebhookEvent): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (event.signature) {
      headers[this.options.signatureHeader] = event.signature;
    }

    return headers;
  }

  private async startNgrok(): Promise<void> {
    try {
      // Dynamic require — ngrok is an optional peer dependency
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const ngrok = require('ngrok');
      const url = await ngrok.connect({ addr: this.options.port });
      this.logger.success(`ngrok tunnel active: ${url}${this.options.webhookPath}`);
    } catch {
      this.logger.error(
        'ngrok is not installed. Install it with: npm install -g ngrok',
      );
    }
  }
}
