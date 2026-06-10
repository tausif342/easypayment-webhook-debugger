"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebhookEvent = void 0;
const crypto_1 = require("crypto");
/**
 * Represents a single webhook event received by the debugger.
 *
 * Stores all relevant data including raw body, parsed body,
 * headers, signature verification status, and metadata.
 */
class WebhookEvent {
    constructor(params) {
        this.id = (0, crypto_1.randomUUID)();
        this.timestamp = new Date().toISOString();
        this.headers = params.headers;
        this.body = params.body;
        this.raw = params.raw;
        this.signature = params.signature ?? null;
        this.verified = params.verified ?? false;
        this.method = params.method ?? 'POST';
        this.path = params.path ?? '/webhook';
        this.sourceIp = params.sourceIp ?? 'unknown';
        this.processingTime = 0;
    }
    /**
     * Get the event type from the webhook payload.
     */
    get eventType() {
        if (this.body && typeof this.body === 'object' && 'event' in this.body) {
            return String(this.body.event);
        }
        return 'unknown';
    }
    /**
     * Get the transaction ID from the webhook payload.
     */
    get trxId() {
        if (this.body &&
            typeof this.body === 'object' &&
            'data' in this.body &&
            typeof this.body.data === 'object') {
            return this.body.data.trxId ?? 'unknown';
        }
        return 'unknown';
    }
    /**
     * Serialize the event to a plain object (safe for JSON / WebSocket transport).
     */
    toJSON() {
        return {
            id: this.id,
            timestamp: this.timestamp,
            method: this.method,
            path: this.path,
            sourceIp: this.sourceIp,
            headers: this.headers,
            body: this.body,
            signature: this.signature,
            verified: this.verified,
            eventType: this.eventType,
            trxId: this.trxId,
            processingTime: this.processingTime,
        };
    }
    /**
     * Create a WebhookEvent from a JSON representation.
     */
    static fromJSON(json) {
        const event = new WebhookEvent({
            headers: json.headers ?? {},
            body: json.body ?? {},
            raw: json.raw ?? JSON.stringify(json.body),
            signature: json.signature ?? null,
            verified: json.verified ?? false,
            method: json.method ?? 'POST',
            path: json.path ?? '/webhook',
            sourceIp: json.sourceIp ?? 'unknown',
        });
        return event;
    }
}
exports.WebhookEvent = WebhookEvent;
//# sourceMappingURL=WebhookEvent.js.map