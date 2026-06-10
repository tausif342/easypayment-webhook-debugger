import type { Server } from 'http';
import type { WebhookEvent } from '../models/WebhookEvent';
/**
 * WebSocket server for real-time event streaming to the browser dashboard.
 *
 * Broadcasts every new webhook event to all connected clients immediately,
 * so the dashboard updates without polling.
 */
export declare class WebSocketServer {
    private wss;
    private readonly port;
    private clients;
    constructor(port: number);
    /**
     * Start the WebSocket server.
     */
    start(): Promise<void>;
    /**
     * Stop the WebSocket server.
     */
    stop(): Promise<void>;
    /**
     * Broadcast a webhook event to all connected dashboard clients.
     */
    broadcastEvent(event: WebhookEvent): void;
    /**
     * Broadcast a history-cleared notification.
     */
    broadcastClear(): void;
    /**
     * Get the number of currently connected clients.
     */
    get clientCount(): number;
    private broadcast;
    private send;
    /**
     * Attach to an existing HTTP server instead of creating a new one.
     */
    attachToServer(server: Server): void;
}
//# sourceMappingURL=WebSocketServer.d.ts.map