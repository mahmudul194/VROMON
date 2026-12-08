'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Landmark,
  MapPin,
  Minus,
  Mountain,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trees,
  Users,
  Utensils,
  Wallet,
  Waves,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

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

const CITIES = [
  'Dhaka',
  'Chattogram',
  'Sylhet',
  'Rajshahi',
  'Khulna',
  'Barishal',
  'Rangpur',
  'Mymensingh',
];

const VIBES = [
  { label: 'Hills & Nature', keyword: 'scenic hills and nature', icon: Mountain },
  { label: 'Tea Gardens', keyword: 'tea gardens and misty mornings', icon: Trees },
  { label: 'Beach & Islands', keyword: 'beach and coastal views', icon: Waves },
  { label: 'Heritage & Ruins', keyword: 'historical heritage and architecture', icon: Landmark },
  { label: 'Local Street Food', keyword: 'authentic local food and street cuisine', icon: Utensils },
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
  const [hasHoliday, setHasHoliday] = useState(false);

  const [showFilters, setShowFilters] = useState(false);
  const [showDirectory, setShowDirectory] = useState(false);
  const [destinations, setDestinations] = useState<any[]>([]);
  const [recentSearches, setRecentSearches] = useState<SearchPreset[]>([]);
  const [activeDivision, setActiveDivision] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');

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
    apiFetch<any[]>('/destinations')
      .then(setDestinations)
      .catch(() => {});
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

  const toggleVibe = (keyword: string) => {
    setWishes((prev) => {
      const trimmed = prev.trim().replace(/^[,\s]+|[.,\s]+$/g, '');
      if (trimmed.toLowerCase().includes(keyword.toLowerCase())) {
        return trimmed;
      }
      return trimmed ? `${trimmed}, ${keyword}` : keyword;
    });
  };

  const applyPreset = (p: SearchPreset) => {
    setWishes(p.wishes);
    setBudget(p.budget);
    setTravelers(p.travelers);
    setDays(p.days);
    setTravelMonth(p.month);
    setStartingCity(p.city);
  };

  const resetAll = () => {
    setWishes('');
    setBudget(user?.default_budget || 15000);
    setTravelers(2);
    setDays(3);
    setTravelMonth(12);
    setStartingCity(user?.preferred_city || 'Dhaka');
    setHasHoliday(false);
  };

  const handlePlan = (e: React.FormEvent) => {
    e.preventDefault();
    const activeMonthLabel = MONTHS.find((m) => m.num === travelMonth)?.full || 'December';
    const finalWishes =
      wishes.trim() ||
      `Best places in Bangladesh for ${travelers} traveler${travelers > 1 ? 's' : ''} over ${days} day${days > 1 ? 's' : ''} in ${activeMonthLabel} under ${budget} BDT`;

    if (typeof window !== 'undefined') {
      try {
        const entry: SearchPreset = {
          title: finalWishes.slice(0, 42) + (finalWishes.length > 42 ? '...' : ''),
          subtitle: `${days}d • ${travelers}p • ৳${budget.toLocaleString()}`,
          wishes: finalWishes,
          budget,
          travelers,
          days,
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
      days: String(days),
      travel_month: String(travelMonth),
      starting_city: startingCity,
      has_holiday: String(hasHoliday),
    });
    router.push(`/results?${params.toString()}`);
  };

  const directoryVisible = showDirectory || searchTerm.trim().length > 0 || activeDivision !== 'All';

  const filtered = useMemo(() => {
    if (!directoryVisible) return [];
    return destinations.filter((d) => {
      const matchDiv = activeDivision === 'All' || d.division === activeDivision;
      const matchSearch =
        !searchTerm.trim() ||
        d.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        d.district.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (d.name_bn && d.name_bn.includes(searchTerm));
      return matchDiv && matchSearch;
    });
  }, [directoryVisible, destinations, activeDivision, searchTerm]);

  const activeMonthName = MONTHS.find((m) => m.num === travelMonth)?.short || 'Dec';
  const sidebarList = recentSearches.length > 0 ? recentSearches : PRESET_SCENARIOS;

  return (
    <div className="mx-auto max-w-[1240px] space-y-8 px-4 py-8 sm:px-6 lg:px-10">
      {/* Main 12-Col Focused Planner Workspace */}
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
        {/* Left 8 Cols: Prompt Composer + Collapsible Filters */}
        <form onSubmit={handlePlan} className="space-y-5 lg:col-span-8">
          <div className="rounded-[28px] bg-white p-6 shadow-soft sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF7E6] px-3.5 py-1 text-[13px] font-semibold uppercase tracking-[0.06em] text-[#145219]">
                <Sparkles className="h-3.5 w-3.5 text-[#2F6B2F]" />
                AI Trip Planner
              </span>
              <span className="rounded-full bg-[#FFF5D6] px-3.5 py-1 text-[14px] font-semibold text-[#7A5A00]">
                {destinations.length || 70} Verified Destinations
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
                rows={3}
                value={wishes}
                onChange={(e) => setWishes(e.target.value)}
                placeholder="Describe your trip — e.g. 'Plan a tour in Cumilla for me, my wife, and 2 kids with 10k budget' or 'Quiet hill place in December under 15k'..."
                className="w-full resize-none bg-transparent text-[16px] font-normal leading-relaxed text-[#1F2A1F] placeholder-[#557945]/75 focus:outline-none"
              />

              {/* Compact Active Parameters & Submit Bar */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#D5E6CF] pt-4">
                <button
                  type="button"
                  onClick={() => setShowFilters((v) => !v)}
                  className="inline-flex items-center gap-2 rounded-full border border-[#D5E6CF] bg-white px-4 py-2 text-[14px] font-semibold text-[#1F2A1F] transition hover:bg-[#F6FAF3]"
                >
                  <SlidersHorizontal className="h-4 w-4 text-[#2F6B2F]" />
                  <span>
                    From {startingCity} • {travelers}p • {days}d • ৳{budget.toLocaleString()} •{' '}
                    {activeMonthName}
                  </span>
                  {showFilters ? (
                    <ChevronUp className="h-4 w-4 text-[#557945]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[#557945]" />
                  )}
                </button>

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

          {/* Expandable Parameter Tuning Panel (Collapsed by default so page stays clean) */}
          {showFilters && (
            <div className="space-y-6 rounded-[28px] bg-white p-6 shadow-soft sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-[22px] font-bold text-[#1F2A1F]">Customize Parameters</h2>
                  <p className="mt-0.5 text-[14px] text-[#557945]">
                    Fine-tune budget, group size, duration, and travel month (10% safety buffer included)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={resetAll}
                  className="text-[14px] font-semibold text-[#2F6B2F] hover:underline"
                >
                  Reset defaults
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* Budget Slider */}
                <div className="flex flex-col justify-between rounded-[22px] bg-[#EEF5EC] p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="flex items-center gap-1.5 text-[15px] font-bold text-[#1F2A1F]">
                        <Wallet className="h-4 w-4 text-[#2F6B2F]" />
                        Max Budget (BDT)
                      </span>
                      <p className="mt-0.5 text-[14px] text-[#557945]">
                        Transit, stay, food &amp; local fees
                      </p>
                    </div>
                    <span className="text-[24px] font-extrabold text-[#2F6B2F]">
                      ৳{budget.toLocaleString()}
                    </span>
                  </div>
                  <div className="mt-4">
                    <input
                      type="range"
                      min={2000}
                      max={80000}
                      step={500}
                      value={budget}
                      onChange={(e) => setBudget(Number(e.target.value))}
                      className="vromon-slider w-full cursor-pointer"
                    />
                    <div className="mt-1.5 flex justify-between text-[14px] text-[#557945]">
                      <span>৳2k</span>
                      <span>৳80k</span>
                    </div>
                  </div>
                </div>

                {/* Trip Duration */}
                <div className="flex flex-col justify-between rounded-[22px] bg-[#EEF5EC] p-5">
                  <div>
                    <span className="flex items-center gap-1.5 text-[15px] font-bold text-[#1F2A1F]">
                      <Clock className="h-4 w-4 text-[#2F6B2F]" />
                      Trip Duration
                    </span>
                    <p className="mt-0.5 text-[14px] text-[#557945]">
                      Usable daylight hours after transit
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between rounded-full bg-white px-2.5 py-2 shadow-sm">
                    <button
                      type="button"
                      onClick={() => setDays((d) => Math.max(1, d - 1))}
                      aria-label="Decrease days"
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EEF5EC] text-[#1F2A1F] hover:bg-[#D5E6CF]"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="text-[16px] font-bold text-[#1F2A1F]">
                      {days} day{days > 1 ? 's' : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDays((d) => Math.min(15, d + 1))}
                      aria-label="Increase days"
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EEF5EC] text-[#1F2A1F] hover:bg-[#D5E6CF]"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Travelers & Origin City */}
                <div className="flex flex-col justify-between gap-3 rounded-[22px] bg-[#EEF5EC] p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-[15px] font-bold text-[#1F2A1F]">
                      <Users className="h-4 w-4 text-[#2F6B2F]" />
                      Travelers &amp; Hub
                    </span>
                    <select
                      value={startingCity}
                      onChange={(e) => setStartingCity(e.target.value)}
                      aria-label="Starting city"
                      className="h-9 rounded-full border border-[#D5E6CF] bg-white px-3.5 text-[14px] font-semibold text-[#1F2A1F] focus:outline-none"
                    >
                      {CITIES.map((city) => (
                        <option key={city} value={city}>
                          From {city}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center justify-between rounded-full bg-white px-2.5 py-2 shadow-sm">
                    <button
                      type="button"
                      onClick={() => setTravelers((t) => Math.max(1, t - 1))}
                      aria-label="Decrease travelers"
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EEF5EC] text-[#1F2A1F] hover:bg-[#D5E6CF]"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="text-[16px] font-bold text-[#1F2A1F]">
                      {travelers} {travelers === 1 ? 'traveler' : 'travelers'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setTravelers((t) => Math.min(20, t + 1))}
                      aria-label="Increase travelers"
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EEF5EC] text-[#1F2A1F] hover:bg-[#D5E6CF]"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Departure Month */}
                <div className="flex flex-col justify-between gap-3 rounded-[22px] bg-[#EEF5EC] p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-[15px] font-bold text-[#1F2A1F]">
                      <Calendar className="h-4 w-4 text-[#2F6B2F]" />
                      Departure Month
                    </span>
                    <label className="flex cursor-pointer items-center gap-1.5 text-[14px] font-medium text-[#1F2A1F]">
                      <input
                        type="checkbox"
                        checked={hasHoliday}
                        onChange={(e) => setHasHoliday(e.target.checked)}
                        className="h-4 w-4 rounded border-[#D5E6CF] text-[#2F6B2F] focus:ring-[#2F6B2F]"
                      />
                      <span>Holiday surge</span>
                    </label>
                  </div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {MONTHS.map((m) => (
                      <button
                        key={m.num}
                        type="button"
                        onClick={() => setTravelMonth(m.num)}
                        className={`h-8 rounded-full text-[14px] font-semibold transition ${
                          travelMonth === m.num
                            ? 'bg-[#2F6B2F] text-white shadow-sm'
                            : 'bg-white text-[#41493E] hover:bg-[#D5E6CF]'
                        }`}
                      >
                        {m.short}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Trip Vibes */}
              <div>
                <span className="mb-2.5 block text-[15px] font-bold text-[#1F2A1F]">
                  Optional Trip Vibes
                </span>
                <div className="flex flex-wrap gap-2.5">
                  {VIBES.map((vibe) => {
                    const Icon = vibe.icon;
                    const active = wishes.toLowerCase().includes(vibe.keyword.toLowerCase());
                    return (
                      <button
                        key={vibe.label}
                        type="button"
                        onClick={() => toggleVibe(vibe.keyword)}
                        className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-[14px] font-semibold transition ${
                          active
                            ? 'bg-[#145219] text-white shadow-sm'
                            : 'bg-[#EEF5EC] text-[#1F2A1F] hover:bg-[#D5E6CF]'
                        }`}
                      >
                        <Icon className={`h-4 w-4 ${active ? 'text-[#FFCB3D]' : 'text-[#2F6B2F]'}`} />
                        <span>{vibe.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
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

      {/* On-Demand Destination Directory (Collapsed by default so /plan never dumps 70 cards pre-prompt) */}
      <section className="space-y-5 rounded-[28px] bg-white p-6 shadow-soft sm:p-7">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[#557945]">
              Verified Directory
            </span>
            <h2 className="mt-0.5 text-[22px] font-bold text-[#1F2A1F]">
              Or explore {destinations.length || 70} Bangladesh districts directly
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5D9253]" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search district or spot..."
                className="h-11 w-full rounded-full border border-[#D5E6CF] bg-[#F6FAF3] pl-11 pr-4 text-[14px] text-[#1F2A1F] focus:border-[#2F6B2F] focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                if (directoryVisible) {
                  setShowDirectory(false);
                  setSearchTerm('');
                  setActiveDivision('All');
                } else {
                  setShowDirectory(true);
                }
              }}
              className="inline-flex h-11 items-center gap-2 rounded-full border border-[#D5E6CF] bg-[#EAF7E6] px-5 text-[14px] font-bold text-[#145219] transition hover:bg-[#D5E6CF]"
            >
              <span>{directoryVisible ? 'Hide directory' : 'Browse all 70'}</span>
              {directoryVisible ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {directoryVisible && (
          <>
            <div className="flex flex-wrap gap-2">
              {DIVISIONS.map((div) => (
                <button
                  key={div}
                  type="button"
                  onClick={() => setActiveDivision(div)}
                  className={`rounded-full px-4 py-1.5 text-[14px] font-semibold transition ${
                    activeDivision === div
                      ? 'bg-[#2F6B2F] text-white shadow-sm'
                      : 'border border-[#D5E6CF] bg-[#F6FAF3] text-[#557945] hover:bg-[#eaf7e6] hover:text-[#1F2A1F]'
                  }`}
                >
                  {div}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((dest) => (
                <Link
                  key={dest.destination_id}
                  href={`/destinations/${dest.destination_id}`}
                  className="vromon-card-hover group overflow-hidden rounded-[22px] border border-[#E5F0E0] bg-[#F6FAF3] hover:border-[#5D9253]"
                >
                  <div className="relative h-44 w-full overflow-hidden bg-[#E5F0E0]">
                    <img
                      src={dest.image_url || '/images/destinations/sajek-valley.jpg'}
                      alt={dest.name}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-[14px] font-bold text-[#1F2A1F]">
                      {dest.division}
                    </span>
                    <span className="absolute right-3 top-3 rounded-full bg-[#1F2A1F]/85 px-2.5 py-1 text-[14px] font-bold text-[#FFCB3D]">
                      {dest.cost_level} Cost
                    </span>
                  </div>
                  <div className="p-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-[18px] font-bold text-[#1F2A1F] group-hover:text-[#2F6B2F]">
                        {dest.name}
                      </h3>
                      {dest.name_bn && (
                        <span className="text-[14px] font-medium text-[#557945]">{dest.name_bn}</span>
                      )}
                    </div>
                    <p className="mt-1 flex items-center gap-1 text-[14px] font-semibold text-[#557945]">
                      <MapPin className="h-3.5 w-3.5 text-[#2F6B2F]" />
                      {dest.district} District
                    </p>
                    <p className="mt-2 line-clamp-2 text-[14px] leading-relaxed text-[#41493E]">
                      {dest.description}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
