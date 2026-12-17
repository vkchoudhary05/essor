function getPort(): number {
  // Check CLI arguments first: --port 5000 or -p 5000
  const portArgIndex = process.argv.findIndex(arg => arg === '--port' || arg === '-p');
  if (portArgIndex !== -1 && process.argv[portArgIndex + 1]) {
    const p = Number(process.argv[portArgIndex + 1]);
    if (!isNaN(p) && p > 0) return p;
  }

  if (process.env.PORT) {
    const p = Number(process.env.PORT);
    if (!isNaN(p) && p > 0) return p;
  }

  // Default port is 3000 for unified frontend + backend serving
  return 3000;
}

function getHost(): string {
  const hostArgIndex = process.argv.findIndex(arg => arg === '--host' || arg === '-h');
  if (hostArgIndex !== -1 && process.argv[hostArgIndex + 1]) {
    return process.argv[hostArgIndex + 1];
  }
  return process.env.HOST || '0.0.0.0';
}

function getCorsOrigins(): string | string[] {
  const envOrigin = process.env.CORS_ORIGIN;
  if (!envOrigin || envOrigin.trim() === '' || envOrigin.trim() === '*') {
    return '*';
  }
  return envOrigin.split(',').map(s => s.trim()).filter(Boolean);
}

const runningInProduction = process.env.NODE_ENV === 'production' || process.argv.includes('--production');

/**
 * Express "trust proxy" setting. TRUST_PROXY accepts a hop count ("1"), "true"/"false",
 * or a subnet list. Defaults to one proxy hop in production (Hostinger fronts Node apps
 * with a reverse proxy) and to no proxy in development.
 */
function getTrustProxy(): boolean | number | string {
  const raw = process.env.TRUST_PROXY?.trim();
  if (!raw) return runningInProduction ? 1 : false;
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  const hops = Number(raw);
  return Number.isInteger(hops) && hops >= 0 ? hops : raw;
}

export const config = {
  trustProxy: getTrustProxy(),
  port: getPort(),
  host: getHost(),
  // `--production` keeps the npm start command portable across Windows,
  // macOS, and Linux without requiring a shell-specific environment assignment.
  env: process.env.NODE_ENV || (process.argv.includes('--production') ? 'production' : 'development'),
  isProduction: process.env.NODE_ENV === 'production' || process.argv.includes('--production'),
  apiPrefix: '/api/v1',
  apiVersion: '1.0.0',
  serviceName: 'ESSOR Compliance Solutions Enterprise Backend API',
  dataDirectory: '.data',
  storeFileName: 'essor_store.json',
  cors: {
    allowedOrigins: getCorsOrigins(),
    allowedMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  }
};
