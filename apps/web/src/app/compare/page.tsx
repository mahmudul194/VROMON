'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  Award,
  BarChart3,
  Check,
  Clock,
  CloudSun,
  Compass,
  Download,
  GitCompare,
  Home,
  MapPin,
  Plus,
  Scale,
  Share2,
  Sparkles,
  Train,
  Utensils,
  Wallet,
  X,
} from 'lucide-react';
import { VromonCompassLoader } from '@/components/VromonCompassLoader';
import {
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import {
  calculateAvailableTime,
  calculateBudgetFeasibility,
  calculateCrowdEvaluation,
  calculateMultiFactorScore,
  calculateWeatherScore,
  selectOptimalTransport,
} from '@vromon/shared';
import { apiFetch } from '@/lib/api';
import { useCatalogMeta, useDestinationDirectory } from '@/lib/catalog';
import { FeasibilityBadge } from '@/components/FeasibilityBadge';
import { ScoreRing } from '@/components/ScoreRing';

const RADAR_COLORS = ['#2F6B2F', '#D97706', '#2563EB', '#7C3AED'];
const MONTH_NAMES = [
  '',
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

interface CompareVerdict {
  winner_id: number;
  headline: string;
  overall_verdict: string;
  key_tradeoffs: string[];
  aspect_winners: {
    budget: { winner_name: string; summary: string };
    time: { winner_name: string; summary: string };
    comfort: { winner_name: string; summary: string };
    experience: { winner_name: string; summary: string };
  };
  ai_powered: boolean;
}

function CompareInner() {
  const searchParams = useSearchParams();
  const { meta: catalogMeta } = useCatalogMeta();
  const { destinations: allDestinations, loading } = useDestinationDirectory();
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const [budget, setBudget] = useState(Number(searchParams.get('budget') || 15000));
  const [days, setDays] = useState(Number(searchParams.get('days') || 3));
  const [travelers, setTravelers] = useState(Number(searchParams.get('travelers') || 2));
  const [rooms, setRooms] = useState<number>(() => {
    const t = Number(searchParams.get('travelers') || 2);
    const r = Number(searchParams.get('rooms') || 0);
    return r >= 1 ? r : Math.ceil(t / 2);
  });
  const [month, setMonth] = useState(Number(searchParams.get('month') || 12));
  const [city, setCity] = useState(searchParams.get('city') || 'Dhaka');
  const [copiedLink, setCopiedLink] = useState(false);

  const [verdict, setVerdict] = useState<CompareVerdict | null>(null);
  const [verdictLoading, setVerdictLoading] = useState(false);

  useEffect(() => {
    if (allDestinations.length === 0) return;
    const paramIds = (searchParams.get('ids') || '')
      .split(',')
      .map((n) => parseInt(n, 10))
      .filter((n) => !Number.isNaN(n) && allDestinations.some((d) => d.destination_id === n));

    if (paramIds.length > 0) {
      setSelectedIds(Array.from(new Set(paramIds)).slice(0, 4));
    } else if (selectedIds.length === 0) {
      const defaults = allDestinations
        .filter((d) => ['Sajek Valley', 'Sreemangal', "Cox's Bazar"].includes(d.name))
        .map((d) => d.destination_id);
      setSelectedIds(
        defaults.length >= 2
          ? defaults.slice(0, 3)
          : allDestinations.slice(0, 3).map((d) => d.destination_id),
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allDestinations, searchParams]);

  const evaluated = useMemo(() => {
    const raw = selectedIds
      .map((id) => allDestinations.find((d) => d.destination_id === id))
      .filter((d): d is NonNullable<typeof d> => Boolean(d))
      .map((dest) => {
        const transport = selectOptimalTransport(dest.transport_options || [], city) || {
          mode: 'Bus' as const,
          fare_per_person: 700,
          travel_hours: 6,
          city_name: city,
        };
        const budgetRes = calculateBudgetFeasibility({
          budget,
          travelers,
          days,
          roomsNeeded: rooms,
          oneWayFarePerPerson: transport.fare_per_person,
          hotelCostPerRoomNight: dest.hotel_cost_per_room_night,
          foodCostPerPersonDay: dest.food_cost_per_person_day,
          localFeesPerPerson: dest.local_fees_per_person,
        });
        const timeRes = calculateAvailableTime(
          days,
          transport.travel_hours,
          dest.min_hours_needed || 8,
        );
        const monthCond = (dest.monthly_conditions || []).find((m: any) => m.month_no === month);
        const weatherRating = monthCond?.weather_rating ?? 4;
        const crowdLevel = (monthCond?.crowd_level ?? 'Medium') as 'Low' | 'Medium' | 'High';
        const weatherScore = calculateWeatherScore(weatherRating);
        const crowdEval = calculateCrowdEvaluation(crowdLevel, false);

        const attractionRichness = Math.min(100, 65 + (dest.attractions?.length || 0) * 4);
        const scoreBreakdown = calculateMultiFactorScore({
          meaning_match: 82,
          interest_match: attractionRichness,
          budget_fit: budgetRes.budget_score,
          time_fit: timeRes.time_score,
          weather_fit: weatherScore,
          crowd_fit: crowdEval.crowd_score,
        });

        const totalDaylightHours = days * 12;
        const roundTripHours = Math.round(Number(transport.travel_hours) * 2 * 10) / 10;
        const exploreRatioPct = Math.max(
          0,
          Math.min(100, Math.round((timeRes.usable_hours / Math.max(1, totalDaylightHours)) * 100)),
        );
        const totalCost = budgetRes.cost_breakdown.total_cost;
        const budgetRatioPct = Math.round((totalCost / Math.max(1, budget)) * 100);
        const costPerExploreHour = Math.round(totalCost / Math.max(1, timeRes.usable_hours));
        const costPerPersonDay = Math.round(totalCost / Math.max(1, travelers * days));

        const subtotal = Math.max(1, budgetRes.cost_breakdown.subtotal);
        const costShares = {
          transportPct: Math.round((budgetRes.cost_breakdown.round_trip_transport / subtotal) * 100),
          hotelPct: Math.round((budgetRes.cost_breakdown.hotel_stay / subtotal) * 100),
          foodPct: Math.round((budgetRes.cost_breakdown.food_total / subtotal) * 100),
          feesPct: Math.max(
            0,
            100 -
              Math.round((budgetRes.cost_breakdown.round_trip_transport / subtotal) * 100) -
              Math.round((budgetRes.cost_breakdown.hotel_stay / subtotal) * 100) -
              Math.round((budgetRes.cost_breakdown.food_total / subtotal) * 100),
          ),
        };

        return {
          dest,
          transport,
          budgetRes,
          timeRes,
          weatherRating,
          weatherScore,
          crowdEval,
          attractionRichness,
          scoreBreakdown,
          overallScore: Math.round(scoreBreakdown.final_score),
          roundTripHours,
          exploreRatioPct,
          budgetRatioPct,
          costPerExploreHour,
          costPerPersonDay,
          costShares,
        };
      });

    const rankOrder = [...raw].sort(
      (a, b) =>
        b.scoreBreakdown.final_score - a.scoreBreakdown.final_score ||
        a.budgetRes.cost_breakdown.total_cost - b.budgetRes.cost_breakdown.total_cost,
    );
    const rankMap = new Map(rankOrder.map((item, idx) => [item.dest.destination_id, idx + 1]));
    return raw.map((item) => ({
      ...item,
      rank: rankMap.get(item.dest.destination_id) ?? 1,
    }));
  }, [selectedIds, allDestinations, city, budget, travelers, rooms, days, month]);

  useEffect(() => {
    if (selectedIds.length < 2) {
      setVerdict(null);
      return;
    }
    let active = true;
    const timer = setTimeout(async () => {
      setVerdictLoading(true);
      try {
        const res = await apiFetch<{ verdict: CompareVerdict }>('/destinations/compare', {
          method: 'POST',
          body: JSON.stringify({
            ids: selectedIds,
            budget,
            days,
            travelers,
            rooms,
            starting_city: city,
            travel_month: month,
          }),
        });
        if (active && res?.verdict) {
          setVerdict(res.verdict);
        }
      } catch {
        if (active) setVerdict(null);
      } finally {
        if (active) setVerdictLoading(false);
      }
    }, 450);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [selectedIds, budget, days, travelers, rooms, city, month]);

  const lowestCost = evaluated.length
    ? Math.min(...evaluated.map((e) => e.budgetRes.cost_breakdown.total_cost))
    : 0;
  const highestCost = evaluated.length
    ? Math.max(...evaluated.map((e) => e.budgetRes.cost_breakdown.total_cost))
    : 0;
  const bestExploreHours = evaluated.length
    ? Math.max(...evaluated.map((e) => e.timeRes.usable_hours))
    : 0;
  const lowestCostPerHour = evaluated.length
    ? Math.min(...evaluated.map((e) => e.costPerExploreHour))
    : 0;
  const highestScore = evaluated.length
    ? Math.max(...evaluated.map((e) => e.overallScore))
    : 0;
  const fitsWithinCount = evaluated.filter(
    (e) => e.budgetRes.cost_breakdown.total_cost <= budget,
  ).length;

  const groupedAvailableDestinations = useMemo(() => {
    const remaining = allDestinations.filter((d) => !selectedIds.includes(d.destination_id));
    const map = new Map<string, typeof remaining>();
    for (const d of remaining) {
      const list = map.get(d.division) ?? [];
      list.push(d);
      map.set(d.division, list);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [allDestinations, selectedIds]);

  const radarData = useMemo(() => {
    const metrics = [
      { key: 'Affordability', get: (e: any) => e.budgetRes.budget_score },
      { key: 'Time Ratio', get: (e: any) => e.exploreRatioPct },
      { key: 'Climate', get: (e: any) => e.weatherScore },
      { key: 'Solitude', get: (e: any) => e.crowdEval.crowd_score },
      { key: 'Experiences', get: (e: any) => e.attractionRichness },
      { key: 'Overall', get: (e: any) => e.overallScore },
    ];
    return metrics.map((m) => {
      const row: any = { metric: m.key };
      evaluated.forEach((e) => {
        row[e.dest.name] = Math.round(m.get(e));
      });
      return row;
    });
  }, [evaluated]);

  const handleAdd = (idStr: string) => {
    const id = Number(idStr);
    if (!id || selectedIds.includes(id) || selectedIds.length >= 4) return;
    setSelectedIds([...selectedIds, id]);
  };

  const handleShareLink = async () => {
    if (typeof window === 'undefined') return;
    const url = `${window.location.origin}/compare?ids=${selectedIds.join(',')}&budget=${budget}&travelers=${travelers}&rooms=${rooms}&days=${days}&month=${month}&city=${encodeURIComponent(city)}`;
    await navigator.clipboard.writeText(url).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleExportCsv = () => {
    if (evaluated.length === 0) return;
    const rows = [
      ['Metric', ...evaluated.map((e) => e.dest.name)],
      ['Rank', ...evaluated.map((e) => `#${e.rank}`)],
      ['Division', ...evaluated.map((e) => e.dest.division)],
      ['District', ...evaluated.map((e) => e.dest.district)],
      ['Suitability Score', ...evaluated.map((e) => `${e.overallScore}/100`)],
      ['Total Cost (BDT)', ...evaluated.map((e) => e.budgetRes.cost_breakdown.total_cost)],
      ['Budget Utilization Ratio', ...evaluated.map((e) => `${e.budgetRatioPct}%`)],
      ['Cost / Explore Hour (BDT)', ...evaluated.map((e) => e.costPerExploreHour)],
      ['Feasibility', ...evaluated.map((e) => e.budgetRes.feasibility_status)],
      ['Transit', ...evaluated.map((e) => `${e.transport.mode} (${e.transport.travel_hours}h one-way)`)],
      ['Explore Efficiency Ratio', ...evaluated.map((e) => `${e.exploreRatioPct}% (${e.timeRes.usable_hours}h)`)],
      ['Rooms x Nights', ...evaluated.map((e) => `${rooms} x ${Math.max(0, days - 1)}`)],
      ['Weather Rating', ...evaluated.map((e) => `${e.weatherRating}/5`)],
      ['Crowd Level', ...evaluated.map((e) => e.crowdEval.effective_crowd)],
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'vromon-destination-comparison.csv';
    link.click();
  };

  if (loading && allDestinations.length === 0) {
    return (
      <VromonCompassLoader size="page" label="Comparing destinations..." />
    );
  }

  return (
    <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 sm:px-6 lg:px-10">
      {/* Dynamic Budget & Parameter Control Card */}
      <div className="rounded-[28px] bg-white p-6 shadow-soft sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-[0.06em] text-[#2F6B2F]">
              <GitCompare className="h-4 w-4" />
              Side-by-Side Decision &amp; Ratio Lab
            </span>
            <h1 className="mt-1 text-[28px] font-extrabold text-[#1F2A1F] sm:text-[34px]">
              Compare Destinations by Every Aspect &amp; Ratio
            </h1>
            <p className="mt-1 text-[15px] text-[#557945]">
              Pick up to 4 places from all {allDestinations.length || 70}+ verified Bangladesh destinations and see exactly why one leads.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/results?discover=all"
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#D5E6CF] bg-[#F6FAF3] px-4 text-[13px] font-bold text-[#1F2A1F] hover:bg-[#EAF7E6]"
            >
              <Compass className="h-4 w-4 text-[#2F6B2F]" />
              <span>Trip Builder</span>
            </Link>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#EAF7E6] px-4 py-1.5 text-[14px] font-semibold text-[#145219]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#2F6B2F]" />
              {fitsWithinCount} of {evaluated.length} within budget
            </span>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <span className="text-[16px] font-medium text-[#41493E]">
              Ceiling Budget:
            </span>
            <span className="text-[36px] font-extrabold leading-none text-[#1F2A1F] md:text-[42px]">
              ৳{budget.toLocaleString()}
            </span>
            <span className="text-[15px] text-[#557945]">
              / group ({days}d • {travelers}p • {rooms} room{rooms > 1 ? 's' : ''} from {city} in {MONTH_NAMES[month]})
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              aria-label="Starting city"
              className="h-11 rounded-full border border-[#D5E6CF] bg-[#F6FAF3] px-4 text-[14px] font-semibold text-[#1F2A1F] focus:border-[#2F6B2F] focus:outline-none"
            >
              {catalogMeta.starting_cities.map((c) => (
                <option key={c} value={c}>
                  From {c}
                </option>
              ))}
            </select>

            <select
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              aria-label="Trip days"
              className="h-11 rounded-full border border-[#D5E6CF] bg-[#F6FAF3] px-4 text-[14px] font-semibold text-[#1F2A1F] focus:border-[#2F6B2F] focus:outline-none"
            >
              {[1, 2, 3, 4, 5, 6, 7, 10].map((d) => (
                <option key={d} value={d}>
                  {d} Day{d > 1 ? 's' : ''}
                </option>
              ))}
            </select>

            <select
              value={travelers}
              onChange={(e) => {
                const t = Number(e.target.value);
                setTravelers(t);
              }}
              aria-label="Travelers count"
              className="h-11 rounded-full border border-[#D5E6CF] bg-[#F6FAF3] px-4 text-[14px] font-semibold text-[#1F2A1F] focus:border-[#2F6B2F] focus:outline-none"
            >
              {[1, 2, 3, 4, 5, 6, 8, 10].map((t) => (
                <option key={t} value={t}>
                  {t} {t === 1 ? 'Person' : 'People'}
                </option>
              ))}
            </select>

            <select
              value={rooms}
              onChange={(e) => setRooms(Number(e.target.value))}
              aria-label="Rooms count"
              className="h-11 rounded-full border border-[#D5E6CF] bg-[#F6FAF3] px-4 text-[14px] font-semibold text-[#1F2A1F] focus:border-[#2F6B2F] focus:outline-none"
            >
              {[1, 2, 3, 4, 5].map((r) => (
                <option key={r} value={r}>
                  {r} Room{r > 1 ? 's' : ''}
                </option>
              ))}
            </select>

            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              aria-label="Travel month"
              className="h-11 rounded-full border border-[#D5E6CF] bg-[#F6FAF3] px-4 text-[14px] font-semibold text-[#1F2A1F] focus:border-[#2F6B2F] focus:outline-none"
            >
              {MONTH_NAMES.slice(1).map((m, idx) => (
                <option key={m} value={idx + 1}>
                  {m}
                </option>
              ))}
            </select>

            {selectedIds.length < 4 && (
              <div className="inline-flex h-11 items-center gap-1.5 rounded-full border border-[#2F6B2F]/40 bg-[#EAF7E6]/60 pl-3.5 pr-3 focus-within:border-[#2F6B2F]">
                <Plus className="h-4 w-4 shrink-0 text-[#2F6B2F]" />
                <select
                  value=""
                  onChange={(e) => handleAdd(e.target.value)}
                  aria-label="Add destination to compare"
                  className="h-full bg-transparent pr-2 text-[14px] font-bold text-[#145219] focus:outline-none"
                >
                  <option value="">Add place ({selectedIds.length}/4)</option>
                  {groupedAvailableDestinations.map(([division, items]) => (
                    <optgroup key={division} label={`${division} Division`}>
                      {items.map((d) => (
                        <option key={d.destination_id} value={d.destination_id}>
                          {d.name} ({d.district})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        <div className="mt-6">
          <input
            type="range"
            min={2000}
            max={80000}
            step={500}
            value={budget}
            onChange={(e) => setBudget(Number(e.target.value))}
            aria-label="Comparison budget slider"
            style={{
              background: `linear-gradient(to right, #2F6B2F 0%, #2F6B2F ${Math.min(
                100,
                Math.max(0, ((budget - 2000) / (80000 - 2000)) * 100),
              )}%, #D5E6CF ${Math.min(
                100,
                Math.max(0, ((budget - 2000) / (80000 - 2000)) * 100),
              )}%, #D5E6CF 100%)`,
            }}
            className="vromon-slider w-full cursor-pointer"
          />
          <div className="mt-2.5 flex justify-between text-[13px] font-semibold text-[#557945]">
            <span>৳2k</span>
            <span>৳20k</span>
            <span>৳40k</span>
            <span>৳60k</span>
            <span>৳80k</span>
          </div>
        </div>
      </div>

      {/* Head-to-Head Verdict & Why Winner Beats Alternatives */}
      {evaluated.length >= 2 && (
        <div className="rounded-[28px] border border-[#D5E6CF] bg-gradient-to-br from-[#F4FAF1] via-white to-[#FFFDF4] p-6 shadow-soft sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#2F6B2F] text-[#FFCB3D]">
                <Award className="h-5 w-5" />
              </div>
              <div>
                <span className="text-[12px] font-bold uppercase tracking-[0.06em] text-[#2F6B2F]">
                  {verdict?.ai_powered ? 'Gemini AI Head-to-Head Verdict' : 'Multi-Factor Aspect Verdict'}
                </span>
                <h2 className="text-[22px] font-extrabold text-[#1F2A1F]">
                  {verdict ? verdict.headline : `${evaluated.find((e) => e.rank === 1)?.dest.name} leads your comparison`}
                </h2>
              </div>
            </div>
            {verdictLoading && (
              <span className="inline-flex items-center gap-2 rounded-full bg-[#EAF7E6] px-3.5 py-1.5 text-[13px] font-semibold text-[#145219]">
                <VromonCompassLoader size="inline" tone="green" />
                Updating AI analysis...
              </span>
            )}
          </div>

          {verdict && (
            <>
              <p className="mt-4 text-[15px] leading-relaxed text-[#2C362C]">
                {verdict.overall_verdict}
              </p>

              <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Best Budget Ratio', data: verdict.aspect_winners.budget, icon: Wallet },
                  { label: 'Best Time Ratio', data: verdict.aspect_winners.time, icon: Clock },
                  { label: 'Climate & Solitude', data: verdict.aspect_winners.comfort, icon: CloudSun },
                  { label: 'Richest Experience', data: verdict.aspect_winners.experience, icon: Compass },
                ].map((aspect) => {
                  const Icon = aspect.icon;
                  return (
                    <div key={aspect.label} className="rounded-2xl border border-[#D5E6CF] bg-white p-4 shadow-sm">
                      <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.05em] text-[#557945]">
                        <Icon className="h-4 w-4 text-[#2F6B2F]" />
                        <span>{aspect.label}</span>
                      </div>
                      <p className="mt-1.5 text-[17px] font-extrabold text-[#145219]">
                        {aspect.data.winner_name}
                      </p>
                      <p className="mt-1 text-[13px] leading-relaxed text-[#41493E]">
                        {aspect.data.summary}
                      </p>
                    </div>
                  );
                })}
              </div>

              {verdict.key_tradeoffs.length > 0 && (
                <div className="mt-4 rounded-2xl bg-[#EEF5EC]/80 p-4">
                  <span className="text-[12px] font-bold uppercase tracking-[0.06em] text-[#2F6B2F]">
                    Why one place beats another — exact tradeoffs
                  </span>
                  <ul className="mt-2 space-y-1.5 text-[14px] text-[#1F2A1F]">
                    {verdict.key_tradeoffs.map((point, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2F6B2F]" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Main Comparison Matrix with Cost Ratios, Time Ratios & Factor Deltas */}
      {evaluated.length > 0 && (
        <div className="overflow-x-auto rounded-[28px] bg-white p-6 shadow-soft sm:p-8">
          <table className="w-full min-w-[860px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E5F0E0]">
                <th className="w-60 pb-6 pr-6 align-bottom">
                  <span className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[#557945]">
                    Verified Comparison Matrix
                  </span>
                  <h2 className="mt-1 text-[26px] font-extrabold text-[#1F2A1F]">Aspects &amp; Ratios</h2>
                  <p className="mt-1 text-[14px] font-normal text-[#557945]">
                    Direct cost shares, time ratios, and factor deltas across selected destinations.
                  </p>
                </th>
                {evaluated.map((e) => (
                  <th key={e.dest.destination_id} className="px-3 pb-6 align-top">
                    <div
                      className={`space-y-3 rounded-[24px] p-4 ${
                        e.rank === 1 && evaluated.length >= 2
                          ? 'border-2 border-[#2F6B2F] bg-[#EAF7E6]/80'
                          : 'bg-[#EEF5EC]'
                      }`}
                    >
                      <div className="relative h-32 overflow-hidden rounded-2xl bg-[#E5F0E0]">
                        <img
                          src={e.dest.image_url || '/images/destinations/sajek-valley.jpg'}
                          alt={e.dest.name}
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[12px] font-bold text-[#1F2A1F]">
                          #{e.rank} {e.rank === 1 ? 'Top Pick' : e.dest.division}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedIds(selectedIds.filter((id) => id !== e.dest.destination_id))
                          }
                          aria-label={`Remove ${e.dest.name}`}
                          className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-[#1F2A1F] shadow hover:bg-white"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-[19px] font-bold text-[#1F2A1F]">
                            {e.dest.name}
                          </p>
                          <p className="flex items-center gap-1 truncate text-[13px] font-medium text-[#557945]">
                            <MapPin className="h-3.5 w-3.5 text-[#2F6B2F]" />
                            {e.dest.district} ({e.dest.division})
                          </p>
                        </div>
                        <ScoreRing score={e.overallScore} size={50} />
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5F0E0] text-[15px]">
              <tr>
                <td className="py-4 pr-4 font-semibold text-[#41493E]">
                  <span className="inline-flex items-center gap-2">
                    <Wallet className="h-4 w-4 text-[#2F6B2F]" /> Total Cost &amp; Budget Ratio
                  </span>
                </td>
                {evaluated.map((e) => {
                  const total = e.budgetRes.cost_breakdown.total_cost;
                  const isBest = total === lowestCost;
                  const diffFromBest = total - lowestCost;
                  return (
                    <td key={e.dest.destination_id} className="px-3 py-4 align-top">
                      <div className={`rounded-2xl p-3 ${isBest ? 'bg-[#FFF5D6]' : 'bg-[#F8FBF6]'}`}>
                        <p className="text-[18px] font-extrabold text-[#1F2A1F]">
                          ৳{total.toLocaleString()}
                        </p>
                        <p className="mt-0.5 text-[13px] font-semibold text-[#557945]">
                          {e.budgetRatioPct}% of ৳{budget.toLocaleString()} budget
                        </p>
                        {isBest && highestCost > lowestCost ? (
                          <span className="mt-1.5 inline-block rounded-full bg-[#FFCB3D] px-2.5 py-0.5 text-[12px] font-bold text-[#1F2A1F]">
                            Saves ৳{(highestCost - lowestCost).toLocaleString()} vs priciest
                          </span>
                        ) : diffFromBest > 0 ? (
                          <span className="mt-1.5 inline-block text-[12px] font-medium text-[#7A5A00]">
                            +৳{diffFromBest.toLocaleString()} above cheapest
                          </span>
                        ) : null}
                      </div>
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td className="py-4 pr-4 font-semibold text-[#41493E]">
                  <span className="inline-flex items-center gap-2">
                    <Scale className="h-4 w-4 text-[#2F6B2F]" /> Cost Split Ratio
                  </span>
                  <p className="mt-0.5 text-[12px] font-normal text-[#557945]">
                    Transit • Stay • Food • Fees
                  </p>
                </td>
                {evaluated.map((e) => (
                  <td key={e.dest.destination_id} className="px-4 py-4 align-top">
                    <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#E5F0E0]">
                      <div style={{ width: `${e.costShares.transportPct}%` }} className="bg-[#2F6B2F]" title="Transport" />
                      <div style={{ width: `${e.costShares.hotelPct}%` }} className="bg-[#FFCB3D]" title="Hotel Stay" />
                      <div style={{ width: `${e.costShares.foodPct}%` }} className="bg-[#5D9253]" title="Food" />
                      <div style={{ width: `${e.costShares.feesPct}%` }} className="bg-[#9CA3AF]" title="Local Fees" />
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1 text-[12px] text-[#41493E]">
                      <span>Transit: <strong>{e.costShares.transportPct}%</strong></span>
                      <span>Hotel: <strong>{e.costShares.hotelPct}%</strong></span>
                      <span>Food: <strong>{e.costShares.foodPct}%</strong></span>
                      <span>Fees: <strong>{e.costShares.feesPct}%</strong></span>
                    </div>
                  </td>
                ))}
              </tr>

              <tr>
                <td className="py-4 pr-4 font-semibold text-[#41493E]">
                  <span className="inline-flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-[#2F6B2F]" /> Value / Explore Hour Ratio
                  </span>
                </td>
                {evaluated.map((e) => {
                  const isBestValue = e.costPerExploreHour === lowestCostPerHour;
                  return (
                    <td key={e.dest.destination_id} className="px-4 py-4 align-top">
                      <p className="text-[16px] font-bold text-[#1F2A1F]">
                        ৳{e.costPerExploreHour.toLocaleString()} <span className="text-[13px] font-normal text-[#557945]">/ explore hr</span>
                      </p>
                      <p className="mt-0.5 text-[13px] text-[#557945]">
                        ৳{e.costPerPersonDay.toLocaleString()} / person / day
                      </p>
                      {isBestValue && evaluated.length > 1 && (
                        <span className="mt-1 inline-block rounded-full bg-[#EAF7E6] px-2.5 py-0.5 text-[12px] font-bold text-[#145219]">
                          Highest Value Ratio
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td className="py-4 pr-4 font-semibold text-[#41493E]">
                  <span className="inline-flex items-center gap-2">
                    <Clock className="h-4 w-4 text-[#2F6B2F]" /> Time Efficiency Ratio
                  </span>
                </td>
                {evaluated.map((e) => {
                  const isBestTime = e.timeRes.usable_hours === bestExploreHours;
                  return (
                    <td key={e.dest.destination_id} className="px-4 py-4 align-top">
                      <p className="font-bold text-[#1F2A1F]">
                        {e.timeRes.usable_hours}h explore vs {e.roundTripHours}h transit
                      </p>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E5F0E0]">
                        <div
                          className="h-full rounded-full bg-[#2F6B2F]"
                          style={{ width: `${e.exploreRatioPct}%` }}
                        />
                      </div>
                      <p className="mt-1 text-[12px] font-semibold text-[#557945]">
                        {e.exploreRatioPct}% daylight exploring ({days * 12}h window)
                      </p>
                      {isBestTime && evaluated.length > 1 && (
                        <span className="mt-1 inline-block rounded-full bg-[#EAF7E6] px-2.5 py-0.5 text-[12px] font-semibold text-[#145219]">
                          Most Sightseeing Hours
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>

              <tr>
                <td className="py-4 pr-4 font-semibold text-[#41493E]">
                  <span className="inline-flex items-center gap-2">
                    <Train className="h-4 w-4 text-[#2F6B2F]" /> Transport ({city})
                  </span>
                </td>
                {evaluated.map((e) => (
                  <td key={e.dest.destination_id} className="px-4 py-4 font-medium text-[#1F2A1F]">
                    {e.transport.mode} • ৳{e.transport.fare_per_person}/person ({e.transport.travel_hours}h each way)
                  </td>
                ))}
              </tr>

              <tr>
                <td className="py-4 pr-4 font-semibold text-[#41493E]">
                  <span className="inline-flex items-center gap-2">
                    <Home className="h-4 w-4 text-[#2F6B2F]" /> Stay ({rooms} room{rooms > 1 ? 's' : ''})
                  </span>
                </td>
                {evaluated.map((e) => (
                  <td key={e.dest.destination_id} className="px-4 py-4 font-medium text-[#1F2A1F]">
                    <p>৳{Number(e.dest.hotel_cost_per_room_night).toLocaleString()} / room-night</p>
                    <p className="text-[12px] text-[#557945]">
                      Total stay ({e.budgetRes.cost_breakdown.nights}n × {rooms}r): ৳{e.budgetRes.cost_breakdown.hotel_stay.toLocaleString()}
                    </p>
                  </td>
                ))}
              </tr>

              <tr>
                <td className="py-4 pr-4 font-semibold text-[#41493E]">
                  <span className="inline-flex items-center gap-2">
                    <Utensils className="h-4 w-4 text-[#2F6B2F]" /> Food &amp; Dining
                  </span>
                </td>
                {evaluated.map((e) => (
                  <td key={e.dest.destination_id} className="px-4 py-4 font-medium text-[#1F2A1F]">
                    <p>৳{Number(e.dest.food_cost_per_person_day).toLocaleString()} / person / day</p>
                    <p className="text-[12px] text-[#557945]">
                      Total group food: ৳{e.budgetRes.cost_breakdown.food_total.toLocaleString()}
                    </p>
                  </td>
                ))}
              </tr>

              <tr>
                <td className="py-4 pr-4 font-semibold text-[#41493E]">
                  <span className="inline-flex items-center gap-2">
                    <CloudSun className="h-4 w-4 text-[#2F6B2F]" /> Weather &amp; Crowd ({MONTH_NAMES[month]})
                  </span>
                </td>
                {evaluated.map((e) => (
                  <td key={e.dest.destination_id} className="px-4 py-4 font-medium text-[#1F2A1F]">
                    <p>{e.weatherRating}/5 Climate ({e.weatherScore}%)</p>
                    <p className="text-[12px] text-[#557945]">
                      {e.crowdEval.effective_crowd} Crowd • Solitude {e.crowdEval.crowd_score}%
                    </p>
                  </td>
                ))}
              </tr>

              <tr>
                <td className="py-4 pr-4 font-semibold text-[#41493E]">
                  <span className="inline-flex items-center gap-2">
                    <Compass className="h-4 w-4 text-[#2F6B2F]" /> Verified Sights ({evaluated.length > 0 ? 'Places' : ''})
                  </span>
                </td>
                {evaluated.map((e) => (
                  <td key={e.dest.destination_id} className="px-4 py-4 align-top text-[13px] text-[#41493E]">
                    <p className="font-bold text-[#1F2A1F]">
                      {e.dest.attractions?.length || 0} Attractions
                    </p>
                    <p className="mt-1 line-clamp-3 leading-relaxed">
                      {(e.dest.attractions || []).slice(0, 4).map((a: any) => a.name).join(', ') || e.dest.description}
                    </p>
                  </td>
                ))}
              </tr>

              <tr>
                <td className="py-4 pr-4 font-semibold text-[#41493E]">
                  <span className="inline-flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#2F6B2F]" /> Budget Status
                  </span>
                </td>
                {evaluated.map((e) => (
                  <td key={e.dest.destination_id} className="px-4 py-4">
                    <FeasibilityBadge status={e.budgetRes.feasibility_status} />
                  </td>
                ))}
              </tr>

              <tr>
                <td className="pt-6 pr-4 font-semibold text-[#41493E]">Build Chosen Trip Plan</td>
                {evaluated.map((e) => {
                  const isTop = e.overallScore === highestScore;
                  return (
                    <td key={e.dest.destination_id} className="px-3 pt-6">
                      <Link
                        href={`/itinerary?destId=${e.dest.destination_id}&days=${days}&usable=${e.timeRes.usable_hours}&totalCost=${e.budgetRes.cost_breakdown.total_cost}&status=${encodeURIComponent(e.budgetRes.feasibility_status)}&score=${e.overallScore}&budget=${budget}&travelers=${travelers}&rooms=${rooms}&month=${month}&city=${encodeURIComponent(city)}`}
                        className={`flex h-12 w-full items-center justify-between rounded-full pl-5 pr-2 text-[14px] font-bold transition ${
                          isTop
                            ? 'bg-[#145219] text-white shadow-sm hover:bg-[#2F6B2F]'
                            : 'bg-[#2F6B2F] text-white hover:bg-[#145219]'
                        }`}
                      >
                        <span className="truncate">Choose {e.dest.name}</span>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FFCB3D] text-[#1F2A1F]">
                          <ArrowRight className="h-4 w-4" />
                        </span>
                      </Link>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* Multi-Dimensional Suitability & Score Aspect Ratio Breakdown */}
      {evaluated.length >= 2 && (
        <div className="rounded-[28px] bg-white p-6 shadow-soft sm:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[24px] font-bold text-[#1F2A1F]">
                Multi-dimensional Suitability &amp; Score Ratios
              </h2>
              <p className="mt-1 text-[15px] text-[#557945]">
                Visual radar and weighted factor ratios comparing Affordability, Explore Time Ratio, Climate, Solitude, and Experience.
              </p>
            </div>
            <span className="rounded-full bg-[#EAF7E6] px-3.5 py-1 text-[13px] font-semibold uppercase tracking-[0.06em] text-[#145219]">
              Weighted Scoring Model
            </span>
          </div>

          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="h-80 w-full lg:col-span-6">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#D5E6CF" />
                  <PolarAngleAxis
                    dataKey="metric"
                    tick={{ fill: '#1F2A1F', fontSize: 13, fontWeight: 600 }}
                  />
                  <PolarRadiusAxis domain={[0, 100]} tick={{ fill: '#557945', fontSize: 13 }} />
                  {evaluated.map((e, idx) => (
                    <Radar
                      key={e.dest.destination_id}
                      name={e.dest.name}
                      dataKey={e.dest.name}
                      stroke={RADAR_COLORS[idx % RADAR_COLORS.length]}
                      fill={RADAR_COLORS[idx % RADAR_COLORS.length]}
                      fillOpacity={0.2}
                      strokeWidth={2.5}
                    />
                  ))}
                  <Legend wrapperStyle={{ fontSize: 13 }} />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-4 lg:col-span-6">
              {[
                { label: 'Budget Fit (Weight 20%)', getVal: (e: any) => e.budgetRes.budget_score },
                { label: 'Explore Time Efficiency (Ratio %)', getVal: (e: any) => e.exploreRatioPct },
                { label: 'Seasonal Climate Comfort (Weight 15%)', getVal: (e: any) => e.weatherScore },
                { label: 'Crowd Solitude Index (Weight 10%)', getVal: (e: any) => e.crowdEval.crowd_score },
                { label: 'Attractions & Experience Richness', getVal: (e: any) => e.attractionRichness },
              ].map((dim) => (
                <div key={dim.label} className="rounded-2xl bg-[#F6FAF3] p-4">
                  <p className="mb-2.5 text-[13px] font-bold uppercase tracking-[0.05em] text-[#557945]">
                    {dim.label}
                  </p>
                  <div className="space-y-2">
                    {evaluated.map((e, idx) => {
                      const val = Math.round(dim.getVal(e));
                      const color = RADAR_COLORS[idx % RADAR_COLORS.length];
                      return (
                        <div key={e.dest.destination_id} className="flex items-center gap-3 text-[13px]">
                          <span className="w-36 truncate font-bold text-[#1F2A1F]">
                            {e.dest.name}
                          </span>
                          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#E5F0E0]">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{ width: `${val}%`, backgroundColor: color }}
                            />
                          </div>
                          <span className="w-10 text-right font-extrabold text-[#1F2A1F]">
                            {val}%
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Bottom Export & Share Strip */}
      {evaluated.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] bg-white px-6 py-4 shadow-soft">
          <button
            type="button"
            onClick={handleShareLink}
            className="inline-flex h-11 items-center gap-2 rounded-full border border-[#D5E6CF] bg-[#F6FAF3] px-5 text-[14px] font-semibold text-[#1F2A1F] hover:bg-[#EAF7E6]"
          >
            {copiedLink ? (
              <Check className="h-4 w-4 text-[#2F6B2F]" />
            ) : (
              <Share2 className="h-4 w-4 text-[#2F6B2F]" />
            )}
            <span>{copiedLink ? 'Comparison link copied' : 'Share comparison'}</span>
          </button>

          <span className="text-[14px] text-[#557945]">
            All tariff estimates, ratios, and scores calculated from verified regional rates in BDT.
          </span>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-[#145219] px-5 text-[14px] font-semibold text-white hover:bg-[#2F6B2F]"
          >
            <Download className="h-4 w-4 text-[#FFCB3D]" />
            <span>Export Comparison CSV</span>
          </button>
        </div>
      )}
    </div>
  );
}

export default function ComparePage() {
  return (
    <Suspense
      fallback={
        <VromonCompassLoader size="page" label="Preparing comparison matrix..." />
      }
    >
      <CompareInner />
    </Suspense>
  );
}
