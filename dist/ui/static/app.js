/**
 * Easy Payment Webhook Debugger — Dashboard Client
 *
 * Connects to the WebSocket server for real-time event streaming,
 * renders events in the sidebar, and shows detailed views on selection.
 */
(function () {
  'use strict';

  // ── Configuration ────────────────────────────────────────────────────
  const config = window.__EASY_PAYMENT_CONFIG__ || { wsPort: 3101, webhookPath: '/webhook' };
  let events = [];
  let selectedEventId = null;
  let socket = null;
  let reconnectTimer = null;

  // ── DOM References ───────────────────────────────────────────────────
  const $ = (sel) => document.querySelector(sel);
  const eventList = $('#event-list');
  const eventCount = $('#event-count');
  const detailPanel = $('#detail');
  const searchInput = $('#search-input');
  const btnClear = $('#btn-clear');
  const btnRefresh = $('#btn-refresh');
  const connectionStatus = $('#connection-status');

  // ── WebSocket ────────────────────────────────────────────────────────
  function connect() {
    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${location.hostname}:${config.wsPort}`;

    socket = new WebSocket(wsUrl);

    socket.onopen = () => {
      setConnectionStatus('connected', 'Connected');
    };

    socket.onclose = () => {
      setConnectionStatus('disconnected', 'Disconnected');
      scheduleReconnect();
    };

    socket.onerror = () => {
      setConnectionStatus('disconnected', 'Error');
    };

    socket.onmessage = (msg) => {
      try {
        const data = JSON.parse(msg.data);
        handleMessage(data);
      } catch (e) {
        console.error('[EasyPayment] Failed to parse WebSocket message:', e);
      }
    };
  }

  function scheduleReconnect() {
    if (reconnectTimer) clearTimeout(reconnectTimer);
    reconnectTimer = setTimeout(connect, 3000);
  }

  function handleMessage(data) {
    switch (data.type) {
      case 'webhook.verified':
      case 'webhook.failed':
        addEvent(data.payload);
        break;
      case 'history.cleared':
        events = [];
        renderEventList();
        renderDetail();
        break;
    }
  }

  function setConnectionStatus(state, text) {
    const dot = connectionStatus.querySelector('.status-dot');
    const label = connectionStatus.querySelector('.status-text');
    dot.className = 'status-dot ' + state;
    label.textContent = text;
  }

  // ── Event Management ─────────────────────────────────────────────────
  function addEvent(eventData) {
    events.unshift(eventData);
    if (events.length > 1000) {
      events = events.slice(0, 1000);
    }
    renderEventList();
    eventCount.textContent = events.length;
  }

  // ── Rendering ────────────────────────────────────────────────────────
  function renderEventList() {
    const filter = searchInput.value.toLowerCase().trim();

    const filtered = filter
      ? events.filter((e) => {
          const str = JSON.stringify(e).toLowerCase();
          return str.includes(filter);
        })
      : events;

    if (filtered.length === 0) {
      eventList.innerHTML = '<li class="event-empty">No events to display</li>';
      return;
    }

    eventList.innerHTML = filtered
      .map((e) => {
        const typeClass = (e.eventType || 'unknown').replace(/\./g, '-').replace(/_/g, '-');
        const isSelected = e.id === selectedEventId;
        const timeStr = formatTime(e.timestamp);
        const verifiedClass = e.verified ? 'valid' : 'unknown';
        const verifiedText = e.verified ? '✓ Verified' : '⚠ Unverified';

        return `
          <li class="event-item${isSelected ? ' selected' : ''}" data-id="${e.id}">
            <div class="event-item-header">
              <span class="event-type ${typeClass}">${e.eventType || 'unknown'}</span>
              <span class="event-time">${timeStr}</span>
            </div>
            <div class="event-meta">
              <span class="event-trxid">${e.trxId || '—'}</span>
              <span class="event-verified ${verifiedClass}">${verifiedText}</span>
            </div>
          </li>
        `;
      })
      .join('');

    // Attach click handlers
    eventList.querySelectorAll('.event-item').forEach((el) => {
      el.addEventListener('click', () => {
        selectedEventId = el.dataset.id;
        renderEventList();
        renderDetail();
      });
    });
  }

  function renderDetail() {
    if (!selectedEventId) {
      detailPanel.innerHTML = `
        <div class="detail-empty">
          <div class="detail-empty-icon">📋</div>
          <h3>No event selected</h3>
          <p>Select an event from the sidebar to view details</p>
        </div>
      `;
      return;
    }

    const event = events.find((e) => e.id === selectedEventId);
    if (!event) {
      detailPanel.innerHTML = `
        <div class="detail-empty">
          <div class="detail-empty-icon">🔍</div>
          <h3>Event not found</h3>
          <p>The selected event may have been cleared</p>
        </div>
      `;
      return;
    }

    const sigBadgeClass = event.verified ? 'valid' : 'unknown';
    const sigBadgeText = event.verified ? '✓ Signature Verified' : '⚠ Signature Not Verified';
    const typeClass = (event.eventType || 'unknown').replace(/\./g, '-').replace(/_/g, '-');

    let html = `<div class="detail-content">`;

    // Header
    html += `
      <div class="detail-header">
        <div class="detail-title-group">
          <h2>
            <span class="event-type ${typeClass}">${event.eventType || 'unknown'}</span>
            ${event.trxId || '—'}
          </h2>
          <div class="detail-meta">
            <div class="detail-meta-item">
              <span class="detail-meta-label">Time:</span>
              <span>${event.timestamp}</span>
            </div>
            <div class="detail-meta-item">
              <span class="detail-meta-label">Source:</span>
              <span>${event.sourceIp || 'unknown'}</span>
            </div>
            <div class="detail-meta-item">
              <span class="detail-meta-label">Method:</span>
              <span>${event.method || 'POST'}</span>
            </div>
            <div class="detail-meta-item">
              <span class="sig-badge ${sigBadgeClass}">${sigBadgeText}</span>
            </div>
          </div>
        </div>
        <div class="detail-actions">
          <button class="btn btn-sm" onclick="window.__copyCurl('${event.id}')">📋 Copy curl</button>
          <button class="btn btn-sm" onclick="window.__diffEvent('${event.id}')">🔀 Compare prev</button>
        </div>
      </div>
    `;

    // Body
    html += `
      <div class="section">
        <h3 class="section-title">Payload</h3>
        <div class="code-block">${highlightJSON(event.body)}</div>
      </div>
    `;

    // Headers
    if (event.headers && Object.keys(event.headers).length > 0) {
      html += `
        <div class="section">
          <h3 class="section-title">Headers</h3>
          <table class="headers-table">
            ${Object.entries(event.headers)
              .map(
                ([k, v]) =>
                  `<tr><th>${escapeHtml(k)}</th><td>${escapeHtml(String(v))}</td></tr>`
              )
              .join('')}
          </table>
        </div>
      `;
    }

    // Signature
    if (event.signature) {
      html += `
        <div class="section">
          <h3 class="section-title">Signature</h3>
          <div class="code-block">${escapeHtml(event.signature)}</div>
        </div>
      `;
    }

    // Diff container (populated on demand)
    html += `<div id="diff-container"></div>`;

    html += '</div>';
    detailPanel.innerHTML = html;
  }

  // ── JSON Syntax Highlighting ─────────────────────────────────────────
  function highlightJSON(obj) {
    const json = JSON.stringify(obj, null, 2);
    return json.replace(
      /("(\\u[\da-fA-F]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g,
      (match) => {
        let cls = 'json-number';
        if (/^"/.test(match)) {
          if (/:$/.test(match)) {
            cls = 'json-key';
          } else {
            cls = 'json-string';
          }
        } else if (/true|false/.test(match)) {
          cls = 'json-boolean';
        } else if (/null/.test(match)) {
          cls = 'json-null';
        }
        return `<span class="${cls}">${escapeHtml(match)}</span>`;
      }
    );
  }

  // ── Utilities ────────────────────────────────────────────────────────
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatTime(iso) {
    if (!iso) return '—';
    try {
      const d = new Date(iso);
      return d.toLocaleTimeString();
    } catch {
      return iso;
    }
  }

  // ── Copy Curl ────────────────────────────────────────────────────────
  window.__copyCurl = function (eventId) {
    const event = events.find((e) => e.id === eventId);
    if (!event) return;

    const curl = generateCurl(event);
    navigator.clipboard.writeText(curl).then(() => {
      showNotification('curl command copied to clipboard!');
    });
  };

  function generateCurl(event) {
    const parts = [`curl -X ${event.method || 'POST'}`];

    if (event.headers) {
      const skip = new Set(['host', 'connection', 'content-length', 'transfer-encoding', 'accept-encoding']);
      for (const [key, value] of Object.entries(event.headers)) {
        if (!skip.has(key.toLowerCase())) {
          parts.push(`  -H '${key}: ${Array.isArray(value) ? value.join(', ') : value}'`);
        }
      }
    }

    if (event.body) {
      parts.push(`  -d '${JSON.stringify(event.body)}'`);
    }

    parts.push(`  'http://localhost:3100${event.path || '/webhook'}'`);
    return parts.join(' \\\n');
  }

  // ── Diff ─────────────────────────────────────────────────────────────
  window.__diffEvent = function (eventId) {
    const idx = events.findIndex((e) => e.id === eventId);
    if (idx < 0 || idx >= events.length - 1) {
      showNotification('No previous event to compare with.', 'warning');
      return;
    }

    const current = events[idx];
    const previous = events[idx + 1];
    const diffs = computeDiff(previous.body, current.body, '');

    const container = document.getElementById('diff-container');
    if (!container) return;

    if (diffs.length === 0) {
      container.innerHTML = `
        <div class="section">
          <h3 class="section-title">Diff (vs previous event)</h3>
          <div class="code-block" style="color: var(--text-muted);">No differences — payloads are identical.</div>
        </div>
      `;
      return;
    }

    const lines = diffs
      .map((d) => {
        const prefix = d.type === 'added' ? '+' : d.type === 'removed' ? '-' : '~';
        const cls = d.type;
        return `<div class="diff-line ${cls}">${prefix} ${escapeHtml(d.path)}: ${escapeHtml(JSON.stringify(d.oldValue))} → ${escapeHtml(JSON.stringify(d.newValue))}</div>`;
      })
      .join('');

    container.innerHTML = `
      <div class="section">
        <h3 class="section-title">Diff (vs previous event — ${diffs.length} change(s))</h3>
        <div class="diff-container">${lines}</div>
      </div>
    `;
  };

  function computeDiff(oldObj, newObj, basePath) {
    const diffs = [];
    const allKeys = new Set([...Object.keys(oldObj || {}), ...Object.keys(newObj || {})]);

    for (const key of allKeys) {
      const path = basePath ? `${basePath}.${key}` : key;
      const oldVal = oldObj?.[key];
      const newVal = newObj?.[key];

      if (!(key in (oldObj || {}))) {
        diffs.push({ path, oldValue: undefined, newValue: newVal, type: 'added' });
      } else if (!(key in (newObj || {}))) {
        diffs.push({ path, oldValue: oldVal, newValue: undefined, type: 'removed' });
      } else if (typeof oldVal === 'object' && oldVal !== null && typeof newVal === 'object' && newVal !== null) {
        diffs.push(...computeDiff(oldVal, newVal, path));
      } else if (oldVal !== newVal) {
        diffs.push({ path, oldValue: oldVal, newValue: newVal, type: 'changed' });
      }
    }

    return diffs;
  }

  // ── Notifications ────────────────────────────────────────────────────
  function showNotification(message, type) {
    const colors = {
      success: 'var(--accent-green)',
      warning: 'var(--accent-yellow)',
      error: 'var(--accent-red)',
    };
    const color = colors[type] || colors.success;

    const toast = document.createElement('div');
    toast.style.cssText = `
      position: fixed; bottom: 20px; right: 20px; z-index: 9999;
      padding: 10px 16px; border-radius: 6px;
      background: var(--bg-secondary); border: 1px solid ${color};
      color: ${color}; font-size: 13px; font-family: var(--font-sans);
      box-shadow: 0 4px 12px rgba(0,0,0,0.4);
      transition: opacity 300ms;
    `;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 300);
    }, 2500);
  }

  // ── Button Handlers ──────────────────────────────────────────────────
  btnClear.addEventListener('click', async () => {
    try {
      const res = await fetch('/api/events', { method: 'DELETE' });
      const data = await res.json();
      events = [];
      selectedEventId = null;
      renderEventList();
      renderDetail();
      eventCount.textContent = '0';
      showNotification(`Cleared ${data.cleared} event(s)`);
    } catch (e) {
      showNotification('Failed to clear events', 'error');
    }
  });

  btnRefresh.addEventListener('click', async () => {
    try {
      const res = await fetch('/api/events');
      events = await res.json();
      renderEventList();
      eventCount.textContent = events.length;
      showNotification('Events refreshed');
    } catch (e) {
      showNotification('Failed to refresh events', 'error');
    }
  });

  searchInput.addEventListener('input', () => {
    renderEventList();
  });

  // ── Initialize ───────────────────────────────────────────────────────
  async function init() {
    try {
      const res = await fetch('/api/events');
      events = await res.json();
      renderEventList();
      eventCount.textContent = events.length;
    } catch {
      // Will be populated via WebSocket
    }

    connect();
  }

  init();
})();
