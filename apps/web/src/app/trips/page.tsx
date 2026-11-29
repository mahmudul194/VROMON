'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Calendar,
  Compass,
  Loader2,
  MapPin,
  Plus,
  Trash2,
  Wallet,
  WifiOff,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { FeasibilityBadge } from '@/components/FeasibilityBadge';
import { ScoreRing } from '@/components/ScoreRing';

export default function TripsPage() {
  const { user, loading: authLoading } = useAuth();
  const [trips, setTrips] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [usingOfflineCache, setUsingOfflineCache] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('All');

  useEffect(() => {
    const loadCached = () => {
      if (typeof window === 'undefined') return [];
      try {
        const parsed = JSON.parse(localStorage.getItem('vromon_cached_trips') || '[]');
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    };

    if (!user) {
      const cached = loadCached();
      if (typeof navigator !== 'undefined' && !navigator.onLine && cached.length > 0) {
        setTrips(cached);
        setUsingOfflineCache(true);
      }
      setLoading(false);
      return;
    }

    apiFetch<any[]>('/trips')
      .then((list) => {
        setTrips(list);
        setUsingOfflineCache(false);
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem('vromon_cached_trips', JSON.stringify(list));
          } catch {
            // ignore storage quota
          }
        }
      })
      .catch(() => {
        const cached = loadCached();
        if (cached.length > 0) {
          setTrips(cached);
          setUsingOfflineCache(true);
        }
      })
      .finally(() => setLoading(false));
  }, [user]);

  const handleDelete = async (id: string) => {
    await apiFetch(`/trips/${id}`, { method: 'DELETE' });
    setTrips((prev) => {
      const next = prev.filter((t) => t.id !== id);
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('vromon_cached_trips', JSON.stringify(next));
        } catch {
          // ignore
        }
      }
      return next;
    });
  };

  const metrics = useMemo(() => {
    const fitsCount = trips.filter(
      (t) => t.recommendation_snapshot?.feasibility_status === 'Fits',
    ).length;
    const costs = trips
      .map((t) => Number(t.recommendation_snapshot?.cost_breakdown?.total_cost || 0))
      .filter((n) => n > 0);
    const avgCost = costs.length
      ? Math.round(costs.reduce((a, b) => a + b, 0) / costs.length)
      : 0;
    const withPlanCount = trips.filter((t) => !!t.itinerary).length;
    return { total: trips.length, fitsCount, avgCost, withPlanCount };
  }, [trips]);

  const filteredTrips = useMemo(() => {
    if (statusFilter === 'All') return trips;
    return trips.filter((t) => t.recommendation_snapshot?.feasibility_status === statusFilter);
  }, [trips, statusFilter]);

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#2F6B2F]" />
      </div>
    );
  }

  if (!user && !usingOfflineCache) {
    return (
      <div className="mx-auto max-w-xl space-y-4 p-16 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#eaf7e6] text-[#2F6B2F]">
          <Bookmark className="h-7 w-7" />
        </div>
        <h1 className="text-[36px] font-extrabold text-[#1F2A1F] md:text-[40px]">
          Sign in to view Saved Trips
        </h1>
        <p className="text-[16px] text-[#557945]">
          Save evaluated trip recommendations to compare budgets and revisit routes anytime.
        </p>
        <Link
          href="/login?next=/trips"
          className="inline-flex rounded-full bg-[#2F6B2F] px-6 py-2.5 text-[14px] font-bold text-white"
        >
          Log in
        </Link>
      </div>
    );
  }

  const firstName = user?.name?.split(' ')[0] || 'Traveler';

  return (
    <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 sm:px-6 lg:px-10">
      {usingOfflineCache && (
        <div className="flex items-center gap-3 rounded-2xl border border-[#FFCB3D] bg-[#FFF6D6] px-5 py-3.5 text-[14px] font-semibold text-[#1F2A1F]">
          <WifiOff className="h-4 w-4 shrink-0 text-[#9A6B00]" />
          <span>Offline Mode Active: Showing locally cached saved trip dossiers.</span>
        </div>
      )}

      {/* Stitch #20 Editorial Header (Zero Emojis) */}
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-[13px] font-semibold uppercase tracking-[0.06em] text-[#145219] shadow-sm">
            <span className="h-2 w-2 rounded-full bg-[#FFCB3D]" />
            Expedition Registry
          </span>
          <h1 className="mt-3 text-[44px] font-extrabold leading-[1.05] tracking-[-0.03em] text-[#1F2A1F] md:text-[64px]">
            Hi {firstName}
          </h1>
          <p className="mt-2 max-w-2xl text-[16px] text-[#41493E] md:text-[18px]">
            Review your algorithmically balanced trip plans, compare feasibility, and launch
            day-by-day guides across Bangladesh.
          </p>
        </div>

        <Link
          href="/plan"
          className="inline-flex h-12 shrink-0 items-center gap-3 self-start rounded-full bg-[#2F6B2F] pl-5 pr-2 text-[15px] font-semibold text-white shadow-soft transition hover:bg-[#145219] sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>New trip</span>
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FFCB3D] text-[#1F2A1F]">
            <ArrowRight className="h-4 w-4" />
          </span>
        </Link>
      </div>

      {/* Stitch #20 3 KPI Cards (Dark, Warm Amber, White) */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="flex min-h-[168px] flex-col justify-between rounded-[26px] bg-[#1C2A1E] p-6 text-white shadow-soft">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[#D5E6CF]">
              Saved Trips
            </span>
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-[#FFCB3D]">
              <Bookmark className="h-5 w-5" />
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[48px] font-extrabold leading-none text-white">
              {metrics.total}
            </span>
            <span className="text-[14px] text-[#D5E6CF]">
              {metrics.withPlanCount} with day plans
            </span>
          </div>
        </div>

        <div className="flex min-h-[168px] flex-col justify-between rounded-[26px] bg-gradient-to-br from-[#FFD452] to-[#FFC125] p-6 text-[#1F2A1F] shadow-soft">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[#1F2A1F]/80">
              Fits Budget Tier
            </span>
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/40 text-[#1F2A1F]">
              <Compass className="h-5 w-5" />
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[48px] font-extrabold leading-none text-[#1F2A1F]">
              {metrics.fitsCount}
            </span>
            <span className="text-[14px] font-semibold text-[#1F2A1F]/85">
              Inside target ceiling
            </span>
          </div>
        </div>

        <div className="flex min-h-[168px] flex-col justify-between rounded-[26px] bg-white p-6 shadow-soft">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[#557945]">
              Avg Estimated Budget
            </span>
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EAF7E6] text-[#2F6B2F]">
              <Wallet className="h-5 w-5" />
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[44px] font-extrabold leading-none text-[#2F6B2F]">
              ৳{metrics.avgCost.toLocaleString()}
            </span>
            <span className="text-[14px] text-[#557945]">Group total</span>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {['All', 'Fits', 'Tight', 'Over budget'].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatusFilter(tab)}
            className={`rounded-full px-5 py-2 text-[14px] font-semibold transition ${
              statusFilter === tab
                ? 'bg-[#2F6B2F] text-white shadow-sm'
                : 'bg-white text-[#41493E] shadow-sm hover:bg-[#EAF7E6]'
            }`}
          >
            {tab === 'All' ? `Saved (${metrics.total})` : tab}
          </button>
        ))}
      </div>

      {/* Saved Trips 3-Col Grid */}
      {filteredTrips.length === 0 ? (
        <div className="space-y-4 rounded-[28px] bg-white p-12 text-center shadow-soft">
          <Compass className="mx-auto h-10 w-10 text-[#5D9253]" />
          <p className="text-[20px] font-bold text-[#1F2A1F]">No trips in this view yet</p>
          <p className="mx-auto max-w-md text-[16px] text-[#557945]">
            Run an evaluation in Trip Planner and click Save on any destination card.
          </p>
          <Link
            href="/plan"
            className="inline-flex items-center gap-2 rounded-full bg-[#2F6B2F] px-6 py-3 text-[14px] font-semibold text-white"
          >
            Start Planning <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredTrips.map((trip) => {
            const snap = trip.recommendation_snapshot || {};
            const qp = trip.query_params || {};
            const score = snap.scores?.final_score;
            const totalCost = snap.cost_breakdown?.total_cost;
            const dayPlanHref = totalCost
              ? `/itinerary?destId=${trip.destination_id}&days=${qp.days || 2}&usable=${snap.usable_hours || 14}&totalCost=${totalCost}&status=${encodeURIComponent(snap.feasibility_status || 'Fits')}&score=${score || 85}&budget=${qp.budget || totalCost}&travelers=${qp.travelers || 2}&month=${qp.travel_month || 12}&city=${encodeURIComponent(qp.starting_city || 'Dhaka')}`
              : `/destinations/${trip.destination_id}`;

            return (
              <div
                key={trip.id}
                className="flex flex-col justify-between overflow-hidden rounded-[28px] bg-white p-3.5 shadow-soft transition hover:-translate-y-0.5 hover:shadow-ambient"
              >
                <div>
                  <div className="relative h-48 overflow-hidden rounded-[20px] bg-[#E5F0E0]">
                    <img
                      src={
                        trip.destination?.image_url ||
                        snap.image_url ||
                        '/images/destinations/sajek-valley.jpg'
                      }
                      alt={trip.title}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1F2A1F]/75 via-transparent to-transparent" />
                    {snap.feasibility_status && (
                      <div className="absolute left-3 top-3">
                        <FeasibilityBadge status={snap.feasibility_status} />
                      </div>
                    )}
                    {typeof score === 'number' && (
                      <div className="absolute right-3 top-3 rounded-2xl bg-white/95 p-1 shadow">
                        <ScoreRing score={score} size={46} />
                      </div>
                    )}
                    {totalCost && (
                      <span className="absolute bottom-3 left-3 rounded-full bg-[#1F2A1F]/80 px-3 py-1 text-[14px] font-semibold text-white backdrop-blur-sm">
                        ৳{Number(totalCost).toLocaleString()} est.
                      </span>
                    )}
                  </div>

                  <div className="space-y-2 px-2 pt-4">
                    <div className="flex items-center gap-2 text-[14px] text-[#557945]">
                      <Calendar className="h-4 w-4 text-[#2F6B2F]" />
                      <span>
                        {qp.days || 2} Days • {qp.travelers || 2} Guests • From{' '}
                        {qp.starting_city || 'Dhaka'}
                      </span>
                    </div>
                    <h3 className="text-[20px] font-bold leading-snug text-[#1F2A1F]">
                      {trip.title}
                    </h3>
                    <p className="flex items-center gap-1.5 text-[14px] font-medium text-[#557945]">
                      <MapPin className="h-4 w-4 text-[#2F6B2F]" />
                      <span>
                        {trip.destination?.district || snap.district},{' '}
                        {trip.destination?.division?.name || snap.division}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#E5F0E0] px-2 pt-3.5">
                  <div className="flex items-center gap-2">
                    <Link
                      href={dayPlanHref}
                      className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#2F6B2F] px-4 text-[14px] font-semibold text-white hover:bg-[#145219]"
                    >
                      <span>View Plan</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href={`/destinations/${trip.destination_id}`}
                      className="inline-flex h-10 items-center rounded-full bg-[#EEF5EC] px-4 text-[14px] font-semibold text-[#145219] hover:bg-[#D5E6CF]"
                    >
                      Details
                    </Link>
                  </div>

                  {!usingOfflineCache && (
                    <button
                      type="button"
                      onClick={() => handleDelete(trip.id)}
                      aria-label="Delete saved trip"
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F6FAF3] text-[#557945] hover:bg-red-50 hover:text-[#B3261E]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
