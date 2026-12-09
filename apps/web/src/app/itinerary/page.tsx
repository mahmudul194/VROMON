'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  BedDouble,
  Bookmark,
  Check,
  Clock,
  CloudSun,
  Compass,
  Download,
  Info,
  LogOut,
  MapPin,
  Share2,
  Sparkles,
  Train,
  Utensils,
  Wallet,
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { DestinationMap } from '@/components/DestinationMap';
import { FeasibilityBadge } from '@/components/FeasibilityBadge';
import { ScoreRing } from '@/components/ScoreRing';
import { VromonCompassLoader } from '@/components/VromonCompassLoader';

const MONTH_NAMES = [
  '',
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function getCategoryMeta(category?: string) {
  switch (category) {
    case 'Transit':
      return {
        label: 'Transit',
        badge: 'bg-[#FFF5D6] text-[#7A5A00]',
        iconBg: 'bg-[#FFF5D6] text-[#7A5A00]',
        Icon: Train,
      };
    case 'Stay':
      return {
        label: 'Stay & Check-in',
        badge: 'bg-[#EAF7E6] text-[#145219]',
        iconBg: 'bg-[#EAF7E6] text-[#2F6B2F]',
        Icon: BedDouble,
      };
    case 'Dining':
      return {
        label: 'Food & Dining',
        badge: 'bg-[#FFF0D9] text-[#8A4B00]',
        iconBg: 'bg-[#FFF0D9] text-[#8A4B00]',
        Icon: Utensils,
      };
    case 'Departure':
      return {
        label: 'Return Transit',
        badge: 'bg-[#E5F0E0] text-[#1F2A1F]',
        iconBg: 'bg-[#263126] text-[#FFCB3D]',
        Icon: LogOut,
      };
    default:
      return {
        label: 'Sightseeing',
        badge: 'bg-[#EAF7E6] text-[#145219]',
        iconBg: 'bg-[#EAF7E6] text-[#2F6B2F]',
        Icon: Compass,
      };
  }
}

function ItineraryInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const destId = Number(searchParams.get('destId') || 1);
  const days = Number(searchParams.get('days') || 2);
  const usableHours = Number(searchParams.get('usable') || 14);
  const totalCostParam = Number(searchParams.get('totalCost') || 0);
  const statusParam = searchParams.get('status') || '';
  const score = Number(searchParams.get('score') || 88);
  const budget = Number(searchParams.get('budget') || 10000);
  const travelers = Number(searchParams.get('travelers') || 2);
  const rooms = Number(searchParams.get('rooms') || 0);
  const month = Number(searchParams.get('month') || 12);
  const city = searchParams.get('city') || 'Dhaka';

  const [itinerary, setItinerary] = useState<any>(null);
  const [destInfo, setDestInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [shareUrl, setShareUrl] = useState('');
  const [sharing, setSharing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      apiFetch('/itineraries/generate', {
        method: 'POST',
        body: JSON.stringify({
          destination_id: destId,
          days,
          usable_hours: usableHours,
          starting_city: city,
          travelers,
          ...(rooms > 0 ? { rooms } : {}),
          budget,
          travel_month: month,
        }),
      }),
      apiFetch(`/destinations/${destId}`).catch(() => null),
    ])
      .then(([itData, dData]) => {
        setItinerary(itData);
        setDestInfo(dData);
      })
      .catch(() => setItinerary(null))
      .finally(() => setLoading(false));
  }, [destId, days, usableHours, city, travelers, rooms, budget, month]);

  const logistics = itinerary?.logistics;
  const breakdown = logistics?.cost_breakdown;
  const effectiveTotalCost = breakdown?.total_cost || totalCostParam || 8250;
  const effectiveStatus = (statusParam || logistics?.feasibility_status || 'Fits') as any;
  const monthLabel = MONTH_NAMES[month] || `Month ${month}`;

  const handleDownloadPdf = () => {
    if (!itinerary) return;
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text(`VROMON Day-by-Day Travel Plan: ${itinerary.destination_name}`, 14, 20);
    doc.setFontSize(11);
    doc.text(
      `${days} Day(s) | ${travelers} Traveler(s) | From ${city} | ${monthLabel} | Est. Total: BDT ${effectiveTotalCost.toLocaleString()} (${effectiveStatus})`,
      14,
      29,
    );

    let y = 40;
    if (logistics) {
      doc.setFontSize(10);
      doc.text(
        `Route: ${logistics.starting_city} <-> ${itinerary.destination_name} via ${logistics.transport_mode} (~${logistics.transit_hours}h one-way, BDT ${logistics.one_way_fare}/person)`,
        14,
        y,
      );
      y += 6;
      if (logistics.main_terminal_name) {
        const tLines = doc.splitTextToSize(`Terminal: ${logistics.main_terminal_name}`, 180);
        doc.text(tLines, 14, y);
        y += tLines.length * 5;
      }
      if (logistics.local_transport_note) {
        const lLines = doc.splitTextToSize(`Local Commute: ${logistics.local_transport_note}`, 180);
        doc.text(lLines, 14, y);
        y += lLines.length * 5;
      }
      if (breakdown) {
        doc.text(
          `Stay: ${breakdown.rooms_needed} room(s) x ${breakdown.nights} night(s) (BDT ${breakdown.hotel_stay}) | Meals: BDT ${breakdown.food_total} | Local fees: BDT ${breakdown.local_fees}`,
          14,
          y,
        );
        y += 8;
      }
      if (Array.isArray(logistics.food_spots) && logistics.food_spots.length > 0) {
        const fText = `Food Hubs: ${logistics.food_spots.map((f: any) => `${f.spot_name} (${f.famous_dishes}, ~BDT ${f.avg_cost_bdt})`).join(' | ')}`;
        const fLines = doc.splitTextToSize(fText, 180);
        doc.text(fLines, 14, y);
        y += fLines.length * 5 + 3;
      }
    }

    for (const day of itinerary.days || []) {
      if (y > 255) {
        doc.addPage();
        y = 20;
      }
      doc.setFontSize(13);
      doc.text(`Day ${day.day_number}: ${day.title}`, 14, y);
      y += 8;

      doc.setFontSize(10);
      for (const slot of day.slots || []) {
        if (y > 265) {
          doc.addPage();
          y = 20;
        }
        const timeStr = slot.time_window ? `${slot.time_of_day} (${slot.time_window})` : slot.time_of_day;
        doc.text(`[${timeStr}] ${slot.activity_name} - ${slot.hours}h`, 16, y);
        y += 5;
        if (slot.description) {
          const lines = doc.splitTextToSize(slot.description, 174);
          doc.text(lines, 18, y);
          y += lines.length * 5;
        }
        if (slot.practical_tip) {
          const tipLines = doc.splitTextToSize(`Tip: ${slot.practical_tip}`, 174);
          doc.text(tipLines, 18, y);
          y += tipLines.length * 5;
        }
        y += 3;
      }
      y += 4;
    }

    doc.save(`VROMON_${itinerary.destination_name}_${days}days.pdf`);
  };

  const handleShare = async () => {
    if (!itinerary) return;
    setSharing(true);
    try {
      const res = await apiFetch('/shared-plans', {
        method: 'POST',
        body: JSON.stringify({
          destination_id: destId,
          starting_city: city,
          budget,
          travelers,
          days,
          travel_month: month,
          has_holiday: false,
          total_cost: effectiveTotalCost,
          feasibility_status: effectiveStatus === 'Discard' ? 'Over budget' : effectiveStatus,
          final_score: score,
          reason_text: `Step-by-step ${days}-day playbook for ${itinerary.destination_name} departing from ${city} (${usableHours} usable explore hours).`,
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

  const handleSaveTrip = async () => {
    if (!user) {
      const returnPath =
        typeof window !== 'undefined'
          ? `${window.location.pathname}${window.location.search}`
          : '/itinerary';
      router.push(`/login?next=${encodeURIComponent(returnPath)}`);
      return;
    }
    if (!itinerary) return;
    try {
      await apiFetch('/trips', {
        method: 'POST',
        body: JSON.stringify({
          destination_id: destId,
          title: `${days}-Day Trip to ${itinerary.destination_name}`,
          query_params: {
            budget,
            travelers,
            days,
            travel_month: month,
            starting_city: city,
          },
          recommendation_snapshot: {
            destination_id: destId,
            name: itinerary.destination_name,
            division: destInfo?.division || '',
            district: destInfo?.district || '',
            image_url: destInfo?.image_url || '',
            cost_breakdown: breakdown || { total_cost: effectiveTotalCost },
            feasibility_status: effectiveStatus,
            scores: { final_score: score },
            usable_hours: usableHours,
            itinerary,
          },
        }),
      });
      setSaved(true);
    } catch {
      // Ignore duplicate save clicks
    }
  };

  if (loading) {
    return (
      <div className="relative mx-auto flex min-h-[calc(100vh-180px)] w-full select-none flex-col items-center justify-center overflow-hidden px-4 py-12 text-center">
        <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#B0F3A8]/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -right-32 h-[28rem] w-[28rem] rounded-full bg-[#FFCB3D]/20 blur-3xl" />

        <div className="relative z-10 flex max-w-xl flex-col items-center">
          <div className="relative mb-9 flex h-48 w-48 items-center justify-center">
            <div
              className="absolute inset-0 animate-[spin_8s_linear_infinite] rounded-full p-[2.5px]"
              style={{
                background:
                  'conic-gradient(from 0deg, #2F6B2F 0%, #B0F3A8 35%, #FFCB3D 65%, #2F6B2F 100%)',
              }}
            >
              <div className="h-full w-full rounded-full bg-[#E5F2E0]" />
            </div>
            <div className="absolute inset-3 animate-ping rounded-full bg-[#B0F3A8]/35 opacity-35" />

            <div className="relative z-10 flex h-36 w-36 items-center justify-center rounded-full bg-white shadow-xl">
              <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-[#145219]/10 via-transparent to-[#FFCB3D]/25" />
              <div className="vromon-needle-sweep relative z-20 text-[#145219]" style={{ transformOrigin: 'center' }}>
                <svg
                  className="h-20 w-20 drop-shadow-sm"
                  fill="none"
                  viewBox="0 0 88 88"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M44 8C44 8 20 28 20 52C20 65.2548 30.7452 76 44 76C57.2548 76 68 65.2548 68 52C68 28 44 8 44 8Z"
                    fill="#2F6B2F"
                    fillOpacity="0.12"
                  />
                  <path d="M44 14L52 44L44 74L36 44L44 14Z" fill="#145219" />
                  <path d="M44 14L52 44H44V14Z" fill="#FFCB3D" />
                  <circle cx="44" cy="44" fill="#FFFFFF" r="5" />
                  <circle cx="44" cy="44" fill="#FFCB3D" r="2.5" />
                  <circle
                    cx="44"
                    cy="44"
                    r="32"
                    stroke="#2F6B2F"
                    strokeDasharray="4 6"
                    strokeOpacity="0.4"
                    strokeWidth="1.5"
                  />
                </svg>
              </div>
              <div className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-[#FFCB3D] text-[#1F2A1F] shadow-md">
                <Sparkles className="h-4 w-4" />
              </div>
            </div>
          </div>

          <span className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[#1F511A]">
            Curating Your Expedition
          </span>
          <h2 className="mt-2 text-[28px] font-bold leading-[34px] tracking-tight text-[#1F2A1F] sm:text-[40px] sm:leading-[48px]">
            Building Your Step-by-Step Plan
          </h2>

          <div className="my-6 inline-flex items-center gap-3 rounded-full bg-white/85 px-6 py-3 shadow-sm backdrop-blur-md">
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FFCB3D] opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#FFCB3D]" />
            </span>
            <p className="text-[15px] font-medium text-[#41493E]">
              Mapping departure from {city}, hotel check-in, meals, and sightseeing across {days} day{days > 1 ? 's' : ''}...
            </p>
          </div>

          <div className="mb-8 flex w-full max-w-md items-center justify-between rounded-full bg-[#DFECDB]/80 p-1.5 shadow-inner">
            <div className="flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-[13px] font-semibold uppercase tracking-[0.06em] text-[#145219] shadow-sm">
              <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
              <span>Preferences</span>
            </div>
            <div className="h-0.5 w-3 rounded-full bg-[#C1C9BB]" />
            <div className="flex items-center gap-1.5 rounded-full bg-[#145219] px-3.5 py-1.5 text-[13px] font-semibold uppercase tracking-[0.06em] text-white shadow-sm">
              <VromonCompassLoader size="inline" tone="amber" />
              <span>Route Logic</span>
            </div>
            <div className="h-0.5 w-3 rounded-full bg-[#C1C9BB]" />
            <div className="flex items-center gap-1.5 px-3.5 py-1.5 text-[13px] font-semibold uppercase tracking-[0.06em] text-[#557945]">
              <span>Day Plan</span>
            </div>
          </div>

          <div className="h-1.5 w-64 overflow-hidden rounded-full bg-[#D9E6D5]">
            <div className="h-full w-2/3 animate-pulse rounded-full bg-gradient-to-r from-[#145219] to-[#FFCB3D]" />
          </div>
        </div>
      </div>
    );
  }

  if (!itinerary) {
    return (
      <div className="mx-auto max-w-xl space-y-4 p-16 text-center">
        <h2 className="text-xl font-extrabold text-[#1F2A1F]">Could not create trip plan</h2>
        <Link
          href="/plan"
          className="inline-flex rounded-full bg-[#2F6B2F] px-6 py-2.5 text-[14px] font-bold text-white"
        >
          Return to Planner
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1240px] space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Back + Action Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href={`/destinations/${destId}?budget=${budget}&travelers=${travelers}&days=${days}&month=${month}&city=${encodeURIComponent(city)}`}
          className="inline-flex w-fit items-center gap-2 rounded-full border border-[#D5E6CF] bg-white px-4 py-2 text-[14px] font-bold text-[#1F2A1F] shadow-sm hover:bg-[#eaf7e6]"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-[#2F6B2F]" />
          <span>Back to {itinerary.destination_name}</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleSaveTrip}
            className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-[14px] font-bold transition ${
              saved
                ? 'bg-[#eaf7e6] text-[#2F6B2F]'
                : 'border border-[#D5E6CF] bg-white text-[#1F2A1F] hover:bg-[#eaf7e6]'
            }`}
          >
            {saved ? <Check className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
            <span>{saved ? 'Saved to Trips' : 'Save Trip'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex h-10 items-center gap-2 rounded-full border border-[#D5E6CF] bg-white px-4 text-[14px] font-bold text-[#1F2A1F] hover:bg-[#eaf7e6]"
          >
            <Download className="h-3.5 w-3.5 text-[#2F6B2F]" />
            <span>Download PDF</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            disabled={sharing}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#2F6B2F] px-5 text-[14px] font-bold text-white shadow-sm hover:bg-[#145219] disabled:opacity-60"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#FFCB3D]" /> : <Share2 className="h-3.5 w-3.5 text-[#FFCB3D]" />}
            <span>{copied ? 'Link Copied' : sharing ? 'Creating link...' : 'Share 30-Day Link'}</span>
          </button>
        </div>
      </div>

      {/* Share Link Banner */}
      {shareUrl && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#5D9253]/40 bg-[#eaf7e6] px-5 py-3.5 text-[14px] text-[#1F2A1F]">
          <div>
            <span className="font-extrabold text-[#2F6B2F]">30-Day Shareable Plan URL:</span>{' '}
            <a href={shareUrl} className="font-semibold underline">
              {shareUrl}
            </a>
          </div>
          <span className="rounded-full bg-white px-3 py-1 font-bold text-[#2F6B2F]">
            Public Read-Only Active
          </span>
        </div>
      )}

      {/* Top KPI Bar */}
      <div className="grid grid-cols-1 gap-4 rounded-[26px] border border-[#D5E6CF]/70 bg-white p-6 shadow-sm lg:grid-cols-12">
        <div className="flex items-center gap-4 lg:col-span-5">
          <ScoreRing score={score} size={70} />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#eaf7e6] px-3 py-0.5 text-[13px] font-bold uppercase text-[#2F6B2F]">
                {days}-Day Plan
              </span>
              <FeasibilityBadge status={effectiveStatus} />
            </div>
            <h1 className="mt-1.5 text-[32px] font-extrabold tracking-tight text-[#1F2A1F] md:text-[38px]">
              {itinerary.destination_name}
            </h1>
            <p className="text-[14px] font-medium text-[#557945]">
              {travelers} traveler{travelers > 1 ? 's' : ''} departing from {city} • {monthLabel}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 lg:col-span-7">
          <div className="rounded-2xl border border-[#E5F0E0] bg-[#F6FAF3] p-4">
            <span className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[#557945]">
              Est. Total Cost
            </span>
            <p className="mt-1 text-xl font-black text-[#2F6B2F]">
              ৳{effectiveTotalCost.toLocaleString()}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E5F0E0] bg-[#F6FAF3] p-4">
            <span className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[#557945]">
              Usable Daylight
            </span>
            <p className="mt-1 text-xl font-black text-[#1F2A1F]">{usableHours} hrs</p>
          </div>
          <div className="rounded-2xl border border-[#E5F0E0] bg-[#F6FAF3] p-4">
            <span className="flex items-center gap-1 text-[13px] font-semibold uppercase tracking-[0.06em] text-[#557945]">
              <CloudSun className="h-3.5 w-3.5" /> Budget Cap
            </span>
            <p className="mt-1 text-xl font-black text-[#1F2A1F]">৳{budget.toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Main 12-Col Playbook */}
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
        {/* Left 7 Cols: Overview Banner + Detailed Timeline */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-[26px] border border-[#D5E6CF] bg-[#eaf7e6]/70 p-6">
            <div className="mb-2 flex items-center gap-2 text-[14px] font-extrabold uppercase tracking-wider text-[#2F6B2F]">
              <Sparkles className="h-4 w-4" />
              Complete Trip Playbook ({city} to {itinerary.destination_name})
            </div>
            <p className="text-[15px] leading-relaxed text-[#1F2A1F]">
              {itinerary.route_summary
                ? itinerary.route_summary
                : logistics
                  ? `Depart ${city} via ${logistics.transport_mode} (~${logistics.transit_hours}h one-way at ৳${logistics.one_way_fare}/person), stay ${breakdown?.nights ?? Math.max(0, days - 1)} night(s) in ${breakdown?.rooms_needed ?? Math.ceil(travelers / 2)} room(s), and explore across ${usableHours} daylight hours without rushing.`
                  : `Scheduled step-by-step across ${days} day${days > 1 ? 's' : ''} with transit, hotel check-in, meals, and sightseeing balanced inside your ৳${budget.toLocaleString()} ceiling.`}
            </p>
          </div>

          {/* Vertical Day Timeline */}
          <div className="relative space-y-6 pl-5 sm:pl-7 before:absolute before:bottom-6 before:left-[9px] before:top-4 before:w-[2px] before:bg-[#5D9253]/35">
            {(itinerary.days || []).map((day: any) => {
              const stopsCount = (day.slots || []).length;
              return (
                <div key={day.day_number} className="relative space-y-3.5">
                  <div className="relative flex items-center">
                    <span className="absolute -left-[17px] top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full border-2 border-[#2F6B2F] bg-white shadow-sm sm:-left-[25px]" />
                    <div className="flex w-full items-center justify-between gap-3 rounded-2xl bg-[#263126] px-4 py-3 text-white shadow-sm sm:px-5">
                      <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-2.5">
                        <span className="shrink-0 whitespace-nowrap text-[13px] font-extrabold uppercase tracking-[0.05em] text-[#FFCB3D]">
                          Day {day.day_number}
                        </span>
                        <h3 className="min-w-0 text-[15px] font-bold leading-snug text-white">
                          {day.title}
                        </h3>
                      </div>
                      <span className="shrink-0 whitespace-nowrap rounded-full bg-white/15 px-3 py-1 text-[12px] font-semibold text-[#D5E6CF]">
                        {stopsCount} {stopsCount === 1 ? 'Step' : 'Steps'}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-3.5">
                    {(day.slots || []).map((slot: any, idx: number) => {
                      const cat = getCategoryMeta(slot.category);
                      const CatIcon = cat.Icon;
                      return (
                        <div
                          key={idx}
                          className="rounded-[24px] border border-[#D5E6CF]/85 bg-white p-5 shadow-sm transition hover:border-[#5D9253]/60"
                        >
                          <div className="flex items-start gap-4">
                            <div
                              className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${cat.iconBg}`}
                            >
                              <CatIcon className="h-5 w-5" />
                            </div>

                            <div className="min-w-0 flex-1 space-y-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded-full bg-[#2F6B2F] px-3 py-0.5 text-[12px] font-bold uppercase tracking-[0.06em] text-white">
                                  {slot.time_of_day}
                                </span>
                                {slot.time_window && (
                                  <span className="rounded-full bg-[#F6FAF3] px-3 py-0.5 text-[13px] font-bold text-[#1F2A1F] border border-[#D5E6CF]">
                                    {slot.time_window}
                                  </span>
                                )}
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[12px] font-bold ${cat.badge}`}
                                >
                                  {cat.label}
                                </span>
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF5EC] px-2.5 py-0.5 text-[13px] font-semibold text-[#145219]">
                                  <Clock className="h-3.5 w-3.5" /> {slot.hours}h
                                </span>
                              </div>

                              <h3 className="text-[17px] font-bold text-[#1F2A1F]">
                                {slot.activity_name}
                              </h3>

                              {slot.description && (
                                <p className="text-[14px] leading-relaxed text-[#41493E]">
                                  {slot.description}
                                </p>
                              )}

                              {slot.practical_tip && (
                                <div className="flex items-start gap-2 rounded-2xl bg-[#F6FAF3] px-3.5 py-2.5 text-[13px] text-[#41493E] border border-[#E5F0E0]">
                                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2F6B2F]" />
                                  <span>
                                    <strong className="font-bold text-[#145219]">Travel Tip:</strong>{' '}
                                    {slot.practical_tip}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Map + Food Hubs + Stay Areas + Budget Allocation */}
        <aside className="lg:col-span-5">
          <div className="space-y-5">
            <div className="space-y-4 rounded-[26px] border border-[#D5E6CF]/70 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#1F2A1F]">
                  <MapPin className="h-4 w-4 text-[#2F6B2F]" />
                  Destination Route Map
                </h2>
                {destInfo?.division && (
                  <span className="rounded-full bg-[#eaf7e6] px-3 py-0.5 text-[14px] font-bold text-[#2F6B2F]">
                    {destInfo.division}
                  </span>
                )}
              </div>

              {destInfo ? (
                <DestinationMap
                  latitude={destInfo.latitude}
                  longitude={destInfo.longitude}
                  name={destInfo.name}
                  district={destInfo.district}
                />
              ) : (
                <div className="flex items-center gap-2 rounded-2xl bg-[#F6FAF3] p-5 text-[14px] text-[#557945]">
                  <Train className="h-4 w-4 text-[#2F6B2F]" />
                  Interactive coordinates available when viewing from catalog.
                </div>
              )}

              {/* How to Reach & Where to Stay */}
              <div className="grid grid-cols-2 gap-3 text-[14px]">
                <div className="rounded-2xl border border-[#E5F0E0] bg-[#F6FAF3] p-3.5">
                  <p className="text-[12px] font-bold uppercase tracking-wide text-[#557945]">
                    Primary Transit
                  </p>
                  <p className="mt-1 text-[16px] font-extrabold text-[#1F2A1F]">
                    {logistics ? `${logistics.transport_mode} • ${logistics.transit_hours}h` : `From ${city}`}
                  </p>
                  {logistics && (
                    <p className="text-[13px] text-[#557945]">
                      ৳{logistics.one_way_fare}/person one-way
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-[#E5F0E0] bg-[#F6FAF3] p-3.5">
                  <p className="text-[12px] font-bold uppercase tracking-wide text-[#557945]">
                    Stay &amp; Room Rate
                  </p>
                  <p className="mt-1 text-[16px] font-extrabold text-[#1F2A1F]">
                    ৳{(logistics?.hotel_rate_per_night ?? destInfo?.hotel_cost_per_room_night ?? 2500).toLocaleString()}/night
                  </p>
                  <p className="text-[13px] text-[#557945]">
                    {breakdown
                      ? `${breakdown.rooms_needed} room${breakdown.rooms_needed === 1 ? '' : 's'} × ${breakdown.nights} night${breakdown.nights === 1 ? '' : 's'}`
                      : `Meals ৳${(destInfo?.food_cost_per_person_day ?? 600).toLocaleString()}/day`}
                  </p>
                </div>
              </div>

              {(logistics?.main_terminal_name || destInfo?.main_terminal_name) && (
                <div className="rounded-2xl border border-[#E5F0E0] bg-[#F6FAF3] p-3.5 text-[13px]">
                  <p className="text-[12px] font-bold uppercase tracking-wide text-[#557945]">
                    Arrival Terminal &amp; Local Commute
                  </p>
                  <p className="mt-1 font-bold text-[#1F2A1F]">
                    {logistics?.main_terminal_name || destInfo?.main_terminal_name}
                  </p>
                  {(logistics?.local_transport_note || destInfo?.local_transport_note) && (
                    <p className="mt-1 leading-relaxed text-[#41493E]">
                      {logistics?.local_transport_note || destInfo?.local_transport_note}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Verified Food Hubs & Dishes */}
            {(logistics?.food_spots || destInfo?.food_spots)?.length > 0 && (
              <div className="space-y-3 rounded-[26px] border border-[#D5E6CF]/70 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-[16px] font-extrabold text-[#1F2A1F]">
                    <Utensils className="h-4 w-4 text-[#2F6B2F]" />
                    Where to Eat &amp; Local Dishes
                  </h2>
                  <span className="text-[12px] font-bold uppercase tracking-wide text-[#557945]">
                    Verified
                  </span>
                </div>
                <div className="space-y-2.5">
                  {(logistics?.food_spots || destInfo?.food_spots).map((f: any, i: number) => (
                    <div
                      key={f.id || i}
                      className="rounded-2xl border border-[#E5F0E0] bg-[#F6FAF3] p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[14px] font-bold text-[#1F2A1F]">{f.spot_name}</p>
                        <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-[12px] font-extrabold text-[#2F6B2F] border border-[#D5E6CF]">
                          ~৳{Number(f.avg_cost_bdt).toLocaleString()}/p
                        </span>
                      </div>
                      <p className="mt-1 text-[13px] font-semibold text-[#145219]">
                        {f.famous_dishes}
                      </p>
                      {f.short_note && (
                        <p className="mt-1 text-[12px] leading-relaxed text-[#557945]">
                          {f.short_note}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recommended Stay Areas */}
            {(logistics?.stay_areas || destInfo?.stay_areas)?.length > 0 && (
              <div className="space-y-3 rounded-[26px] border border-[#D5E6CF]/70 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-[16px] font-extrabold text-[#1F2A1F]">
                    <BedDouble className="h-4 w-4 text-[#2F6B2F]" />
                    Recommended Stay Areas
                  </h2>
                </div>
                <div className="space-y-2.5">
                  {(logistics?.stay_areas || destInfo?.stay_areas).map((s: any, i: number) => (
                    <div
                      key={s.id || i}
                      className="rounded-2xl border border-[#E5F0E0] bg-[#F6FAF3] p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[14px] font-bold text-[#1F2A1F]">{s.area_name}</p>
                        <span className="shrink-0 rounded-full bg-[#EAF7E6] px-2.5 py-0.5 text-[12px] font-bold text-[#145219]">
                          {s.budget_tier} • ~৳{Number(s.avg_room_rate_bdt).toLocaleString()}/n
                        </span>
                      </div>
                      {s.why_stay_here && (
                        <p className="mt-1 text-[13px] leading-relaxed text-[#41493E]">
                          {s.why_stay_here}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Actionable Budget Playbook */}
            {breakdown && (
              <div className="space-y-3 rounded-[26px] border border-[#D5E6CF]/70 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-[16px] font-extrabold text-[#1F2A1F]">
                    <Wallet className="h-4 w-4 text-[#2F6B2F]" />
                    Estimated Budget Allocation
                  </h2>
                  <span className="text-[13px] font-semibold text-[#557945]">
                    For {travelers} traveler{travelers > 1 ? 's' : ''}
                  </span>
                </div>

                <div className="space-y-2 text-[14px]">
                  <div className="flex items-center justify-between rounded-xl bg-[#F6FAF3] px-3.5 py-2">
                    <span className="text-[#41493E]">
                      Round-trip {logistics.transport_mode} ({travelers}x)
                    </span>
                    <span className="font-bold text-[#1F2A1F]">
                      ৳{breakdown.round_trip_transport.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-[#F6FAF3] px-3.5 py-2">
                    <span className="text-[#41493E]">
                      Hotel ({breakdown.rooms_needed} room × {breakdown.nights} night{breakdown.nights === 1 ? '' : 's'})
                    </span>
                    <span className="font-bold text-[#1F2A1F]">
                      ৳{breakdown.hotel_stay.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-[#F6FAF3] px-3.5 py-2">
                    <span className="text-[#41493E]">
                      Food &amp; dining ({days} day{days === 1 ? '' : 's'})
                    </span>
                    <span className="font-bold text-[#1F2A1F]">
                      ৳{breakdown.food_total.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-[#F6FAF3] px-3.5 py-2">
                    <span className="text-[#41493E]">Local transport &amp; entry fees</span>
                    <span className="font-bold text-[#1F2A1F]">
                      ৳{breakdown.local_fees.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-[#F6FAF3] px-3.5 py-2">
                    <span className="text-[#41493E]">10% contingency buffer</span>
                    <span className="font-bold text-[#1F2A1F]">
                      ৳{breakdown.safety_buffer.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-[#2F6B2F] px-3.5 py-2.5 text-white">
                    <span className="font-bold">Total Estimated Cost</span>
                    <span className="font-black text-[#FFCB3D]">
                      ৳{breakdown.total_cost.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function ItineraryPage() {
  return (
    <Suspense fallback={<VromonCompassLoader size="page" label="Curating your day-by-day plan..." />}>
      <ItineraryInner />
    </Suspense>
  );
}
