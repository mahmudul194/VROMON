'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Download, Search, Train } from 'lucide-react';
import { VromonCompassLoader } from '@/components/VromonCompassLoader';
import { adminApiFetch } from '@/lib/api';
import { useAdmin } from '../_components/AdminContext';
import { downloadCsv, errorMessage, formatNumber } from '../_components/admin-utils';
import {
  Card,
  EmptyRow,
  LoadingBlock,
  Notice,
  PageHeader,
  Pagination,
  SecondaryButton,
  StatusPill,
  thClass,
} from '../_components/ui';

interface TransportRow {
  transport_id: number;
  destination_id: number;
  destination: string;
  city_id: number;
  city: string;
  mode: string;
  fare_per_person: number;
  travel_hours: number;
}

const PAGE_SIZE = 12;

export default function AdminTransportPage() {
  const { search: globalSearch } = useAdmin();
  const [rows, setRows] = useState<TransportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [cityFilter, setCityFilter] = useState('All');
  const [modeFilter, setModeFilter] = useState('All');
  const [localSearch, setLocalSearch] = useState('');
  const [page, setPage] = useState(1);

  const [drafts, setDrafts] = useState<Record<number, { fare: string; hours: string }>>({});
  const [savingId, setSavingId] = useState<number | null>(null);

  const loadTransport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await adminApiFetch<TransportRow[]>('/admin/transport');
      setRows(list);
    } catch (err) {
      setError(errorMessage(err, 'Unable to load transport tariffs.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTransport();
  }, [loadTransport]);

  const cities = useMemo(
    () => ['All', ...Array.from(new Set(rows.map((r) => r.city))).sort()],
    [rows],
  );
  const modes = useMemo(
    () => ['All', ...Array.from(new Set(rows.map((r) => r.mode))).sort()],
    [rows],
  );

  const filtered = useMemo(() => {
    const q = (localSearch || globalSearch).trim().toLowerCase();
    return rows.filter((r) => {
      if (cityFilter !== 'All' && r.city !== cityFilter) return false;
      if (modeFilter !== 'All' && r.mode !== modeFilter) return false;
      if (!q) return true;
      return (
        r.destination.toLowerCase().includes(q) ||
        r.city.toLowerCase().includes(q) ||
        r.mode.toLowerCase().includes(q)
      );
    });
  }, [rows, localSearch, globalSearch, cityFilter, modeFilter]);

  useEffect(() => {
    setPage(1);
  }, [localSearch, globalSearch, cityFilter, modeFilter]);

  const pageRows = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const setDraft = (row: TransportRow, patch: Partial<{ fare: string; hours: string }>) => {
    setDrafts((prev) => ({
      ...prev,
      [row.transport_id]: {
        fare: prev[row.transport_id]?.fare ?? String(row.fare_per_person),
        hours: prev[row.transport_id]?.hours ?? String(row.travel_hours),
        ...patch,
      },
    }));
  };

  const handleSaveRow = async (row: TransportRow) => {
    const draft = drafts[row.transport_id];
    if (!draft) return;
    setSavingId(row.transport_id);
    setError('');
    setNotice('');
    try {
      const updated = await adminApiFetch<TransportRow>(`/admin/transport/${row.transport_id}`, {
        method: 'PUT',
        body: JSON.stringify({
          fare_per_person: Number(draft.fare),
          travel_hours: Number(draft.hours),
        }),
      });
      setRows((prev) =>
        prev.map((r) => (r.transport_id === updated.transport_id ? updated : r)),
      );
      setDrafts((prev) => {
        const copy = { ...prev };
        delete copy[row.transport_id];
        return copy;
      });
      setNotice(`Saved ${updated.city} to ${updated.destination} (${updated.mode}) tariff.`);
    } catch (err) {
      setError(errorMessage(err, 'Failed to save transport tariff.'));
    } finally {
      setSavingId(null);
    }
  };

  const handleExport = () => {
    downloadCsv('vromon-transport-tariffs.csv', [
      ['ID', 'Destination', 'Origin City', 'Mode', 'One-Way Fare (BDT)', 'Travel Hours'],
      ...filtered.map((r) => [
        r.transport_id,
        r.destination,
        r.city,
        r.mode,
        r.fare_per_person,
        r.travel_hours,
      ]),
    ]);
  };

  if (loading && rows.length === 0) {
    return <LoadingBlock label="Loading transport tariffs..." />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transport Tariffs"
        chip={`${formatNumber(rows.length)} Routes`}
        subtitle="Calibrate inter-district Bus, Train, Launch, and Flight fares used by the budget engine"
        actions={
          <SecondaryButton onClick={handleExport}>
            <Download className="h-4 w-4 text-[#557945]" />
            <span>Export CSV</span>
          </SecondaryButton>
        }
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

      <Card className="p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[240px] flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#557945]" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Filter by destination or hub..."
              className="h-11 w-full rounded-full border border-[#D5E6CF] bg-[#F6FAF3] pl-11 pr-4 text-[14px] text-[#1F2A1F] outline-none focus:border-[#2F6B2F] focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              aria-label="Filter by origin city"
              className="h-11 rounded-full border border-[#D5E6CF] bg-[#F6FAF3] px-4 text-[14px] font-semibold text-[#1F2A1F] outline-none focus:border-[#2F6B2F]"
            >
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All Origin Hubs' : c}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1 rounded-full bg-[#F6FAF3] p-1 border border-[#D5E6CF]">
              {modes.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setModeFilter(m)}
                  className={`h-9 rounded-full px-3.5 text-[14px] font-semibold transition ${
                    modeFilter === m
                      ? 'bg-[#2F6B2F] text-white shadow-sm'
                      : 'text-[#41493E] hover:text-[#1F2A1F]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyRow>No transport tariff routes match your filter.</EmptyRow>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#E5F0E0]">
                    <th className={thClass}>Destination</th>
                    <th className={thClass}>Origin City</th>
                    <th className={thClass}>Mode</th>
                    <th className={thClass}>Fare / Person (BDT)</th>
                    <th className={thClass}>Travel Hours</th>
                    <th className={`${thClass} text-right`}>Update</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5F0E0]">
                  {pageRows.map((row) => {
                    const draft = drafts[row.transport_id];
                    const fareVal = draft?.fare ?? String(row.fare_per_person);
                    const hoursVal = draft?.hours ?? String(row.travel_hours);
                    const isDirty =
                      !!draft &&
                      (Number(draft.fare) !== row.fare_per_person ||
                        Number(draft.hours) !== row.travel_hours);
                    return (
                      <tr key={row.transport_id} className="hover:bg-[#F6FAF3]">
                        <td className="px-4 py-3.5 text-[15px] font-bold text-[#1F2A1F]">
                          {row.destination}
                        </td>
                        <td className="px-4 py-3.5 text-[14px] font-medium text-[#41493E]">
                          {row.city}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusPill tone="info">
                            <Train className="mr-1.5 h-3.5 w-3.5" />
                            {row.mode}
                          </StatusPill>
                        </td>
                        <td className="px-4 py-3.5">
                          <input
                            type="number"
                            min={0}
                            step={50}
                            value={fareVal}
                            onChange={(e) => setDraft(row, { fare: e.target.value })}
                            aria-label={`Fare for ${row.city} to ${row.destination}`}
                            className="h-10 w-32 rounded-xl border border-[#D5E6CF] bg-[#F6FAF3] px-3 text-[14px] font-semibold text-[#1F2A1F] outline-none focus:border-[#2F6B2F] focus:bg-white"
                          />
                        </td>
                        <td className="px-4 py-3.5">
                          <input
                            type="number"
                            min={0.5}
                            step={0.5}
                            value={hoursVal}
                            onChange={(e) => setDraft(row, { hours: e.target.value })}
                            aria-label={`Travel hours for ${row.city} to ${row.destination}`}
                            className="h-10 w-24 rounded-xl border border-[#D5E6CF] bg-[#F6FAF3] px-3 text-[14px] font-semibold text-[#1F2A1F] outline-none focus:border-[#2F6B2F] focus:bg-white"
                          />
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            disabled={!isDirty || savingId === row.transport_id}
                            onClick={() => handleSaveRow(row)}
                            className={`inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold transition ${
                              isDirty
                                ? 'bg-[#2F6B2F] text-white shadow-sm hover:bg-[#145219]'
                                : 'border border-[#D5E6CF] bg-white text-[#557945] opacity-60'
                            }`}
                          >
                            {savingId === row.transport_id ? (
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

            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              total={filtered.length}
              noun="routes"
              onPage={setPage}
            />
          </>
        )}
      </Card>
    </div>
  );
}
