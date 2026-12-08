'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowRight,
  Clock,
  MapPin,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { VromonCompassLoader } from '@/components/VromonCompassLoader';
import { apiFetch } from '@/lib/api';
import { DestinationMap } from '@/components/DestinationMap';
import { FeasibilityBadge } from '@/components/FeasibilityBadge';
import { ScoreRing } from '@/components/ScoreRing';

export default function SharedPlanPage() {
  const params = useParams();
  const shareId = params.shareId as string;

  const [plan, setPlan] = useState<any>(null);
  const [destInfo, setDestInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiFetch(`/shared-plans/${shareId}`)
      .then(async (p) => {
        if (!active) return;
        setPlan(p);
        if (p?.destination_id) {
          const d = await apiFetch(`/destinations/${p.destination_id}`).catch(() => null);
          if (active && d) setDestInfo(d);
        }
      })
      .catch((err: any) => {
        if (active) setError(err.message || 'Shared plan unavailable or expired.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [shareId]);

  if (loading) {
    return (
      <VromonCompassLoader size="page" label="Loading shared trip plan..." />
    );
  }

  if (error || !plan) {
    return (
      <div className="mx-auto max-w-xl space-y-4 p-16 text-center">
        <h1 className="text-[36px] font-extrabold text-[#1F2A1F] md:text-[40px]">
          Shared Plan Unavailable
        </h1>
        <p className="text-[16px] text-[#557945]">{error}</p>
        <Link
          href="/plan"
          className="inline-flex rounded-full bg-[#2F6B2F] px-6 py-2.5 text-[14px] font-bold text-white"
        >
          Plan Your Own Trip
        </Link>
      </div>
    );
  }

  const coverUrl = destInfo?.image_url || '/images/destinations/sajek-valley.jpg';

  return (
    <div className="mx-auto max-w-[1220px] space-y-8 px-4 py-8 sm:px-6 lg:px-10">
      {/* Stitch #21 Full-Bleed Photographic Hero */}
      <div className="relative h-[340px] overflow-hidden rounded-[32px] bg-[#1C2A1E] shadow-ambient sm:h-[400px]">
        <img
          src={coverUrl}
          alt={plan.destination_name}
          className="h-full w-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#131E14]/90 via-[#131E14]/35 to-transparent" />

        <div className="absolute right-6 top-6 flex items-center gap-3 rounded-2xl border border-white/20 bg-[#131E14]/75 px-4 py-2.5 text-white backdrop-blur-md">
          <ScoreRing score={plan.final_score} size={56} />
          <div>
            <p className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[#D5E6CF]">
              Match Score
            </p>
            <p className="text-[18px] font-extrabold text-[#FFCB3D]">{plan.final_score} / 100</p>
          </div>
        </div>

        <div className="absolute bottom-7 left-7 right-7 max-w-3xl text-white">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-[13px] font-semibold uppercase tracking-[0.06em] text-[#145219]">
              <span className="h-2 w-2 rounded-full bg-[#FFCB3D]" />
              Shared Trip Plan
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#2F6B2F] px-3.5 py-1 text-[13px] font-semibold uppercase tracking-[0.06em] text-white">
              <MapPin className="h-3.5 w-3.5 text-[#FFCB3D]" />
              {plan.district}, {plan.division}
            </span>
            <FeasibilityBadge status={plan.feasibility_status} />
          </div>
          <h1 className="text-[36px] font-extrabold leading-[1.08] tracking-tight md:text-[56px]">
            {plan.days} Days in {plan.destination_name}
            {plan.destination_name_bn ? ` (${plan.destination_name_bn})` : ''}
          </h1>
          <p className="mt-2 line-clamp-2 text-[16px] text-[#E5F0E0]">
            {plan.reason_text ||
              `From ${plan.starting_city} for ${plan.travelers} traveler${plan.travelers > 1 ? 's' : ''}.`}
          </p>
        </div>
      </div>

      {/* Stitch #21 12-Col Body */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left 8 Cols: Numbered Day Cards */}
        <div className="space-y-6 lg:col-span-8">
          {(plan.itinerary?.days || []).map((day: any) => (
            <div key={day.day_number} className="rounded-[28px] bg-white p-6 shadow-soft sm:p-8">
              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#145219] text-[16px] font-bold text-white">
                  {String(day.day_number).padStart(2, '0')}
                </div>
                <div>
                  <span className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[#557945]">
                    Day {day.day_number} Schedule
                  </span>
                  <h2 className="mt-0.5 text-[22px] font-bold text-[#1F2A1F]">{day.title}</h2>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                {(day.slots || []).map((slot: any, idx: number) => (
                  <div
                    key={idx}
                    className="flex flex-col justify-between gap-3 rounded-2xl bg-[#EEF5EC] p-4 sm:flex-row sm:items-start"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-block rounded-full bg-white px-3 py-0.5 text-[13px] font-semibold uppercase tracking-[0.06em] text-[#145219]">
                          {slot.time_of_day}
                        </span>
                        {slot.time_window && (
                          <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[13px] font-semibold text-[#1F2A1F]">
                            {slot.time_window}
                          </span>
                        )}
                      </div>
                      <h3 className="text-[16px] font-bold text-[#1F2A1F]">{slot.activity_name}</h3>
                      {slot.description && (
                        <p className="text-[14px] leading-relaxed text-[#41493E]">
                          {slot.description}
                        </p>
                      )}
                      {slot.practical_tip && (
                        <p className="text-[13px] font-medium text-[#557945]">
                          Tip: {slot.practical_tip}
                        </p>
                      )}
                    </div>

                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3.5 py-1 text-[14px] font-semibold text-[#1F2A1F]">
                      <Clock className="h-3.5 w-3.5 text-[#2F6B2F]" />
                      {slot.hours}h
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Right 4 Cols: Sticky Route & Cost Summary Sidebar */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 space-y-5 rounded-[28px] bg-white p-6 shadow-soft">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[#557945]">
                Route &amp; Cost Summary
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF7E6] px-3 py-1 text-[13px] font-semibold text-[#145219]">
                <ShieldCheck className="h-3.5 w-3.5" />
                30-Day Link
              </span>
            </div>

            {destInfo?.latitude && destInfo?.longitude && (
              <DestinationMap
                latitude={destInfo.latitude}
                longitude={destInfo.longitude}
                name={plan.destination_name}
                district={plan.district}
              />
            )}

            <div className="flex items-center justify-between rounded-2xl bg-[#EEF5EC] px-4 py-3 text-[14px]">
              <div>
                <span className="block text-[13px] font-semibold uppercase text-[#557945]">
                  Start
                </span>
                <strong className="text-[#1F2A1F]">{plan.starting_city}</strong>
              </div>
              <ArrowRight className="h-4 w-4 text-[#2F6B2F]" />
              <div className="text-right">
                <span className="block text-[13px] font-semibold uppercase text-[#557945]">
                  Destination
                </span>
                <strong className="text-[#1F2A1F]">{plan.destination_name}</strong>
              </div>
            </div>

            <div className="border-t border-[#E5F0E0] pt-4">
              <span className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[#557945]">
                Estimated Group Total
              </span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-[36px] font-extrabold leading-none text-[#1F2A1F]">
                  ৳{Number(plan.total_cost).toLocaleString()}
                </span>
                <span className="text-[14px] text-[#557945]">
                  for {plan.travelers} ({plan.days}d)
                </span>
              </div>
            </div>

            <div className="space-y-2.5 text-[14px]">
              <div className="flex items-center justify-between rounded-xl bg-[#F6FAF3] px-4 py-2.5">
                <span className="text-[#557945]">Budget Ceiling</span>
                <strong className="text-[#1F2A1F]">৳{Number(plan.budget).toLocaleString()}</strong>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-[#F6FAF3] px-4 py-2.5">
                <span className="text-[#557945]">Link Active Until</span>
                <strong className="text-[#1F2A1F]">
                  {new Date(plan.expires_at).toLocaleDateString()}
                </strong>
              </div>
            </div>

            {plan.reason_text && (
              <div className="rounded-2xl bg-[#EEF5EC] p-4 text-[14px] text-[#41493E]">
                <p className="mb-1 flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-[0.06em] text-[#2F6B2F]">
                  <Sparkles className="h-3.5 w-3.5" /> Route Highlight
                </p>
                {plan.reason_text}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Stitch #21 Bottom Dark-Green CTA Banner */}
      <div className="flex flex-col items-start justify-between gap-6 rounded-[28px] bg-[#235425] p-8 text-white shadow-soft md:flex-row md:items-center md:p-10">
        <div className="max-w-xl">
          <span className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[#D5E6CF]">
            Curated by VROMON
          </span>
          <h2 className="mt-1.5 text-[28px] font-extrabold leading-tight md:text-[36px]">
            Inspired by this {plan.destination_name} escape?
          </h2>
          <p className="mt-2 text-[16px] text-[#D5E6CF]">
            Build your own personalized Bangladesh trip plan with verified transit fares, lodging
            rates, and transparent per-group budgets.
          </p>
        </div>

        <Link
          href="/plan"
          className="inline-flex h-12 shrink-0 items-center gap-3 rounded-full bg-[#FFCB3D] pl-6 pr-2 text-[15px] font-bold text-[#1F2A1F] shadow-md transition hover:brightness-95"
        >
          <span>Plan your own trip with VROMON</span>
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1F2A1F] text-white">
            <ArrowRight className="h-4 w-4" />
          </span>
        </Link>
      </div>
    </div>
  );
}
