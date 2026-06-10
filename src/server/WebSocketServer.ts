import { WebSocketServer as WSServer, WebSocket } from 'ws';
import type { Server } from 'http';
import type { WebhookEvent } from '../models/WebhookEvent';
import type { DashboardEvent } from '../types';

/**
 * WebSocket server for real-time event streaming to the browser dashboard.
 *
 * Broadcasts every new webhook event to all connected clients immediately,
 * so the dashboard updates without polling.
 */
export class WebSocketServer {
  private wss: WSServer | null = null;
  private readonly port: number;
  private clients: Set<WebSocket> = new Set();

  constructor(port: number) {
    this.port = port;
  }

  /**
   * Start the WebSocket server.
   */
  start(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.wss = new WSServer({ port: this.port });

        this.wss.on('connection', (ws: WebSocket) => {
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

        this.wss.on('error', (err: Error) => {
          reject(err);
        });
      } catch (err) {
        reject(err);
      }
    });
  }

  /**
   * Stop the WebSocket server.
   */
  stop(): Promise<void> {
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
  broadcastEvent(event: WebhookEvent): void {
    const message: DashboardEvent = {
      type: event.verified ? 'webhook.verified' : 'webhook.failed',
      payload: event.toJSON(),
      timestamp: new Date().toISOString(),
    };
    this.broadcast(message);
  }

  /**
   * Broadcast a history-cleared notification.
   */
  broadcastClear(): void {
    const message: DashboardEvent = {
      type: 'history.cleared',
      payload: { cleared: true },
      timestamp: new Date().toISOString(),
    };
    this.broadcast(message);
  }

  /**
   * Get the number of currently connected clients.
   */
  get clientCount(): number {
    return this.clients.size;
  }

  // ── Private helpers ──────────────────────────────────────────────────

  private broadcast(message: DashboardEvent): void {
    const data = JSON.stringify(message);
    for (const client of this.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(data);
      }
    }
  }

  private send(ws: WebSocket, message: DashboardEvent): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    }
  }

  /**
   * Attach to an existing HTTP server instead of creating a new one.
   */
  attachToServer(server: Server): void {
    this.wss = new WSServer({ server, path: '/ws' });

    this.wss.on('connection', (ws: WebSocket) => {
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
