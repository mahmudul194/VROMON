'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AlertTriangle, ArrowRight, Info, Sparkles, X } from 'lucide-react';
import { useSiteCms } from '@/lib/cms';

export function AnnouncementBanner() {
  const pathname = usePathname();
  const cms = useSiteCms();
  const [dismissed, setDismissed] = useState(false);

  if (pathname?.startsWith('/admin')) return null;
  if (dismissed || !cms.announcement.enabled || !cms.announcement.message.trim()) return null;

  const isLanding = pathname === '/';
  const tone = cms.announcement.tone;

  const toneClasses =
    tone === 'warning'
      ? 'border-[#FFCB3D]/60 bg-[#FFF5D6] text-[#7A5A00]'
      : tone === 'success'
        ? 'border-[#2F6B2F] bg-[#2F6B2F] text-white'
        : 'border-[#D5E6CF] bg-[#EAF7E6] text-[#145219]';

  const Icon = tone === 'warning' ? AlertTriangle : tone === 'success' ? Sparkles : Info;

  return (
    <div
      className={`relative z-30 mx-auto w-full max-w-5xl px-4 sm:px-6 ${
        isLanding ? 'pt-28 -mb-20' : 'pt-3'
      }`}
    >
      <div
        role="region"
        aria-label="Travel advisory announcement"
        className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-[13px] font-semibold shadow-sm sm:rounded-full sm:px-5 ${toneClasses}`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <Icon className="h-4 w-4 shrink-0" />
          <span className="truncate sm:whitespace-normal">{cms.announcement.message}</span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {cms.announcement.link_label.trim() && cms.announcement.link_href.trim() && (
            <Link
              href={cms.announcement.link_href}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[12px] font-bold transition ${
                tone === 'success'
                  ? 'bg-[#FFCB3D] text-[#1F2A1F] hover:brightness-95'
                  : 'bg-white/90 text-[#1F2A1F] hover:bg-white'
              }`}
            >
              <span>{cms.announcement.link_label}</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          )}
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss announcement"
            className="flex h-6 w-6 items-center justify-center rounded-full opacity-75 transition hover:bg-black/10 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
