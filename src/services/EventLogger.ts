import chalk from 'chalk';
import type { WebhookEvent } from '../models/WebhookEvent';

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
export class EventLogger {
  private readonly verbose: boolean;

  constructor(verbose = false) {
    this.verbose = verbose;
  }

  /** Log a successfully verified webhook event. */
  verified(event: WebhookEvent): void {
    const tag = chalk.bgGreen.black(' ✓ VERIFIED ');
    console.log(
      `\n${tag} ${chalk.green(event.eventType)} ${chalk.gray('—')} ${chalk.white(event.trxId)}`
    );
    this.logDetails(event);
  }

  /** Log a webhook event with an invalid signature. */
  invalid(event: WebhookEvent, reason?: string): void {
    const tag = chalk.bgRed.white(' ✗ INVALID ');
    console.log(
      `\n${tag} ${chalk.red(event.eventType)} ${chalk.gray('—')} ${chalk.white(event.trxId)}`
    );
    if (reason) {
      console.log(chalk.red(`  ↳ ${reason}`));
    }
    this.logDetails(event);
  }

  /** Log a webhook event with a missing or unverifiable signature. */
  warning(event: WebhookEvent, reason: string): void {
    const tag = chalk.bgYellow.black(' ⚠ WARNING ');
    console.log(
      `\n${tag} ${chalk.yellow(event.eventType)} ${chalk.gray('—')} ${chalk.white(event.trxId)}`
    );
    console.log(chalk.yellow(`  ↳ ${reason}`));
    this.logDetails(event);
  }

  /** Log a generic info message. */
  info(message: string): void {
    console.log(chalk.cyan(`  ℹ ${message}`));
  }

  /** Log a success message. */
  success(message: string): void {
    console.log(chalk.green(`  ✔ ${message}`));
  }

  /** Log an error message. */
  error(message: string): void {
    console.log(chalk.red(`  ✖ ${message}`));
  }

  /** Log the server start banner. */
  banner(options: { port: number; wsPort: number; webhookPath: string; uiEnabled: boolean; secretConfigured: boolean }): void {
    console.log('\n' + chalk.bold.cyan('╔══════════════════════════════════════════════════╗'));
    console.log(chalk.bold.cyan('║') + chalk.bold.white('   Easy Payment — Webhook Debugger                ') + chalk.bold.cyan('║'));
    console.log(chalk.bold.cyan('╚══════════════════════════════════════════════════╝'));
    console.log();
    console.log(chalk.white('  Webhook endpoint : ') + chalk.green(`http://localhost:${options.port}${options.webhookPath}`));
    console.log(chalk.white('  WebSocket server : ') + chalk.green(`ws://localhost:${options.wsPort}`));
    if (options.uiEnabled) {
      console.log(chalk.white('  Dashboard        : ') + chalk.green(`http://localhost:${options.port}`));
    }
    console.log(chalk.white('  Secret configured: ') + (options.secretConfigured ? chalk.green('Yes') : chalk.yellow('No')));
    console.log();
    console.log(chalk.gray('  Waiting for webhook events…'));
    console.log();
  }

  /** Log a replayed event. */
  replay(event: WebhookEvent): void {
    const tag = chalk.bgCyan.black(' ↻ REPLAY ');
    console.log(
      `\n${tag} ${chalk.cyan(event.eventType)} ${chalk.gray('—')} ${chalk.white(event.trxId)}`
    );
  }

  /** Log history clear. */
  cleared(count: number): void {
    console.log(chalk.gray(`  🗑  Cleared ${count} event(s) from history.`));
  }

  // ── Private helpers ──────────────────────────────────────────────────

  private logDetails(event: WebhookEvent): void {
    console.log(chalk.gray(`  Time    : ${event.timestamp}`));
    console.log(chalk.gray(`  Source  : ${event.sourceIp}`));
    console.log(chalk.gray(`  Method  : ${event.method}`));
    console.log(chalk.gray(`  Path    : ${event.path}`));

    if (this.verbose) {
      console.log(chalk.gray('  Headers :'));
      for (const [key, value] of Object.entries(event.headers)) {
        console.log(chalk.gray(`    ${key}: ${JSON.stringify(value)}`));
      }
      console.log(chalk.gray('  Body    :'));
      console.log(chalk.gray(`    ${JSON.stringify(event.body, null, 2).split('\n').join('\n    ')}`));
    } else {
      // Compact one-line body preview
      const preview = JSON.stringify(event.body);
      const truncated = preview.length > 120 ? preview.slice(0, 117) + '…' : preview;
      console.log(chalk.gray(`  Body    : ${truncated}`));
    }

    console.log();
  }
}
