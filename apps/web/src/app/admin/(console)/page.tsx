'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  Cpu,
  Database,
  Download,
  MapPin,
  Server,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { VromonCompassLoader } from '@/components/VromonCompassLoader';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { adminApiFetch } from '@/lib/api';
import { useAdmin } from './_components/AdminContext';
import {
  downloadCsv,
  errorMessage,
  formatDateTime,
  formatNumber,
  formatUptime,
  relativeTime,
} from './_components/admin-utils';
import {
  Card,
  EmptyRow,
  LoadingBlock,
  Notice,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  StatusPill,
  thClass,
} from './_components/ui';

type AnalyticsRange = '24h' | '7d' | '30d';

interface RecentQueryItem {
  id: number;
  wishes: string;
  budget: number;
  travelers: number;
  days: number;
  starting_city: string;
  results_count: number;
  top_match: string | null;
  latency_ms: number;
  created_at: string;
}

interface StatsResponse {
  totals: {
    destinations: number;
    divisions: number;
    users: number;
    queries: number;
    queries_today: number;
    shared_plans: number;
    saved_trips: number;
    avg_latency_ms: number;
  };
  recent_queries: RecentQueryItem[];
}

interface AnalyticsResponse {
  range: AnalyticsRange;
  total: number;
  series: { label: string; count: number }[];
}

interface InterestsResponse {
  total: number;
  tag_count: number;
  items: { tag_id: number; name: string; count: number; percent: number }[];
}

const DONUT_PALETTE = ['#2F6B2F', '#5D9253', '#FFCB3D', '#7FB069', '#C2B280'];

function QueriesTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { value?: number }[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const val = Number(payload[0]?.value ?? 0);
  return (
    <div className="rounded-full bg-[#1F2A1F] px-4 py-1.5 text-[14px] font-semibold text-white shadow-lg">
      {label} • {formatNumber(val)} {val === 1 ? 'query' : 'queries'}
    </div>
  );
}

function InterestsTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { name?: string; value?: number; payload?: { percent?: number } }[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];
  return (
    <div className="rounded-full bg-[#1F2A1F] px-3.5 py-1.5 text-[14px] font-semibold text-white shadow-lg">
      {item.name}: {formatNumber(Number(item.value ?? 0))} ({item.payload?.percent ?? 0}%)
    </div>
  );
}

