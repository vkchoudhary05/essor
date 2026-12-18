import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, ExternalLink, Flag, MapPin, PenLine, Star } from 'lucide-react';
import { BackendApiService, GoogleReviewsPayload } from '../../services/api';

/** ESSOR's public Google Business Profile (Place ID is a public identifier, not a secret). */
const ESSOR_PLACE_ID = 'ChIJDz2XLlLXCDkRD3FzxRvuysQ';
const ESSOR_REVIEWS_URL = `https://www.google.com/maps/search/?api=1&query=Essor%20Compliance%20Solutions%20Dehradun&query_place_id=${ESSOR_PLACE_ID}`;
const ESSOR_WRITE_REVIEW_URL = `https://search.google.com/local/writereview?placeid=${ESSOR_PLACE_ID}`;
/** Google's free, key-less map embed. Its place card shows the live star rating and review count. */
const ESSOR_MAP_EMBED_URL = 'https://maps.google.com/maps?q=Essor%20Compliance%20Solutions%20Dehradun&hl=en&z=15&output=embed';

/** Google's "G" mark, used as the attribution Google asks for next to its reviews. */
const GoogleG: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);

/** "Google Maps" attribution text as Google's policy specifies: unchanged, not translated, Roboto 12-16px. */
const GoogleMapsAttribution: React.FC = () => (
  <span
    translate="no"
    className="notranslate whitespace-nowrap"
    style={{ fontFamily: 'Roboto, Arial, sans-serif', fontWeight: 400, fontSize: 12, color: '#5E5E5E' }}
  >
    Google Maps
  </span>
);

const Stars: React.FC<{ value: number; size?: string }> = ({ value, size = 'h-4 w-4' }) => (
  <span className="inline-flex items-center gap-0.5" role="img" aria-label={`${value.toFixed(1)} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((i) => {
      const fill = Math.max(0, Math.min(1, value - (i - 1)));
      return (
        <span key={i} className={`relative inline-block ${size}`}>
          <Star className={`absolute inset-0 ${size} text-neutral-300`} fill="currentColor" strokeWidth={0} />
          <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
            <Star className={`${size} text-[#FBBC04]`} fill="currentColor" strokeWidth={0} />
          </span>
        </span>
      );
    })}
  </span>
);

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'G';

