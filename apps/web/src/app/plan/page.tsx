'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Calendar,
  ChevronRight,
  Clock,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const MONTHS = [
  { num: 1, short: 'Jan', full: 'January' },
  { num: 2, short: 'Feb', full: 'February' },
  { num: 3, short: 'Mar', full: 'March' },
  { num: 4, short: 'Apr', full: 'April' },
  { num: 5, short: 'May', full: 'May' },
  { num: 6, short: 'Jun', full: 'June' },
  { num: 7, short: 'Jul', full: 'July' },
  { num: 8, short: 'Aug', full: 'August' },
  { num: 9, short: 'Sep', full: 'September' },
  { num: 10, short: 'Oct', full: 'October' },
  { num: 11, short: 'Nov', full: 'November' },
  { num: 12, short: 'Dec', full: 'December' },
];

interface SearchPreset {
  title: string;
  subtitle: string;
  wishes: string;
  budget: number;
  travelers: number;
  days: number;
  month: number;
  city: string;
}

const PRESET_SCENARIOS: SearchPreset[] = [
  {
    title: 'Khulna Food & Heritage',
    subtitle: '2 travelers • 2 days • ৳10,000',
    wishes:
      'hey i want to go to khulna what are the places to see around, what kind of food i can explore there, i have 10k budget will it be suffecient and we are 2 people where can we stay what are the hotel price rates',
    budget: 10000,
    travelers: 2,
    days: 2,
    month: 12,
    city: 'Dhaka',
  },
  {
    title: 'Winter Tea Trails in Sylhet',
    subtitle: '2 travelers • 3 days • ৳15,000',
    wishes: 'quiet hill place with tea gardens, good in winter, under 15000 taka for two people',
    budget: 15000,
    travelers: 2,
    days: 3,
    month: 12,
    city: 'Dhaka',
  },
  {
    title: "Family Trip to Cox's Bazar",
    subtitle: '4 travelers • 3 days • ৳35,000',
    wishes: "planning a family tour with my wife and 2 kids in cox's bazar under 35k taka",
    budget: 35000,
    travelers: 4,
    days: 3,
    month: 1,
    city: 'Dhaka',
  },
];

