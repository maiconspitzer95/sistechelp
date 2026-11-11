const INTERACTIVE = '.sic-glass-interactive';

/** Brilho especular que acompanha o ponteiro nos elementos de vidro interativos. */
export function trackGlassPointer(): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let frame = 0;
  document.addEventListener(
    'pointermove',
    (e) => {
      const el = e.target instanceof Element ? (e.target.closest(INTERACTIVE) as HTMLElement | null) : null;
      if (!el || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${e.clientX - r.left}px`);
        el.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    },
    { passive: true },
  );
}
