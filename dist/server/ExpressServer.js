"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ExpressServer = void 0;
const express_1 = __importDefault(require("express"));
const WebhookEvent_1 = require("../models/WebhookEvent");
const SignatureVerifier_1 = require("../services/SignatureVerifier");
/**
 * Express server that receives webhook POST requests and logs them.
 *
 * Provides:
 *  - POST `/webhook` (or custom path) — receives and records webhook events
 *  - GET  `/`                        — serves the dashboard UI
 *  - GET  `/api/events`              — returns stored events as JSON
 *  - DELETE `/api/events`            — clears stored events
 */
class ExpressServer {
    constructor(options, logger, dashboardHtml) {
        /** In-memory event store (newest first) */
        this.events = [];
        /** Callback invoked whenever a new event is received. */
        this.onEvent = null;
        /** Callback invoked when history is cleared. */
        this.onClear = null;
        this.app = (0, express_1.default)();
        this.logger = logger;
        this.webhookPath = options.webhookPath ?? '/webhook';
        this.maxHistory = options.maxHistory ?? 1000;
        // Create signature verifier only if a secret is configured
        this.verifier = options.secret
            ? new SignatureVerifier_1.SignatureVerifier(options.secret, options.signatureHeader)
            : null;
        // ── Middleware ──
        this.app.use(express_1.default.json({ verify: (_req, _res, buf) => {
                // Store raw body on the request for signature verification
                _req.rawBody = buf.toString('utf8');
            } }));
        this.app.use(express_1.default.text({ type: 'text/plain' }));
        // ── Routes ──
        this.setupRoutes(dashboardHtml, options);
    }
    // ─────────────────────────────────────────────────────────────────────
    // Public API
    // ─────────────────────────────────────────────────────────────────────
    /** Return a copy of the stored events. */
    getEvents() {
        return [...this.events];
    }
    /** Clear all stored events. */
    clearEvents() {
        const count = this.events.length;
        this.events = [];
        this.onClear?.();
        return count;
    }
    /** Return the Express middleware that can be mounted in an external app. */
    middleware() {
        return (req, res, next) => {
            if (req.method !== 'POST') {
                return next();
            }
            this.handleWebhook(req, res, next);
        };
    }
    // ─────────────────────────────────────────────────────────────────────
    // Private helpers
    // ─────────────────────────────────────────────────────────────────────
    setupRoutes(dashboardHtml, options) {
        // Dashboard UI
        if (options.enableUI !== false) {
            this.app.get('/', (_req, res) => {
                res.type('html').send(dashboardHtml);
            });
        }
        // Webhook receiver
        this.app.post(this.webhookPath, (req, res, next) => {
            this.handleWebhook(req, res, next);
        });
        // API: list events
        this.app.get('/api/events', (_req, res) => {
            res.json(this.events.map((e) => e.toJSON()));
        });
        // API: clear events
        this.app.delete('/api/events', (_req, res) => {
            const count = this.clearEvents();
            this.logger.cleared(count);
            res.json({ cleared: count });
        });
        // Health check
        this.app.get('/health', (_req, res) => {
            res.json({ status: 'ok', events: this.events.length });
        });
    }
    handleWebhook(req, res, _next) {
        const startTime = Date.now();
        const rawBody = req.rawBody ?? JSON.stringify(req.body);
        // Build the event
        const event = new WebhookEvent_1.WebhookEvent({
            headers: req.headers,
            body: req.body,
            raw: rawBody,
            method: req.method,
            path: req.path,
            sourceIp: req.ip ?? req.socket.remoteAddress ?? 'unknown',
        });
        // Verify signature
        if (this.verifier) {
            const signature = this.verifier.extractSignature(req.headers);
            const result = this.verifier.verify(rawBody, signature);
            event.verified = result.valid;
            if (result.valid) {
                this.logger.verified(event);
            }
            else if (result.error === 'MISSING_SIGNATURE') {
                this.logger.warning(event, 'Missing signature header');
            }
            else {
                this.logger.invalid(event, result.details);
            }
        }
        else {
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
exports.ExpressServer = ExpressServer;
//# sourceMappingURL=ExpressServer.js.map