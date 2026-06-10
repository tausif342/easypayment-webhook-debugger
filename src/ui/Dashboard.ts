import { readFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';

/**
 * Generates the HTML dashboard served at `/`.
 *
 * The dashboard is a single-page application that:
 *  - Connects to the WebSocket server for real-time event streaming
 *  - Displays live webhook events with syntax-highlighted JSON
 *  - Supports event inspection, curl generation, and payload diffing
 */
export class Dashboard {
  private readonly html: string;

  constructor(wsPort: number, webhookPath: string) {
    // Resolve static directory — works for both compiled (dist/) and source (src/) layouts
    const distStaticDir = resolve(dirname(__filename), 'static');
    const srcStaticDir = resolve(dirname(__filename), '..', '..', 'src', 'ui', 'static');
    const staticDir = existsSync(distStaticDir) ? distStaticDir : srcStaticDir;

    let css = '';
    let js = '';

    try {
      css = readFileSync(resolve(staticDir, 'style.css'), 'utf8');
    } catch {
      css = '/* style.css not found */';
    }

    try {
      js = readFileSync(resolve(staticDir, 'app.js'), 'utf8');
    } catch {
      js = '// app.js not found';
    }

    this.html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Easy Payment — Webhook Debugger</title>
  <style>${css}</style>
</head>
<body>
  <div id="app">
    <header class="header">
      <div class="header-brand">
        <div class="logo">⚡</div>
        <div>
          <h1>Easy Payment <span class="text-muted">Webhook Debugger</span></h1>
          <p class="subtitle">Monitor, verify, and replay webhook events in real time</p>
        </div>
      </div>
      <div class="header-actions">
        <div class="connection-status" id="connection-status">
          <span class="status-dot"></span>
          <span class="status-text">Connecting…</span>
        </div>
        <button class="btn btn-ghost" id="btn-clear" title="Clear all events">🗑 Clear</button>
        <button class="btn btn-ghost" id="btn-refresh" title="Refresh events">↻ Refresh</button>
      </div>
    </header>

    <main class="main">
      <aside class="sidebar" id="sidebar">
        <div class="sidebar-header">
          <h2>Events <span class="badge" id="event-count">0</span></h2>
          <input type="text" class="search-input" id="search-input" placeholder="Filter events…" />
        </div>
        <ul class="event-list" id="event-list">
          <li class="event-empty">Waiting for webhook events…</li>
        </ul>
      </aside>

      <section class="detail" id="detail">
        <div class="detail-empty">
          <div class="detail-empty-icon">📋</div>
          <h3>No event selected</h3>
          <p>Select an event from the sidebar to view details</p>
        </div>
      </section>
    </main>
  </div>

  <script>
    window.__EASY_PAYMENT_CONFIG__ = {
      wsPort: ${wsPort},
      webhookPath: '${webhookPath}'
    };
  </script>
  <script>${js}</script>
</body>
</html>`;
  }

  /** Return the complete HTML string. */
  render(): string {
    return this.html;
  }
}
