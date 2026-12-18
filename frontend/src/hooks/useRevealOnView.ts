import { RefObject, useEffect } from 'react';
import gsap from 'gsap';

/**
 * Fades an element's children in the first time it scrolls into view.
 * Content stays visible until then, so nothing can get stuck hidden (a GSAP scroll trigger measured
 * before images and data finish loading can miss its moment and leave content at opacity 0).
 */
export function useRevealOnView(
  ref: RefObject<HTMLElement | null>,
  from: gsap.TweenVars = { opacity: 0, y: 25 },
  deps: unknown[] = []
): void {
  useEffect(() => {
    const el = ref.current;
    if (!el?.children.length || typeof IntersectionObserver === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let tween: gsap.core.Tween | undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        tween = gsap.from(el.children, { duration: 0.6, stagger: 0.08, ease: 'power2.out', clearProps: 'opacity,transform', ...from });
      },
      { rootMargin: '0px 0px -8% 0px' }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      tween?.progress(1).kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
