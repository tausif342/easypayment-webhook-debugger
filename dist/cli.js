#!/usr/bin/env node
"use strict";
/**
 * CLI entry point for @easypayment/webhook-debugger.
 *
 * Usage:
 *   easypayment-webhook-debugger [options]
 *
 * Options:
 *   --port <number>      Port for the HTTP server (default: 3100)
 *   --secret <string>    HMAC-SHA256 webhook secret
 *   --ngrok              Start an ngrok tunnel for public URL
 *   --no-ui              Disable the web dashboard
 *   --verbose            Enable verbose logging
 *   --help               Show help message
 *   --version            Show version number
 */
Object.defineProperty(exports, "__esModule", { value: true });
const WebhookDebugger_1 = require("./WebhookDebugger");
// ── Parse CLI arguments ────────────────────────────────────────────────
const args = process.argv.slice(2);
function getArgValue(name) {
    const idx = args.indexOf(name);
    if (idx === -1 || idx + 1 >= args.length)
        return undefined;
    return args[idx + 1];
}
function hasFlag(name) {
    return args.includes(name);
}
// ── Help ───────────────────────────────────────────────────────────────
if (hasFlag('--help') || hasFlag('-h')) {
    console.log(`
@easypayment/webhook-debugger — Debug webhooks from the Easy Payment Gateway

USAGE
  easypayment-webhook-debugger [options]

OPTIONS
  --port <number>       Port for the HTTP server (default: 3100)
  --secret <string>     HMAC-SHA256 webhook secret for signature verification
  --ngrok               Start an ngrok tunnel to get a public HTTPS URL
  --no-ui               Disable the web dashboard UI
  --verbose             Enable verbose logging (full headers & body)
  --help, -h            Show this help message
  --version, -v         Show version number

EXAMPLES
  # Start on default port with signature verification
  easypayment-webhook-debugger --secret whsec_abc123

  # Start on port 8080 with ngrok tunnel
  easypayment-webhook-debugger --port 8080 --secret whsec_abc123 --ngrok

  # Start without the dashboard (headless mode)
  easypayment-webhook-debugger --secret whsec_abc123 --no-ui

  # Verbose mode — log full headers and body to console
  easypayment-webhook-debugger --secret whsec_abc123 --verbose

ENVIRONMENT VARIABLES
  EASYPAYMENT_WEBHOOK_SECRET   Webhook secret (alternative to --secret)
  EASYPAYMENT_WEBHOOK_PORT     Server port (alternative to --port)

For more information, visit:
https://github.com/easypayment/webhook-debugger
`);
    process.exit(0);
}
// ── Version ────────────────────────────────────────────────────────────
if (hasFlag('--version') || hasFlag('-v')) {
    try {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const pkg = require('../package.json');
        console.log(`@easypayment/webhook-debugger v${pkg.version}`);
    }
    catch {
        console.log('@easypayment/webhook-debugger v1.0.0');
    }
    process.exit(0);
}
// ── Build options ──────────────────────────────────────────────────────
const port = parseInt(getArgValue('--port') ?? process.env.EASYPAYMENT_WEBHOOK_PORT ?? '3100', 10);
const secret = getArgValue('--secret') ?? process.env.EASYPAYMENT_WEBHOOK_SECRET ?? '';
const ngrok = hasFlag('--ngrok');
const noUi = hasFlag('--no-ui');
const verbose = hasFlag('--verbose');
if (isNaN(port) || port < 1 || port > 65535) {
    console.error(`Error: Invalid port "${getArgValue('--port')}". Must be a number between 1 and 65535.`);
    process.exit(1);
}
// ── Start the debugger ─────────────────────────────────────────────────
const debugger_ = new WebhookDebugger_1.WebhookDebugger({
    port,
    secret,
    ngrok,
    enableUI: !noUi,
    verbose,
});
async function main() {
    try {
        await debugger_.start();
    }
    catch (err) {
        console.error('Failed to start Webhook Debugger:', err instanceof Error ? err.message : err);
        process.exit(1);
    }
}
// ── Graceful shutdown ──────────────────────────────────────────────────
async function shutdown(signal) {
    console.log(`\nReceived ${signal}. Shutting down…`);
    try {
        await debugger_.stop();
    }
    catch {
        // Ignore errors during shutdown
    }
    process.exit(0);
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
main();
//# sourceMappingURL=cli.js.map