import type { SignatureVerificationResult } from '../types';
/**
 * Service for verifying HMAC-SHA256 signatures on Easy Payment webhook payloads.
 *
 * The Easy Payment Gateway signs every webhook request using HMAC-SHA256.
 * The signature is computed over the raw request body and sent in the
 * `x-easypayment-signature` header. This service verifies that signature
 * to ensure the webhook is authentic and hasn't been tampered with.
 */
export declare class SignatureVerifier {
    private readonly secret;
    private readonly signatureHeader;
    private readonly algorithm;
    constructor(secret: string, signatureHeader?: string);
    /**
     * Compute the HMAC-SHA256 signature for the given raw body.
     */
    computeSignature(rawBody: string): string;
    /**
     * Perform a timing-safe comparison between two hex digests.
     *
     * Falls back to a regular comparison if the strings differ in length
     * (timingSafeEqual requires equal-length buffers).
     */
    private safeCompare;
    /**
     * Verify a webhook signature.
     *
     * @param rawBody   - The raw request body as a string.
     * @param signature - The signature value from the request header.
     * @returns A detailed verification result.
     */
    verify(rawBody: string, signature: string | null | undefined): SignatureVerificationResult;
    /**
     * Convenience method — returns `true` when the signature is valid.
     */
    isValid(rawBody: string, signature: string | null | undefined): boolean;
    /**
     * Extract the signature from the request headers.
     */
    extractSignature(headers: Record<string, string | string[] | undefined>): string | null;
}
//# sourceMappingURL=SignatureVerifier.d.ts.map