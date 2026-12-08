'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Compass, Landmark, Lock, MapPin, Search, Sparkles } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { VromonCompassLoader } from '@/components/VromonCompassLoader';

const DIVISIONS = [
  'All',
  'Dhaka',
  'Chattogram',
  'Sylhet',
  'Khulna',
  'Rajshahi',
  'Barishal',
  'Rangpur',
  'Mymensingh',
];

const PREFERRED_PRIMARY_NAMES = new Set([
  "Cox's Bazar",
  'Kaptai Lake & Rangamati',
  'Sunamganj',
  'Historic Mosque City of Bagerhat',
  'Netrokona',
  'Naogaon',
]);

export default function ExploreDistrictsPage() {
  const [destinations, setDestinations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeDivision, setActiveDivision] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    setLoading(true);
    apiFetch<any[]>('/destinations')
      .then((list) => {
        setDestinations(Array.isArray(list) ? list : []);
      })
      .catch(() => setDestinations([]))
      .finally(() => setLoading(false));
  }, []);

  // Represent all 64 unique Bangladesh districts (no pricing or budget data exposed)
  const districts = useMemo(() => {
    const byDistrict = new Map<string, any>();
    for (const d of destinations) {
      const distName = (d.district || d.name || '').trim();
      if (!distName) continue;
      const existing = byDistrict.get(distName);
      if (!existing || PREFERRED_PRIMARY_NAMES.has(d.name)) {
        byDistrict.set(distName, d);
      }
    }
    return Array.from(byDistrict.values()).sort((a, b) =>
      String(a.district || a.name).localeCompare(String(b.district || b.name)),
    );
  }, [destinations]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return districts.filter((d) => {
      const matchDiv = activeDivision === 'All' || d.division === activeDivision;
      if (!matchDiv) return false;
      if (!q) return true;
      const tagText = Array.isArray(d.tags) ? d.tags.join(' ').toLowerCase() : '';
      return (
        String(d.district || '').toLowerCase().includes(q) ||
        String(d.name || '').toLowerCase().includes(q) ||
        String(d.name_bn || '').includes(searchTerm.trim()) ||
        String(d.description || '').toLowerCase().includes(q) ||
        tagText.includes(q)
      );
    });
  }, [districts, activeDivision, searchTerm]);

  if (loading) {
    return (
      <VromonCompassLoader
        size="page"
        label="Loading 64 Bangladesh districts..."
        sublabel="Preparing regional heritage, landmarks, and famous attractions"
      />
    );
  }

  return (
    <div className="mx-auto max-w-[1260px] space-y-8 px-4 py-10 pb-24 sm:px-6 lg:px-8">
      {/* Header Banner */}
      <section className="rounded-[32px] border border-[#D5E6CF] bg-white p-7 shadow-soft sm:p-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF7E6] px-3.5 py-1 text-[13px] font-semibold uppercase tracking-[0.06em] text-[#145219]">
              <Landmark className="h-3.5 w-3.5 text-[#2F6B2F]" />
              Heritage &amp; Culture Directory
            </span>
            <h1 className="text-[36px] font-extrabold leading-[1.06] tracking-[-0.03em] text-[#1F2A1F] md:text-[52px]">
              Explore all {districts.length || 64} districts of Bangladesh.
            </h1>
            <p className="text-[16px] leading-relaxed text-[#41493E]">
              Discover iconic landmarks, historical heritage sites, rivers, hills, and cultural
              stories across every zila. Sign in anytime to unlock exact BDT cost estimates and AI
              budget feasibility.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <Link
              href="/register"
              className="vromon-press inline-flex h-12 items-center gap-2.5 rounded-full bg-[#2F6B2F] pl-6 pr-2.5 text-[15px] font-semibold text-white shadow-sm transition hover:bg-[#145219]"
            >
              <span>Unlock Cost &amp; AI Planner</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FFCB3D] text-[#1F2A1F]">
                <ArrowRight className="h-4 w-4" strokeWidth={2.4} />
              </span>
            </Link>
          </div>
        </div>

        {/* Search & Division Filter Bar */}
        <div className="mt-7 flex flex-col gap-4 border-t border-[#E5F0E0] pt-6 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-2">
            {DIVISIONS.map((div) => (
              <button
                key={div}
                type="button"
                onClick={() => setActiveDivision(div)}
                className={`rounded-full px-4 py-1.5 text-[14px] font-semibold transition ${
                  activeDivision === div
                    ? 'bg-[#2F6B2F] text-white shadow-sm'
                    : 'border border-[#D5E6CF] bg-[#F6FAF3] text-[#557945] hover:bg-[#EAF7E6] hover:text-[#1F2A1F]'
                }`}
              >
                {div}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5D9253]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search district or heritage..."
              className="h-11 w-full rounded-full border border-[#D5E6CF] bg-[#F6FAF3] pl-11 pr-4 text-[14px] text-[#1F2A1F] focus:border-[#2F6B2F] focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* District Cards Grid — Strictly Famous Landmarks & Heritage (No Pricing/Costs) */}
      <div className="flex items-center justify-between px-1">
        <p className="text-[15px] font-bold text-[#1F2A1F]">
          Showing {filtered.length} district{filtered.length === 1 ? '' : 's'}
        </p>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-[14px] font-medium text-[#557945] shadow-sm">
          <Lock className="h-3.5 w-3.5 text-[#2F6B2F]" />
          Sign in to unlock fares &amp; budget plans
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[28px] border border-[#D5E6CF] bg-white p-12 text-center shadow-sm">
          <Compass className="mx-auto h-10 w-10 text-[#5D9253]" />
          <h2 className="mt-3 text-[24px] font-bold text-[#1F2A1F]">No matching districts</h2>
          <p className="mt-1 text-[15px] text-[#557945]">
            Try clearing your search filter or picking another division.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              setActiveDivision('All');
            }}
            className="mt-5 rounded-full bg-[#2F6B2F] px-6 py-2.5 text-[14px] font-bold text-white hover:bg-[#145219]"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((dest) => {
            const districtLabel = dest.district || dest.name;
            const tags: string[] = Array.isArray(dest.tags) ? dest.tags.slice(0, 3) : [];
            return (
              <Link
                key={dest.destination_id}
                href={`/destinations/${dest.destination_id}`}
                className="vromon-card-hover group flex flex-col justify-between overflow-hidden rounded-[26px] border border-[#D5E6CF]/75 bg-white shadow-sm"
              >
                <div>
                  <div className="relative h-52 w-full overflow-hidden bg-[#E5F0E0]">
                    <img
                      src={dest.image_url || '/images/destinations/sajek-valley.jpg'}
                      alt={districtLabel}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1F2A1F]/80 via-[#1F2A1F]/15 to-transparent" />

                    <span className="absolute left-3.5 top-3.5 rounded-full bg-white/95 px-3 py-1 text-[13px] font-bold text-[#145219] shadow-sm">
                      {dest.division} Division
                    </span>

                    <div className="absolute bottom-3.5 left-4 right-4 text-white">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <h2 className="text-[22px] font-extrabold leading-tight tracking-tight">
                          {districtLabel}
                        </h2>
                        {dest.name_bn && (
                          <span className="text-[14px] font-medium text-[#D5E6CF]">
                            {dest.name_bn}
                          </span>
                        )}
                      </div>
                      {dest.name !== districtLabel && (
                        <p className="mt-0.5 flex items-center gap-1 text-[14px] font-semibold text-[#FFCB3D]">
                          <MapPin className="h-3.5 w-3.5" />
                          Featuring {dest.name}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-3 p-5">
                    <p className="line-clamp-3 text-[15px] leading-relaxed text-[#41493E]">
                      {dest.description}
                    </p>

                    {tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {tags.map((t) => (
                          <span
                            key={t}
                            className="rounded-full border border-[#D5E6CF] bg-[#F6FAF3] px-3 py-0.5 text-[13px] font-semibold text-[#2F6B2F]"
                          >
                            #{t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[#E5F0E0] bg-[#F6FAF3]/70 px-5 py-3.5 text-[14px] font-bold text-[#2F6B2F]">
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-[#FFCB3D]" />
                    Famous spots &amp; heritage
                  </span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
