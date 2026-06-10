"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SignatureVerifier = void 0;
const crypto_1 = require("crypto");
/**
 * Service for verifying HMAC-SHA256 signatures on Easy Payment webhook payloads.
 *
 * The Easy Payment Gateway signs every webhook request using HMAC-SHA256.
 * The signature is computed over the raw request body and sent in the
 * `x-easypayment-signature` header. This service verifies that signature
 * to ensure the webhook is authentic and hasn't been tampered with.
 */
class SignatureVerifier {
    constructor(secret, signatureHeader = 'x-easypayment-signature') {
        this.algorithm = 'sha256';
        if (!secret) {
            throw new Error('[EasyPayment] A webhook secret is required for signature verification. ' +
                'Pass the secret via --secret <key> or the `secret` option.');
        }
        this.secret = secret;
        this.signatureHeader = signatureHeader;
    }
    /**
     * Compute the HMAC-SHA256 signature for the given raw body.
     */
    computeSignature(rawBody) {
        return (0, crypto_1.createHmac)(this.algorithm, this.secret).update(rawBody, 'utf8').digest('hex');
    }
    /**
     * Perform a timing-safe comparison between two hex digests.
     *
     * Falls back to a regular comparison if the strings differ in length
     * (timingSafeEqual requires equal-length buffers).
     */
    safeCompare(a, b) {
        try {
            const bufA = Buffer.from(a, 'hex');
            const bufB = Buffer.from(b, 'hex');
            if (bufA.length !== bufB.length) {
                return false;
            }
            return (0, crypto_1.timingSafeEqual)(bufA, bufB);
        }
        catch {
            return a === b;
        }
    }
    /**
     * Verify a webhook signature.
     *
     * @param rawBody   - The raw request body as a string.
     * @param signature - The signature value from the request header.
     * @returns A detailed verification result.
     */
    verify(rawBody, signature) {
        // --- Missing signature header ---
        if (!signature) {
            return {
                valid: false,
                algorithm: `hmac-${this.algorithm}`,
                expectedSignature: this.computeSignature(rawBody),
                receivedSignature: '',
                error: 'MISSING_SIGNATURE',
                details: `No signature was found in the "${this.signatureHeader}" header. ` +
                    'The Easy Payment Gateway always includes this header. ' +
                    'The request may not have originated from Easy Payment, or a proxy may have stripped it.',
            };
        }
        // --- Compute expected signature ---
        const expectedSignature = this.computeSignature(rawBody);
        // --- Strip optional prefix (e.g. "sha256=") ---
        const cleanedSignature = signature.replace(/^sha256=/i, '').trim();
        // --- Compare ---
        const isValid = this.safeCompare(expectedSignature, cleanedSignature);
        if (isValid) {
            return {
                valid: true,
                algorithm: `hmac-${this.algorithm}`,
                expectedSignature,
                receivedSignature: cleanedSignature,
            };
        }
        // --- Build detailed error ---
        let details = 'The received signature does not match the expected HMAC-SHA256 signature. ' +
            'This could mean:\n' +
            '  • The webhook secret configured in the debugger does not match the one in the Easy Payment dashboard.\n' +
            '  • The request body was modified in transit (e.g. by a proxy that re-encodes JSON).\n' +
            '  • The request was sent by a source other than the Easy Payment Gateway.';
        if (cleanedSignature.length !== expectedSignature.length) {
            details +=
                `\n\n  Signature length mismatch: received ${cleanedSignature.length} chars, ` +
                    `expected ${expectedSignature.length} chars. ` +
                    'This strongly suggests a different secret or algorithm was used.';
        }
        return {
            valid: false,
            algorithm: `hmac-${this.algorithm}`,
            expectedSignature,
            receivedSignature: cleanedSignature,
            error: 'INVALID_SIGNATURE',
            details,
        };
    }
    /**
     * Convenience method — returns `true` when the signature is valid.
     */
    isValid(rawBody, signature) {
        return this.verify(rawBody, signature).valid;
    }
    /**
     * Extract the signature from the request headers.
     */
    extractSignature(headers) {
        // Try the configured header name (case-insensitive lookup)
        for (const [key, value] of Object.entries(headers)) {
            if (key.toLowerCase() === this.signatureHeader.toLowerCase()) {
                return Array.isArray(value) ? value[0] ?? null : value ?? null;
            }
        }
        return null;
    }
}
exports.SignatureVerifier = SignatureVerifier;
//# sourceMappingURL=SignatureVerifier.js.map