const ReviewCard: React.FC<{ review: GoogleReviewsPayload['reviews'][number] }> = ({ review }) => {
  const [expanded, setExpanded] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);
  const long = review.text.length > 220;

  const name = review.authorUrl ? (
    <a href={review.authorUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">
      {review.author}
    </a>
  ) : (
    review.author
  );

  return (
    <article className="w-[85%] shrink-0 snap-start sm:w-auto flex flex-col rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
      <header className="flex items-center gap-3">
        {review.authorPhoto && !photoFailed ? (
          <img
            src={review.authorPhoto}
            alt=""
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setPhotoFailed(true)}
            className="h-10 w-10 shrink-0 rounded-full object-cover bg-neutral-100"
          />
        ) : (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EAF4FB] text-sm font-black text-[#012B53]">
            {initials(review.author)}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-neutral-900">{name}</p>
          {review.relativeTime && <p className="text-xs text-neutral-500">{review.relativeTime}</p>}
        </div>
        <GoogleG className="h-5 w-5 shrink-0" />
      </header>
      <div className="mt-3">
        <Stars value={review.rating} />
      </div>
      <p className={`mt-2 mb-2 text-sm leading-relaxed text-neutral-700 whitespace-pre-line ${!expanded && long ? 'line-clamp-5' : ''}`}>
        {review.text}
      </p>
      {long && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-1 self-start min-h-8 text-xs font-bold text-[#0C5A91] hover:underline cursor-pointer"
        >
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}
      {review.translated && <p className="mt-1 text-xs italic text-neutral-500">Translated by Google</p>}
      {review.ownerReply && (
        <div className="mt-2 rounded-xl border-l-4 border-[#75B72B] bg-[#F3FAEC] px-3 py-2">
          <p className="text-xs font-bold text-[#1F5A12]">Reply from ESSOR</p>
          <p className="mt-0.5 line-clamp-3 text-xs leading-relaxed text-neutral-700">{review.ownerReply}</p>
        </div>
      )}
      {(review.googleMapsUri || review.flagUri) && (
        <footer className="mt-auto pt-3 flex items-center justify-between gap-3 border-t border-neutral-100 text-xs">
          {review.googleMapsUri && (
            <a
              href={review.googleMapsUri}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-9 items-center gap-1 font-bold text-[#0C5A91] hover:underline"
            >
              View on Google Maps <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
          {review.flagUri && (
            <a
              href={review.flagUri}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-9 items-center gap-1 text-neutral-500 hover:text-neutral-800"
              aria-label={`Report the review by ${review.author} to Google`}
            >
              <Flag className="h-3.5 w-3.5" aria-hidden="true" /> Report
            </a>
          )}
        </footer>
      )}
    </article>
  );
};

/**
 * Fallback when live review cards are unavailable: Google's own map card (live rating and review
 * count, straight from Google) with links to read every review and to write one.
 */
const GoogleMapReviews: React.FC<{ rating?: number; totalReviews?: number }> = ({ rating, totalReviews }) => (
  <section id="google-reviews" aria-labelledby="google-reviews-title" className="py-10 sm:py-14 bg-white border-b border-emerald-900/10">
    <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
      <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-10">
        <div>
          <p className="inline-flex items-center gap-1.5 text-sm font-bold text-[#3E7D25]">
            <GoogleG className="h-4 w-4" /> Reviews from Google
          </p>
          <h2 id="google-reviews-title" className="mt-2 text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#012B53] tracking-tight">
            What our clients and learners say
          </h2>
          {typeof rating === 'number' && rating > 0 ? (
            <div className="mt-4 inline-flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-amber-200 bg-gradient-to-r from-[#FFF8E6] to-white px-5 py-4 shadow-xs">
              <span className="text-5xl font-black leading-none text-neutral-900 tabular-nums">{rating.toFixed(1)}</span>
              <span>
                <Stars value={rating} size="h-6 w-6" />
                {typeof totalReviews === 'number' && (
                  <span className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-neutral-700">
                    <GoogleG className="h-4 w-4" />
                    {totalReviews.toLocaleString('en-IN')} Google review{totalReviews === 1 ? '' : 's'}
                  </span>
                )}
              </span>
            </div>
          ) : null}
          <p className="mt-4 text-sm sm:text-base leading-relaxed text-neutral-600">
            Food businesses and students rate ESSOR on Google. Read what they say, or share your own experience.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <a
              href={ESSOR_REVIEWS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 min-h-11 px-5 rounded-xl text-sm font-bold shadow-sm"
              style={{ background: '#012B53', color: '#FFFFFF' }}
            >
              <Star className="h-4 w-4 fill-[#FBBC04] text-[#FBBC04]" aria-hidden="true" /> Read our Google reviews
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href={ESSOR_WRITE_REVIEW_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 min-h-11 px-5 rounded-xl border border-[#012B53]/20 bg-white text-sm font-bold text-[#012B53] hover:bg-[#EAF4FB]"
            >
              <PenLine className="h-4 w-4" aria-hidden="true" /> Write a review
            </a>
          </div>
          <p className="mt-4 inline-flex items-start gap-1.5 text-xs text-neutral-500">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#3E7D25]" aria-hidden="true" />
            Doon IT Park, Sahastradhara Road, Dehradun, Uttarakhand
          </p>
        </div>
        <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100 shadow-sm">
          <iframe
            src={ESSOR_MAP_EMBED_URL}
            title="ESSOR Compliance Solutions on Google Maps, with our Google rating"
            className="block h-[300px] w-full sm:h-[360px]"
            style={{ border: 0 }}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>
      </div>
    </div>
  </section>
);

/**
 * Home page: the business's live Google rating and latest reviews (fetched fresh by our server from
 * the Google Places API, as Google's policies require). Reviews load only when the visitor scrolls
 * near this spot, because every load is a billed Google call. Renders nothing without reviews.
 */
export const GoogleReviewsSection: React.FC = () => {
  const [data, setData] = useState<GoogleReviewsPayload | null>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const target = sentinelRef.current;
    if (!target) return;
    let active = true;
    let requested = false;
    const load = () => {
      if (requested) return;
      requested = true;
      BackendApiService.getGoogleReviews()
        .then((payload) => {
          if (active) setData(payload);
        })
        .catch(() => {
          if (active) setData({ configured: false, reviews: [] } as unknown as GoogleReviewsPayload);
        });
    };
    if (!('IntersectionObserver' in window)) {
      load();
      return () => {
        active = false;
      };
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          load();
        }
      },
      { rootMargin: '600px 0px' }
    );
    observer.observe(target);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, []);

  // Not loaded yet: an empty marker that starts the load when the visitor scrolls near it.
  if (!data) return <div ref={sentinelRef} aria-hidden="true" />;
  // No live review cards (API key not set up, limit reached or Google unavailable): show the Google map card.
  if (!data.configured || !data.reviews.length) return <GoogleMapReviews rating={data.rating} totalReviews={data.totalReviews} />;

  return (
    <section id="google-reviews" aria-labelledby="google-reviews-title" className="py-10 sm:py-14 bg-white border-b border-emerald-900/10">
      <div className="max-w-7xl 2xl:max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
        <header className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div>
            <p className="inline-flex items-center gap-1.5 text-sm font-bold text-[#3E7D25]">
              <GoogleG className="h-4 w-4" /> Reviews from Google
            </p>
            <h2 id="google-reviews-title" className="mt-2 text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#012B53] tracking-tight">
              What our clients and learners say
            </h2>
            {typeof data.rating === 'number' && (
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-3xl font-black text-neutral-900 tabular-nums">{data.rating.toFixed(1)}</span>
                <Stars value={data.rating} size="h-5 w-5" />
                {typeof data.totalReviews === 'number' && (
                  <span className="text-sm text-neutral-600">
                    based on {data.totalReviews.toLocaleString('en-IN')} Google review{data.totalReviews === 1 ? '' : 's'}
                  </span>
                )}
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {data.mapsUrl && (
              <a
                href={data.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 min-h-11 px-5 rounded-xl border border-[#012B53]/20 bg-white text-sm font-bold text-[#012B53] hover:bg-[#EAF4FB]"
              >
                See all on Google <ArrowRight className="h-4 w-4" />
              </a>
            )}
            {data.writeReviewUrl && (
              <a
                href={data.writeReviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 min-h-11 px-5 rounded-xl text-sm font-bold shadow-sm"
                style={{ background: '#012B53', color: '#FFFFFF' }}
              >
                <PenLine className="h-4 w-4" /> Write a review
              </a>
            )}
          </div>
        </header>

        {/* Phones: swipeable row. Larger screens: grid. */}
        <div className="-mx-4 px-4 sm:mx-0 sm:px-0 flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-px-4 sm:scroll-px-0 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:overflow-visible">
          {data.reviews.slice(0, 6).map((review, i) => (
            <ReviewCard key={`${review.author}-${review.publishTime || i}`} review={review} />
          ))}
        </div>

        <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-500">
          <span>
            {data.source === 'business-profile'
              ? 'Reviews from our Google Business Profile, shown unedited.'
              : 'Showing up to 5 reviews in Google\'s "most relevant" order, unedited.'}{' '}
            Reviews aren't verified by Google.
          </span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span className="inline-flex items-center gap-1">
            Source: <GoogleMapsAttribution />
          </span>
        </p>
      </div>
    </section>
  );
};
