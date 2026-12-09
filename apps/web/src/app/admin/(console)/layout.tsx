'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowUpRight,
  Bell,
  CloudSun,
  CloudUpload,
  Compass,
  FileEdit,
  FileText,
  LayoutGrid,
  LogOut,
  Menu,
  Search,
  Train,
  Users,
  X,
} from 'lucide-react';
import { adminApiFetch } from '@/lib/api';
import { VromonCompassLoader } from '@/components/VromonCompassLoader';
import { PageTransition } from '@/components/MotionPrimitives';
import { AdminContext, type AdminTab, VALID_ADMIN_TABS } from './_components/AdminContext';
import { initialOf, type AdminIdentity, type HealthReport } from './_components/admin-utils';

const NAV_ITEMS: { id: AdminTab; href: string; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'overview', href: '/admin?tab=overview', label: 'Overview', icon: LayoutGrid },
  { id: 'destinations', href: '/admin?tab=destinations', label: 'Destinations', icon: Compass },
  { id: 'transport', href: '/admin?tab=transport', label: 'Transport Tariffs', icon: Train },
  { id: 'climate', href: '/admin?tab=climate', label: 'Climate and Crowd', icon: CloudSun },
  { id: 'import', href: '/admin?tab=import', label: 'Dataset Import', icon: CloudUpload },
  { id: 'logs', href: '/admin?tab=logs', label: 'Ingestion Logs', icon: FileText },
  { id: 'users', href: '/admin?tab=users', label: 'Users', icon: Users },
  { id: 'cms', href: '/admin?tab=cms', label: 'CMS Management', icon: FileEdit },
];

function AdminTabUrlSync({
  pathname,
  onTabChange,
}: {
  pathname: string | null;
  onTabChange: (tab: AdminTab) => void;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (pathname !== '/admin') return;
    const raw = searchParams.get('tab') as AdminTab | null;
    if (raw && VALID_ADMIN_TABS.includes(raw)) {
      onTabChange(raw);
    } else {
      onTabChange('overview');
      router.replace('/admin?tab=overview', { scroll: false });
    }
  }, [pathname, searchParams, onTabChange, router]);

  return null;
}

