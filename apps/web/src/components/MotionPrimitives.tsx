'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

/**
 * Slim compositor-only top navigation progress bar so clicking any Next.js Link
 * gives instant tactile feedback instead of feeling frozen.
 */
export function TopRouteProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [state, setState] = useState<'idle' | 'loading' | 'finishing'>('idle');
  const finishTimer = useRef<number | null>(null);

  useEffect(() => {
    if (state === 'loading') {
      setState('finishing');
      finishTimer.current = window.setTimeout(() => setState('idle'), 260);
    }
    // Intentionally triggers on every route or query change to complete the bar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, searchParams]);

  useEffect(() => {
    const onDocumentClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const anchor = (e.target as HTMLElement | null)?.closest('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute('href') || '';
      if (!href || href.startsWith('#') || anchor.target === '_blank') return;
      try {
        const dest = new URL(anchor.href, window.location.origin);
        if (dest.origin !== window.location.origin) return;
        if (dest.pathname === window.location.pathname && dest.search === window.location.search) return;
        if (finishTimer.current) window.clearTimeout(finishTimer.current);
        setState('loading');
      } catch {
        // ignore invalid href
      }
    };

    document.addEventListener('click', onDocumentClick, { capture: true });
    return () => {
      document.removeEventListener('click', onDocumentClick, { capture: true });
      if (finishTimer.current) window.clearTimeout(finishTimer.current);
    };
  }, []);

  if (state === 'idle') return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[90] h-[3px] overflow-hidden bg-transparent"
    >
      <div
        className={`h-full w-full origin-left bg-gradient-to-r from-[#2F6B2F] via-[#5D9253] to-[#FFCB3D] transition-transform duration-300 ease-out ${
          state === 'loading' ? 'scale-x-[0.72]' : 'scale-x-100 opacity-0'
        }`}
      />
    </div>
  );
}

/**
 * Lightweight route-change entrance animation wrapper. Skips wrapping /admin/* inside
 * the outer root layout so the Admin Console sidebar stays pinned during tab switches,
 * while pages or nested layouts can invoke it directly.
 */
export function PageTransition({
  children,
  className = '',
  transitionKey,
}: {
  children: React.ReactNode;
  className?: string;
  transitionKey?: string;
}) {
  const pathname = usePathname();
  const isAdminConsole = pathname?.startsWith('/admin') && pathname !== '/admin/login';
  const effectiveKey = transitionKey ?? (isAdminConsole ? 'admin-shell' : pathname ?? 'page');

  return (
    <div key={effectiveKey} className={`vromon-page-enter ${className}`}>
      {children}
    </div>
  );
}

/**
 * Hardware-accelerated scroll reveal wrapper using IntersectionObserver.
 * Animates only opacity & translate3d with optional stagger delay.
 */
export function Reveal({
  children,
  delayMs = 0,
  className = '',
}: {
  children: React.ReactNode;
  delayMs?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={delayMs ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={`transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
      } ${className}`}
    >
      {children}
    </div>
  );
}
