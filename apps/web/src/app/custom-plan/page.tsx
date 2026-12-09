'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  BedDouble,
  Bookmark,
  Calendar,
  Check,
  Clock,
  CloudSun,
  Compass,
  ExternalLink,
  Info,
  MapPin,
  Minus,
  Plus,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Train,
  Users,
  Utensils,
  Wallet,
} from 'lucide-react';
import { recalculateForBudgetSlider, RecommendationItem } from '@vromon/shared';
import { apiFetch } from '@/lib/api';
import { useCatalogMeta } from '@/lib/catalog';
import { useAuth } from '@/context/AuthContext';
import { CostChart } from '@/components/CostChart';
import { DestinationMap } from '@/components/DestinationMap';
import { FeasibilityBadge } from '@/components/FeasibilityBadge';
import { ScoreRing } from '@/components/ScoreRing';
import { getPhotoCredit } from '@/lib/photo-credits';
import { VromonCompassLoader } from '@/components/VromonCompassLoader';

const MONTH_NAMES = [
  '',
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

interface CachedCustomPlan {
  searchKey: string;
  ts: number;
  data: {
    query: any;
    budget_mode?: 'estimate' | 'constrained';
    intent: any;
    recommendations: RecommendationItem[];
    latency_ms?: number;
  };
}

function CustomPlanInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const searchKey = searchParams.toString();

  const rawWishes = searchParams.get('wishes')?.trim() || '';

  const initialQuery = useMemo(
    () => {
      const roomsParam = Number(searchParams.get('rooms') || 0);
      return {
        wishes: rawWishes,
        budget: Number(searchParams.get('budget') || 15000),
        travelers: Number(searchParams.get('travelers') || 2),
        days: Number(searchParams.get('days') || 2),
        ...(roomsParam > 0 ? { rooms: roomsParam } : {}),
        travel_month: Number(searchParams.get('travel_month') || 12),
        starting_city: searchParams.get('starting_city') || 'Dhaka',
        has_holiday: searchParams.get('has_holiday') === 'true',
        respect_explicit_params: searchParams.get('respect_explicit_params') === 'true',
      };
    },
    [searchParams, rawWishes],
  );

  const [loading, setLoading] = useState(true);
  const { meta: catalogMeta } = useCatalogMeta();
  const [error, setError] = useState('');
  const [baseTarget, setBaseTarget] = useState<RecommendationItem | null>(null);
  const [effectiveQuery, setEffectiveQuery] = useState<any>(initialQuery);
  const [budgetMode, setBudgetMode] = useState<'estimate' | 'constrained'>('constrained');
  const [latencyMs, setLatencyMs] = useState<number | null>(null);

  // Live customization controls
  const [sliderBudget, setSliderBudget] = useState(initialQuery.budget);
  const [ctrlDays, setCtrlDays] = useState(initialQuery.days);
  const [ctrlTravelers, setCtrlTravelers] = useState(initialQuery.travelers);
  const [ctrlRooms, setCtrlRooms] = useState(
    initialQuery.rooms || Math.ceil(initialQuery.travelers / 2),
  );
  const [ctrlMonth, setCtrlMonth] = useState(initialQuery.travel_month);
  const [ctrlCity, setCtrlCity] = useState(initialQuery.starting_city);

  // Embedded Day Plan
  const [itinerary, setItinerary] = useState<any>(null);
  const [itineraryLoading, setItineraryLoading] = useState(false);

  // Save / Share states
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const hydrateFromResponse = useCallback((res: any) => {
    const recs: RecommendationItem[] = res?.recommendations || [];
    const primary = recs.find((r) => r.is_explicit_target) || recs[0] || null;
    setBaseTarget(primary);
    setBudgetMode(res?.budget_mode === 'estimate' ? 'estimate' : 'constrained');
    if (res?.query) {
      setEffectiveQuery(res.query);
      setSliderBudget(res.query.budget);
      setCtrlDays(res.query.days);
      setCtrlTravelers(res.query.travelers);
      setCtrlRooms(
        res.query.rooms || primary?.cost_breakdown?.rooms_needed || Math.ceil(res.query.travelers / 2),
      );
      setCtrlMonth(res.query.travel_month);
      setCtrlCity(res.query.starting_city);
    }
    setLatencyMs(res?.latency_ms ?? null);
  }, []);

  useEffect(() => {
    if (!initialQuery.wishes) {
      router.replace('/plan');
      return;
    }
    let active = true;
    setLoading(true);
    setError('');
    setSaved(false);
    setShareUrl('');

    // Fast path: reuse /results handoff response if fresh (< 2 min)
    if (typeof window !== 'undefined') {
      try {
        const raw = sessionStorage.getItem('vromon_custom_plan_cache');
        if (raw) {
          const cached = JSON.parse(raw) as CachedCustomPlan;
          if (cached.searchKey === searchKey && Date.now() - cached.ts < 120000) {
            sessionStorage.removeItem('vromon_custom_plan_cache');
            hydrateFromResponse(cached.data);
            setLoading(false);
            return;
          }
        }
      } catch {
        // ignore storage errors
      }
    }

    apiFetch('/recommendations', {
      method: 'POST',
      body: JSON.stringify(initialQuery),
    })
      .then((res) => {
        if (!active) return;
        hydrateFromResponse(res);
      })
      .catch((err: any) => {
        if (!active) return;
        setError(err?.message || 'Unable to build your custom trip plan right now.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [initialQuery, searchKey, hydrateFromResponse, router]);

  // Live instant math recalculation for What-If budget slider
  const liveItem = useMemo(() => {
    if (!baseTarget) return null;
    return recalculateForBudgetSlider(baseTarget, sliderBudget);
  }, [baseTarget, sliderBudget]);

  // Fetch grounded Day-by-Day Plan automatically once target is loaded
  useEffect(() => {
    if (!baseTarget) return;
    let active = true;
    setItineraryLoading(true);
    apiFetch('/itineraries/generate', {
      method: 'POST',
      body: JSON.stringify({
        destination_id: baseTarget.destination_id,
        days: effectiveQuery.days,
        usable_hours: baseTarget.usable_hours,
        starting_city: effectiveQuery.starting_city,
        travelers: effectiveQuery.travelers,
        rooms: baseTarget.cost_breakdown?.rooms_needed || effectiveQuery.rooms,
        budget: effectiveQuery.budget,
        travel_month: effectiveQuery.travel_month,
      }),
    })
      .then((res) => {
        if (active) setItinerary(res);
      })
      .catch(() => {
        if (active) setItinerary(null);
      })
      .finally(() => {
        if (active) setItineraryLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    baseTarget,
    effectiveQuery.days,
    effectiveQuery.starting_city,
    effectiveQuery.travelers,
    effectiveQuery.rooms,
    effectiveQuery.budget,
    effectiveQuery.travel_month,
  ]);

  const handleRecalculateTrip = () => {
    const params = new URLSearchParams({
      wishes: effectiveQuery.wishes,
      budget: String(sliderBudget),
      travelers: String(ctrlTravelers),
      days: String(ctrlDays),
      rooms: String(ctrlRooms),
      travel_month: String(ctrlMonth),
      starting_city: ctrlCity,
      has_holiday: String(Boolean(effectiveQuery.has_holiday)),
      respect_explicit_params: 'true',
    });
    router.push(`/custom-plan?${params.toString()}`);
  };

  const handleSaveTrip = async () => {
    if (!liveItem) return;
    if (!user) {
      const returnPath =
        typeof window !== 'undefined'
          ? `${window.location.pathname}${window.location.search}`
          : '/custom-plan';
      router.push(`/login?next=${encodeURIComponent(returnPath)}`);
      return;
    }
    setSaving(true);
    try {
      await apiFetch('/trips', {
        method: 'POST',
        body: JSON.stringify({
          destination_id: liveItem.destination_id,
          title: `${effectiveQuery.days}-Day Custom Trip to ${liveItem.name}`,
          query_params: {
            ...effectiveQuery,
            budget: sliderBudget,
          },
          recommendation_snapshot: {
            ...liveItem,
            itinerary,
          },
        }),
      });
      setSaved(true);
    } catch {
      // ignore duplicate clicks
    } finally {
      setSaving(false);
    }
  };

  const handleSharePlan = async () => {
    if (!liveItem || !itinerary) return;
    setSharing(true);
    try {
      const res = await apiFetch('/shared-plans', {
        method: 'POST',
        body: JSON.stringify({
          destination_id: liveItem.destination_id,
          starting_city: effectiveQuery.starting_city,
          budget: sliderBudget,
          travelers: effectiveQuery.travelers,
          days: effectiveQuery.days,
          travel_month: effectiveQuery.travel_month,
          has_holiday: Boolean(effectiveQuery.has_holiday),
          total_cost: liveItem.cost_breakdown.total_cost,
          feasibility_status:
            liveItem.feasibility_status === 'Discard' ? 'Over budget' : liveItem.feasibility_status,
          final_score: liveItem.scores.final_score,
          reason_text: liveItem.ai_reason,
          itinerary,
        }),
      });
      const url = `${window.location.origin}/plan/${res.share_id}`;
      setShareUrl(url);
      navigator.clipboard?.writeText(url).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } finally {
      setSharing(false);
    }
  };

  if (loading) {
    return (
      <VromonCompassLoader
        size="page"
        label="Crafting your custom trip plan..."
        sublabel="Evaluating exact route fares, family rooms, verified spots, and day schedule"
      />
    );
  }

  if (error || !liveItem) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-[28px] border border-[#D5E6CF] bg-white p-10 shadow-sm">
          <h1 className="text-[32px] font-extrabold text-[#1F2A1F]">
            Could not build custom plan
          </h1>
          <p className="mt-3 text-[16px] text-[#41493E]">
            {error || 'We could not match that destination right now.'}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/plan"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-[#2F6B2F] px-6 text-[15px] font-bold text-white hover:bg-[#145219]"
            >
              Back to Planner
            </Link>
            <Link
              href={`/results?${searchKey}${searchKey.includes('discover=all') ? '' : '&discover=all'}${baseTarget ? `&anchorDestId=${baseTarget.destination_id}` : ''}`}
              className="inline-flex h-12 items-center gap-2 rounded-full border border-[#D5E6CF] bg-[#F6FAF3] px-6 text-[15px] font-bold text-[#1F2A1F]"
            >
              Browse All Results
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const photoCredit = getPhotoCredit(liveItem.name, liveItem.district);
  const delta = sliderBudget - liveItem.cost_breakdown.total_cost;
  const isEstimateView = budgetMode === 'estimate' && sliderBudget === effectiveQuery.budget;
  const recommendedCeiling = Math.ceil(liveItem.cost_breakdown.total_cost / 500) * 500;
  const paramsChanged =
    sliderBudget !== effectiveQuery.budget ||
    ctrlDays !== effectiveQuery.days ||
    ctrlTravelers !== effectiveQuery.travelers ||
    ctrlRooms !== (effectiveQuery.rooms || liveItem.cost_breakdown.rooms_needed) ||
    ctrlMonth !== effectiveQuery.travel_month ||
    ctrlCity !== effectiveQuery.starting_city;

  const subScores = [
    { label: 'Meaning Match', val: liveItem.scores.meaning_match },
    { label: 'Interest Match', val: liveItem.scores.interest_match },
    { label: 'Budget Fit', val: liveItem.scores.budget_fit },
    { label: 'Time Fit', val: liveItem.scores.time_fit },
    { label: 'Weather Comfort', val: liveItem.scores.weather_fit },
    { label: 'Crowd Calm', val: liveItem.scores.crowd_fit },
  ];

  return (
    <div className="mx-auto max-w-[1260px] space-y-7 px-4 py-8 pb-24 sm:px-6 lg:px-8">
      {/* Top Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/plan"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#D5E6CF] bg-white px-4 text-[14px] font-bold text-[#1F2A1F] shadow-sm transition hover:bg-[#F6FAF3]"
          >
            <ArrowLeft className="h-4 w-4" />
            Planner
          </Link>
          <Link
            href={`/results?${searchKey}${searchKey.includes('discover=all') ? '' : '&discover=all'}${baseTarget ? `&anchorDestId=${baseTarget.destination_id}` : ''}`}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#D5E6CF] bg-[#F6FAF3] px-4 text-[14px] font-semibold text-[#2F6B2F] transition hover:bg-[#EAF7E6]"
          >
            <Compass className="h-4 w-4" />
            Compare other places
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleSaveTrip}
            disabled={saving}
            className={`vromon-press inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[14px] font-bold transition ${
              saved
                ? 'bg-[#EAF7E6] text-[#145219] border border-[#2F6B2F]/30'
                : 'border border-[#D5E6CF] bg-white text-[#1F2A1F] shadow-sm hover:bg-[#F6FAF3]'
            }`}
          >
            {saving ? (
              <VromonCompassLoader size="inline" tone="green" />
            ) : saved ? (
              <Check className="h-4 w-4" />
            ) : (
              <Bookmark className="h-4 w-4" />
            )}
            <span>{saved ? 'Saved to My Trips' : 'Save Trip'}</span>
          </button>

          <button
            type="button"
            onClick={handleSharePlan}
            disabled={sharing || !itinerary}
            className="vromon-press inline-flex h-10 items-center gap-1.5 rounded-full bg-[#FFCB3D] px-4 text-[14px] font-extrabold text-[#1F2A1F] shadow-sm transition hover:brightness-95 disabled:opacity-60"
          >
            {sharing ? (
              <VromonCompassLoader size="inline" tone="dark" />
            ) : copied ? (
              <Check className="h-4 w-4" />
            ) : (
              <Share2 className="h-4 w-4" />
            )}
            <span>{copied ? 'Link Copied' : 'Share Plan'}</span>
          </button>

          <Link
            href={`/itinerary?destId=${liveItem.destination_id}&days=${effectiveQuery.days}&usable=${liveItem.usable_hours}&totalCost=${liveItem.cost_breakdown.total_cost}&status=${encodeURIComponent(liveItem.feasibility_status)}&score=${liveItem.scores.final_score}&budget=${sliderBudget}&travelers=${effectiveQuery.travelers}&rooms=${liveItem.cost_breakdown.rooms_needed}&month=${effectiveQuery.travel_month}&city=${encodeURIComponent(effectiveQuery.starting_city)}`}
            className="vromon-press inline-flex h-10 items-center gap-1.5 rounded-full bg-[#2F6B2F] px-5 text-[14px] font-bold text-white shadow-sm transition hover:bg-[#145219]"
          >
            <span>Printable Day Plan</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {shareUrl && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#2F6B2F]/25 bg-[#EAF7E6] px-5 py-3 text-[14px] font-semibold text-[#145219]">
          <span>30-day public link ready: {shareUrl}</span>
          <a
            href={shareUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 underline"
          >
            Open shared view <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      )}

      {/* Dedicated Hero Spotlight (Exclusively Requested Destination) */}
      <section className="overflow-hidden rounded-[32px] border border-[#D5E6CF] bg-white shadow-[0_20px_50px_-20px_rgba(31,42,31,0.12)]">
        <div className="relative h-64 w-full bg-[#1F2A1F] sm:h-80 lg:h-[360px]">
          <img
            src={liveItem.image_url || '/images/destinations/sajek-valley.jpg'}
            alt={liveItem.name}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1F2A1F]/90 via-[#1F2A1F]/35 to-transparent" />

          <div className="absolute left-5 top-5 flex flex-wrap items-center gap-2 sm:left-8 sm:top-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFCB3D] px-3.5 py-1.5 text-[13px] font-extrabold uppercase tracking-[0.06em] text-[#1F2A1F] shadow-sm">
              <Sparkles className="h-3.5 w-3.5" />
              {isEstimateView ? 'Budget Blueprint Guide' : 'Custom Trip Plan'}
            </span>
            {isEstimateView ? (
              <span className="rounded-full bg-[#2F6B2F] px-3.5 py-1.5 text-[13px] font-bold text-white shadow-sm">
                Recommended ~৳{recommendedCeiling.toLocaleString()}
              </span>
            ) : (
              <FeasibilityBadge status={liveItem.feasibility_status} />
            )}
            {latencyMs !== null && (
              <span className="rounded-full bg-white/90 px-3 py-1 text-[13px] font-bold text-[#145219]">
                Curated in {(latencyMs / 1000).toFixed(2)}s
              </span>
            )}
          </div>

          <div className="absolute right-5 top-5 rounded-2xl bg-white/95 p-2 shadow-lg sm:right-8 sm:top-7">
            <ScoreRing score={liveItem.scores.final_score} size={68} />
          </div>

          <div className="absolute bottom-5 left-5 right-5 text-white sm:bottom-7 sm:left-8 sm:right-8">
            <p className="mb-1.5 flex items-center gap-1.5 text-[14px] font-semibold text-[#D5E6CF]">
              <MapPin className="h-4 w-4 text-[#FFCB3D]" />
              {liveItem.district} District, {liveItem.division} Division
            </p>
            <div className="flex flex-wrap items-baseline gap-3">
              <h1 className="text-[36px] font-extrabold leading-tight tracking-tight sm:text-[48px]">
                {liveItem.name}
              </h1>
              {liveItem.name_bn && (
                <span className="text-[22px] font-semibold text-[#E5F0E0]">
                  {liveItem.name_bn}
                </span>
              )}
            </div>
            <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-[#E5F0E0]">
              {liveItem.description}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5F0E0] bg-[#F6FAF3] px-5 py-4 sm:px-8">
          <div className="flex flex-wrap items-center gap-2 text-[14px] font-bold text-[#1F2A1F]">
            <span className="rounded-full border border-[#D5E6CF] bg-white px-3.5 py-1">
              From {effectiveQuery.starting_city}
            </span>
            <span className="rounded-full border border-[#D5E6CF] bg-white px-3.5 py-1">
              {effectiveQuery.travelers} traveler{effectiveQuery.travelers > 1 ? 's' : ''}
            </span>
            <span className="rounded-full border border-[#D5E6CF] bg-white px-3.5 py-1">
              {liveItem.cost_breakdown.rooms_needed} room{liveItem.cost_breakdown.rooms_needed > 1 ? 's' : ''}
            </span>
            <span className="rounded-full border border-[#D5E6CF] bg-white px-3.5 py-1">
              {effectiveQuery.days} day{effectiveQuery.days > 1 ? 's' : ''}
            </span>
            <span className="rounded-full border border-[#D5E6CF] bg-white px-3.5 py-1">
              {isEstimateView
                ? `Est. ~৳${recommendedCeiling.toLocaleString()} needed`
                : `৳${sliderBudget.toLocaleString()} budget`}
            </span>
            <span className="rounded-full border border-[#D5E6CF] bg-white px-3.5 py-1">
              {MONTH_NAMES[effectiveQuery.travel_month] || 'Seasonal'}
            </span>
          </div>

          {photoCredit && (
            <a
              href={photoCredit.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="text-[14px] font-medium text-[#557945] hover:text-[#2F6B2F] hover:underline"
            >
              Photo: {photoCredit.author} ({photoCredit.license})
            </a>
          )}
        </div>
      </section>

      {/* Main 12-Col Custom Workspace */}
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
        {/* Left Primary Column (8 cols) */}
        <div className="space-y-6 lg:col-span-8">
          {/* Personalized AI Planning Brief (Full Text - No Truncation) */}
          <div className="rounded-[28px] border border-[#D5E6CF] bg-white p-6 shadow-sm sm:p-7">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#EAF7E6] px-3.5 py-1 text-[13px] font-semibold uppercase tracking-[0.06em] text-[#145219]">
                <Sparkles className="h-3.5 w-3.5 text-[#2F6B2F]" />
                {isEstimateView
                  ? `Recommended Budget & Trip Guide for ${liveItem.name}`
                  : `Personalized AI Plan for ${liveItem.name}`}
              </div>
              {isEstimateView ? (
                <span className="rounded-full bg-[#EAF7E6] px-3 py-1 text-[14px] font-bold text-[#145219]">
                  Estimated Plan • 10% safety buffer included
                </span>
              ) : (
                <span
                  className={`rounded-full px-3 py-1 text-[14px] font-bold ${
                    delta >= 0
                      ? 'bg-[#EAF7E6] text-[#145219]'
                      : 'bg-[#FFF3CD] text-[#7A5A00]'
                  }`}
                >
                  {delta >= 0
                    ? `৳${delta.toLocaleString()} surplus inside budget`
                    : `৳${Math.abs(delta).toLocaleString()} above target budget`}
                </span>
              )}
            </div>

            <p className="mb-3 text-[14px] italic text-[#557945]">
              Request: &ldquo;{effectiveQuery.wishes}&rdquo;
            </p>
            <p className="text-[16px] leading-relaxed text-[#1F2A1F]">
              {liveItem.ai_reason}
            </p>

            {/* 4 Key Metrics */}
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-[#E5F0E0] bg-[#F6FAF3] p-3.5">
                <span className="flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-[0.06em] text-[#557945]">
                  <Wallet className="h-3.5 w-3.5" /> Total Cost
                </span>
                <p className="mt-1 text-[22px] font-extrabold text-[#2F6B2F]">
                  ৳{liveItem.cost_breakdown.total_cost.toLocaleString()}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E5F0E0] bg-[#F6FAF3] p-3.5">
                <span className="flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-[0.06em] text-[#557945]">
                  <Train className="h-3.5 w-3.5" /> {liveItem.selected_transport.mode}
                </span>
                <p className="mt-1 text-[22px] font-extrabold text-[#1F2A1F]">
                  {liveItem.selected_transport.travel_hours}h
                </p>
                <span className="text-[14px] text-[#557945]">
                  ৳{liveItem.selected_transport.fare_per_person}/person
                </span>
              </div>
              <div className="rounded-2xl border border-[#E5F0E0] bg-[#F6FAF3] p-3.5">
                <span className="flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-[0.06em] text-[#557945]">
                  <Clock className="h-3.5 w-3.5" /> Usable Time
                </span>
                <p className="mt-1 text-[22px] font-extrabold text-[#1F2A1F]">
                  {liveItem.usable_hours}h
                </p>
                <span className="text-[14px] text-[#557945]">
                  Min {liveItem.min_hours_needed}h needed
                </span>
              </div>
              <div className="rounded-2xl border border-[#E5F0E0] bg-[#F6FAF3] p-3.5">
                <span className="flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-[0.06em] text-[#557945]">
                  <CloudSun className="h-3.5 w-3.5" /> Climate &amp; Crowd
                </span>
                <p className="mt-1 text-[22px] font-extrabold text-[#1F2A1F]">
                  {liveItem.weather_rating}/5
                </p>
                <span className="text-[14px] text-[#557945]">
                  {liveItem.effective_crowd} crowd
                </span>
              </div>
            </div>
          </div>

          {/* Itemized Budget Breakdown & Chart */}
          <div className="rounded-[28px] border border-[#D5E6CF] bg-white p-6 shadow-sm sm:p-7">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[24px] font-bold text-[#1F2A1F]">
                Budget Allocation ({effectiveQuery.travelers} Traveler
                {effectiveQuery.travelers > 1 ? 's' : ''}, {effectiveQuery.days} Day
                {effectiveQuery.days > 1 ? 's' : ''})
              </h2>
              <span className="rounded-full bg-[#F6FAF3] px-3.5 py-1 text-[14px] font-semibold text-[#557945]">
                {liveItem.cost_breakdown.rooms_needed} room
                {liveItem.cost_breakdown.rooms_needed > 1 ? 's' : ''} •{' '}
                {liveItem.cost_breakdown.nights} night
                {liveItem.cost_breakdown.nights === 1 ? '' : 's'}
              </span>
            </div>
            <CostChart breakdown={liveItem.cost_breakdown} />

            {/* Stay Tier Cost Options when user asked for a budget estimate */}
            {isEstimateView && Array.isArray(liveItem.stay_areas) && liveItem.stay_areas.length > 0 && (
              <div className="mt-6 border-t border-[#E5F0E0] pt-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[13px] font-bold uppercase tracking-[0.06em] text-[#557945]">
                    How budget shifts by stay choice ({liveItem.cost_breakdown.rooms_needed} room × {liveItem.cost_breakdown.nights} night{liveItem.cost_breakdown.nights === 1 ? '' : 's'})
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {liveItem.stay_areas.map((s, idx) => {
                    const hotelEst =
                      s.avg_room_rate_bdt *
                      liveItem.cost_breakdown.rooms_needed *
                      liveItem.cost_breakdown.nights;
                    const baseWithoutHotel =
                      liveItem.cost_breakdown.round_trip_transport +
                      liveItem.cost_breakdown.food_total +
                      liveItem.cost_breakdown.local_fees;
                    const tierTotal = Math.round((baseWithoutHotel + hotelEst) * 1.1);
                    return (
                      <div
                        key={s.id || idx}
                        className="rounded-2xl border border-[#D5E6CF] bg-[#F6FAF3] p-4"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="rounded-full bg-[#EAF7E6] px-2.5 py-0.5 text-[12px] font-bold text-[#145219]">
                            {s.budget_tier} Option
                          </span>
                          <span className="text-[18px] font-extrabold text-[#2F6B2F]">
                            ~৳{tierTotal.toLocaleString()}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[15px] font-bold text-[#1F2A1F]">{s.area_name}</p>
                        <p className="mt-0.5 text-[13px] text-[#557945]">
                          Stay ~৳{s.avg_room_rate_bdt.toLocaleString()}/night • {s.why_stay_here}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Where to Stay, Arrival Terminal & Where to Eat */}
          {((Array.isArray(liveItem.stay_areas) && liveItem.stay_areas.length > 0) ||
            (Array.isArray(liveItem.food_spots) && liveItem.food_spots.length > 0)) && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {Array.isArray(liveItem.stay_areas) && liveItem.stay_areas.length > 0 && (
                <div className="space-y-3 rounded-[28px] border border-[#D5E6CF] bg-white p-6 shadow-sm">
                  <h2 className="flex items-center gap-2 text-[18px] font-bold text-[#1F2A1F]">
                    <BedDouble className="h-5 w-5 text-[#2F6B2F]" />
                    Where to Stay &amp; Terminals
                  </h2>
                  <div className="space-y-2.5">
                    {liveItem.stay_areas.map((s, idx) => (
                      <div
                        key={s.id || idx}
                        className="rounded-2xl border border-[#E5F0E0] bg-[#F6FAF3] p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[14px] font-bold text-[#1F2A1F]">{s.area_name}</p>
                          <span className="shrink-0 whitespace-nowrap rounded-full bg-white px-2.5 py-0.5 text-[12px] font-bold text-[#2F6B2F] border border-[#D5E6CF]">
                            {s.budget_tier} • ~৳{s.avg_room_rate_bdt.toLocaleString()}/n
                          </span>
                        </div>
                        {s.why_stay_here && (
                          <p className="mt-1 text-[13px] text-[#41493E]">{s.why_stay_here}</p>
                        )}
                      </div>
                    ))}
                  </div>
                  {(liveItem.main_terminal_name || liveItem.local_transport_note) && (
                    <div className="flex items-start gap-2 rounded-2xl bg-[#EAF7E6]/70 p-3.5 text-[13px] text-[#41493E]">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2F6B2F]" />
                      <div>
                        {liveItem.main_terminal_name && (
                          <p className="font-bold text-[#145219]">
                            Terminal: {liveItem.main_terminal_name}
                          </p>
                        )}
                        {liveItem.local_transport_note && (
                          <p className="mt-0.5">{liveItem.local_transport_note}</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {Array.isArray(liveItem.food_spots) && liveItem.food_spots.length > 0 && (
                <div className="space-y-3 rounded-[28px] border border-[#D5E6CF] bg-white p-6 shadow-sm">
                  <h2 className="flex items-center gap-2 text-[18px] font-bold text-[#1F2A1F]">
                    <Utensils className="h-5 w-5 text-[#2F6B2F]" />
                    Where to Eat &amp; Famous Dishes
                  </h2>
                  <div className="space-y-2.5">
                    {liveItem.food_spots.map((f, idx) => (
                      <div
                        key={f.id || idx}
                        className="rounded-2xl border border-[#E5F0E0] bg-[#F6FAF3] p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[14px] font-bold text-[#1F2A1F]">{f.spot_name}</p>
                          <span className="shrink-0 whitespace-nowrap rounded-full bg-white px-2.5 py-0.5 text-[12px] font-bold text-[#2F6B2F] border border-[#D5E6CF]">
                            ~৳{f.avg_cost_bdt}/p
                          </span>
                        </div>
                        <p className="mt-1 text-[13px] font-semibold text-[#145219]">
                          {f.famous_dishes}
                        </p>
                        {f.short_note && (
                          <p className="mt-1 text-[12px] text-[#557945]">{f.short_note}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Complete Places to Visit */}
          <div className="rounded-[28px] border border-[#D5E6CF] bg-white p-6 shadow-sm sm:p-7">
            <h2 className="text-[24px] font-bold text-[#1F2A1F]">
              Places to Visit in {liveItem.name}
            </h2>
            <p className="mt-1 text-[15px] text-[#557945]">
              Verified sightseeing spots matched to your {liveItem.usable_hours} usable hours on-site.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {(liveItem.attractions || []).map((attr, idx) => (
                <div
                  key={attr.attraction_id}
                  className="flex items-start gap-3.5 rounded-2xl border border-[#E5F0E0] bg-[#F6FAF3] p-4"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2F6B2F] text-[14px] font-extrabold text-white">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-[16px] font-bold text-[#1F2A1F]">{attr.name}</h3>
                    {attr.description && (
                      <p className="mt-1 text-[14px] leading-relaxed text-[#41493E]">
                        {attr.description}
                      </p>
                    )}
                    <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[13px] font-semibold text-[#557945]">
                      <Clock className="h-3 w-3 text-[#2F6B2F]" />
                      Est. {attr.est_hours}h visit
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Grounded Day-by-Day Tour Schedule */}
          <div className="rounded-[28px] border border-[#D5E6CF] bg-white p-6 shadow-sm sm:p-7">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[24px] font-bold text-[#1F2A1F]">
                  Custom {effectiveQuery.days}-Day Tour Schedule
                </h2>
                <p className="mt-1 text-[15px] text-[#557945]">
                  Realistic Morning, Afternoon &amp; Evening pacing with transit accounted for.
                </p>
              </div>
              <Link
                href={`/destinations/${liveItem.destination_id}?budget=${sliderBudget}&travelers=${effectiveQuery.travelers}&days=${effectiveQuery.days}&month=${effectiveQuery.travel_month}&city=${encodeURIComponent(effectiveQuery.starting_city)}`}
                className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[#2F6B2F] hover:underline"
              >
                Full Destination Dossier <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {itineraryLoading ? (
              <VromonCompassLoader
                size="card"
                label="Generating your day-by-day schedule..."
                className="py-10"
              />
            ) : itinerary?.days?.length ? (
              <div className="space-y-5">
                {itinerary.days.map((day: any) => (
                  <div
                    key={day.day_number}
                    className="rounded-2xl border border-[#E5F0E0] bg-[#F6FAF3] p-5"
                  >
                    <div className="mb-3 flex flex-wrap items-center gap-3">
                      <span className="shrink-0 whitespace-nowrap rounded-full bg-[#2F6B2F] px-3.5 py-1 text-[13px] font-extrabold uppercase tracking-[0.06em] text-white">
                        Day {day.day_number}
                      </span>
                      <h3 className="min-w-0 text-[18px] font-bold text-[#1F2A1F]">{day.title}</h3>
                    </div>

                    <div className="space-y-2.5">
                      {(day.slots || []).map((slot: any, sIdx: number) => (
                        <div
                          key={`${day.day_number}-${sIdx}`}
                          className="flex flex-col justify-between gap-2 rounded-xl border border-[#D5E6CF]/70 bg-white p-4 sm:flex-row sm:items-start"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-block shrink-0 whitespace-nowrap rounded-full bg-[#FFF5D6] px-2.5 py-0.5 text-[13px] font-bold uppercase text-[#7A5A00]">
                                {slot.time_of_day}
                              </span>
                              {slot.time_window && (
                                <span className="shrink-0 whitespace-nowrap rounded-full bg-[#F6FAF3] px-2.5 py-0.5 text-[13px] font-semibold text-[#1F2A1F]">
                                  {slot.time_window}
                                </span>
                              )}
                              {slot.category && (
                                <span className="shrink-0 whitespace-nowrap rounded-full bg-[#EAF7E6] px-2.5 py-0.5 text-[12px] font-bold text-[#145219]">
                                  {slot.category}
                                </span>
                              )}
                            </div>
                            <h4 className="pt-0.5 text-[16px] font-bold text-[#1F2A1F]">
                              {slot.activity_name}
                            </h4>
                            <p className="text-[14px] text-[#41493E]">
                              {slot.description}
                            </p>
                            {slot.practical_tip && (
                              <p className="text-[13px] font-medium text-[#557945]">
                                Tip: {slot.practical_tip}
                              </p>
                            )}
                          </div>
                          <span className="shrink-0 self-start rounded-full bg-[#EAF7E6] px-3 py-1 text-[14px] font-bold text-[#2F6B2F]">
                            {slot.hours}h
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[15px] text-[#557945]">
                Schedule preview unavailable — click Printable Day Plan above to open the builder.
              </p>
            )}
          </div>
        </div>

        {/* Right Sticky Customization Sidebar (4 cols) */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="sticky top-24 space-y-6">
            {/* Live Parameters Customizer */}
            <div className="rounded-[28px] border border-[#D5E6CF] bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 shrink-0 text-[#2F6B2F]" />
                  <h2 className="text-[14px] font-extrabold uppercase tracking-[0.06em] text-[#1F2A1F]">
                    Tune Your {liveItem.name} Plan
                  </h2>
                </div>
                <span className="shrink-0 whitespace-nowrap rounded-full bg-[#EAF7E6] px-2.5 py-0.5 text-[13px] font-bold text-[#2F6B2F]">
                  Live Math
                </span>
              </div>

              {/* Instant Budget Slider */}
              <div className="mb-5">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-[14px] font-bold text-[#1F2A1F]">Total Budget</span>
                  <span className="rounded-full bg-[#2F6B2F] px-3 py-0.5 text-[14px] font-extrabold text-white">
                    ৳{sliderBudget.toLocaleString()}
                  </span>
                </div>
                <input
                  type="range"
                  min={2000}
                  max={80000}
                  step={500}
                  value={sliderBudget}
                  onChange={(e) => setSliderBudget(Number(e.target.value))}
                  className="vromon-slider w-full"
                />
                <div className="mt-1 flex justify-between text-[13px] text-[#557945]">
                  <span>৳2,000</span>
                  <span>৳40,000</span>
                  <span>৳80,000</span>
                </div>
              </div>

              {/* Days & Travelers Steppers */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-[#E5F0E0] bg-[#F6FAF3] p-3">
                  <span className="flex items-center gap-1 text-[13px] font-semibold uppercase tracking-[0.06em] text-[#557945]">
                    <Calendar className="h-3.5 w-3.5" /> Days
                  </span>
                  <div className="mt-2 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setCtrlDays((d) => Math.max(1, d - 1))}
                      aria-label="Decrease days"
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#1F2A1F] shadow-sm hover:bg-[#EAF7E6]"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="text-[18px] font-extrabold text-[#1F2A1F]">{ctrlDays}</span>
                    <button
                      type="button"
                      onClick={() => setCtrlDays((d) => Math.min(10, d + 1))}
                      aria-label="Increase days"
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#1F2A1F] shadow-sm hover:bg-[#EAF7E6]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#E5F0E0] bg-[#F6FAF3] p-3">
                  <span className="flex items-center gap-1 text-[13px] font-semibold uppercase tracking-[0.06em] text-[#557945]">
                    <Users className="h-3.5 w-3.5" /> Travelers
                  </span>
                  <div className="mt-2 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setCtrlTravelers((t) => Math.max(1, t - 1))}
                      aria-label="Decrease travelers"
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#1F2A1F] shadow-sm hover:bg-[#EAF7E6]"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="text-[18px] font-extrabold text-[#1F2A1F]">
                      {ctrlTravelers}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCtrlTravelers((t) => Math.min(20, t + 1))}
                      aria-label="Increase travelers"
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#1F2A1F] shadow-sm hover:bg-[#EAF7E6]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Starting City, Month & Rooms */}
              <div className="mt-3 grid grid-cols-3 gap-2.5">
                <div>
                  <label className="mb-1 block text-[12px] font-semibold uppercase tracking-[0.06em] text-[#557945]">
                    From
                  </label>
                  <select
                    value={ctrlCity}
                    onChange={(e) => setCtrlCity(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#D5E6CF] bg-[#F6FAF3] px-2.5 text-[13px] font-bold text-[#1F2A1F] focus:border-[#2F6B2F] focus:outline-none"
                  >
                    {catalogMeta.starting_cities.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[12px] font-semibold uppercase tracking-[0.06em] text-[#557945]">
                    Month
                  </label>
                  <select
                    value={ctrlMonth}
                    onChange={(e) => setCtrlMonth(Number(e.target.value))}
                    className="h-10 w-full rounded-xl border border-[#D5E6CF] bg-[#F6FAF3] px-2.5 text-[13px] font-bold text-[#1F2A1F] focus:border-[#2F6B2F] focus:outline-none"
                  >
                    {MONTH_NAMES.slice(1).map((m, idx) => (
                      <option key={m} value={idx + 1}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[12px] font-semibold uppercase tracking-[0.06em] text-[#557945]">
                    Rooms
                  </label>
                  <div className="flex h-10 items-center justify-between rounded-xl border border-[#D5E6CF] bg-[#F6FAF3] px-2">
                    <button
                      type="button"
                      onClick={() => setCtrlRooms((r) => Math.max(1, r - 1))}
                      aria-label="Decrease rooms"
                      className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#1F2A1F] shadow-sm hover:bg-[#EAF7E6]"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="text-[14px] font-extrabold text-[#1F2A1F]">{ctrlRooms}</span>
                    <button
                      type="button"
                      onClick={() => setCtrlRooms((r) => Math.min(20, r + 1))}
                      aria-label="Increase rooms"
                      className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#1F2A1F] shadow-sm hover:bg-[#EAF7E6]"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>

              {paramsChanged && (
                <button
                  type="button"
                  onClick={handleRecalculateTrip}
                  className="vromon-press mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#2F6B2F] text-[14px] font-bold text-white shadow-sm transition hover:bg-[#145219]"
                >
                  <span>Update {liveItem.name} Plan</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}

              {/* 6-Factor Feasibility Breakdown */}
              <div className="mt-5 space-y-2.5 border-t border-[#E5F0E0] pt-4">
                <span className="block text-[13px] font-semibold uppercase tracking-[0.06em] text-[#557945]">
                  6-Factor Feasibility Match
                </span>
                {subScores.map((s) => (
                  <div key={s.label} className="space-y-1">
                    <div className="flex justify-between text-[14px]">
                      <span className="font-semibold text-[#41493E]">{s.label}</span>
                      <span className="font-bold text-[#1F2A1F]">{Math.round(s.val)}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E5F0E0]">
                      <div
                        className={`h-full rounded-full ${
                          s.val >= 75
                            ? 'bg-[#2F6B2F]'
                            : s.val >= 50
                              ? 'bg-[#FFCB3D]'
                              : 'bg-red-400'
                        }`}
                        style={{ width: `${Math.max(4, Math.min(100, s.val))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Interactive Map */}
            <div className="rounded-[28px] border border-[#D5E6CF] bg-white p-5 shadow-sm">
              <h3 className="mb-3 flex items-center gap-2 text-[14px] font-extrabold uppercase tracking-[0.06em] text-[#1F2A1F]">
                <MapPin className="h-4 w-4 text-[#2F6B2F]" />
                {liveItem.name} Location Map
              </h3>
              <DestinationMap
                latitude={liveItem.latitude}
                longitude={liveItem.longitude}
                name={liveItem.name}
                district={liveItem.district}
              />
            </div>

            {/* Discreet Optional Link if Exceeding Budget */}
            {delta < 0 && liveItem.alternative_suggestion && (
              <div className="rounded-[24px] border border-[#FFCB3D]/70 bg-[#FFF9E6] p-5">
                <p className="text-[13px] font-bold uppercase tracking-[0.06em] text-[#7A5A00]">
                  Need a lower-cost option?
                </p>
                <p className="mt-1 text-[14px] text-[#41493E]">
                  {liveItem.alternative_suggestion.name}: {liveItem.alternative_suggestion.reason}
                </p>
                <Link
                  href={`/results?${searchKey}${searchKey.includes('discover=all') ? '' : '&discover=all'}${baseTarget ? `&anchorDestId=${baseTarget.destination_id}` : ''}`}
                  className="mt-3 inline-flex items-center gap-1.5 text-[14px] font-bold text-[#2F6B2F] hover:underline"
                >
                  View budget alternatives <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function CustomPlanPage() {
  return (
    <Suspense
      fallback={
        <VromonCompassLoader
          size="page"
          label="Crafting your custom trip plan..."
        />
      }
    >
      <CustomPlanInner />
    </Suspense>
  );
}
