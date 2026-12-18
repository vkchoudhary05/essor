/**
 * Live Google reviews for the home page. First choice: the Google Business Profile API (owner sign-in,
 * every review with text; see googleBusinessProfile.service.ts). Fallback: the Google Places API (New)
 * Place Details endpoint
 * (GET https://places.googleapis.com/v1/places/PLACE_ID with an X-Goog-FieldMask).
 *
 * Server settings:
 *   GOOGLE_PLACES_API_KEY        key with "Places API (New)" enabled and allowed (stays on the server)
 *   GOOGLE_PLACE_ID              the business's Place ID (may be stored indefinitely per Google's terms)
 *   GOOGLE_REVIEWS_DAILY_LIMIT   optional, default 300: Google calls allowed per day (cost guard)
 *
 * Google's Places policies allow caching only place IDs (and lat/lng for 30 days): review text and
 * ratings must be fetched fresh, so nothing is stored here. Calls that arrive at the same moment
 * share one request, and a daily limit keeps the bill predictable (a request with `reviews` is the
 * "Place Details Enterprise + Atmosphere" SKU: a monthly free cap, then billed per 1,000).
 */

import { getBusinessProfileReviews } from './googleBusinessProfile.service';

export interface GoogleReview {
  author: string;
  authorUrl?: string;
  authorPhoto?: string;
  rating: number;
  text: string;
  /** True when Google translated the review (its original language differs). */
  translated?: boolean;
  relativeTime?: string;
  publishTime?: string;
  /** Link to this review on Google Maps (required by Google's display policy). */
  googleMapsUri?: string;
  /** Link to report the review to Google. */
  flagUri?: string;
  /** ESSOR's public reply to the review (Business Profile API only). */
  ownerReply?: string;
}

export interface GoogleReviewsPayload {
  configured: boolean;
  /** Where the reviews came from: the owner's Business Profile API or the public Places API. */
  source?: 'business-profile' | 'places';
  placeName?: string;
  rating?: number;
  totalReviews?: number;
  mapsUrl?: string;
  writeReviewUrl?: string;
  reviews: GoogleReview[];
  fetchedAt?: string;
}

let inFlight: Promise<GoogleReviewsPayload> | null = null;
let usage = { day: '', count: 0 };
let warnedLimit = '';

const httpsOnly = (value: unknown): string | undefined =>
  typeof value === 'string' && /^https:\/\//i.test(value) ? value : undefined;

function dailyLimit(): number {
  const configured = Number(process.env.GOOGLE_REVIEWS_DAILY_LIMIT);
  return Number.isFinite(configured) && configured >= 0 ? configured : 300;
}

/** Counts a Google call against today's limit; false when the limit is reached. */
function takeDailyAllowance(): boolean {
  const today = new Date().toISOString().slice(0, 10);
  if (usage.day !== today) usage = { day: today, count: 0 };
  if (usage.count >= dailyLimit()) {
    if (warnedLimit !== today) {
      console.warn(`[Google reviews] Daily limit of ${dailyLimit()} Google calls reached; reviews are hidden until tomorrow.`);
      warnedLimit = today;
    }
    return false;
  }
  usage.count += 1;
  return true;
}

async function fetchFromGoogle(apiKey: string, placeId: string): Promise<GoogleReviewsPayload> {
  const url = `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=en`;
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      // No spaces allowed in the field mask.
      'X-Goog-FieldMask': 'displayName,rating,userRatingCount,googleMapsUri,reviews'
    },
    signal: AbortSignal.timeout(8000)
  });
  if (!response.ok) {
    // Google's error body names the problem (key restrictions, API not enabled); it holds no secrets.
    const detail = (await response.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300);
    throw new Error(`Google Places API returned ${response.status}: ${detail}`);
  }
  const place = (await response.json()) as any;

  const reviews: GoogleReview[] = (Array.isArray(place.reviews) ? place.reviews : [])
    .map((r: any) => {
      const shownLanguage = r?.text?.languageCode;
      const originalLanguage = r?.originalText?.languageCode;
      return {
        author: String(r?.authorAttribution?.displayName || 'Google user').slice(0, 80),
        authorUrl: httpsOnly(r?.authorAttribution?.uri),
        authorPhoto: httpsOnly(r?.authorAttribution?.photoUri),
        rating: Math.max(0, Math.min(5, Number(r?.rating) || 0)),
        text: String(r?.text?.text || r?.originalText?.text || '').trim().slice(0, 1200),
        translated: Boolean(shownLanguage && originalLanguage && shownLanguage !== originalLanguage),
        relativeTime: typeof r?.relativePublishTimeDescription === 'string' ? r.relativePublishTimeDescription : undefined,
        publishTime: typeof r?.publishTime === 'string' ? r.publishTime : undefined,
        googleMapsUri: httpsOnly(r?.googleMapsUri),
        flagUri: httpsOnly(r?.flagContentUri)
      };
    })
    .filter((r: GoogleReview) => r.text.length > 0);

  return {
    configured: true,
    source: 'places',
    placeName: typeof place?.displayName?.text === 'string' ? place.displayName.text : undefined,
    rating: typeof place.rating === 'number' ? place.rating : undefined,
    totalReviews: typeof place.userRatingCount === 'number' ? place.userRatingCount : undefined,
    mapsUrl: httpsOnly(place.googleMapsUri),
    writeReviewUrl: `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`,
    reviews,
    fetchedAt: new Date().toISOString()
  };
}

export class GoogleReviewsService {
  static async getReviews(): Promise<GoogleReviewsPayload> {
    // The owner's Business Profile API gives every review with its text; use it when it is set up.
    const fromBusinessProfile = await getBusinessProfileReviews();
    if (fromBusinessProfile && fromBusinessProfile.reviews.length) return fromBusinessProfile;

    const apiKey = process.env.GOOGLE_PLACES_API_KEY?.trim();
    const placeId = process.env.GOOGLE_PLACE_ID?.trim();
    if (!apiKey || !placeId) return { configured: false, reviews: [] };

    // Requests arriving together share one Google call (nothing is kept afterwards).
    if (inFlight) return inFlight;
    if (!takeDailyAllowance()) return { configured: true, reviews: [] };

    inFlight = fetchFromGoogle(apiKey, placeId)
      .catch((error) => {
        console.warn('[Google reviews]', error instanceof Error ? error.message : error);
        return { configured: true, reviews: [] } as GoogleReviewsPayload;
      })
      .finally(() => {
        inFlight = null;
      });
    return inFlight;
  }
}
