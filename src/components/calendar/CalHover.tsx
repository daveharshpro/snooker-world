'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/**
 * Hovering or focusing any piece of an entry window or tournament lights up every piece of it
 * (a window can run across several weeks) and dims the rest, so one span is easy to follow.
 */
export function CalHover({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    let cur: string | null = null;
    const set = (k: string | null) => {
      if (k === cur) return;
      if (cur) root.querySelectorAll(`[data-k="${CSS.escape(cur)}"]`).forEach((e) => e.classList.remove('is-hot'));
      cur = k;
      if (k) root.querySelectorAll(`[data-k="${CSS.escape(k)}"]`).forEach((e) => e.classList.add('is-hot'));
      root.classList.toggle('has-hot', !!k);
    };
    const pick = (e: Event) => set((e.target as Element | null)?.closest?.('[data-k]')?.getAttribute('data-k') ?? null);
    const clear = () => set(null);
    const blur = (e: FocusEvent) => { if (!root.contains(e.relatedTarget as Node | null)) set(null); };
    root.addEventListener('pointerover', pick);
    root.addEventListener('pointerleave', clear);
    root.addEventListener('focusin', pick);
    root.addEventListener('focusout', blur);
    return () => {
      root.removeEventListener('pointerover', pick);
      root.removeEventListener('pointerleave', clear);
      root.removeEventListener('focusin', pick);
      root.removeEventListener('focusout', blur);
    };
  }, []);
  return <div ref={ref} className={className}>{children}</div>;
}
