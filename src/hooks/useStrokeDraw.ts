import { RefObject, useLayoutEffect } from 'react';
import anime from 'animejs';

/**
 * Draws the SVG strokes inside a container the first time it scrolls into view (Anime.js).
 * Shapes are pre-hidden with stroke-dasharray/dashoffset; if anything fails
 * (no geometry support, reduced motion) the artwork simply stays visible.
 */
export function useStrokeDraw(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const shapes = Array.from(
      root.querySelectorAll<SVGGeometryElement>('path, circle, line, rect, polyline, polygon')
    );
    const lengths = new Map<SVGGeometryElement, number>();

    shapes.forEach((shape) => {
      try {
        const len = shape.getTotalLength();
        if (!len || !Number.isFinite(len)) return;
        lengths.set(shape, len);
        shape.style.strokeDasharray = String(len);
        shape.style.strokeDashoffset = String(len);
      } catch {
        // Shape has no geometry API — leave it as is.
      }
    });

    if (lengths.size === 0) return;

    const instances: anime.AnimeInstance[] = [];
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          observer.disconnect();
          lengths.forEach((len, shape) => {
            const proxy = { offset: len };
            instances.push(
              anime({
                targets: proxy,
                offset: 0,
                duration: 1100,
                delay: Array.from(lengths.keys()).indexOf(shape) * 45,
                easing: 'easeOutCubic',
                update: () => {
                  shape.style.strokeDashoffset = String(proxy.offset);
                },
                complete: () => {
                  shape.style.strokeDasharray = '';
                  shape.style.strokeDashoffset = '';
                }
              })
            );
          });
        });
      },
      { threshold: 0.35 }
    );

    observer.observe(root);
    return () => {
      observer.disconnect();
      instances.forEach((instance) => instance.pause());
    };
  }, [ref]);
}
