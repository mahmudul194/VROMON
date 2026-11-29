'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BadgeCheck, Search, ShieldCheck, Users } from 'lucide-react';
import { adminApiFetch } from '@/lib/api';
import { useAdmin } from '../_components/AdminContext';
import { errorMessage, formatDate, formatNumber, initialOf } from '../_components/admin-utils';
import {
  Card,
  EmptyRow,
  LoadingBlock,
  Notice,
  PageHeader,
  Pagination,
  StatusPill,
  thClass,
} from '../_components/ui';

interface UserRow {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'TRAVELER';
  is_verified: boolean;
  created_at: string;
  saved_trips: number;
}

const PAGE_SIZE = 10;

export default function AdminUsersPage() {
  const { search: globalSearch } = useAdmin();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'TRAVELER' | 'ADMIN'>('ALL');
  const [localSearch, setLocalSearch] = useState('');
  const [page, setPage] = useState(1);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await adminApiFetch<UserRow[]>('/admin/users');
      setUsers(list);
    } catch (err) {
      setError(errorMessage(err, 'Unable to load registered users.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const filtered = useMemo(() => {
    const q = (localSearch || globalSearch).trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
      );
    });
  }, [users, localSearch, globalSearch, roleFilter]);

  useEffect(() => {
    setPage(1);
  }, [localSearch, globalSearch, roleFilter]);

  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const summary = useMemo(() => {
    const verified = users.filter((u) => u.is_verified).length;
    const admins = users.filter((u) => u.role === 'ADMIN').length;
    const trips = users.reduce((s, u) => s + (u.saved_trips || 0), 0);
    return { total: users.length, verified, admins, trips };
  }, [users]);

  if (loading && users.length === 0) {
    return <LoadingBlock label="Loading registered users..." />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users"
        chip={`${formatNumber(users.length)} Accounts`}
        subtitle="Read-only directory of verified VROMON explorers and pre-provisioned system administrators"
      />

      {error && (
        <Notice tone="error" onDismiss={() => setError('')}>
          {error}
        </Notice>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5">
          <span className="text-[14px] font-medium text-[#41493E]">Total Accounts</span>
          <p className="mt-2 text-[36px] font-bold leading-none text-[#131E14]">
            {formatNumber(summary.total)}
          </p>
        </Card>
        <Card className="p-5">
          <span className="text-[14px] font-medium text-[#41493E]">Verified Emails</span>
          <p className="mt-2 text-[36px] font-bold leading-none text-[#2F6B2F]">
            {formatNumber(summary.verified)}
          </p>
        </Card>
        <Card className="p-5">
          <span className="text-[14px] font-medium text-[#41493E]">Administrators</span>
          <p className="mt-2 text-[36px] font-bold leading-none text-[#131E14]">
            {formatNumber(summary.admins)}
          </p>
        </Card>
        <Card className="p-5">
          <span className="text-[14px] font-medium text-[#41493E]">Saved Trips Total</span>
          <p className="mt-2 text-[36px] font-bold leading-none text-[#145219]">
            {formatNumber(summary.trips)}
          </p>
        </Card>
      </div>

      <Card className="p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[240px] flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#557945]" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search user name or email..."
              className="h-11 w-full rounded-full border border-[#D5E6CF] bg-[#F6FAF3] pl-11 pr-4 text-[14px] text-[#1F2A1F] outline-none focus:border-[#2F6B2F] focus:bg-white"
            />
          </div>

          <div className="flex items-center gap-1 rounded-full border border-[#D5E6CF] bg-[#F6FAF3] p-1">
            {(['ALL', 'TRAVELER', 'ADMIN'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`h-9 rounded-full px-4 text-[14px] font-semibold transition ${
                  roleFilter === r
                    ? 'bg-[#2F6B2F] text-white shadow-sm'
                    : 'text-[#41493E] hover:text-[#1F2A1F]'
                }`}
              >
                {r === 'ALL' ? 'All Roles' : r === 'ADMIN' ? 'Admins' : 'Travelers'}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyRow>No user accounts match your filter.</EmptyRow>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#E5F0E0]">
                    <th className={thClass}>Account</th>
                    <th className={thClass}>Role</th>
                    <th className={thClass}>Verification</th>
                    <th className={thClass}>Joined</th>
                    <th className={`${thClass} text-right`}>Saved Trips</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5F0E0]">
                  {pageRows.map((u) => (
                    <tr key={u.id} className="hover:bg-[#F6FAF3]">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[14px] font-bold ${
                              u.role === 'ADMIN'
                                ? 'bg-[#145219] text-[#FFCB3D]'
                                : 'bg-[#FFCB3D] text-[#1F2A1F]'
                            }`}
                          >
                            {initialOf(u.name)}
                          </div>
                          <div>
                            <p className="text-[15px] font-semibold text-[#1F2A1F]">{u.name}</p>
                            <p className="text-[14px] text-[#557945]">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusPill tone={u.role === 'ADMIN' ? 'warning' : 'success'}>
                          {u.role === 'ADMIN' ? (
                            <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
                          ) : (
                            <Users className="mr-1.5 h-3.5 w-3.5" />
                          )}
                          {u.role}
                        </StatusPill>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusPill tone={u.is_verified ? 'success' : 'neutral'}>
                          {u.is_verified && <BadgeCheck className="mr-1.5 h-3.5 w-3.5" />}
                          {u.is_verified ? 'Verified' : 'Pending OTP'}
                        </StatusPill>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-[14px] text-[#41493E]">
                        {formatDate(u.created_at)}
                      </td>
                      <td className="px-4 py-3.5 text-right text-[15px] font-bold text-[#1F2A1F]">
                        {formatNumber(u.saved_trips)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              total={filtered.length}
              noun="accounts"
              onPage={setPage}
            />
          </>
        )}
      </Card>
    </div>
  );
}
