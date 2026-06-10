"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EventLogger = void 0;
const chalk_1 = __importDefault(require("chalk"));
/**
 * Service for logging webhook events to the console with color-coded output.
 *
 * Color scheme:
 *   - Green  → verified (signature valid)
 *   - Red    → invalid signature
 *   - Yellow → warning / missing signature
 *   - Cyan   → informational
 *   - Gray   → detail lines
 */
class EventLogger {
    constructor(verbose = false) {
        this.verbose = verbose;
    }
    /** Log a successfully verified webhook event. */
    verified(event) {
        const tag = chalk_1.default.bgGreen.black(' ✓ VERIFIED ');
        console.log(`\n${tag} ${chalk_1.default.green(event.eventType)} ${chalk_1.default.gray('—')} ${chalk_1.default.white(event.trxId)}`);
        this.logDetails(event);
    }
    /** Log a webhook event with an invalid signature. */
    invalid(event, reason) {
        const tag = chalk_1.default.bgRed.white(' ✗ INVALID ');
        console.log(`\n${tag} ${chalk_1.default.red(event.eventType)} ${chalk_1.default.gray('—')} ${chalk_1.default.white(event.trxId)}`);
        if (reason) {
            console.log(chalk_1.default.red(`  ↳ ${reason}`));
        }
        this.logDetails(event);
    }
    /** Log a webhook event with a missing or unverifiable signature. */
    warning(event, reason) {
        const tag = chalk_1.default.bgYellow.black(' ⚠ WARNING ');
        console.log(`\n${tag} ${chalk_1.default.yellow(event.eventType)} ${chalk_1.default.gray('—')} ${chalk_1.default.white(event.trxId)}`);
        console.log(chalk_1.default.yellow(`  ↳ ${reason}`));
        this.logDetails(event);
    }
    /** Log a generic info message. */
    info(message) {
        console.log(chalk_1.default.cyan(`  ℹ ${message}`));
    }
    /** Log a success message. */
    success(message) {
        console.log(chalk_1.default.green(`  ✔ ${message}`));
    }
    /** Log an error message. */
    error(message) {
        console.log(chalk_1.default.red(`  ✖ ${message}`));
    }
    /** Log the server start banner. */
    banner(options) {
        console.log('\n' + chalk_1.default.bold.cyan('╔══════════════════════════════════════════════════╗'));
        console.log(chalk_1.default.bold.cyan('║') + chalk_1.default.bold.white('   Easy Payment — Webhook Debugger                ') + chalk_1.default.bold.cyan('║'));
        console.log(chalk_1.default.bold.cyan('╚══════════════════════════════════════════════════╝'));
        console.log();
        console.log(chalk_1.default.white('  Webhook endpoint : ') + chalk_1.default.green(`http://localhost:${options.port}${options.webhookPath}`));
        console.log(chalk_1.default.white('  WebSocket server : ') + chalk_1.default.green(`ws://localhost:${options.wsPort}`));
        if (options.uiEnabled) {
            console.log(chalk_1.default.white('  Dashboard        : ') + chalk_1.default.green(`http://localhost:${options.port}`));
        }
        console.log(chalk_1.default.white('  Secret configured: ') + (options.secretConfigured ? chalk_1.default.green('Yes') : chalk_1.default.yellow('No')));
        console.log();
        console.log(chalk_1.default.gray('  Waiting for webhook events…'));
        console.log();
    }
    /** Log a replayed event. */
    replay(event) {
        const tag = chalk_1.default.bgCyan.black(' ↻ REPLAY ');
        console.log(`\n${tag} ${chalk_1.default.cyan(event.eventType)} ${chalk_1.default.gray('—')} ${chalk_1.default.white(event.trxId)}`);
    }
    /** Log history clear. */
    cleared(count) {
        console.log(chalk_1.default.gray(`  🗑  Cleared ${count} event(s) from history.`));
    }
    // ── Private helpers ──────────────────────────────────────────────────
    logDetails(event) {
        console.log(chalk_1.default.gray(`  Time    : ${event.timestamp}`));
        console.log(chalk_1.default.gray(`  Source  : ${event.sourceIp}`));
        console.log(chalk_1.default.gray(`  Method  : ${event.method}`));
        console.log(chalk_1.default.gray(`  Path    : ${event.path}`));
        if (this.verbose) {
            console.log(chalk_1.default.gray('  Headers :'));
            for (const [key, value] of Object.entries(event.headers)) {
                console.log(chalk_1.default.gray(`    ${key}: ${JSON.stringify(value)}`));
            }
            console.log(chalk_1.default.gray('  Body    :'));
            console.log(chalk_1.default.gray(`    ${JSON.stringify(event.body, null, 2).split('\n').join('\n    ')}`));
        }
        else {
            // Compact one-line body preview
            const preview = JSON.stringify(event.body);
            const truncated = preview.length > 120 ? preview.slice(0, 117) + '…' : preview;
            console.log(chalk_1.default.gray(`  Body    : ${truncated}`));
        }
        console.log();
    }
}
exports.EventLogger = EventLogger;
//# sourceMappingURL=EventLogger.js.map