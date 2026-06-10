/**
 * Easy Payment Webhook Debugger — TypeScript Interfaces
 */
/** Webhook event types from the Easy Payment Gateway */
export type WebhookEventType = 'payment.created' | 'payment.completed' | 'payment.failed' | 'payment.refunded' | 'payment.cancelled' | 'payment.pending' | 'payment.expired';
/** Payment status values */
export type PaymentStatus = 'pending' | 'completed' | 'failed' | 'refunded' | 'cancelled' | 'expired';
/** Payment method types */
export type PaymentMethod = 'credit_card' | 'debit_card' | 'bank_transfer' | 'e_wallet' | 'crypto' | 'cash';
/** Easy Payment webhook payload structure */
export interface EasyPaymentWebhookPayload {
    event: WebhookEventType;
    data: {
        trxId: string;
        amount: number;
        method: PaymentMethod;
        status: PaymentStatus;
        customerName: string;
        customerEmail: string;
    };
    timestamp: string;
    signature: string;
}
/** HTTP headers as a simple key-value map */
export interface HttpHeaders {
    [key: string]: string | string[] | undefined;
}
/** Verification result from signature verification */
export interface SignatureVerificationResult {
    valid: boolean;
    algorithm: string;
    expectedSignature: string;
    receivedSignature: string;
    error?: string;
    details?: string;
}
/** Payload difference entry */
export interface PayloadDiff {
    path: string;
    oldValue: unknown;
    newValue: unknown;
    type: 'added' | 'removed' | 'changed';
}
/** Options for the WebhookDebugger */
export interface WebhookDebuggerOptions {
    /** Port for the Express server (default: 3100) */
    port?: number;
    /** HMAC-SHA256 secret key for signature verification */
    secret?: string;
    /** Header name containing the signature (default: 'x-easypayment-signature') */
    signatureHeader?: string;
    /** Maximum number of events stored in memory (default: 1000) */
    maxHistory?: number;
    /** Enable the web dashboard UI (default: true) */
    enableUI?: boolean;
    /** Enable ngrok tunnel (default: false) */
    ngrok?: boolean;
    /** WebSocket port for real-time streaming (default: port + 1) */
    wsPort?: number;
    /** Custom path for webhook endpoint (default: '/webhook') */
    webhookPath?: string;
    /** Verbose logging (default: false) */
    verbose?: boolean;
}
/** Event broadcast via WebSocket to the dashboard */
export interface DashboardEvent {
    type: 'webhook.received' | 'webhook.verified' | 'webhook.failed' | 'history.cleared';
    payload: Record<string, unknown>;
    timestamp: string;
}
/** Curl generation options */
export interface CurlOptions {
    /** Include headers in the curl command (default: true) */
    includeHeaders?: boolean;
    /** Custom URL to send the request to (default: original URL) */
    url?: string;
    /** HTTP method (default: original method) */
    method?: string;
}
//# sourceMappingURL=types.d.ts.map