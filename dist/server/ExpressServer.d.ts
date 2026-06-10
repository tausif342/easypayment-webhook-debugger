import express, { type Request, type Response, type NextFunction } from 'express';
import { WebhookEvent } from '../models/WebhookEvent';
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
export declare class ExpressServer {
    readonly app: express.Application;
    private readonly logger;
    private readonly verifier;
    private readonly webhookPath;
    private readonly maxHistory;
    /** In-memory event store (newest first) */
    private events;
    /** Callback invoked whenever a new event is received. */
    onEvent: ((event: WebhookEvent) => void) | null;
    /** Callback invoked when history is cleared. */
    onClear: (() => void) | null;
    constructor(options: WebhookDebuggerOptions, logger: EventLogger, dashboardHtml: string);
    /** Return a copy of the stored events. */
    getEvents(): WebhookEvent[];
    /** Clear all stored events. */
    clearEvents(): number;
    /** Return the Express middleware that can be mounted in an external app. */
    middleware(): (req: Request, res: Response, next: NextFunction) => void;
    private setupRoutes;
    private handleWebhook;
}
//# sourceMappingURL=ExpressServer.d.ts.map