'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, FileText, RefreshCw } from 'lucide-react';
import { adminApiFetch } from '@/lib/api';
import { useAdmin } from '../_components/AdminContext';
import {
  errorMessage,
  formatDateTime,
  formatNumber,
  relativeTime,
} from '../_components/admin-utils';
import {
  Card,
  EmptyRow,
  LoadingBlock,
  Notice,
  PageHeader,
  Pagination,
  SecondaryButton,
  StatusPill,
  importTone,
  thClass,
} from '../_components/ui';

interface ImportLogRow {
  import_id: number;
  file_name: string;
  records_read: number;
  loaded: number;
  failed: number;
  status: string;
  errors?: string[];
  created_at: string;
}

interface ActivityLogRow {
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

const PAGE_SIZE = 10;

export default function AdminLogsPage() {
  const { search: globalSearch } = useAdmin();
  const [tab, setTab] = useState<'imports' | 'activity'>('imports');
  const [imports, setImports] = useState<ImportLogRow[]>([]);
  const [activity, setActivity] = useState<ActivityLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [page, setPage] = useState(1);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [imp, act] = await Promise.all([
        adminApiFetch<ImportLogRow[]>('/admin/import-logs'),
        adminApiFetch<ActivityLogRow[]>('/admin/activity?limit=200'),
      ]);
      setImports(imp);
      setActivity(act);
    } catch (err) {
      setError(errorMessage(err, 'Unable to load system logs.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  useEffect(() => {
    setPage(1);
  }, [tab, globalSearch]);

  const filteredImports = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return imports;
    return imports.filter(
      (i) => i.file_name.toLowerCase().includes(q) || i.status.toLowerCase().includes(q),
    );
  }, [imports, globalSearch]);

  const filteredActivity = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return activity;
    return activity.filter(
      (a) =>
        a.wishes.toLowerCase().includes(q) ||
        a.starting_city.toLowerCase().includes(q) ||
        (a.top_match || '').toLowerCase().includes(q),
    );
  }, [activity, globalSearch]);

  const activeTotal = tab === 'imports' ? filteredImports.length : filteredActivity.length;
  const importSlice = filteredImports.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const activitySlice = filteredActivity.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  if (loading && imports.length === 0 && activity.length === 0) {
    return <LoadingBlock label="Loading ingestion and planner logs..." />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ingestion Logs"
        chip={`${formatNumber(imports.length)} Imports • ${formatNumber(activity.length)} Queries`}
        subtitle="Audit JSON dataset ingestion batches and recent traveler planner queries"
        actions={
          <SecondaryButton onClick={loadLogs}>
            <RefreshCw className="h-4 w-4 text-[#2F6B2F]" />
            <span>Refresh Logs</span>
          </SecondaryButton>
        }
      />

      {error && (
        <Notice tone="error" onDismiss={() => setError('')}>
          {error}
        </Notice>
      )}

      <div className="inline-flex items-center gap-1 rounded-full bg-white p-1.5 shadow-soft">
        <button
          type="button"
          onClick={() => setTab('imports')}
          className={`h-10 rounded-full px-5 text-[14px] font-semibold transition ${
            tab === 'imports'
              ? 'bg-[#2F6B2F] text-white shadow-sm'
              : 'text-[#41493E] hover:bg-[#F6FAF3]'
          }`}
        >
          Dataset Ingestion Logs ({filteredImports.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('activity')}
          className={`h-10 rounded-full px-5 text-[14px] font-semibold transition ${
            tab === 'activity'
              ? 'bg-[#2F6B2F] text-white shadow-sm'
              : 'text-[#41493E] hover:bg-[#F6FAF3]'
          }`}
        >
          Planner Query History ({filteredActivity.length})
        </button>
      </div>

      <Card className="p-6">
        {tab === 'imports' ? (
          filteredImports.length === 0 ? (
            <EmptyRow>No dataset ingestion runs recorded yet.</EmptyRow>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#E5F0E0]">
                    <th className={thClass}>Batch File</th>
                    <th className={thClass}>Read</th>
                    <th className={thClass}>Loaded</th>
                    <th className={thClass}>Failed</th>
                    <th className={thClass}>Status</th>
                    <th className={thClass}>Timestamp</th>
                    <th className={`${thClass} text-right`}>Errors</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5F0E0]">
                  {importSlice.map((log) => {
                    const hasErrs = Array.isArray(log.errors) && log.errors.length > 0;
                    const expanded = expandedId === log.import_id;
                    return (
                      <React.Fragment key={log.import_id}>
                        <tr className="hover:bg-[#F6FAF3]">
                          <td className="px-4 py-3.5 text-[14px] font-semibold text-[#1F2A1F]">
                            <span className="inline-flex items-center gap-2">
                              <FileText className="h-4 w-4 text-[#2F6B2F]" />
                              {log.file_name}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-[14px]">{log.records_read}</td>
                          <td className="px-4 py-3.5 text-[14px] font-semibold text-[#145219]">
                            {log.loaded}
                          </td>
                          <td className="px-4 py-3.5 text-[14px] font-semibold text-[#B3261E]">
                            {log.failed}
                          </td>
                          <td className="px-4 py-3.5">
                            <StatusPill tone={importTone(log.status)}>{log.status}</StatusPill>
                          </td>
                          <td className="px-4 py-3.5 text-[14px] text-[#557945]">
                            {formatDateTime(log.created_at)}
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            {hasErrs ? (
                              <button
                                type="button"
                                onClick={() => setExpandedId(expanded ? null : log.import_id)}
                                className="inline-flex items-center gap-1 rounded-full bg-[#FBE4E4] px-3 py-1 text-[14px] font-semibold text-[#B3261E]"
                              >
                                <span>{log.errors!.length}</span>
                                {expanded ? (
                                  <ChevronUp className="h-4 w-4" />
                                ) : (
                                  <ChevronDown className="h-4 w-4" />
                                )}
                              </button>
                            ) : (
                              <span className="text-[14px] text-[#557945]">Clean</span>
                            )}
                          </td>
                        </tr>
                        {expanded && hasErrs && (
                          <tr className="bg-[#FBE4E4]/40">
                            <td colSpan={7} className="px-6 py-3 text-[14px] text-[#B3261E]">
                              <ul className="list-disc space-y-1 pl-4">
                                {log.errors!.map((e, i) => (
                                  <li key={i}>{e}</li>
                                ))}
                              </ul>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : filteredActivity.length === 0 ? (
          <EmptyRow>No planner queries match your search.</EmptyRow>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E5F0E0]">
                  <th className={thClass}>Time</th>
                  <th className={thClass}>Origin</th>
                  <th className={thClass}>Budget</th>
                  <th className={thClass}>Trip Size</th>
                  <th className={thClass}>Top Match</th>
                  <th className={thClass}>Latency</th>
                  <th className={thClass}>Prompt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5F0E0]">
                {activitySlice.map((q) => (
                  <tr key={q.id} className="hover:bg-[#F6FAF3]">
                    <td className="px-4 py-3.5 whitespace-nowrap text-[14px] text-[#557945]">
                      {relativeTime(q.created_at)}
                    </td>
                    <td className="px-4 py-3.5 text-[14px] font-semibold text-[#1F2A1F]">
                      {q.starting_city}
                    </td>
                    <td className="px-4 py-3.5 text-[14px] font-semibold text-[#2F6B2F]">
                      ৳{formatNumber(q.budget)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-[14px] text-[#41493E]">
                      {q.travelers}p • {q.days}d
                    </td>
                    <td className="px-4 py-3.5 text-[14px] font-medium text-[#1F2A1F]">
                      {q.top_match || '—'}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-[14px] text-[#41493E]">
                      {formatNumber(q.latency_ms)}ms
                    </td>
                    <td className="max-w-xs truncate px-4 py-3.5 text-[14px] text-[#41493E]">
                      {q.wishes}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={page}
          pageSize={PAGE_SIZE}
          total={activeTotal}
          noun={tab === 'imports' ? 'import batches' : 'queries'}
          onPage={setPage}
        />
      </Card>
    </div>
  );
}
