/**
 * One-time Google sign-in for the Business Profile reviews (run on your own computer):
 *
 *   cd backend
 *   npm run google:auth
 *
 * Needs GOOGLE_OAUTH_CLIENT_ID and GOOGLE_OAUTH_CLIENT_SECRET in backend/.env (an OAuth client of
 * type "Desktop app"). Opens Google's sign-in page; sign in with the Google account that owns or
 * manages the ESSOR Business Profile. The refresh token is written to backend/.env (never printed),
 * then the script checks that the reviews can be read.
 */
import 'dotenv/config';
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { exec } from 'node:child_process';

const ENV_FILE = resolve(process.cwd(), '.env');
const PORT = 53682;
const REDIRECT_URI = `http://127.0.0.1:${PORT}/callback`;
const SCOPE = 'https://www.googleapis.com/auth/business.manage';

const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID?.trim();
const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET?.trim();
if (!clientId || !clientSecret) {
  console.error('Add GOOGLE_OAUTH_CLIENT_ID and GOOGLE_OAUTH_CLIENT_SECRET to backend/.env first (OAuth client type "Desktop app").');
  process.exit(1);
}

/** Sets NAME=value in backend/.env, replacing an existing line or adding one. */
function saveEnv(name: string, value: string) {
  let text = '';
  try {
    text = readFileSync(ENV_FILE, 'utf8');
  } catch {
    /* new file */
  }
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const line = `${name}=${value}`;
  const pattern = new RegExp(`^${name}=.*$`, 'm');
  text = pattern.test(text) ? text.replace(pattern, line) : `${text}${text && !text.endsWith('\n') ? eol : ''}${line}${eol}`;
  writeFileSync(ENV_FILE, text);
}

const state = randomBytes(16).toString('hex');
const authUrl =
  'https://accounts.google.com/o/oauth2/v2/auth?' +
  new URLSearchParams({
    client_id: clientId,
    redirect_uri: REDIRECT_URI,
    response_type: 'code',
    scope: SCOPE,
    access_type: 'offline',
    prompt: 'consent', // always return a refresh token
    state
  });

const server = createServer(async (req, res) => {
  const url = new URL(req.url || '/', REDIRECT_URI);
  if (url.pathname !== '/callback') {
    res.writeHead(404).end();
    return;
  }
  const finish = (message: string, ok: boolean) => {
    res.writeHead(ok ? 200 : 400, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`<p style="font:16px system-ui;margin:40px">${message}</p>`);
    server.close();
  };
  if (url.searchParams.get('state') !== state) return finish('Sign-in check failed (state mismatch). Run the script again.', false);
  const code = url.searchParams.get('code');
  if (!code) return finish(`Google did not sign you in: ${url.searchParams.get('error') || 'no code'}.`, false);

  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: REDIRECT_URI, grant_type: 'authorization_code' })
  });
  const tokens = (await tokenResponse.json().catch(() => ({}))) as any;
  if (!tokenResponse.ok || !tokens.refresh_token) {
    finish('Google did not return a refresh token. See the terminal.', false);
    console.error('Token exchange failed:', tokens.error || tokenResponse.status, tokens.error_description || '');
    return;
  }
  saveEnv('GOOGLE_OAUTH_REFRESH_TOKEN', tokens.refresh_token);
  process.env.GOOGLE_OAUTH_REFRESH_TOKEN = tokens.refresh_token;
  finish('Signed in. You can close this tab and go back to the terminal.', true);
  console.log('\nSaved GOOGLE_OAUTH_REFRESH_TOKEN to backend/.env (not shown).');

  // Check that the reviews can be read.
  try {
    const { findLocationName, getBusinessProfileReviews } = await import('../services/googleBusinessProfile.service');
    const location = await findLocationName();
    console.log(`Business Profile listing found: ${location}`);
    const payload = await getBusinessProfileReviews();
    if (!payload) throw new Error('Google refused the reviews request (see the warning above).');
    console.log(`Reviews read: rating ${payload.rating ?? '?'}, ${payload.totalReviews ?? '?'} in total, ${payload.reviews.length} with text.`);
    console.log(`\nFor the live site, add GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET, GOOGLE_OAUTH_REFRESH_TOKEN` +
      ` (and GBP_LOCATION_NAME=${location}) to the server's environment variables.`);
  } catch (error) {
    console.error('\nSigned in, but reading reviews failed:', error instanceof Error ? error.message : error);
    console.error('Usual causes: Business Profile API access not yet approved by Google for this project (quota 0),' +
      ' an API not enabled, or this Google account does not manage the listing.');
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log('Opening Google sign-in. If no browser opens, visit this address:\n');
  console.log(authUrl + '\n');
  const opener = process.platform === 'win32' ? `start "" "${authUrl}"` : process.platform === 'darwin' ? `open "${authUrl}"` : `xdg-open "${authUrl}"`;
  exec(opener, () => undefined);
});
