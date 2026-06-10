/**
 * Basic Usage Example — @easypayment/webhook-debugger
 *
 * This example shows how to start the webhook debugger
 * with signature verification and the web dashboard.
 *
 * Run: npx ts-node examples/basic.ts
 */

import { WebhookDebugger } from '../src/index';

async function main() {
  const debugger_ = new WebhookDebugger({
    port: 3100,
    secret: 'whsec_your_webhook_secret_here',
    verbose: false,
  });

  // Start the debugger
  await debugger_.start();

  // The debugger is now running:
  //   • Webhook endpoint: http://localhost:3100/webhook
  //   • Dashboard:        http://localhost:3100
  //   • WebSocket:        ws://localhost:3101

  console.log('Press Ctrl+C to stop.');

  // Graceful shutdown on SIGINT
  process.on('SIGINT', async () => {
    console.log('\nShutting down…');
    await debugger_.stop();
    process.exit(0);
  });
}

main().catch(console.error);
