import { useEffect, useState } from 'react';

/**
 * True once the element has come near the viewport (it stays true).
 * Used to lazy-load rows further down the page.
 */
export function useInView(ref, { rootMargin = '400px 0px', once = true } = {}) {
  const [inView, setInView] = useState(() => typeof IntersectionObserver === 'undefined');

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === 'undefined') return undefined;
    if (once && inView) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          if (once) observer.disconnect();
        } else if (!once) {
          setInView(false);
        }
      },
      { rootMargin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, rootMargin, once, inView]);

  return inView;
}
