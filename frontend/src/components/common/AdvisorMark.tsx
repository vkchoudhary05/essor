import React, { useId } from 'react';

interface AdvisorMarkProps {
  className?: string;
  /** Draws the rounded-square background. Off for use on an existing tile. */
  withBackground?: boolean;
}

/**
 * ESSOR AI mark: a food-safety shield with a leaf and an AI spark, drawn in the
 * brand navy and green. Used for the assistant launcher, header and messages.
 */
export const AdvisorMark: React.FC<AdvisorMarkProps> = ({ className = 'h-10 w-10', withBackground = true }) => {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 48 48" className={className} role="img" aria-label="ESSOR AI">
      <defs>
        <linearGradient id={`bg-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0C5A91" />
          <stop offset="100%" stopColor="#012B53" />
        </linearGradient>
        <linearGradient id={`leaf-${id}`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#3E7D25" />
          <stop offset="100%" stopColor="#A4D65E" />
        </linearGradient>
      </defs>
      {withBackground && <rect x="0" y="0" width="48" height="48" rx="13" fill={`url(#bg-${id})`} />}
      {/* Shield */}
      <path
        d="M22 9.5 33 13.6v9.1c0 7.4-4.7 12.9-11 15.3-6.3-2.4-11-7.9-11-15.3v-9.1z"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Leaf */}
      <path d="M16.6 28.4c0-6.6 4.6-10.4 11.6-10.6-.2 7.2-4.2 11.4-10.6 11.4z" fill={`url(#leaf-${id})`} />
      <path d="M17.2 28.8c2.2-3.4 4.6-5.6 8-7.4" stroke="#012B53" strokeWidth="1.1" strokeLinecap="round" fill="none" />
      {/* AI spark */}
      <path
        d="M37 7.5c.5 2.6 1.6 3.7 4.2 4.2-2.6.5-3.7 1.6-4.2 4.2-.5-2.6-1.6-3.7-4.2-4.2 2.6-.5 3.7-1.6 4.2-4.2z"
        fill="#B7E56F"
      />
      <circle cx="39.6" cy="19" r="1.3" fill="#B7E56F" opacity="0.8" />
    </svg>
  );
};

export default AdvisorMark;
