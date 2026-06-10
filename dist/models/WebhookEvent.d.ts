import type { HttpHeaders, EasyPaymentWebhookPayload } from '../types';
/**
 * Represents a single webhook event received by the debugger.
 *
 * Stores all relevant data including raw body, parsed body,
 * headers, signature verification status, and metadata.
 */
export declare class WebhookEvent {
    /** Unique identifier for this event */
    readonly id: string;
    /** ISO 8601 timestamp when the event was received */
    readonly timestamp: string;
    /** HTTP headers from the incoming request */
    readonly headers: HttpHeaders;
    /** Parsed webhook payload */
    readonly body: EasyPaymentWebhookPayload | Record<string, unknown>;
    /** The signature extracted from the request headers */
    readonly signature: string | null;
    /** Whether the signature was verified successfully */
    verified: boolean;
    /** Raw body as a string */
    readonly raw: string;
    /** HTTP method of the request */
    readonly method: string;
    /** URL path of the request */
    readonly path: string;
    /** IP address of the sender */
    readonly sourceIp: string;
    /** Processing time in milliseconds */
    processingTime: number;
    constructor(params: {
        headers: HttpHeaders;
        body: EasyPaymentWebhookPayload | Record<string, unknown>;
        raw: string;
        signature?: string | null;
        verified?: boolean;
        method?: string;
        path?: string;
        sourceIp?: string;
    });
    /**
     * Get the event type from the webhook payload.
     */
    get eventType(): string;
    /**
     * Get the transaction ID from the webhook payload.
     */
    get trxId(): string;
    /**
     * Serialize the event to a plain object (safe for JSON / WebSocket transport).
     */
    toJSON(): Record<string, unknown>;
    /**
     * Create a WebhookEvent from a JSON representation.
     */
    static fromJSON(json: Record<string, unknown>): WebhookEvent;
}
//# sourceMappingURL=WebhookEvent.d.ts.map