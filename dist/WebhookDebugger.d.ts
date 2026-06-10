import type { Request, Response, NextFunction } from 'express';
import { WebhookEvent } from './models/WebhookEvent';
import type { WebhookDebuggerOptions, SignatureVerificationResult, PayloadDiff } from './types';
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
export declare class WebhookDebugger {
    private readonly options;
    private readonly logger;
    private expressServer;
    private wsServer;
    private httpServer;
    private readonly differ;
    private readonly curlGenerator;
    private running;
    constructor(options?: WebhookDebuggerOptions);
    /**
     * Start the debugger — launches both the Express server and WebSocket server.
     */
    start(): Promise<void>;
    /**
     * Stop the debugger and close all servers.
     */
    stop(): Promise<void>;
    /**
     * Get the list of stored webhook events.
     */
    getHistory(): WebhookEvent[];
    /**
     * Replay a stored webhook event by re-sending it to the webhook endpoint.
     *
     * @param eventId - The ID of the event to replay.
     * @param url     - Optional URL override (defaults to localhost).
     */
    replay(eventId: string, url?: string): Promise<{
        success: boolean;
        message: string;
    }>;
    /**
     * Clear all stored events from history.
     */
    clearHistory(): number;
    /**
     * Verify the signature of a raw body against a given signature.
     */
    verifySignature(rawBody: string, signature: string | null): SignatureVerificationResult;
    /**
     * Compare two webhook payloads and return their differences.
     */
    diff(oldPayload: Record<string, unknown>, newPayload: Record<string, unknown>): PayloadDiff[];
    /**
     * Generate a curl command for a stored event.
     */
    generateCurl(eventId: string, url?: string): string | null;
    /**
     * Return Express middleware that can be mounted in an existing Express application.
     *
     * @example
     * ```ts
     * const debugger_ = new WebhookDebugger({ secret: 'whsec_…' });
     * app.use('/webhook', debugger_.middleware());
     * ```
     */
    middleware(): (req: Request, res: Response, next: NextFunction) => void;
    /**
     * Whether the debugger is currently running.
     */
    get isRunning(): boolean;
    private buildReplayHeaders;
    private startNgrok;
}
//# sourceMappingURL=WebhookDebugger.d.ts.map