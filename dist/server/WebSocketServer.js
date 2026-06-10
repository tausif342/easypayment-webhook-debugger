"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebSocketServer = void 0;
const ws_1 = require("ws");
/**
 * WebSocket server for real-time event streaming to the browser dashboard.
 *
 * Broadcasts every new webhook event to all connected clients immediately,
 * so the dashboard updates without polling.
 */
class WebSocketServer {
    constructor(port) {
        this.wss = null;
        this.clients = new Set();
        this.port = port;
    }
    /**
     * Start the WebSocket server.
     */
    start() {
        return new Promise((resolve, reject) => {
            try {
                this.wss = new ws_1.WebSocketServer({ port: this.port });
                this.wss.on('connection', (ws) => {
                    this.clients.add(ws);
                    ws.on('close', () => {
                        this.clients.delete(ws);
                    });
                    ws.on('error', () => {
                        this.clients.delete(ws);
                    });
                    // Send a welcome message
                    this.send(ws, {
                        type: 'history.cleared',
                        payload: { message: 'Connected to Easy Payment Webhook Debugger' },
                        timestamp: new Date().toISOString(),
                    });
                });
                this.wss.on('listening', () => {
                    resolve();
                });
                this.wss.on('error', (err) => {
                    reject(err);
                });
            }
            catch (err) {
                reject(err);
            }
        });
    }
    /**
     * Stop the WebSocket server.
     */
    stop() {
        return new Promise((resolve) => {
            if (!this.wss) {
                resolve();
                return;
            }
            // Close all connected clients
            for (const client of this.clients) {
                client.close();
            }
            this.clients.clear();
            this.wss.close(() => {
                this.wss = null;
                resolve();
            });
        });
    }
    /**
     * Broadcast a webhook event to all connected dashboard clients.
     */
    broadcastEvent(event) {
        const message = {
            type: event.verified ? 'webhook.verified' : 'webhook.failed',
            payload: event.toJSON(),
            timestamp: new Date().toISOString(),
        };
        this.broadcast(message);
    }
    /**
     * Broadcast a history-cleared notification.
     */
    broadcastClear() {
        const message = {
            type: 'history.cleared',
            payload: { cleared: true },
            timestamp: new Date().toISOString(),
        };
        this.broadcast(message);
    }
    /**
     * Get the number of currently connected clients.
     */
    get clientCount() {
        return this.clients.size;
    }
    // ── Private helpers ──────────────────────────────────────────────────
    broadcast(message) {
        const data = JSON.stringify(message);
        for (const client of this.clients) {
            if (client.readyState === ws_1.WebSocket.OPEN) {
                client.send(data);
            }
        }
    }
    send(ws, message) {
        if (ws.readyState === ws_1.WebSocket.OPEN) {
            ws.send(JSON.stringify(message));
        }
    }
    /**
     * Attach to an existing HTTP server instead of creating a new one.
     */
    attachToServer(server) {
        this.wss = new ws_1.WebSocketServer({ server, path: '/ws' });
        this.wss.on('connection', (ws) => {
            this.clients.add(ws);
            ws.on('close', () => {
                this.clients.delete(ws);
            });
            ws.on('error', () => {
                this.clients.delete(ws);
            });
        });
    }
}
exports.WebSocketServer = WebSocketServer;
//# sourceMappingURL=WebSocketServer.js.map