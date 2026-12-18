/**
 * ESSOR's own Google reviews from the Google Business Profile API (the owner's API, free of charge).
 * Unlike the Places API, it returns every review with its text, because the business owner signs in.
 *
 * Server settings (all stay on the server; never sent to the browser):
 *   GOOGLE_OAUTH_CLIENT_ID        OAuth client ("Desktop app") from Google Cloud Console
 *   GOOGLE_OAUTH_CLIENT_SECRET    its secret
 *   GOOGLE_OAUTH_REFRESH_TOKEN    created once by `npm run google:auth` (owner signs in)
 *   GOOGLE_PLACE_ID               picks the right listing when the account has several
 *   GBP_LOCATION_NAME             optional, e.g. "accounts/123/locations/456" (skips the lookup)
 *
 * The Google Cloud project needs Business Profile API access approved by Google, with
 * "My Business Account Management API", "My Business Business Information API" and
 * "Google My Business API" enabled.
 */
import type { GoogleReview, GoogleReviewsPayload } from './googleReviews.service';

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const CACHE_MS = 6 * 60 * 60 * 1000; // reviews change slowly; this keeps API use tiny
const STARS: Record<string, number> = { ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5 };

let accessToken: { value: string; expiresAt: number } | null = null;
let locationName: string | null = null;
let cache: { payload: GoogleReviewsPayload; expiresAt: number } | null = null;
let inFlight: Promise<GoogleReviewsPayload | null> | null = null;
let failedUntil = 0; // after a failure, wait before asking Google again

const env = (name: string) => process.env[name]?.trim() || '';

export const isBusinessProfileConfigured = () =>
  Boolean(env('GOOGLE_OAUTH_CLIENT_ID') && env('GOOGLE_OAUTH_CLIENT_SECRET') && env('GOOGLE_OAUTH_REFRESH_TOKEN'));

async function getAccessToken(): Promise<string> {
  if (accessToken && accessToken.expiresAt > Date.now() + 60_000) return accessToken.value;
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env('GOOGLE_OAUTH_CLIENT_ID'),
      client_secret: env('GOOGLE_OAUTH_CLIENT_SECRET'),
      refresh_token: env('GOOGLE_OAUTH_REFRESH_TOKEN'),
      grant_type: 'refresh_token'
    }),
    signal: AbortSignal.timeout(8000)
  });
  const body = (await response.json().catch(() => ({}))) as any;
  if (!response.ok || !body.access_token) {
    // Google's error code only (e.g. invalid_grant when the sign-in expired); no secrets.
    throw new Error(`Google sign-in refresh failed: ${body.error || response.status}`);
  }
  accessToken = { value: body.access_token, expiresAt: Date.now() + Number(body.expires_in || 3600) * 1000 };
  return accessToken.value;
}

async function googleGet(url: string): Promise<any> {
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${await getAccessToken()}` },
    signal: AbortSignal.timeout(10000)
  });
  if (!response.ok) {
    const detail = (await response.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300);
    throw new Error(`Google Business Profile API returned ${response.status} for ${new URL(url).pathname}: ${detail}`);
  }
  return response.json();
}

/** Finds "accounts/X/locations/Y" for ESSOR: the listing whose Place ID matches, else the only one. */
export async function findLocationName(): Promise<string> {
  if (env('GBP_LOCATION_NAME')) return env('GBP_LOCATION_NAME');
  if (locationName) return locationName;
  const wantedPlaceId = env('GOOGLE_PLACE_ID');
  const accounts = (await googleGet('https://mybusinessaccountmanagement.googleapis.com/v1/accounts')).accounts || [];
  const found: { name: string; placeId?: string }[] = [];
  for (const account of accounts) {
    const url = `https://mybusinessbusinessinformation.googleapis.com/v1/${account.name}/locations?readMask=name,title,metadata&pageSize=100`;
    const locations = (await googleGet(url)).locations || [];
    for (const location of locations) {
      // location.name is "locations/Y"; the reviews API wants "accounts/X/locations/Y".
      found.push({ name: `${account.name}/${location.name}`, placeId: location.metadata?.placeId });
    }
  }
  const match = found.find((l) => wantedPlaceId && l.placeId === wantedPlaceId) || (found.length === 1 ? found[0] : undefined);
  if (!match) {
    throw new Error(`No Business Profile listing matched GOOGLE_PLACE_ID (the signed-in account manages ${found.length} listing(s)).`);
  }
  locationName = match.name;
  return locationName;
}

