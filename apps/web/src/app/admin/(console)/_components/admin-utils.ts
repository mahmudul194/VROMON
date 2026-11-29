import type { ReactNode } from 'react';

export interface AdminIdentity {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface HealthReport {
  status: 'ok' | 'degraded';
  checked_at: string;
  api: { status: string; uptime_seconds: number };
  database: { status: 'ok' | 'degraded' | 'down'; latency_ms: number | null };
  ai: {
    status: 'ok' | 'degraded';
    configured: boolean;
    avg_latency_ms: number | null;
    sample_size: number;
  };
}

export interface AdminDestination {
  destination_id: number;
  name: string;
  name_bn: string | null;
  district: string;
  division: string;
  description: string;
  latitude: number;
  longitude: number;
  cost_level: 'Low' | 'Medium' | 'High';
  best_months: number[];
  min_hours_needed: number;
  hotel_cost_per_room_night: number;
  food_cost_per_person_day: number;
  local_fees_per_person: number;
  image_url: string | null;
  updated_at: string;
  tags: string[];
}

export const MONTH_NAMES = [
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

export function initialOf(name?: string | null): string {
  const trimmed = (name || '').trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : 'A';
}

export function relativeTime(value: string | Date): string {
  const t = new Date(value).getTime();
  if (Number.isNaN(t)) return '';
  const diff = Math.max(0, Date.now() - t);
  const sec = Math.floor(diff / 1000);
  if (sec < 45) return 'Just now';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${Math.max(min, 1)}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}d ago`;
  return formatDate(value);
}

export function formatDate(value: string | Date): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(value: string | Date): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const date = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const time = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  return `${date}, ${time}`;
}

/** Stitch style "Today, 14:20" / "Yesterday, 18:05" / "Oct 24, 2024". */
export function formatUpdated(value: string | Date): { primary: string } {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return { primary: '' };
  const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const startToday = new Date();
  startToday.setHours(0, 0, 0, 0);
  const dayMs = 86400000;
  if (d.getTime() >= startToday.getTime()) return { primary: `Today, ${time}` };
  if (d.getTime() >= startToday.getTime() - dayMs) return { primary: `Yesterday, ${time}` };
  return { primary: formatDate(d) };
}

export function formatNumber(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '0';
  return n.toLocaleString('en-US');
}

export function formatUptime(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ${m % 60}m`;
  const d = Math.floor(h / 24);
  return `${d}d ${h % 24}h`;
}

export function downloadCsv(filename: string, rows: (string | number | null | undefined)[][]) {
  const escape = (cell: string | number | null | undefined) => {
    const s = cell === null || cell === undefined ? '' : String(cell);
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = rows.map((r) => r.map(escape).join(',')).join('\r\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function errorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const e = err as { message?: string | string[] } | undefined;
  if (Array.isArray(e?.message)) return e!.message.join(', ');
  return (e?.message as string) || fallback;
}

export type Children = { children: ReactNode };