export default function AdminOverviewPage() {
  const { search, health, apiLatencyMs, healthLoading, healthError, refreshHealth } = useAdmin();

  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [interests, setInterests] = useState<InterestsResponse | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [range, setRange] = useState<AnalyticsRange>('24h');

  const [loading, setLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(false);
  const [error, setError] = useState('');

  const loadInitial = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, interestsRes, analyticsRes] = await Promise.all([
        adminApiFetch<StatsResponse>('/admin/stats'),
        adminApiFetch<InterestsResponse>('/admin/interests'),
        adminApiFetch<AnalyticsResponse>('/admin/analytics?range=24h'),
      ]);
      setStats(statsRes);
      setInterests(interestsRes);
      setAnalytics(analyticsRes);
    } catch (err) {
      setError(errorMessage(err, 'Unable to load admin overview metrics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  const handleRangeChange = async (next: AnalyticsRange) => {
    setRange(next);
    setChartLoading(true);
    try {
      const res = await adminApiFetch<AnalyticsResponse>(`/admin/analytics?range=${next}`);
      setAnalytics(res);
    } catch (err) {
      setError(errorMessage(err, 'Failed to load analytics range.'));
    } finally {
      setChartLoading(false);
    }
  };

  const filteredQueries = useMemo(() => {
    const list = stats?.recent_queries ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (item) =>
        item.starting_city.toLowerCase().includes(q) ||
        (item.top_match || '').toLowerCase().includes(q) ||
        item.wishes.toLowerCase().includes(q) ||
        'trip evaluation'.includes(q),
    );
  }, [stats, search]);

  const handleExportReport = () => {
    if (!stats) return;
    const rows: (string | number | null | undefined)[][] = [
      ['VROMON Admin Overview Report'],
      ['Generated At', formatDateTime(new Date())],
      [],
      ['Metric', 'Value'],
      ['Total Destinations', stats.totals.destinations],
      ['Divisions Covered', stats.totals.divisions],
      ['Queries Today', stats.totals.queries_today],
      ['Total Queries All-Time', stats.totals.queries],
      ['Avg Response Time (ms)', stats.totals.avg_latency_ms],
      ['Shared Plans', stats.totals.shared_plans],
      ['Saved Trips', stats.totals.saved_trips],
      ['Registered Users', stats.totals.users],
      [],
      [
        'Query Time',
        'Action',
        'Origin City',
        'Top Destination Match',
        'Budget (BDT)',
        'Travelers',
        'Days',
        'Latency (ms)',
        'Status',
      ],
      ...stats.recent_queries.map((q) => [
        formatDateTime(q.created_at),
        'Trip evaluation',
        q.starting_city,
        q.top_match || 'None',
        q.budget,
        q.travelers,
        q.days,
        q.latency_ms,
        q.results_count > 0 ? 'Success' : 'Warning',
      ]),
    ];
    downloadCsv('vromon-admin-overview-report.csv', rows);
  };

  if (loading && !stats) {
    return <LoadingBlock label="Loading overview telemetry..." />;
  }

  const totals = stats?.totals ?? {
    destinations: 0,
    divisions: 0,
    users: 0,
    queries: 0,
    queries_today: 0,
    shared_plans: 0,
    saved_trips: 0,
    avg_latency_ms: 0,
  };

  const overallHealthy = !healthError && (!health || health.status === 'ok');
  const aiHealthy = !healthError && (!health || health.ai.status === 'ok');
  const apiHealthy = !healthError && (!health || health.api.status === 'ok');
  const dbHealthy = !healthError && (!health || health.database.status === 'ok');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        subtitle="Here's what is happening on VROMON today"
        actions={
          <PrimaryButton onClick={handleExportReport} disabled={!stats}>
            <Download className="h-4 w-4" />
            <span>Export report</span>
          </PrimaryButton>
        }
      />

      {error && (
        <Notice tone="error" onDismiss={() => setError('')}>
          {error}
        </Notice>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {/* Card 1: Total destinations */}
        <Card className="flex min-h-[156px] flex-col justify-between p-6">
          <div className="flex items-start justify-between gap-3">
            <span className="text-[15px] font-medium text-[#41493E]">Total destinations</span>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E5F0E0] text-[#2F6B2F]">
              <MapPin className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-[44px] font-bold leading-none tracking-tight text-[#131E14]">
              {formatNumber(totals.destinations)}
            </span>
            <span className="inline-flex items-center rounded-full bg-[#E5F0E0] px-3 py-1 text-[14px] font-semibold text-[#145219]">
              Across {totals.divisions} divisions
            </span>
          </div>
        </Card>

        {/* Card 2: Queries today */}
        <Card className="flex min-h-[156px] flex-col justify-between p-6">
          <div className="flex items-start justify-between gap-3">
            <span className="text-[15px] font-medium text-[#41493E]">Queries today</span>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E5F0E0] text-[#2F6B2F]">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-[44px] font-bold leading-none tracking-tight text-[#131E14]">
              {formatNumber(totals.queries_today)}
            </span>
            <span className="inline-flex items-center rounded-full bg-[#E5F0E0] px-3 py-1 text-[14px] font-semibold text-[#145219]">
              {formatNumber(totals.queries)} all-time
            </span>
          </div>
        </Card>

        {/* Card 3: Avg response time */}
        <Card className="flex min-h-[156px] flex-col justify-between p-6">
          <div className="flex items-start justify-between gap-3">
            <span className="text-[15px] font-medium text-[#41493E]">Avg response time</span>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E5F0E0] text-[#2F6B2F]">
              <Zap className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-[44px] font-bold leading-none tracking-tight text-[#131E14]">
              {formatNumber(totals.avg_latency_ms)}ms
            </span>
            <span className="inline-flex items-center rounded-full bg-[#E5F0E0] px-3 py-1 text-[14px] font-semibold text-[#145219]">
              Live pipeline
            </span>
          </div>
        </Card>

        {/* Card 4: Dark Card - Shared & saved plans */}
        <div className="flex min-h-[156px] flex-col justify-between rounded-[24px] bg-[#162217] p-6 text-white shadow-soft">
          <div className="flex items-start justify-between gap-3">
            <span className="text-[15px] font-medium text-white/75">Shared &amp; saved plans</span>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-[#FFCB3D]">
              <Database className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-[44px] font-bold leading-none tracking-tight text-white">
              {formatNumber(totals.shared_plans + totals.saved_trips)}
            </span>
            <span className="inline-flex items-center rounded-full bg-[#FFCB3D]/20 px-3 py-1 text-[14px] font-semibold text-[#FFCB3D]">
              {formatNumber(totals.shared_plans)} shared
            </span>
          </div>
        </div>
      </div>

      {/* Middle Row: Queries over time + Popular interests */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="flex flex-col justify-between p-6 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[24px] font-semibold tracking-tight text-[#131E14]">
                Queries over time
              </h2>
              <p className="mt-0.5 text-[14px] text-[#557945]">
                {formatNumber(analytics?.total ?? 0)} total queries in selected window
              </p>
            </div>

            <div
              role="group"
              aria-label="Analytics time range"
              className="inline-flex items-center gap-1 rounded-full bg-[#E5F0E0] p-1"
            >
              {(['24h', '7d', '30d'] as AnalyticsRange[]).map((item) => {
                const active = range === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => handleRangeChange(item)}
                    disabled={chartLoading}
                    className={`h-8 rounded-full px-4 text-[14px] font-semibold transition ${
                      active
                        ? 'bg-[#2F6B2F] text-white shadow-sm'
                        : 'text-[#41493E] hover:text-[#1F2A1F]'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative mt-5 h-[290px] w-full">
            {chartLoading && (
              <div className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-white/60">
                <VromonCompassLoader size="card" label="Refreshing metrics..." />
              </div>
            )}
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={analytics?.series ?? []}
                margin={{ top: 16, right: 12, left: -8, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="vromonQueriesGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2F6B2F" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#2F6B2F" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#1F2A1F" strokeOpacity={0.07} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#557945', fontSize: 14 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={24}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#557945', fontSize: 14 }}
                  axisLine={false}
                  tickLine={false}
                  width={40}
                />
                <Tooltip content={<QueriesTooltip />} />
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke="#2F6B2F"
                  strokeWidth={3}
                  fill="url(#vromonQueriesGradient)"
                  activeDot={{ r: 6, fill: '#FFCB3D', stroke: '#FFFFFF', strokeWidth: 3 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="flex flex-col justify-between p-6 lg:col-span-4">
          <div>
            <h2 className="text-[24px] font-semibold tracking-tight text-[#131E14]">
              Popular interests
            </h2>
            <p className="mt-0.5 text-[14px] text-[#557945]">
              Top destination tag distribution
            </p>
          </div>

          {interests && interests.items.length > 0 ? (
            <>
              <div className="relative mx-auto my-2 h-[196px] w-full max-w-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={interests.items}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={62}
                      outerRadius={86}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {interests.items.map((entry, idx) => (
                        <Cell
                          key={entry.tag_id}
                          fill={DONUT_PALETTE[idx % DONUT_PALETTE.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip content={<InterestsTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[30px] font-bold leading-none text-[#131E14]">
                    {formatNumber(interests.total)}
                  </span>
                  <span className="mt-1 text-[14px] text-[#557945]">total tags</span>
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                {interests.items.map((item, idx) => (
                  <div key={item.tag_id} className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: DONUT_PALETTE[idx % DONUT_PALETTE.length],
                        }}
                      />
                      <span className="truncate text-[14px] font-medium text-[#1F2A1F]">
                        {item.name}
                      </span>
                    </div>
                    <span className="shrink-0 text-[14px] font-semibold text-[#1F2A1F]">
                      {item.percent}%
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <EmptyRow>No tag assignments recorded yet.</EmptyRow>
          )}
        </Card>
      </div>

      {/* Bottom Row: Recent activity + System health */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="flex flex-col justify-between p-6 lg:col-span-8">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Activity className="h-5 w-5 text-[#2F6B2F]" />
              <h2 className="text-[24px] font-semibold tracking-tight text-[#131E14]">
                Recent activity
              </h2>
            </div>
            <Link
              href="/admin/logs"
              className="text-[14px] font-semibold text-[#2F6B2F] transition hover:text-[#145219] hover:underline"
            >
              View all
            </Link>
          </div>

          {filteredQueries.length === 0 ? (
            <EmptyRow>
              {search
                ? 'No recent activity rows match your search filter.'
                : 'No trip evaluation queries logged yet.'}
            </EmptyRow>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#E5F0E0]">
                    <th className={thClass}>Time</th>
                    <th className={thClass}>Action</th>
                    <th className={thClass}>Origin</th>
                    <th className={thClass}>Destination</th>
                    <th className={`${thClass} text-right`}>Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5F0E0]">
                  {filteredQueries.slice(0, 6).map((q) => {
                    const ok = q.results_count > 0;
                    return (
                      <tr key={q.id} className="transition hover:bg-[#F6FAF3]">
                        <td className="whitespace-nowrap px-4 py-3.5 text-[14px] text-[#557945]">
                          {relativeTime(q.created_at)}
                        </td>
                        <td className="px-4 py-3.5 text-[14px] font-semibold text-[#1F2A1F]">
                          Trip evaluation
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-[14px] text-[#41493E]">
                          {q.starting_city}
                        </td>
                        <td className="px-4 py-3.5 text-[14px] font-medium text-[#1F2A1F]">
                          {q.top_match || '—'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right">
                          <StatusPill tone={ok ? 'success' : 'warning'}>
                            {ok ? 'Success' : 'Warning'}
                          </StatusPill>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="flex flex-col justify-between p-6 lg:col-span-4">
          <div>
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-[24px] font-semibold tracking-tight text-[#131E14]">
                System health
              </h2>
              <StatusPill tone={overallHealthy ? 'success' : 'warning'}>
                {overallHealthy ? 'Operational' : 'Degraded'}
              </StatusPill>
            </div>

            <div className="space-y-3">
              {/* Row 1: AI recommender */}
              <div className="flex items-center justify-between gap-3 rounded-[20px] bg-[#F6FAF3] px-4 py-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E5F0E0] text-[#2F6B2F]">
                    <Cpu className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-semibold text-[#1F2A1F]">
                      AI recommender
                    </p>
                    <p className="truncate text-[14px] text-[#557945]">
                      {health?.ai.avg_latency_ms != null
                        ? `${health.ai.avg_latency_ms}ms latency`
                        : health?.ai.configured
                          ? 'Configured & ready'
                          : 'API key unconfigured'}
                    </p>
                  </div>
                </div>
                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-[14px] font-semibold ${
                    aiHealthy
                      ? 'bg-[#E5F0E0] text-[#145219]'
                      : 'bg-[#FFF1C2] text-[#7A5A00]'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      aiHealthy ? 'bg-[#2F6B2F]' : 'bg-[#B27B00]'
                    }`}
                  />
                  {aiHealthy ? 'Operational' : 'Degraded'}
                </span>
              </div>

              {/* Row 2: API gateway */}
              <div className="flex items-center justify-between gap-3 rounded-[20px] bg-[#F6FAF3] px-4 py-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E5F0E0] text-[#2F6B2F]">
                    <Server className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-semibold text-[#1F2A1F]">
                      API gateway
                    </p>
                    <p className="truncate text-[14px] text-[#557945]">
                      {apiLatencyMs != null ? `${apiLatencyMs}ms` : '—'}
                      {health?.api.uptime_seconds != null
                        ? ` • ${formatUptime(health.api.uptime_seconds)} up`
                        : ''}
                    </p>
                  </div>
                </div>
                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-[14px] font-semibold ${
                    apiHealthy
                      ? 'bg-[#E5F0E0] text-[#145219]'
                      : 'bg-[#FFF1C2] text-[#7A5A00]'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      apiHealthy ? 'bg-[#2F6B2F]' : 'bg-[#B27B00]'
                    }`}
                  />
                  {apiHealthy ? 'Operational' : 'Degraded'}
                </span>
              </div>

              {/* Row 3: Database */}
              <div className="flex items-center justify-between gap-3 rounded-[20px] bg-[#F6FAF3] px-4 py-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E5F0E0] text-[#2F6B2F]">
                    <Database className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-semibold text-[#1F2A1F]">Database</p>
                    <p className="truncate text-[14px] text-[#557945]">
                      {health?.database.latency_ms != null
                        ? `${health.database.latency_ms}ms latency`
                        : 'Neon PostgreSQL'}
                    </p>
                  </div>
                </div>
                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-[14px] font-semibold ${
                    dbHealthy
                      ? 'bg-[#E5F0E0] text-[#145219]'
                      : 'bg-[#FFF1C2] text-[#7A5A00]'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      dbHealthy ? 'bg-[#2F6B2F]' : 'bg-[#B27B00]'
                    }`}
                  />
                  {dbHealthy ? 'Operational' : 'Degraded'}
                </span>
              </div>
            </div>
          </div>

          <SecondaryButton
            type="button"
            onClick={() => refreshHealth()}
            disabled={healthLoading}
            className="mt-5 w-full"
          >
            {healthLoading && <VromonCompassLoader size="inline" tone="green" />}
            <span>{healthLoading ? 'Running diagnostics...' : 'Run diagnostics'}</span>
          </SecondaryButton>
        </Card>
      </div>
    </div>
  );
}
