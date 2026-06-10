"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebhookDebugger = void 0;
const http_1 = require("http");
const ExpressServer_1 = require("./server/ExpressServer");
const WebSocketServer_1 = require("./server/WebSocketServer");
const Dashboard_1 = require("./ui/Dashboard");
const SignatureVerifier_1 = require("./services/SignatureVerifier");
const EventLogger_1 = require("./services/EventLogger");
const PayloadDiffer_1 = require("./services/PayloadDiffer");
const CurlGenerator_1 = require("./services/CurlGenerator");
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
class WebhookDebugger {
    constructor(options = {}) {
        this.expressServer = null;
        this.wsServer = null;
        this.httpServer = null;
        this.running = false;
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
        this.logger = new EventLogger_1.EventLogger(this.options.verbose);
        this.differ = new PayloadDiffer_1.PayloadDiffer();
        this.curlGenerator = new CurlGenerator_1.CurlGenerator();
    }
    /**
     * Start the debugger — launches both the Express server and WebSocket server.
     */
    async start() {
        if (this.running) {
            throw new Error('WebhookDebugger is already running. Call stop() first.');
        }
        // Build dashboard HTML
        const dashboard = new Dashboard_1.Dashboard(this.options.wsPort, this.options.webhookPath);
        const dashboardHtml = this.options.enableUI ? dashboard.render() : '';
        // Create Express server
        this.expressServer = new ExpressServer_1.ExpressServer(this.options, this.logger, dashboardHtml);
        // Wire event callbacks
        this.expressServer.onEvent = (event) => {
            this.wsServer?.broadcastEvent(event);
        };
        this.expressServer.onClear = () => {
            this.wsServer?.broadcastClear();
        };
        // Create HTTP server
        this.httpServer = (0, http_1.createServer)(this.expressServer.app);
        // Start WebSocket server on its own port
        this.wsServer = new WebSocketServer_1.WebSocketServer(this.options.wsPort);
        await this.wsServer.start();
        // Start HTTP server
        await new Promise((resolve, reject) => {
            this.httpServer.listen(this.options.port, () => {
                resolve();
            });
            this.httpServer.on('error', reject);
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
    async stop() {
        if (!this.running)
            return;
        await this.wsServer?.stop();
        await new Promise((resolve, reject) => {
            if (this.httpServer) {
                this.httpServer.close((err) => {
                    if (err)
                        reject(err);
                    else
                        resolve();
                });
            }
            else {
                resolve();
            }
        });
        this.running = false;
        this.logger.info('Webhook Debugger stopped.');
    }
    /**
     * Get the list of stored webhook events.
     */
    getHistory() {
        return this.expressServer?.getEvents() ?? [];
    }
    /**
     * Replay a stored webhook event by re-sending it to the webhook endpoint.
     *
     * @param eventId - The ID of the event to replay.
     * @param url     - Optional URL override (defaults to localhost).
     */
    async replay(eventId, url) {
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
        }
        catch (err) {
            return {
                success: false,
                message: `Replay error: ${err instanceof Error ? err.message : String(err)}`,
            };
        }
    }
    /**
     * Clear all stored events from history.
     */
    clearHistory() {
        const count = this.expressServer?.clearEvents() ?? 0;
        this.logger.cleared(count);
        this.wsServer?.broadcastClear();
        return count;
    }
    /**
     * Verify the signature of a raw body against a given signature.
     */
    verifySignature(rawBody, signature) {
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
        const verifier = new SignatureVerifier_1.SignatureVerifier(this.options.secret, this.options.signatureHeader);
        return verifier.verify(rawBody, signature);
    }
    /**
     * Compare two webhook payloads and return their differences.
     */
    diff(oldPayload, newPayload) {
        return this.differ.diff(oldPayload, newPayload);
    }
    /**
     * Generate a curl command for a stored event.
     */
    generateCurl(eventId, url) {
        const event = this.getHistory().find((e) => e.id === eventId);
        if (!event)
            return null;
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
    middleware() {
        // Ensure ExpressServer is created even if start() hasn't been called
        if (!this.expressServer) {
            const dashboard = new Dashboard_1.Dashboard(this.options.wsPort, this.options.webhookPath);
            this.expressServer = new ExpressServer_1.ExpressServer(this.options, this.logger, dashboard.render());
            this.expressServer.onEvent = (event) => {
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
    get isRunning() {
        return this.running;
    }
    // ── Private helpers ──────────────────────────────────────────────────
    buildReplayHeaders(event) {
        const headers = {
            'Content-Type': 'application/json',
        };
        if (event.signature) {
            headers[this.options.signatureHeader] = event.signature;
        }
        return headers;
    }
    async startNgrok() {
        try {
            // Dynamic require — ngrok is an optional peer dependency
            // eslint-disable-next-line @typescript-eslint/no-var-requires
            const ngrok = require('ngrok');
            const url = await ngrok.connect({ addr: this.options.port });
            this.logger.success(`ngrok tunnel active: ${url}${this.options.webhookPath}`);
        }
        catch {
            this.logger.error('ngrok is not installed. Install it with: npm install -g ngrok');
        }
    }
}
exports.WebhookDebugger = WebhookDebugger;
//# sourceMappingURL=WebhookDebugger.js.map