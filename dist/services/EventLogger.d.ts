import type { WebhookEvent } from '../models/WebhookEvent';
/**
 * Service for logging webhook events to the console with color-coded output.
 *
 * Color scheme:
 *   - Green  → verified (signature valid)
 *   - Red    → invalid signature
 *   - Yellow → warning / missing signature
 *   - Cyan   → informational
 *   - Gray   → detail lines
 */
export declare class EventLogger {
    private readonly verbose;
    constructor(verbose?: boolean);
    /** Log a successfully verified webhook event. */
    verified(event: WebhookEvent): void;
    /** Log a webhook event with an invalid signature. */
    invalid(event: WebhookEvent, reason?: string): void;
    /** Log a webhook event with a missing or unverifiable signature. */
    warning(event: WebhookEvent, reason: string): void;
    /** Log a generic info message. */
    info(message: string): void;
    /** Log a success message. */
    success(message: string): void;
    /** Log an error message. */
    error(message: string): void;
    /** Log the server start banner. */
    banner(options: {
        port: number;
        wsPort: number;
        webhookPath: string;
        uiEnabled: boolean;
        secretConfigured: boolean;
    }): void;
    /** Log a replayed event. */
    replay(event: WebhookEvent): void;
    /** Log history clear. */
    cleared(count: number): void;
    private logDetails;
}
//# sourceMappingURL=EventLogger.d.ts.map