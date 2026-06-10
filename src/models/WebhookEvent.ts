import { randomUUID } from 'crypto';
import type { HttpHeaders, EasyPaymentWebhookPayload } from '../types';

/**
 * Represents a single webhook event received by the debugger.
 *
 * Stores all relevant data including raw body, parsed body,
 * headers, signature verification status, and metadata.
 */
export class WebhookEvent {
  /** Unique identifier for this event */
  public readonly id: string;

  /** ISO 8601 timestamp when the event was received */
  public readonly timestamp: string;

  /** HTTP headers from the incoming request */
  public readonly headers: HttpHeaders;

  /** Parsed webhook payload */
  public readonly body: EasyPaymentWebhookPayload | Record<string, unknown>;

  /** The signature extracted from the request headers */
  public readonly signature: string | null;

  /** Whether the signature was verified successfully */
  public verified: boolean;

  /** Raw body as a string */
  public readonly raw: string;

  /** HTTP method of the request */
  public readonly method: string;

  /** URL path of the request */
  public readonly path: string;

  /** IP address of the sender */
  public readonly sourceIp: string;

  /** Processing time in milliseconds */
  public processingTime: number;

  constructor(params: {
    headers: HttpHeaders;
    body: EasyPaymentWebhookPayload | Record<string, unknown>;
    raw: string;
    signature?: string | null;
    verified?: boolean;
    method?: string;
    path?: string;
    sourceIp?: string;
  }) {
    this.id = randomUUID();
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
  get eventType(): string {
    if (this.body && typeof this.body === 'object' && 'event' in this.body) {
      return String((this.body as EasyPaymentWebhookPayload).event);
    }
    return 'unknown';
  }

  /**
   * Get the transaction ID from the webhook payload.
   */
  get trxId(): string {
    if (
      this.body &&
      typeof this.body === 'object' &&
      'data' in this.body &&
      typeof (this.body as EasyPaymentWebhookPayload).data === 'object'
    ) {
      return (this.body as EasyPaymentWebhookPayload).data.trxId ?? 'unknown';
    }
    return 'unknown';
  }

  /**
   * Serialize the event to a plain object (safe for JSON / WebSocket transport).
   */
  toJSON(): Record<string, unknown> {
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
  static fromJSON(json: Record<string, unknown>): WebhookEvent {
    const event = new WebhookEvent({
      headers: (json.headers as HttpHeaders) ?? {},
      body: (json.body as Record<string, unknown>) ?? {},
      raw: (json.raw as string) ?? JSON.stringify(json.body),
      signature: (json.signature as string) ?? null,
      verified: (json.verified as boolean) ?? false,
      method: (json.method as string) ?? 'POST',
      path: (json.path as string) ?? '/webhook',
      sourceIp: (json.sourceIp as string) ?? 'unknown',
    });
    return event;
  }
}
