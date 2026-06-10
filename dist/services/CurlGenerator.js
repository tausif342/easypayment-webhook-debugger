"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CurlGenerator = void 0;
/**
 * Service for generating curl commands from received webhook events.
 *
 * This allows developers to quickly replay a webhook event from their
 * terminal or share the command with teammates.
 */
class CurlGenerator {
    /**
     * Generate a curl command string from a webhook event.
     *
     * @param event   - The webhook event to convert.
     * @param options - Optional overrides for URL, method, etc.
     * @returns A curl command string that can be copy-pasted into a terminal.
     */
    generate(event, options = {}) {
        const { includeHeaders = true, url = `http://localhost:3100${event.path}`, method = event.method, } = options;
        const parts = [`curl -X ${method}`];
        // ── Headers ──
        if (includeHeaders && event.headers) {
            const headersToInclude = this.filterHeaders(event.headers);
            for (const [key, value] of Object.entries(headersToInclude)) {
                const headerValue = Array.isArray(value) ? value.join(', ') : String(value);
                parts.push(`  -H '${key}: ${headerValue}'`);
            }
        }
        // ── Body ──
        if (event.raw) {
            // Use raw body to preserve exact payload including signature
            parts.push(`  -d '${event.raw.replace(/'/g, "'\\''")}'`);
        }
        // ── URL ──
        parts.push(`  '${url}'`);
        return parts.join(' \\\n');
    }
    /**
     * Generate a curl command specifically for replaying against the Easy Payment API.
     */
    generateReplay(event, baseUrl = 'https://api.easypayment.com') {
        return this.generate(event, {
            url: `${baseUrl}/webhook/replay`,
            method: 'POST',
        });
    }
    // ── Private helpers ──────────────────────────────────────────────────
    /**
     * Filter headers to include only those relevant for replay.
     * Excludes hop-by-hop headers and host.
     */
    filterHeaders(headers) {
        const skip = new Set([
            'host',
            'connection',
            'content-length',
            'transfer-encoding',
            'accept-encoding',
        ]);
        const filtered = {};
        for (const [key, value] of Object.entries(headers)) {
            if (!skip.has(key.toLowerCase()) && value !== undefined) {
                filtered[key] = value;
            }
        }
        return filtered;
    }
}
exports.CurlGenerator = CurlGenerator;
//# sourceMappingURL=CurlGenerator.js.map