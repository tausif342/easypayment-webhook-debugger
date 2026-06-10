/**
 * Generates the HTML dashboard served at `/`.
 *
 * The dashboard is a single-page application that:
 *  - Connects to the WebSocket server for real-time event streaming
 *  - Displays live webhook events with syntax-highlighted JSON
 *  - Supports event inspection, curl generation, and payload diffing
 */
export declare class Dashboard {
    private readonly html;
    constructor(wsPort: number, webhookPath: string);
    /** Return the complete HTML string. */
    render(): string;
}
//# sourceMappingURL=Dashboard.d.ts.map