export default function PlanPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [wishes, setWishes] = useState('');
  const [budget, setBudget] = useState(15000);
  const [travelers, setTravelers] = useState(2);
  const [days, setDays] = useState(3);
  const [travelMonth, setTravelMonth] = useState(12);
  const [startingCity, setStartingCity] = useState('Dhaka');

  const [recentSearches, setRecentSearches] = useState<SearchPreset[]>([]);
  const [presetApplied, setPresetApplied] = useState(false);
  const [showDaysModal, setShowDaysModal] = useState(false);
  const [modalDays, setModalDays] = useState(3);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!showDaysModal) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setShowDaysModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showDaysModal]);

  useEffect(() => {
    if (!user) return;
    if (user.preferred_city) setStartingCity(user.preferred_city);
    if (user.default_budget) setBudget(user.default_budget);
    else if (user.budget_tier === 'Low') setBudget(8000);
    else if (user.budget_tier === 'Medium') setBudget(15000);
    else if (user.budget_tier === 'High') setBudget(30000);
  }, [user]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = JSON.parse(localStorage.getItem('vromon_recent_searches') || '[]');
        if (Array.isArray(stored)) setRecentSearches(stored.slice(0, 3));
      } catch {
        // ignore storage errors
      }
    }
  }, []);

  const extractedPills = useMemo(() => {
    const lower = wishes.toLowerCase();
    const tags: string[] = [];
    if (/hill|mountain|sajek|bandarban|sylhet/.test(lower)) tags.push('Hills');
    if (/tea|garden|green|forest|sundarban/.test(lower)) tags.push('Nature');
    if (/food|eat|cuisine|biryani|seafood/.test(lower)) tags.push('Local Food');
    if (/hotel|stay|resort|rate/.test(lower)) tags.push('Stay Rates');
    if (/beach|sea|cox|kuakata|island/.test(lower)) tags.push('Coastal');
    if (/heritage|mosque|museum|palace|khulna|bogura|cumilla/.test(lower)) tags.push('Heritage');
    if (/wife|kid|child|family/.test(lower)) tags.push('Family');
    return tags;
  }, [wishes]);

  const applyPreset = (p: SearchPreset) => {
    setWishes(p.wishes);
    setBudget(p.budget);
    setTravelers(p.travelers);
    setDays(p.days);
    setTravelMonth(p.month);
    setStartingCity(p.city);
    setPresetApplied(true);
  };

  const hasExplicitDuration = (text: string) =>
    /(\b\d+|\bone|\btwo|\bthree|\bfour|\bfive|\bsix|\bseven|\bek|\bekta|\bdui|\bduita|\bduta|\btin|\btinta|\bchar|\bcharta|\bpach|\bpachta)\s*[-\s]?(?:day|days|din|diner|night|nights|raat|rat|rater)\b|\bweekend\b|\bday trip\b|\bsingle day\b|\bweek\b/i.test(
      text,
    );

  const navigateWithPlan = (chosenDays: number) => {
    const activeMonthLabel = MONTHS.find((m) => m.num === travelMonth)?.full || 'December';
    const finalWishes =
      wishes.trim() ||
      `Best places in Bangladesh for ${travelers} traveler${travelers > 1 ? 's' : ''} over ${chosenDays} day${chosenDays > 1 ? 's' : ''} in ${activeMonthLabel} under ${budget} BDT`;

    if (typeof window !== 'undefined') {
      try {
        const entry: SearchPreset = {
          title: finalWishes.slice(0, 42) + (finalWishes.length > 42 ? '...' : ''),
          subtitle: `${chosenDays}d • ${travelers}p • ৳${budget.toLocaleString()}`,
          wishes: finalWishes,
          budget,
          travelers,
          days: chosenDays,
          month: travelMonth,
          city: startingCity,
        };
        const updated = [entry, ...recentSearches.filter((r) => r.wishes !== finalWishes)].slice(0, 3);
        localStorage.setItem('vromon_recent_searches', JSON.stringify(updated));
      } catch {
        // ignore quota errors
      }
    }

    const params = new URLSearchParams({
      wishes: finalWishes,
      budget: String(budget),
      travelers: String(travelers),
      days: String(chosenDays),
      travel_month: String(travelMonth),
      starting_city: startingCity,
      has_holiday: 'false',
    });
    router.push(`/results?${params.toString()}`);
  };

  const handlePlan = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = wishes.trim();
    if (trimmed && !presetApplied && !hasExplicitDuration(trimmed)) {
      setModalDays(days || 3);
      setShowDaysModal(true);
      return;
    }
    navigateWithPlan(days);
  };

  const sidebarList = recentSearches.length > 0 ? recentSearches : PRESET_SCENARIOS;

  return (
    <div className="mx-auto max-w-[1240px] space-y-8 px-4 py-8 sm:px-6 lg:px-10">
      {/* Main 12-Col Focused Planner Workspace */}
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
        {/* Left 8 Cols: Clean AI Prompt Composer */}
        <form onSubmit={handlePlan} className="space-y-5 lg:col-span-8">
          <div className="rounded-[28px] bg-white p-6 shadow-soft sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF7E6] px-3.5 py-1 text-[13px] font-semibold uppercase tracking-[0.06em] text-[#145219]">
                <Sparkles className="h-3.5 w-3.5 text-[#2F6B2F]" />
                AI Trip Planner
              </span>
              <span className="rounded-full bg-[#FFF5D6] px-3.5 py-1 text-[14px] font-semibold text-[#7A5A00]">
                70 Verified Destinations
              </span>
            </div>

            <h1 className="mt-4 text-[36px] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#1F2A1F] md:text-[48px]">
              Where to next?
            </h1>
            <p className="mt-2 text-[16px] text-[#41493E]">
              Name a destination for a custom itinerary (e.g. Cumilla, Cox&apos;s Bazar, Khulna) or
              describe your vibe to discover matches.
            </p>

            {/* Inner Soft Green Input Pod */}
            <div className="mt-6 rounded-[24px] bg-[#EEF5EC] p-5">
              <textarea
                rows={4}
                value={wishes}
                onChange={(e) => {
                  setWishes(e.target.value);
                  setPresetApplied(false);
                }}
                placeholder="Describe your trip — e.g. 'Plan a tour in Cumilla for me, my wife, and 2 kids with 10k budget' or 'Quiet hill place in December under 15k'..."
                className="w-full resize-none bg-transparent text-[16px] font-normal leading-relaxed text-[#1F2A1F] placeholder-[#557945]/75 focus:outline-none"
              />

              {/* Submit Bar */}
              <div className="mt-4 flex flex-wrap items-center justify-end gap-3 border-t border-[#D5E6CF] pt-4">
                <button
                  type="submit"
                  className="vromon-press inline-flex h-12 items-center gap-3 rounded-full bg-[#2F6B2F] pl-6 pr-2 text-[15px] font-semibold text-white shadow-sm transition hover:bg-[#145219]"
                >
                  <span>Find destinations</span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FFCB3D] text-[#1F2A1F]">
                    <ArrowRight className="h-4 w-4" strokeWidth={2.3} />
                  </span>
                </button>
              </div>
            </div>

            {/* Live Extracted Keywords Strip — Shown ONLY after user starts typing */}
            {extractedPills.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[#557945]">
                  Detected:
                </span>
                {extractedPills.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-[#EAF7E6] px-3 py-1 text-[14px] font-semibold text-[#145219]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </form>

        {/* Right 4 Cols: Clean Compact Sidebar */}
        <aside className="space-y-5 lg:col-span-4">
          <div className="rounded-[28px] bg-white p-6 shadow-soft">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-[#1F2A1F]" />
                <h3 className="text-[18px] font-bold text-[#1F2A1F]">
                  {recentSearches.length > 0 ? 'Recent searches' : 'Try a prompt'}
                </h3>
              </div>
              {recentSearches.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setRecentSearches([]);
                    localStorage.removeItem('vromon_recent_searches');
                  }}
                  className="text-[14px] font-semibold text-[#557945] hover:text-[#1F2A1F]"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              {sidebarList.map((preset) => (
                <button
                  key={preset.title}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl bg-[#EEF5EC] p-3.5 text-left transition hover:bg-[#D5E6CF]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-bold text-[#1F2A1F]">{preset.title}</p>
                    <p className="truncate text-[14px] text-[#557945]">{preset.subtitle}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#557945]" />
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-start gap-3.5 rounded-[24px] bg-[#DFEBD9] p-5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FFCB3D] text-[#1F2A1F]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-[15px] font-bold text-[#1F2A1F]">Local Fair-Price Guard</h3>
              <p className="mt-1 text-[14px] leading-relaxed text-[#41493E]">
                Deterministic math on Bus, Train, Launch &amp; twin-share rooms from {startingCity}{' '}
                plus a 10% safety buffer.
              </p>
            </div>
          </div>
        </aside>
      </div>

      {/* Missing-Days Clarifying Modal — portaled to body so backdrop blur covers Navbar, main & Footer */}
      {mounted &&
        showDaysModal &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="missing-days-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowDaysModal(false);
            }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#1F2A1F]/45 px-4 backdrop-blur-md"
          >
            <div className="vromon-modal-in w-full max-w-md rounded-[28px] border border-[#D5E6CF] bg-white p-6 shadow-ambient sm:p-7">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EAF7E6] text-[#2F6B2F]">
                  <Calendar className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[12px] font-bold uppercase tracking-[0.06em] text-[#557945]">
                    Quick Clarification
                  </span>
                  <h2 id="missing-days-title" className="text-[20px] font-extrabold text-[#1F2A1F]">
                    How many days is your trip?
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDaysModal(false)}
                aria-label="Close modal"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F6FAF3] text-[#41493E] hover:bg-[#EAF7E6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-3 text-[14px] leading-relaxed text-[#41493E]">
              You didn&apos;t tell us how many days you plan to travel. Pick your trip length so we can calculate exact hotel nights, food totals, and daily sightseeing stops.
            </p>

            {/* Quick Select Pills */}
            <div className="mt-4 flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5, 7].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setModalDays(d)}
                  className={`rounded-full px-4 py-2 text-[14px] font-bold transition ${
                    modalDays === d
                      ? 'bg-[#2F6B2F] text-white shadow-sm'
                      : 'border border-[#D5E6CF] bg-[#F6FAF3] text-[#1F2A1F] hover:bg-[#EAF7E6]'
                  }`}
                >
                  {d} {d === 1 ? 'Day' : 'Days'}
                </button>
              ))}
            </div>

            {/* Fine-Tune Stepper */}
            <div className="mt-4 flex items-center justify-between rounded-2xl border border-[#E5F0E0] bg-[#EEF5EC] px-4 py-3">
              <span className="text-[14px] font-bold text-[#1F2A1F]">Custom duration</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setModalDays((d) => Math.max(1, d - 1))}
                  aria-label="Decrease days"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#1F2A1F] shadow-sm hover:bg-[#D5E6CF]"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-[60px] text-center text-[16px] font-extrabold text-[#145219]">
                  {modalDays} {modalDays === 1 ? 'day' : 'days'}
                </span>
                <button
                  type="button"
                  onClick={() => setModalDays((d) => Math.min(15, d + 1))}
                  aria-label="Increase days"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#1F2A1F] shadow-sm hover:bg-[#D5E6CF]"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowDaysModal(false)}
                className="h-11 rounded-full border border-[#D5E6CF] px-5 text-[14px] font-bold text-[#41493E] hover:bg-[#F6FAF3]"
              >
                Edit prompt
              </button>
              <button
                type="button"
                onClick={() => {
                  setDays(modalDays);
                  setShowDaysModal(false);
                  navigateWithPlan(modalDays);
                }}
                className="vromon-press inline-flex h-11 items-center gap-2 rounded-full bg-[#2F6B2F] px-5 text-[14px] font-bold text-white shadow-sm hover:bg-[#145219]"
              >
                <span>Generate {modalDays}-Day Plan</span>
                <ArrowRight className="h-4 w-4 text-[#FFCB3D]" />
              </button>
            </div>
          </div>
        </div>,
          document.body,
        )}
    </div>
  );
}
