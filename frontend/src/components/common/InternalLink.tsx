import React from 'react';

type InternalLinkProps = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'onClick'> & {
  to: string;
  onNavigate: (path: string) => void;
};

/**
 * A real link (<a href>) to a page of this site that still changes page inside the app.
 * Search engines follow href links but not buttons, so links between public pages should use this.
 * Ctrl/Cmd/Shift-click and middle-click keep their usual browser behaviour (new tab or window).
 */
export const InternalLink: React.FC<InternalLinkProps> = ({ to, onNavigate, children, ...rest }) => (
  <a
    {...rest}
    href={to}
    onClick={(e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      onNavigate(to);
    }}
  >
    {children}
  </a>
);