export default function AdminConsoleLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const [admin, setAdmin] = useState<AdminIdentity | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTabState] = useState<AdminTab>('overview');
  const [search, setSearch] = useState('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const setActiveTab = useCallback(
    (tab: AdminTab) => {
      setActiveTabState(tab);
      router.push(`/admin?tab=${tab}`, { scroll: false });
    },
    [router],
  );

  const [health, setHealth] = useState<HealthReport | null>(null);
  const [apiLatencyMs, setApiLatencyMs] = useState<number | null>(null);
  const [healthLoading, setHealthLoading] = useState(false);
  const [healthError, setHealthError] = useState(false);

  const refreshHealth = useCallback(async () => {
    setHealthLoading(true);
    setHealthError(false);
    const started = typeof performance !== 'undefined' ? performance.now() : Date.now();
    try {
      const report = await adminApiFetch<HealthReport>('/admin/health');
      const elapsed =
        (typeof performance !== 'undefined' ? performance.now() : Date.now()) - started;
      setHealth(report);
      setApiLatencyMs(Math.max(1, Math.round(elapsed)));
    } catch {
      setHealthError(true);
    } finally {
      setHealthLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('vromon_admin_token');
      localStorage.removeItem('vromon_admin_user');
    }
    router.push('/admin/login');
  }, [router]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const token = localStorage.getItem('vromon_admin_token');
    if (!token) {
      router.replace('/admin/login');
      return;
    }

    let active = true;
    adminApiFetch<{ user: AdminIdentity }>('/auth/me')
      .then((res) => {
        if (!active) return;
        if (!res?.user || res.user.role !== 'ADMIN') {
          localStorage.removeItem('vromon_admin_token');
          localStorage.removeItem('vromon_admin_user');
          router.replace('/admin/login');
          return;
        }
        setAdmin(res.user);
        setCheckingAuth(false);
        refreshHealth();
      })
      .catch(() => {
        if (!active) return;
        localStorage.removeItem('vromon_admin_token');
        localStorage.removeItem('vromon_admin_user');
        router.replace('/admin/login');
      });

    return () => {
      active = false;
    };
  }, [router, refreshHealth]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleExpired = () => {
      router.replace('/admin/login');
    };
    window.addEventListener('vromon:admin-expired', handleExpired);
    return () => window.removeEventListener('vromon:admin-expired', handleExpired);
  }, [router]);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);

  const contextValue = useMemo(
    () =>
      admin
        ? {
            admin,
            activeTab,
            setActiveTab,
            search,
            setSearch,
            health,
            apiLatencyMs,
            healthLoading,
            healthError,
            refreshHealth,
            logout,
          }
        : null,
    [
      admin,
      activeTab,
      setActiveTab,
      search,
      health,
      apiLatencyMs,
      healthLoading,
      healthError,
      refreshHealth,
      logout,
    ],
  );

  if (checkingAuth || !admin || !contextValue) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#E5F0E0]">
        <VromonCompassLoader size="page" label="Loading Admin Console..." />
      </div>
    );
  }

  const adminInitial = initialOf(admin.name);
  const systemsHealthy = !healthError && (!health || health.status === 'ok');

  const isNavActive = (id: AdminTab) => {
    if (!pathname) return false;
    if (pathname === '/admin') return activeTab === id;
    return pathname === `/admin/${id}` || pathname.startsWith(`/admin/${id}/`);
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-white">
      <div>
        {/* Top 72px Brand Bar */}
        <div className="flex h-[72px] items-center justify-between border-b border-[#1F2A1F]/[0.07] px-5">
          <Link href="/admin?tab=overview" className="flex items-center">
            <img
              src="/vromon_logo.png"
              alt="VROMON"
              className="h-9 w-auto object-contain"
            />
          </Link>
          <span className="rounded-full bg-[#FFCB3D] px-2.5 py-0.5 text-[13px] font-bold uppercase tracking-[0.06em] text-[#1F2A1F]">
            ADMIN
          </span>
        </div>

        {/* Navigation Section */}
        <div className="px-6 pb-2 pt-5">
          <span className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[#557945]">
            NAVIGATION
          </span>
        </div>

        <nav className="flex flex-col gap-1.5 px-4" aria-label="Admin console navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item.id);
            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => {
                  setActiveTabState(item.id);
                  setMobileNavOpen(false);
                }}
                aria-current={active ? 'page' : undefined}
                className={`flex h-12 items-center gap-3 rounded-full px-4 text-[15px] transition-all ${
                  active
                    ? 'bg-[#2F6B2F] font-semibold text-white shadow-[0_6px_18px_rgba(47,107,47,0.22)]'
                    : 'font-medium text-[#41493E] hover:bg-[#F6FAF3] hover:text-[#1F2A1F]'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Public Website Link + Admin Identity Card */}
      <div className="space-y-3 p-4">
        <Link
          href="/"
          className="flex h-11 w-full items-center justify-between rounded-full border border-[#D5E6CF] bg-white px-4 text-[14px] font-semibold text-[#1F2A1F] transition hover:bg-[#F6FAF3]"
        >
          <span>Public Website</span>
          <ArrowUpRight className="h-4 w-4 text-[#2F6B2F]" />
        </Link>

        <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-[#D5E6CF] bg-[#F6FAF3] p-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#2F6B2F] text-[14px] font-bold text-white shadow-sm">
              {adminInitial}
            </div>
            <div className="min-w-0">
              <p className="truncate text-[14px] font-semibold leading-tight text-[#1F2A1F]">
                {admin.name}
              </p>
              <p className="mt-0.5 truncate text-[14px] leading-tight text-[#557945]">
                Administrator
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            title="Sign out"
            aria-label="Sign out of Admin Console"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#41493E] transition hover:bg-white hover:text-[#B3261E]"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <AdminContext.Provider value={contextValue}>
      <Suspense fallback={null}>
        <AdminTabUrlSync pathname={pathname} onTabChange={setActiveTabState} />
      </Suspense>
      <div className="min-h-screen bg-[#E5F0E0] text-[#1F2A1F]">
        {/* Desktop Fixed 260px Sidebar */}
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-[260px] border-r border-[#1F2A1F]/[0.07] bg-white shadow-[2px_0_24px_rgba(31,42,31,0.04)] lg:block">
          {renderSidebarContent()}
        </aside>

        {/* Mobile Drawer Sidebar */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="fixed inset-0 bg-[#1F2A1F]/35 backdrop-blur-sm"
              onClick={() => setMobileNavOpen(false)}
              aria-hidden="true"
            />
            <aside className="fixed inset-y-0 left-0 z-50 flex w-[272px] max-w-[85vw] flex-col overflow-hidden bg-white shadow-ambient">
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation menu"
                className="absolute right-3 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-[#F6FAF3] text-[#1F2A1F]"
              >
                <X className="h-4 w-4" />
              </button>
              {renderSidebarContent()}
            </aside>
          </div>
        )}

        {/* Sticky 72px Top Header */}
        <header className="sticky top-0 z-30 border-b border-[#1F2A1F]/[0.07] bg-white/95 backdrop-blur lg:pl-[260px]">
          <div className="mx-auto flex h-[72px] max-w-[1600px] items-center justify-between gap-4 px-6 xl:px-8">
            <div className="flex flex-1 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open navigation menu"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#D5E6CF] bg-[#F6FAF3] text-[#1F2A1F] lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>

              <div className="relative w-full max-w-[440px]">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#557945]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search destinations, tariffs, logs..."
                  aria-label="Global admin search"
                  className="h-11 w-full rounded-full border border-[#D5E6CF] bg-[#F6FAF3] pl-11 pr-9 text-[14px] font-medium text-[#1F2A1F] outline-none transition placeholder:text-[#7B8977] focus:border-[#2F6B2F] focus:bg-white focus:ring-2 focus:ring-[#2F6B2F]/20"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-[#557945] hover:bg-[#E5F0E0] hover:text-[#1F2A1F]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <button
                type="button"
                onClick={() => refreshHealth()}
                title="Refresh system health"
                className={`hidden items-center gap-2 rounded-full px-3.5 py-1.5 text-[14px] font-semibold transition sm:inline-flex ${
                  systemsHealthy
                    ? 'border border-[#2F6B2F]/20 bg-[#E5F0E0] text-[#145219] hover:bg-[#D5E6CF]'
                    : 'border border-[#FFCB3D]/50 bg-[#FFF1C2] text-[#7A5A00] hover:bg-[#FFDF97]'
                }`}
              >
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    systemsHealthy ? 'animate-pulse bg-[#2F6B2F]' : 'bg-[#B27B00]'
                  }`}
                />
                <span>{systemsHealthy ? 'All systems normal' : 'System degraded'}</span>
              </button>

              <Link
                href="/admin?tab=logs"
                title="View ingestion and activity logs"
                aria-label="View ingestion and activity logs"
                className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#D5E6CF] bg-[#F6FAF3] text-[#41493E] transition hover:bg-[#E5F0E0] hover:text-[#1F2A1F]"
              >
                <Bell className="h-5 w-5" />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full border border-white bg-[#FFCB3D]" />
              </Link>

              <div
                title={`${admin.name} (Administrator)`}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2F6B2F] text-[14px] font-bold text-white shadow-sm"
              >
                {adminInitial}
              </div>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <div className="lg:pl-[260px]">
          <div className="mx-auto w-full max-w-[1600px] p-6 xl:p-8">
            <PageTransition transitionKey={pathname === '/admin' ? `admin-${activeTab}` : pathname ?? 'admin'}>
              {children}
            </PageTransition>
          </div>
        </div>
      </div>
    </AdminContext.Provider>
  );
}
