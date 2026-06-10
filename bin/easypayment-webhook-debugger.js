#!/usr/bin/env node

/**
 * CLI bin entry for @easypayment/webhook-debugger.
 *
 * This file is referenced by the "bin" field in package.json
 * and simply delegates to the compiled CLI entry point.
 */

try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  require('../dist/cli.js');
} catch {
  // If the project hasn't been built yet, try ts-node
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    require('ts-node/register');
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    require('../src/cli.ts');
  } catch (err) {
    console.error(
      'Error: Could not start @easypayment/webhook-debugger.\n' +
        'Please run "npm run build" first, or install ts-node as a dev dependency.\n' +
        err
    );
    process.exit(1);
  }
}
