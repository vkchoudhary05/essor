const { spawn } = require('node:child_process');
const path = require('node:path');

const shim = path.join(__dirname, 'tsx-runtime-shim.cjs');
const existingNodeOptions = process.env.NODE_OPTIONS || '';
const requireShim = `--require=${shim}`;

const child = spawn(
  process.execPath,
  [require.resolve('tsx/cli'), ...process.argv.slice(2)],
  {
    stdio: 'inherit',
    env: {
      ...process.env,
      NODE_OPTIONS: `${existingNodeOptions} ${requireShim}`.trim()
    }
  }
);

child.on('error', (error) => {
  console.error('[ESSOR Platform] Unable to start the TypeScript runtime:', error);
  process.exitCode = 1;
});

child.on('exit', (code, signal) => {
  process.exitCode = code ?? (signal ? 1 : 0);
});
