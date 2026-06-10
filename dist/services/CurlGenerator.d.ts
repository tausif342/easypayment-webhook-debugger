import type { WebhookEvent } from '../models/WebhookEvent';
import type { CurlOptions } from '../types';
/**
 * Service for generating curl commands from received webhook events.
 *
 * This allows developers to quickly replay a webhook event from their
 * terminal or share the command with teammates.
 */
export declare class CurlGenerator {
    /**
     * Generate a curl command string from a webhook event.
     *
     * @param event   - The webhook event to convert.
     * @param options - Optional overrides for URL, method, etc.
     * @returns A curl command string that can be copy-pasted into a terminal.
     */
    generate(event: WebhookEvent, options?: CurlOptions): string;
    /**
     * Generate a curl command specifically for replaying against the Easy Payment API.
     */
    generateReplay(event: WebhookEvent, baseUrl?: string): string;
    /**
     * Filter headers to include only those relevant for replay.
     * Excludes hop-by-hop headers and host.
     */
    private filterHeaders;
}
//# sourceMappingURL=CurlGenerator.d.ts.map