/**
 * Google stores translated comments as "(Translated by Google) <English> (Original) <original>".
 * The site is in English, so show the English text and mark it as translated.
 */
function cleanComment(comment: unknown): { text: string; translated: boolean } {
  const raw = typeof comment === 'string' ? comment.trim() : '';
  if (!raw.startsWith('(Translated by Google)')) return { text: raw, translated: false };
  const english = raw.replace(/^\(Translated by Google\)\s*/, '').split('(Original)')[0].trim();
  return { text: english, translated: true };
}

async function fetchReviews(): Promise<GoogleReviewsPayload> {
  const location = await findLocationName();
  const data = await googleGet(`https://mybusiness.googleapis.com/v4/${location}/reviews?pageSize=50&orderBy=updateTime%20desc`);
  const placeId = env('GOOGLE_PLACE_ID');

  const reviews: GoogleReview[] = (Array.isArray(data.reviews) ? data.reviews : [])
    .map((r: any) => {
      const { text, translated } = cleanComment(r?.comment);
      return {
        author: r?.reviewer?.isAnonymous ? 'A Google user' : String(r?.reviewer?.displayName || 'Google user').slice(0, 80),
        authorPhoto: typeof r?.reviewer?.profilePhotoUrl === 'string' && /^https:\/\//.test(r.reviewer.profilePhotoUrl) ? r.reviewer.profilePhotoUrl : undefined,
        rating: STARS[r?.starRating] || 0,
        text: text.slice(0, 1200),
        translated,
        publishTime: typeof r?.createTime === 'string' ? r.createTime : undefined,
        ownerReply: typeof r?.reviewReply?.comment === 'string' ? r.reviewReply.comment.trim().slice(0, 800) : undefined
      } as GoogleReview;
    })
    // Show reviews that have words and a good rating first; star-only reviews have nothing to read.
    .filter((r: GoogleReview) => r.text.length > 0 && r.rating > 0)
    .sort((a: GoogleReview, b: GoogleReview) => b.rating - a.rating || String(b.publishTime).localeCompare(String(a.publishTime)));

  const mapsUrl = placeId
    ? `https://www.google.com/maps/search/?api=1&query=Essor%20Compliance%20Solutions&query_place_id=${encodeURIComponent(placeId)}`
    : undefined;

  return {
    configured: true,
    source: 'business-profile',
    rating: typeof data.averageRating === 'number' ? Math.round(data.averageRating * 10) / 10 : undefined,
    totalReviews: typeof data.totalReviewCount === 'number' ? data.totalReviewCount : undefined,
    mapsUrl,
    writeReviewUrl: placeId ? `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}` : undefined,
    reviews,
    fetchedAt: new Date().toISOString()
  };
}

/** Reviews from the Business Profile API, or null when it is not set up or Google refuses. */
export async function getBusinessProfileReviews(): Promise<GoogleReviewsPayload | null> {
  if (!isBusinessProfileConfigured()) return null;
  if (cache && cache.expiresAt > Date.now()) return cache.payload;
  if (failedUntil > Date.now()) return cache?.payload ?? null;
  if (inFlight) return inFlight;
  inFlight = fetchReviews()
    .then((payload) => {
      cache = { payload, expiresAt: Date.now() + CACHE_MS };
      return payload;
    })
    .catch((error) => {
      console.warn('[Google Business Profile]', error instanceof Error ? error.message : error);
      failedUntil = Date.now() + 10 * 60 * 1000;
      return cache?.payload ?? null; // keep showing the last good reviews if Google has a hiccup
    })
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}
