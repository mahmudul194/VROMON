'use client';

import { createContext, useContext } from 'react';
import type { AdminIdentity, HealthReport } from './admin-utils';

export interface AdminContextValue {
  admin: AdminIdentity;
  search: string;
  setSearch: (value: string) => void;
  health: HealthReport | null;
  /** Round trip time of the last GET /admin/health call, measured in the browser. */
  apiLatencyMs: number | null;
  healthLoading: boolean;
  healthError: boolean;
  refreshHealth: () => Promise<void>;
  logout: () => void;
}

export const AdminContext = createContext<AdminContextValue | null>(null);

export function useAdmin(): AdminContextValue {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used inside the admin console layout');
  return ctx;
}
