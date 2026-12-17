// Production entry point for Hostinger's Node.js hosting (entry file: backend/server.js).
//
// Hostinger's loader (lsnode) loads this file with require(). Recent Node 22+ versions
// allow require() of an ES module only if nothing in it uses top-level `await`, so this
// file must NOT await at the top level: it starts the TypeScript server with a plain
// dynamic import() instead, and exits loudly if startup fails.
import { register } from 'tsx/esm/api';

register();

import('./server.ts').catch((error) => {
  console.error('[ESSOR Platform] Failed to start the server:', error);
  process.exit(1);
});
