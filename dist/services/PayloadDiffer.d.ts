import type { PayloadDiff } from '../types';
/**
 * Service for comparing two webhook payloads and showing differences.
 *
 * Produces a structured diff that can be rendered in the dashboard or
 * printed to the console. Supports nested objects and arrays.
 */
export declare class PayloadDiffer {
    /**
     * Compare two webhook payloads and return an array of differences.
     *
     * @param oldPayload - The previous webhook payload.
     * @param newPayload - The new webhook payload.
     * @param basePath   - Starting JSON-path prefix (default: '').
     */
    diff(oldPayload: Record<string, unknown>, newPayload: Record<string, unknown>, basePath?: string): PayloadDiff[];
    /**
     * Format a diff array into a human-readable string.
     */
    format(diffs: PayloadDiff[]): string;
    private isObject;
    private diffArrays;
}
//# sourceMappingURL=PayloadDiffer.d.ts.map