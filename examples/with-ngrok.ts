/**
 * Usage with ngrok Tunnel — @easypayment/webhook-debugger
 *
 * This example shows how to start the webhook debugger
 * with an ngrok tunnel for a public HTTPS URL.
 *
 * Prerequisites:
 *   - Install ngrok: npm install -g ngrok
 *   - Sign up at https://ngrok.com and configure your auth token
 *
 * Run: npx ts-node examples/with-ngrok.ts
 */

import { WebhookDebugger } from '../src/index';

async function main() {
  const debugger_ = new WebhookDebugger({
    port: 3100,
    secret: 'whsec_your_webhook_secret_here',
    ngrok: true, // Automatically start an ngrok tunnel
    verbose: true,
  });

  // Start the debugger (ngrok URL will be printed automatically)
  await debugger_.start();

  // The ngrok URL can be used as the webhook callback URL
  // in your Easy Payment dashboard, e.g.:
  //   https://abc123.ngrok.io/webhook

  console.log('\nConfigure this URL in your Easy Payment dashboard as the webhook endpoint.');
  console.log('Press Ctrl+C to stop.');

  process.on('SIGINT', async () => {
    console.log('\nShutting down…');
    await debugger_.stop();
    process.exit(0);
  });
}

main().catch(console.error);
