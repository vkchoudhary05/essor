import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { config } from './config/server.config';
import { apiRouter } from './routes';
import { requestLogger } from './middlewares/logger.middleware';
import { errorHandler } from './middlewares/error.middleware';
import { testDatabase } from './config/database';
import { apiRateLimit } from './middlewares/rateLimit.middleware';
import { securityHeaders } from './middlewares/security.middleware';
import { runMigrations } from './db/migrate';
import { checkAuthConfiguration } from './services/auth.service';
import { TrainingService } from './services/training.service';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const frontendRoot = path.resolve(rootDir, 'frontend');

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  // Behind Hostinger's reverse proxy every request would otherwise appear to come from
  // the proxy, so all visitors would share one rate-limit bucket.
  app.set('trust proxy', config.trustProxy);
  checkAuthConfiguration();
  app.use(securityHeaders);

  // Basic Body Parsing
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // CORS Middleware supporting multi-domain & subdomain
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    const allowed = config.cors.allowedOrigins;

    if (allowed === '*') {
      res.setHeader('Access-Control-Allow-Origin', '*');
    } else if (Array.isArray(allowed)) {
      if (origin && allowed.includes(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Access-Control-Allow-Credentials', 'true');
      }
      res.setHeader('Vary', 'Origin');
    } else if (typeof allowed === 'string') {
      res.setHeader('Access-Control-Allow-Origin', allowed);
    }

    res.setHeader(
      'Access-Control-Allow-Methods',
      config.cors.allowedMethods.join(', ')
    );

    res.setHeader(
      'Access-Control-Allow-Headers',
      config.cors.allowedHeaders.join(', ')
    );

    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }

    next();
  });

  // Request Logging
  app.use(requestLogger);
  // '/api' also covers '/api/v1', so both mounts of the API share one limit.
  app.use('/api', apiRateLimit);

  // Top-level Health Check
  app.get('/health', (_req, res) => {
    res.json({
      status: 'UP',
      service: config.serviceName,
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString()
    });
  });

  // Mount REST Backend API
  app.use(config.apiPrefix, apiRouter);
  app.use('/api', apiRouter);

  // API 404 Handler (keep non-API routes falling through to SPA)
  app.use('/api', (req, res) => {
    res.status(404).json({
      success: false,
      error: 'Endpoint not found',
      path: req.originalUrl,
      method: req.method
    });
  });

  // Serve Frontend (Vite middleware in dev, static build in production)
  // Vite is only installed where the frontend is developed; without it, behave like production.
  const viteModule = config.isProduction ? null : await import('vite').catch(() => {
    console.warn('[ESSOR Platform] Vite is not installed; serving the built frontend / API only.');
    return null;
  });
  if (viteModule) {
    const { createServer: createViteServer } = viteModule;
    const vite = await createViteServer({
      configFile: path.resolve(frontendRoot, 'vite.config.ts'),
      root: frontendRoot,
      server: { middlewareMode: true, hmr: false },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(frontendRoot, 'dist');
    const indexFile = path.resolve(distDir, 'index.html');
    if (fs.existsSync(indexFile)) {
      // Vite fingerprints files in /assets, so they can be cached for a long time.
      app.use(
        '/assets',
        express.static(path.resolve(distDir, 'assets'), { maxAge: '365d', immutable: true, fallthrough: false })
      );
      app.use(express.static(distDir, { maxAge: '1h' }));
      app.get('*', (_req, res) => {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(indexFile);
      });
    } else {
      // API-only deployment (for example api.essorcompliance.com): no frontend build to serve.
      console.warn(`[ESSOR Platform] No frontend build at ${distDir}; serving the API only.`);
      app.get('/', (_req, res) => {
        res.json({ service: config.serviceName, api: config.apiPrefix });
      });
    }
  }

  // Centralized Error Handler
  app.use(errorHandler);

  // Verify MySQL when configured; otherwise fall back to local store
  await testDatabase();
  await runMigrations();

  // Start Express Server
  app.listen(config.port, config.host, () => {
    console.log('====================================================');
    console.log(
      `[ESSOR Platform] Unified server listening on http://${config.host}:${config.port}`
    );
    console.log(
      `[API v1 Base] http://${
        config.host === '0.0.0.0' ? 'localhost' : config.host
      }:${config.port}${config.apiPrefix}`
    );
    console.log(`[Environment] ${config.env}`);
    console.log('====================================================');
    // Settle PayU checkouts the learner never came back from (tab closed, bank slow).
    TrainingService.startPayuReconciler();
  });
}

startServer().catch((err) => {
  console.error(
    '[ESSOR Platform] Backend fatal startup error:',
    err
  );

  process.exit(1);
});
