'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  Check,
  Clock,
  CloudSun,
  Download,
  GitCompare,
  Home,
  MapPin,
  Plus,
  Share2,
  Sparkles,
  Train,
  Users,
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
  calculateWeatherScore,
  selectOptimalTransport,
} from '@vromon/shared';
import { apiFetch } from '@/lib/api';
import { FeasibilityBadge } from '@/components/FeasibilityBadge';
import { ScoreRing } from '@/components/ScoreRing';

const RADAR_COLORS = ['#2F6B2F', '#FFCB3D', '#3B82F6'];

function CompareInner() {
  const searchParams = useSearchParams();
  const [allDestinations, setAllDestinations] = useState<any[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);

  const [budget, setBudget] = useState(Number(searchParams.get('budget') || 15000));
  const [days, setDays] = useState(Number(searchParams.get('days') || 3));
  const [travelers, setTravelers] = useState(Number(searchParams.get('travelers') || 2));
  const month = Number(searchParams.get('month') || 12);
  const city = searchParams.get('city') || 'Dhaka';
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    setLoading(true);
    apiFetch<any[]>('/destinations')
      .then((list) => {
        setAllDestinations(list);
        const paramIds = (searchParams.get('ids') || '')
          .split(',')
          .map((n) => parseInt(n, 10))
          .filter((n) => !Number.isNaN(n));

        if (paramIds.length > 0) {
          setSelectedIds(paramIds.slice(0, 3));
        } else if (list.length >= 3) {
          const defaults = list
            .filter((d) => ['Sajek Valley', 'Sreemangal', "Cox's Bazar"].includes(d.name))
            .map((d) => d.destination_id);
          setSelectedIds(
            defaults.length >= 2
              ? defaults.slice(0, 3)
              : list.slice(0, 3).map((d) => d.destination_id),
          );
        }
      })
      .finally(() => setLoading(false));
  }, [searchParams]);

  const evaluated = useMemo(() => {
    return selectedIds
      .map((id) => allDestinations.find((d) => d.destination_id === id))
      .filter(Boolean)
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

        const overallScore = Math.round(
          budgetRes.budget_score * 0.4 +
            timeRes.time_score * 0.25 +
            weatherScore * 0.2 +
            crowdEval.crowd_score * 0.15,
        );

        return {
          dest,
          transport,
          budgetRes,
          timeRes,
          weatherRating,
          weatherScore,
          crowdEval,
          overallScore,
        };
      });
  }, [selectedIds, allDestinations, city, budget, travelers, days, month]);

  const lowestCost = evaluated.length
    ? Math.min(...evaluated.map((e) => e.budgetRes.cost_breakdown.total_cost))
    : 0;
  const shortestTransit = evaluated.length
    ? Math.min(...evaluated.map((e) => Number(e.transport.travel_hours)))
    : 0;
  const highestScore = evaluated.length
    ? Math.max(...evaluated.map((e) => e.overallScore))
    : 0;
  const fitsWithinCount = evaluated.filter(
    (e) => e.budgetRes.cost_breakdown.total_cost <= budget,
  ).length;

  const radarData = useMemo(() => {
    const metrics = [
      { key: 'Affordability', get: (e: any) => e.budgetRes.budget_score },
      { key: 'Time Fit', get: (e: any) => e.timeRes.time_score },
      { key: 'Climate', get: (e: any) => e.weatherScore },
      { key: 'Solitude', get: (e: any) => e.crowdEval.crowd_score },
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
    if (!id || selectedIds.includes(id) || selectedIds.length >= 3) return;
    setSelectedIds([...selectedIds, id]);
  };

  const handleShareLink = async () => {
    if (typeof window === 'undefined') return;
    const url = `${window.location.origin}/compare?ids=${selectedIds.join(',')}&budget=${budget}&travelers=${travelers}&days=${days}&month=${month}&city=${encodeURIComponent(city)}`;
    await navigator.clipboard.writeText(url).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleExportCsv = () => {
    if (evaluated.length === 0) return;
    const rows = [
      ['Metric', ...evaluated.map((e) => e.dest.name)],
      ['Division', ...evaluated.map((e) => e.dest.division)],
      ['District', ...evaluated.map((e) => e.dest.district)],
      ['Suitability Score', ...evaluated.map((e) => `${e.overallScore}/100`)],
      ['Total Cost (BDT)', ...evaluated.map((e) => e.budgetRes.cost_breakdown.total_cost)],
      ['Feasibility', ...evaluated.map((e) => e.budgetRes.feasibility_status)],
      ['Transit', ...evaluated.map((e) => `${e.transport.mode} (${e.transport.travel_hours}h)`)],
      ['Usable Explore Hours', ...evaluated.map((e) => e.timeRes.usable_hours)],
      ['Room Rate / Night', ...evaluated.map((e) => e.dest.hotel_cost_per_room_night)],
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

  if (loading) {
    return (
      <VromonCompassLoader size="page" label="Comparing destinations..." />
    );
  }

  return (
    <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 sm:px-6 lg:px-10">
      {/* Stitch #19 Dynamic Budget Filter Top Card */}
      <div className="rounded-[28px] bg-white p-6 shadow-soft sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-[0.06em] text-[#2F6B2F]">
              <GitCompare className="h-4 w-4" />
              Dynamic Budget Filter
            </span>
            <p className="mt-1 text-[15px] text-[#557945]">
              Totals, suitability indices, and tier classifications update live across metrics.
            </p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full bg-[#EAF7E6] px-4 py-1.5 text-[14px] font-semibold text-[#145219]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#2F6B2F]" />
            {fitsWithinCount} of {evaluated.length} within budget threshold
          </span>
        </div>

        <div className="mt-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <span className="text-[16px] font-medium text-[#41493E]">
              Estimated Ceiling Budget:
            </span>
            <span className="text-[36px] font-extrabold leading-none text-[#1F2A1F] md:text-[42px]">
              ৳{budget.toLocaleString()}
            </span>
            <span className="text-[15px] text-[#557945]">
              / group ({days}d • {travelers}p from {city})
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              aria-label="Trip days"
              className="h-11 rounded-full border border-[#D5E6CF] bg-[#F6FAF3] px-4 text-[14px] font-semibold text-[#1F2A1F] focus:border-[#2F6B2F] focus:outline-none"
            >
              {[1, 2, 3, 4, 5, 7].map((d) => (
                <option key={d} value={d}>
                  {d} Day{d > 1 ? 's' : ''}
                </option>
              ))}
            </select>

            <select
              value={travelers}
              onChange={(e) => setTravelers(Number(e.target.value))}
              aria-label="Travelers count"
              className="h-11 rounded-full border border-[#D5E6CF] bg-[#F6FAF3] px-4 text-[14px] font-semibold text-[#1F2A1F] focus:border-[#2F6B2F] focus:outline-none"
            >
              {[1, 2, 3, 4, 6, 8].map((t) => (
                <option key={t} value={t}>
                  {t} {t === 1 ? 'Person' : 'People'}
                </option>
              ))}
            </select>

            {selectedIds.length < 3 && (
              <div className="inline-flex h-11 items-center gap-1.5 rounded-full border border-[#D5E6CF] bg-white pl-3.5 pr-3 focus-within:border-[#2F6B2F]">
                <Plus className="h-4 w-4 shrink-0 text-[#2F6B2F]" />
                <select
                  value=""
                  onChange={(e) => handleAdd(e.target.value)}
                  aria-label="Add destination to compare"
                  className="h-full bg-transparent pr-2 text-[14px] font-semibold text-[#1F2A1F] focus:outline-none"
                >
                  <option value="">Add destination ({selectedIds.length}/3)</option>
                  {allDestinations
                    .filter((d) => !selectedIds.includes(d.destination_id))
                    .map((d) => (
                      <option key={d.destination_id} value={d.destination_id}>
                        {d.name} ({d.division})
                      </option>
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

      {/* Main Stitch #19 Comparison Matrix */}
      {evaluated.length > 0 && (
        <div className="overflow-x-auto rounded-[28px] bg-white p-6 shadow-soft sm:p-8">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E5F0E0]">
                <th className="w-56 pb-6 pr-6 align-bottom">
                  <span className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[#557945]">
                    Curated Metrics
                  </span>
                  <h1 className="mt-1 text-[28px] font-extrabold text-[#1F2A1F]">Attributes</h1>
                  <p className="mt-1 text-[14px] font-normal text-[#557945]">
                    Verified tariffs and regional feasibility scores side by side.
                  </p>
                </th>
                {evaluated.map((e) => (
                  <th key={e.dest.destination_id} className="w-1/4 px-3 pb-6 align-top">
                    <div className="space-y-3 rounded-[24px] bg-[#EEF5EC] p-4">
                      <div className="relative h-32 overflow-hidden rounded-2xl bg-[#E5F0E0]">
                        <img
                          src={e.dest.image_url || '/images/destinations/sajek-valley.jpg'}
                          alt={e.dest.name}
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-3 py-0.5 text-[13px] font-semibold text-[#1F2A1F]">
                          {e.dest.division}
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
                          <p className="truncate text-[20px] font-bold text-[#1F2A1F]">
                            {e.dest.name}
                          </p>
                          <p className="flex items-center gap-1 truncate text-[14px] font-medium text-[#557945]">
                            <MapPin className="h-3.5 w-3.5 text-[#2F6B2F]" />
                            {e.dest.district}
                          </p>
                        </div>
                        <ScoreRing score={e.overallScore} size={52} />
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
                    <Wallet className="h-4 w-4 text-[#2F6B2F]" /> Total Cost
                  </span>
                </td>
                {evaluated.map((e) => {
                  const isBest = e.budgetRes.cost_breakdown.total_cost === lowestCost;
                  return (
                    <td key={e.dest.destination_id} className="px-3 py-4">
                      <div
                        className={`rounded-2xl p-3 ${
                          isBest ? 'bg-[#FFF5D6]' : ''
                        }`}
                      >
                        <p className="text-[18px] font-extrabold text-[#1F2A1F]">
                          ৳{e.budgetRes.cost_breakdown.total_cost.toLocaleString()}
                        </p>
                        {isBest && (
                          <span className="mt-1 inline-block rounded-full bg-[#FFCB3D] px-2.5 py-0.5 text-[13px] font-bold text-[#1F2A1F]">
                            Best Economy
                          </span>
                        )}
                      </div>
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
                  <td key={e.dest.destination_id} className="px-6 py-4 font-medium text-[#1F2A1F]">
                    {e.transport.mode} • ৳{e.transport.fare_per_person}/person
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-4 pr-4 font-semibold text-[#41493E]">
                  <span className="inline-flex items-center gap-2">
                    <Home className="h-4 w-4 text-[#2F6B2F]" /> Stay Rate / Night
                  </span>
                </td>
                {evaluated.map((e) => (
                  <td key={e.dest.destination_id} className="px-6 py-4 font-medium text-[#1F2A1F]">
                    ৳{Number(e.dest.hotel_cost_per_room_night).toLocaleString()} / room
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-4 pr-4 font-semibold text-[#41493E]">
                  <span className="inline-flex items-center gap-2">
                    <Utensils className="h-4 w-4 text-[#2F6B2F]" /> Food / Person / Day
                  </span>
                </td>
                {evaluated.map((e) => (
                  <td key={e.dest.destination_id} className="px-6 py-4 font-medium text-[#1F2A1F]">
                    ৳{Number(e.dest.food_cost_per_person_day).toLocaleString()}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-4 pr-4 font-semibold text-[#41493E]">
                  <span className="inline-flex items-center gap-2">
                    <Clock className="h-4 w-4 text-[#2F6B2F]" /> Travel &amp; Usable Time
                  </span>
                </td>
                {evaluated.map((e) => {
                  const isFastest = Number(e.transport.travel_hours) === shortestTransit;
                  return (
                    <td key={e.dest.destination_id} className="px-6 py-4">
                      <p className="font-semibold text-[#1F2A1F]">
                        {e.transport.travel_hours}h transit • {e.timeRes.usable_hours}h explore
                      </p>
                      {isFastest && (
                        <span className="mt-1 inline-block rounded-full bg-[#EAF7E6] px-2.5 py-0.5 text-[13px] font-semibold text-[#145219]">
                          Fastest from {city}
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="py-4 pr-4 font-semibold text-[#41493E]">
                  <span className="inline-flex items-center gap-2">
                    <CloudSun className="h-4 w-4 text-[#2F6B2F]" /> Weather Rating
                  </span>
                </td>
                {evaluated.map((e) => (
                  <td key={e.dest.destination_id} className="px-6 py-4 font-medium text-[#1F2A1F]">
                    {e.weatherRating} / 5 ({e.weatherScore}%)
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-4 pr-4 font-semibold text-[#41493E]">
                  <span className="inline-flex items-center gap-2">
                    <Users className="h-4 w-4 text-[#2F6B2F]" /> Crowd Density
                  </span>
                </td>
                {evaluated.map((e) => (
                  <td key={e.dest.destination_id} className="px-6 py-4 font-medium text-[#1F2A1F]">
                    {e.crowdEval.effective_crowd}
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
                  <td key={e.dest.destination_id} className="px-6 py-4">
                    <FeasibilityBadge status={e.budgetRes.feasibility_status} />
                  </td>
                ))}
              </tr>
              <tr>
                <td className="pt-6 pr-4 font-semibold text-[#41493E]">Finalize Route Selection</td>
                {evaluated.map((e) => {
                  const isTop = e.overallScore === highestScore;
                  return (
                    <td key={e.dest.destination_id} className="px-3 pt-6">
                      <Link
                        href={`/itinerary?destId=${e.dest.destination_id}&days=${days}&usable=${e.timeRes.usable_hours}&totalCost=${e.budgetRes.cost_breakdown.total_cost}&status=${encodeURIComponent(e.budgetRes.feasibility_status)}&score=${e.overallScore}&budget=${budget}&travelers=${travelers}&month=${month}&city=${encodeURIComponent(city)}`}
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

      {/* Multi-Dimensional Suitability Overlay (Stitch #19 12-Col Split) */}
      {evaluated.length >= 2 && (
        <div className="rounded-[28px] bg-white p-6 shadow-soft sm:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[24px] font-bold text-[#1F2A1F]">
                Multi-dimensional Suitability Overlay
              </h2>
              <p className="mt-1 text-[15px] text-[#557945]">
                Normalized comparison across Affordability, Time Fit, Climate, and Crowd Solitude.
              </p>
            </div>
            <span className="rounded-full bg-[#EAF7E6] px-3.5 py-1 text-[13px] font-semibold uppercase tracking-[0.06em] text-[#145219]">
              Multivariate Model
            </span>
          </div>

          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="h-80 w-full lg:col-span-7">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#D5E6CF" />
                  <PolarAngleAxis
                    dataKey="metric"
                    tick={{ fill: '#1F2A1F', fontSize: 14, fontWeight: 600 }}
                  />
                  <PolarRadiusAxis domain={[0, 100]} tick={{ fill: '#557945', fontSize: 14 }} />
                  {evaluated.map((e, idx) => (
                    <Radar
                      key={e.dest.destination_id}
                      name={e.dest.name}
                      dataKey={e.dest.name}
                      stroke={RADAR_COLORS[idx % RADAR_COLORS.length]}
                      fill={RADAR_COLORS[idx % RADAR_COLORS.length]}
                      fillOpacity={0.22}
                      strokeWidth={2.5}
                    />
                  ))}
                  <Legend wrapperStyle={{ fontSize: 14 }} />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-3.5 lg:col-span-5">
              {evaluated.map((e, idx) => (
                <div key={e.dest.destination_id} className="rounded-2xl bg-[#EEF5EC] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: RADAR_COLORS[idx % RADAR_COLORS.length] }}
                      />
                      <span className="text-[16px] font-bold text-[#1F2A1F]">{e.dest.name}</span>
                    </div>
                    <span className="text-[15px] font-bold text-[#2F6B2F]">
                      Score: {e.overallScore}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-[#41493E]">
                    Budget Fit {e.budgetRes.budget_score}% • Climate {e.weatherScore}% • Solitude{' '}
                    {e.crowdEval.crowd_score}% via {e.transport.mode} ({e.transport.travel_hours}h).
                  </p>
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
            All tariff estimates calculated from verified regional routes in BDT.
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
