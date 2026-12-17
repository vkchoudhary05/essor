// Production entry point for Hostinger's Node.js hosting (entry file: backend/server.js).
//
// Hostinger's loader (lsnode) loads this file with require(). Recent Node 22+ versions
// allow require() of an ES module only if nothing in it uses top-level `await`, so this
// file must NOT await at the top level: it starts the TypeScript server with a plain
// dynamic import() instead, and exits loudly if startup fails.
import { register } from 'tsx/esm/api';

register();

// This file is only used to run the deployed app (local development runs server.ts via
// `npm run dev`), and Hostinger starts it without NODE_ENV or --production. Without this
// the server would try to start the Vite dev server, which is not installed on the host.
if (!process.env.NODE_ENV) process.env.NODE_ENV = 'production';

import('./server.ts').catch((error) => {
  console.error('[ESSOR Platform] Failed to start the server:', error);
  process.exit(1);
});
