'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, CloudSun, Search, Star } from 'lucide-react';
import { VromonCompassLoader } from '@/components/VromonCompassLoader';
import { adminApiFetch } from '@/lib/api';
import { useAdmin } from '../_components/AdminContext';
import {
  type AdminDestination,
  MONTH_NAMES,
  errorMessage,
} from '../_components/admin-utils';
import {
  Card,
  LoadingBlock,
  Notice,
  PageHeader,
  StatusPill,
  thClass,
} from '../_components/ui';

interface MonthRow {
  month_no: number;
  weather_rating: number | null;
  weather_note: string;
  crowd_level: 'Low' | 'Medium' | 'High' | null;
  recorded: boolean;
}

export default function AdminClimatePage() {
  const { search: globalSearch } = useAdmin();
  const [destinations, setDestinations] = useState<AdminDestination[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [destSearch, setDestSearch] = useState('');
  const [months, setMonths] = useState<MonthRow[]>([]);
  const [dirtyMonths, setDirtyMonths] = useState<Set<number>>(new Set());

  const [loadingList, setLoadingList] = useState(true);
  const [loadingMonths, setLoadingMonths] = useState(false);
  const [savingMonth, setSavingMonth] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setLoadingList(true);
    adminApiFetch<AdminDestination[]>('/admin/destinations')
      .then((list) => {
        setDestinations(list);
        const preferred =
          list.find((d) => d.name.toLowerCase().includes('sajek')) || list[0];
        if (preferred) setSelectedId(preferred.destination_id);
      })
      .catch((err) => setError(errorMessage(err, 'Failed to load destinations.')))
      .finally(() => setLoadingList(false));
  }, []);

  const loadClimate = useCallback(async (destId: number) => {
    setLoadingMonths(true);
    setError('');
    setDirtyMonths(new Set());
    try {
      const res = await adminApiFetch<{ months: MonthRow[] }>(`/admin/climate/${destId}`);
      setMonths(res.months);
    } catch (err) {
      setError(errorMessage(err, 'Failed to load monthly climate matrix.'));
    } finally {
      setLoadingMonths(false);
    }
  }, []);

  useEffect(() => {
    if (selectedId) loadClimate(selectedId);
  }, [selectedId, loadClimate]);

  const filteredDestinations = useMemo(() => {
    const q = (destSearch || globalSearch).trim().toLowerCase();
    if (!q) return destinations;
    return destinations.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.district.toLowerCase().includes(q) ||
        d.division.toLowerCase().includes(q),
    );
  }, [destinations, destSearch, globalSearch]);

  const activeDest = useMemo(
    () => destinations.find((d) => d.destination_id === selectedId) || null,
    [destinations, selectedId],
  );

  const updateMonthField = (monthNo: number, patch: Partial<MonthRow>) => {
    setMonths((prev) =>
      prev.map((m) => (m.month_no === monthNo ? { ...m, ...patch } : m)),
    );
    setDirtyMonths((prev) => new Set(prev).add(monthNo));
  };

  const handleSaveMonth = async (m: MonthRow) => {
    if (!selectedId) return;
    setSavingMonth(m.month_no);
    setError('');
    setNotice('');
    try {
      const saved = await adminApiFetch<MonthRow>(
        `/admin/climate/${selectedId}/${m.month_no}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            weather_rating: m.weather_rating ?? 3,
            crowd_level: m.crowd_level ?? 'Medium',
            weather_note: m.weather_note ?? '',
          }),
        },
      );
      setMonths((prev) => prev.map((row) => (row.month_no === m.month_no ? saved : row)));
      setDirtyMonths((prev) => {
        const next = new Set(prev);
        next.delete(m.month_no);
        return next;
      });
      setNotice(`Saved ${MONTH_NAMES[m.month_no - 1]} climate condition for ${activeDest?.name}.`);
    } catch (err) {
      setError(errorMessage(err, 'Could not update month condition.'));
    } finally {
      setSavingMonth(null);
    }
  };

  if (loadingList) {
    return <LoadingBlock label="Loading destination climate list..." />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Climate and Crowd"
        chip={activeDest ? activeDest.division : undefined}
        subtitle="Configure 12-month weather ratings, seasonal advisories, and crowd intensity scores"
      />

      {error && (
        <Notice tone="error" onDismiss={() => setError('')}>
          {error}
        </Notice>
      )}
      {notice && (
        <Notice tone="success" onDismiss={() => setNotice('')}>
          {notice}
        </Notice>
      )}

      {/* Destination Picker Bar */}
      <Card className="p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <div className="relative min-w-[220px] flex-1 max-w-xs">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#557945]" />
              <input
                type="text"
                value={destSearch}
                onChange={(e) => setDestSearch(e.target.value)}
                placeholder="Search destination list..."
                className="h-11 w-full rounded-full border border-[#D5E6CF] bg-[#F6FAF3] pl-11 pr-4 text-[14px] text-[#1F2A1F] outline-none focus:border-[#2F6B2F] focus:bg-white"
              />
            </div>

            <select
              value={selectedId ?? ''}
              onChange={(e) => setSelectedId(Number(e.target.value))}
              aria-label="Select destination"
              className="h-11 min-w-[260px] rounded-full border border-[#D5E6CF] bg-[#F6FAF3] px-4 text-[14px] font-semibold text-[#1F2A1F] outline-none focus:border-[#2F6B2F]"
            >
              {filteredDestinations.map((d) => (
                <option key={d.destination_id} value={d.destination_id}>
                  {d.name} ({d.division})
                </option>
              ))}
            </select>
          </div>

          {activeDest && (
            <div className="flex items-center gap-3 rounded-2xl bg-[#F6FAF3] px-4 py-2.5">
              <CloudSun className="h-5 w-5 text-[#2F6B2F]" />
              <div className="text-[14px]">
                <span className="font-bold text-[#1F2A1F]">{activeDest.name}</span>
                <span className="ml-2 text-[#557945]">{activeDest.district} District</span>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* 12-Month Matrix */}
      <Card className="p-6">
        {loadingMonths ? (
          <LoadingBlock label="Loading 12-month climate matrix..." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E5F0E0]">
                  <th className={thClass}>Month</th>
                  <th className={thClass}>Weather Rating (1-5)</th>
                  <th className={thClass}>Crowd Level</th>
                  <th className={thClass}>Seasonal Verdict Note</th>
                  <th className={`${thClass} text-right`}>Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5F0E0]">
                {months.map((m) => {
                  const rating = m.weather_rating ?? 3;
                  const crowd = m.crowd_level ?? 'Medium';
                  const isDirty = dirtyMonths.has(m.month_no);
                  return (
                    <tr key={m.month_no} className="hover:bg-[#F6FAF3]">
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="text-[15px] font-bold text-[#1F2A1F]">
                            {MONTH_NAMES[m.month_no - 1]}
                          </span>
                          {!m.recorded && <StatusPill tone="neutral">Default</StatusPill>}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => updateMonthField(m.month_no, { weather_rating: star })}
                              aria-label={`${MONTH_NAMES[m.month_no - 1]} ${star} stars`}
                              className="rounded-full p-1 transition hover:scale-110"
                            >
                              <Star
                                className={`h-5 w-5 ${
                                  star <= rating
                                    ? 'fill-[#FFCB3D] text-[#FFCB3D]'
                                    : 'fill-[#E5F0E0] text-[#D5E6CF]'
                                }`}
                              />
                            </button>
                          ))}
                          <span className="ml-2 text-[14px] font-semibold text-[#1F2A1F]">
                            {rating}/5
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="inline-flex rounded-full border border-[#D5E6CF] bg-[#F6FAF3] p-1">
                          {(['Low', 'Medium', 'High'] as const).map((lvl) => (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() => updateMonthField(m.month_no, { crowd_level: lvl })}
                              className={`rounded-full px-3 py-1 text-[14px] font-semibold transition ${
                                crowd === lvl
                                  ? lvl === 'Low'
                                    ? 'bg-[#2F6B2F] text-white'
                                    : lvl === 'Medium'
                                      ? 'bg-[#FFCB3D] text-[#1F2A1F]'
                                      : 'bg-[#B3261E] text-white'
                                  : 'text-[#41493E] hover:text-[#1F2A1F]'
                              }`}
                            >
                              {lvl}
                            </button>
                          ))}
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <input
                          type="text"
                          value={m.weather_note}
                          onChange={(e) =>
                            updateMonthField(m.month_no, { weather_note: e.target.value })
                          }
                          placeholder="Add seasonal guidance..."
                          className="h-10 w-full min-w-[220px] rounded-xl border border-[#D5E6CF] bg-[#F6FAF3] px-3.5 text-[14px] text-[#1F2A1F] outline-none focus:border-[#2F6B2F] focus:bg-white"
                        />
                      </td>

                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={!isDirty || savingMonth === m.month_no}
                          onClick={() => handleSaveMonth(m)}
                          className={`inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold transition ${
                            isDirty
                              ? 'bg-[#2F6B2F] text-white shadow-sm hover:bg-[#145219]'
                              : 'border border-[#D5E6CF] bg-white text-[#557945] opacity-60'
                          }`}
                        >
                          {savingMonth === m.month_no ? (
                            <VromonCompassLoader size="inline" tone="light" />
                          ) : (
                            <Check className="h-4 w-4" />
                          )}
                          <span>Save</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
