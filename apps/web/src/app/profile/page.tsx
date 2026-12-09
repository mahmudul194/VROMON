'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bell,
  BadgeCheck,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  Compass,
  Contact,
  Eye,
  EyeOff,
  KeyRound,
  Laptop,
  LayoutDashboard,
  LogOut,
  MailCheck,
  MapPin,
  Monitor,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Tag,
  Telescope,
  Trash2,
  User as UserIcon,
  Wallet,
  X,
} from 'lucide-react';
import { VromonCompassLoader } from '@/components/VromonCompassLoader';
import { apiFetch } from '@/lib/api';
import { useCatalogMeta } from '@/lib/catalog';
import { useAuth } from '@/context/AuthContext';

const CURRENCIES = [
  { code: 'BDT', label: 'BDT (৳) - Bangladeshi Taka' },
  { code: 'USD', label: 'USD ($) - US Dollar' },
  { code: 'EUR', label: 'EUR (€) - Euro' },
  { code: 'GBP', label: 'GBP (£) - British Pound' },
];

type NotifyKey = 'destination_matches' | 'route_advisories' | 'price_drops' | 'shared_views';

const DEFAULT_NOTIFY: Record<NotifyKey, boolean> = {
  destination_matches: true,
  route_advisories: true,
  price_drops: false,
  shared_views: true,
};

const NOTIFICATION_ROWS: {
  key: NotifyKey;
  title: string;
  body: string;
  icon: typeof Telescope;
  priority?: boolean;
}[] = [
  {
    key: 'destination_matches',
    title: 'New Destination Matches',
    body: 'Alert when algorithmic trip plans match your budget threshold and hill or coastal preferences.',
    icon: Telescope,
  },
  {
    key: 'route_advisories',
    title: 'Army Escort & Route Advisories',
    body: 'Instant alerts for Sajek, Bandarban, and Ruma convoy departures and road blockages.',
    icon: ShieldCheck,
    priority: true,
  },
  {
    key: 'price_drops',
    title: 'Price Drop & Seasonal Deals',
    body: 'Weekly curated digest of discounted tea estate eco-resorts and first-class rail tickets.',
    icon: Tag,
  },
  {
    key: 'shared_views',
    title: 'Shared Plan Views & Comments',
    body: 'Notify when fellow explorers open or copy a trip plan from your shared links.',
    icon: Share2,
  },
];

type TabId = 'overview' | 'profile' | 'preferences' | 'security' | 'notifications' | 'danger';

const NAV_ITEMS: {
  id: TabId;
  label: string;
  subtitle: string;
  icon: typeof LayoutDashboard;
  danger?: boolean;
}[] = [
  { id: 'overview', label: 'Overview', subtitle: 'Summary & quick stats', icon: LayoutDashboard },
  { id: 'profile', label: 'Public Profile', subtitle: 'Identity, city & bio', icon: UserIcon },
  { id: 'preferences', label: 'Travel & AI', subtitle: 'Budget & terrain fit', icon: SlidersHorizontal },
  { id: 'security', label: 'Security', subtitle: 'Password & sessions', icon: ShieldCheck },
  { id: 'notifications', label: 'Notifications', subtitle: 'Alerts & advisories', icon: Bell },
  { id: 'danger', label: 'Danger Zone', subtitle: 'Delete account', icon: AlertTriangle, danger: true },
];

interface FormState {
  name: string;
  city: string;
  bio: string;
  interests: string[];
  budget: number;
  currency: string;
  units: 'metric' | 'imperial';
  notify: Record<NotifyKey, boolean>;
  avatar: string | null;
}

function budgetFromTier(tier?: string | null) {
  if (tier === 'Low') return 8000;
  if (tier === 'High') return 30000;
  return 15000;
}

function formatMoney(value: number) {
  return `৳${value.toLocaleString('en-US')}`;
}

function describeSession() {
  if (typeof navigator === 'undefined') return { device: 'This device', Icon: Laptop };
  const ua = navigator.userAgent;
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /OPR\//.test(ua)
      ? 'Opera'
      : /Chrome\//.test(ua)
        ? 'Chrome'
        : /Firefox\//.test(ua)
          ? 'Firefox'
          : /Safari\//.test(ua)
            ? 'Safari'
            : 'Browser';
  const os = /Windows/.test(ua)
    ? 'Windows'
    : /Android/.test(ua)
      ? 'Android'
      : /iPhone|iPad/.test(ua)
        ? 'iOS'
        : /Mac OS X/.test(ua)
          ? 'macOS'
          : /Linux/.test(ua)
            ? 'Linux'
            : 'Device';
  const Icon = /Android|iPhone|iPad/.test(ua) ? Smartphone : /Windows/.test(ua) ? Monitor : Laptop;
  return { device: `${os} \u2022 ${browser}`, Icon };
}

function passwordStrength(pw: string) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  const label = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'][pw ? Math.max(score, 1) : 0];
  return { score, label };
}

function resizeAvatar(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Image processing is unavailable in this browser.'));
        return;
      }
      const side = Math.min(img.width, img.height);
      ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('That file could not be read as an image.'));
    };
    img.src = url;
  });
}

export default function ProfilePage() {
  const router = useRouter();
  const { user, loading, refreshUser, openLogoutModal, logout } = useAuth();
  const { meta: catalogMeta } = useCatalogMeta();
  const interestOptions = useMemo(() => {
    const normalized = catalogMeta.tags
      .filter((tag) => tag.toLowerCase() !== 'winter-optimal')
      .map((tag) =>
        tag.replace(/-/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase()),
      );
    return Array.from(new Set([...normalized, ...(user?.interests || [])]));
  }, [catalogMeta.tags, user?.interests]);

  const initial: FormState | null = useMemo(() => {
    if (!user) return null;
    return {
      name: user.name,
      city: user.preferred_city || 'Dhaka',
      bio: user.bio || '',
      interests: user.interests || [],
      budget: Math.min(
        40000,
        Math.max(5000, user.default_budget || budgetFromTier(user.budget_tier)),
      ),
      currency: user.currency || 'BDT',
      units: (user.unit_system as 'metric' | 'imperial') || 'metric',
      notify: { ...DEFAULT_NOTIFY, ...(user.notify_prefs || {}) },
      avatar: user.avatar_url || null,
    };
  }, [user]);

  const [form, setForm] = useState<FormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [avatarError, setAvatarError] = useState('');
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [mounted, setMounted] = useState(false);
  const [tripCount, setTripCount] = useState<number | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwStep, setPwStep] = useState<'idle' | 'current' | 'new' | 'confirm' | 'done'>('idle');
  const [showCurrPw, setShowCurrPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfPw, setShowConfPw] = useState(false);
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMessage, setPwMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [sessionMessage, setSessionMessage] = useState('');

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteSecret, setDeleteSecret] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
    if (typeof window !== 'undefined') {
      const tabParam = new URLSearchParams(window.location.search).get('tab') as TabId | null;
      if (tabParam && NAV_ITEMS.some((item) => item.id === tabParam)) {
        setActiveTab(tabParam);
      }
    }
  }, []);

  useEffect(() => {
    if (initial) setForm(initial);
  }, [initial]);

  useEffect(() => {
    if (!user) return;
    apiFetch<any[]>('/trips')
      .then((rows) => setTripCount(Array.isArray(rows) ? rows.length : 0))
      .catch(() => setTripCount(null));
  }, [user]);

  const changedSections = useMemo(() => {
    if (!form || !initial) return [] as string[];
    const out: string[] = [];
    if (
      form.name !== initial.name ||
      form.city !== initial.city ||
      form.bio !== initial.bio ||
      form.avatar !== initial.avatar
    )
      out.push('Profile');
    if (
      form.budget !== initial.budget ||
      form.currency !== initial.currency ||
      form.units !== initial.units ||
      [...form.interests].sort().join('|') !== [...initial.interests].sort().join('|')
    )
      out.push('Preferences');
    if (JSON.stringify(form.notify) !== JSON.stringify(initial.notify)) out.push('Notifications');
    return out;
  }, [form, initial]);

  const dirty = changedSections.length > 0;

  const patch = useCallback(<K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
  }, []);

  const handleSave = async () => {
    if (!form || !initial) return;
    if (form.name.trim().length < 2) {
      setSaveError('Full name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    setSaveError('');
    try {
      await apiFetch('/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          name: form.name.trim(),
          preferred_city: form.city,
          bio: form.bio,
          interests: form.interests,
          default_budget: form.budget,
          currency: form.currency,
          unit_system: form.units,
          notify_prefs: form.notify,
          ...(form.avatar !== initial.avatar ? { avatar_url: form.avatar } : {}),
        }),
      });
      await refreshUser();
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 3000);
    } catch (err: any) {
      setSaveError(err?.message || 'Could not save your changes. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarError('');
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      setAvatarError('Use a JPG, PNG or WebP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setAvatarError('Image must be under 5MB.');
      return;
    }
    try {
      patch('avatar', await resizeAvatar(file));
    } catch (err: any) {
      setAvatarError(err?.message || 'Could not process that image.');
    }
  };

  const resetPwWizard = (nextStep: 'idle' | 'current' = 'idle') => {
    setPwStep(nextStep);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setShowCurrPw(false);
    setShowNewPw(false);
    setShowConfPw(false);
    setPwMessage(null);
  };

  const handlePasswordStepOne = (e: React.FormEvent) => {
    e.preventDefault();
    setPwMessage(null);
    if (!currentPassword) {
      setPwMessage({ ok: false, text: 'Please enter your current password to continue.' });
      return;
    }
    setPwStep('new');
  };

  const handlePasswordStepTwo = (e: React.FormEvent) => {
    e.preventDefault();
    setPwMessage(null);
    if (newPassword.length < 6) {
      setPwMessage({ ok: false, text: 'New password must be at least 6 characters.' });
      return;
    }
    if (newPassword === currentPassword) {
      setPwMessage({ ok: false, text: 'New password must be different from your current password.' });
      return;
    }
    setPwStep('confirm');
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMessage(null);
    if (newPassword.length < 6) {
      setPwMessage({ ok: false, text: 'New password must be at least 6 characters.' });
      setPwStep('new');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwMessage({ ok: false, text: 'New password and confirmation do not match.' });
      return;
    }
    setPwBusy(true);
    try {
      const res = await apiFetch<{ message: string; access_token: string }>('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
      });
      if (res.access_token) localStorage.setItem('vromon_token', res.access_token);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwMessage({ ok: true, text: res.message });
      setPwStep('done');
    } catch (err: any) {
      const msg = err?.message || 'Could not update your password.';
      setPwMessage({ ok: false, text: msg });
      if (/current password is incorrect/i.test(msg)) {
        setPwStep('current');
      }
    } finally {
      setPwBusy(false);
    }
  };

  const handleLogoutOthers = async () => {
    setSessionMessage('');
    try {
      const res = await apiFetch<{ message: string; access_token: string }>('/auth/logout-all', {
        method: 'POST',
      });
      if (res.access_token) localStorage.setItem('vromon_token', res.access_token);
      setSessionMessage(res.message);
    } catch (err: any) {
      setSessionMessage(err?.message || 'Could not sign out other devices.');
    }
  };

  const handleDelete = async () => {
    setDeleteBusy(true);
    setDeleteError('');
    try {
      await apiFetch('/auth/account', {
        method: 'DELETE',
        body: JSON.stringify({ password: deleteSecret, confirm: deleteSecret }),
      });
      logout();
      router.push('/logged-out');
    } catch (err: any) {
      setDeleteError(err?.message || 'Could not delete the account.');
    } finally {
      setDeleteBusy(false);
    }
  };

  const selectTab = (tab: TabId) => {
    if (tab !== 'security') setPwStep('idle');
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (tab === 'overview') url.searchParams.delete('tab');
      else url.searchParams.set('tab', tab);
      window.history.replaceState({}, '', url.toString());
    }
  };

  if (loading || (user && !form)) {
    return (
      <VromonCompassLoader size="page" label="Loading explorer profile..." />
    );
  }

  if (!user || !form) {
    return (
      <div className="mx-auto max-w-md space-y-4 p-16 text-center">
        <h1 className="text-[36px] font-extrabold text-[#1F2A1F] md:text-[40px]">Sign in required</h1>
        <Link
          href="/login?next=/profile"
          className="inline-flex rounded-full bg-[#2F6B2F] px-6 py-2.5 text-[14px] font-bold text-white"
        >
          Log in
        </Link>
      </div>
    );
  }

  const strength = passwordStrength(newPassword);
  const session = describeSession();
  const SessionIcon = session.Icon;
  const avatarInitial = form.name.trim().charAt(0).toUpperCase() || 'V';
  const firstName = form.name.trim().split(/\s+/)[0] || 'Explorer';
  const enabledNotifyCount = Object.values(form.notify).filter(Boolean).length;
  const completedChecks = [
    Boolean(form.avatar),
    Boolean(form.city),
    form.bio.trim().length >= 8,
    form.interests.length > 0,
  ].filter(Boolean).length;
  const profileCompletion = Math.round((completedChecks / 4) * 100);
  const dirtyTabs: Partial<Record<TabId, boolean>> = {
    profile: changedSections.includes('Profile'),
    preferences: changedSections.includes('Preferences'),
    notifications: changedSections.includes('Notifications'),
  };
  const activeNavMeta = NAV_ITEMS.find((item) => item.id === activeTab) || NAV_ITEMS[0];
  const memberSince = user.created_at
    ? new Date(user.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    : '—';

  const Avatar = ({ size, text }: { size: string; text: string }) =>
    form.avatar ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={form.avatar} alt={form.name} className={`${size} rounded-full object-cover`} />
    ) : (
      <div
        className={`${size} flex select-none items-center justify-center rounded-full bg-[#FFCB3D] font-extrabold text-[#1F2A1F] ${text}`}
      >
        {avatarInitial}
      </div>
    );

  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-32 pt-6 sm:px-6 lg:px-10">
      {/* Compact Dashboard Header Bar */}
      <header className="mb-6 flex flex-col justify-between gap-4 rounded-[28px] border border-[#D5E6CF]/80 bg-white px-6 py-5 shadow-soft sm:flex-row sm:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[12px] font-bold uppercase tracking-[0.06em] text-[#557945]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF7E6] px-3 py-1 text-[#145219]">
              <span className="h-2 w-2 rounded-full bg-[#FFCB3D]" />
              Explorer Dashboard
            </span>
            <span>/</span>
            <span className={activeNavMeta.danger ? 'text-[#BA1A1A]' : 'text-[#2F6B2F]'}>
              {activeNavMeta.label}
            </span>
          </div>
          <h1 className="mt-2 text-[26px] font-extrabold tracking-[-0.02em] text-[#1F2A1F] sm:text-[32px]">
            {activeTab === 'overview' ? `Welcome back, ${firstName}` : activeNavMeta.label}
          </h1>
          <p className="mt-0.5 text-[14px] text-[#41493E]">
            {activeTab === 'overview'
              ? 'Manage your travel identity, AI preferences, account security, and alert controls from one workspace.'
              : activeNavMeta.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            href="/trips"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#D5E6CF] bg-[#F6FAF3] px-4 text-[14px] font-semibold text-[#1F2A1F] transition hover:bg-[#EAF7E6]"
          >
            <span>My Trips{tripCount !== null ? ` (${tripCount})` : ''}</span>
          </Link>
          <Link
            href="/plan"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#2F6B2F] px-4 text-[14px] font-semibold text-white shadow-sm transition hover:bg-[#145219]"
          >
            <Compass className="h-4 w-4 text-[#FFCB3D]" />
            <span>Plan a Trip</span>
          </Link>
        </div>
      </header>

      {/* Mobile / Tablet Option Switcher */}
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1 lg:hidden">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          const hasDirty = Boolean(dirtyTabs[item.id]);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => selectTab(item.id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-[14px] font-semibold transition ${
                active
                  ? item.danger
                    ? 'bg-[#BA1A1A] text-white'
                    : 'bg-[#2F6B2F] text-white shadow-sm'
                  : item.danger
                    ? 'border border-[#FFDAD6] bg-white text-[#BA1A1A]'
                    : 'border border-[#D5E6CF] bg-white text-[#1F2A1F]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
              {hasDirty && <span className="h-2 w-2 rounded-full bg-[#FFCB3D]" />}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
        {/* Left Sticky Dashboard Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="space-y-4 lg:sticky lg:top-24">
            <div className="rounded-[28px] border border-[#D5E6CF]/80 bg-white p-5 shadow-soft">
              {/* Compact Profile Header */}
              <div className="flex items-center gap-3 border-b border-[#EEF5EC] pb-4">
                <Avatar size="h-12 w-12 shrink-0" text="text-[18px]" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-bold text-[#1F2A1F]">{user.name}</p>
                  <p className="truncate text-[13px] text-[#557945]">{user.email}</p>
                  {user.is_verified && (
                    <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#EAF7E6] px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.04em] text-[#2F6B2F]">
                      <BadgeCheck className="h-3 w-3" />
                      Verified Explorer
                    </span>
                  )}
                </div>
              </div>

              {/* Navigation Sections */}
              <p className="mt-4 px-2 text-[11px] font-bold uppercase tracking-[0.08em] text-[#557945]">
                Workspace
              </p>
              <nav aria-label="Account dashboard sections" className="mt-2 space-y-1">
                {NAV_ITEMS.filter((i) => !i.danger).map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  const hasDirty = Boolean(dirtyTabs[item.id]);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectTab(item.id)}
                      className={`flex w-full items-center justify-between gap-2.5 rounded-2xl px-3.5 py-2.5 text-left text-[14px] font-semibold transition ${
                        active
                          ? 'bg-[#2F6B2F] text-white shadow-sm'
                          : 'text-[#1F2A1F] hover:bg-[#F6FAF3]'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon className="h-[18px] w-[18px] shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        {hasDirty && (
                          <span
                            title="Unsaved changes"
                            className="h-2 w-2 rounded-full bg-[#FFCB3D]"
                          />
                        )}
                        {item.id === 'notifications' && (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                              active ? 'bg-white/20 text-white' : 'bg-[#EEF5EC] text-[#2F6B2F]'
                            }`}
                          >
                            {enabledNotifyCount}/4
                          </span>
                        )}
                        {item.id === 'preferences' && form.interests.length > 0 && (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                              active ? 'bg-white/20 text-white' : 'bg-[#EEF5EC] text-[#2F6B2F]'
                            }`}
                          >
                            {form.interests.length}
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </nav>

              <div className="my-4 border-t border-[#EEF5EC]" />

              {/* Danger & Session Controls */}
              <div className="space-y-1">
                {NAV_ITEMS.filter((i) => i.danger).map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectTab(item.id)}
                      className={`flex w-full items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-left text-[14px] font-semibold transition ${
                        active
                          ? 'bg-[#FFDAD6] text-[#BA1A1A]'
                          : 'text-[#BA1A1A] hover:bg-[#FFDAD6]/45'
                      }`}
                    >
                      <Icon className="h-[18px] w-[18px] shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={openLogoutModal}
                  className="flex w-full items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-left text-[14px] font-semibold text-[#41493E] transition hover:bg-[#F6FAF3] hover:text-[#1F2A1F]"
                >
                  <LogOut className="h-[18px] w-[18px] shrink-0" />
                  <span>Log out</span>
                </button>
              </div>
            </div>

            {/* Explorer Meta Card */}
            <div className="rounded-[24px] border border-[#D5E6CF]/70 bg-[#F6FAF3] p-5">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-bold uppercase tracking-[0.06em] text-[#2F6B2F]">
                  Account Status
                </span>
                <span className="text-[12px] font-semibold text-[#557945]">{profileCompletion}% Ready</span>
              </div>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#D5E6CF]">
                <div
                  className="h-full rounded-full bg-[#2F6B2F] transition-all duration-300"
                  style={{ width: `${profileCompletion}%` }}
                />
              </div>
              <div className="mt-3 flex items-center gap-2 text-[13px] text-[#557945]">
                <Calendar className="h-4 w-4 shrink-0" />
                <span>Member since {memberSince}</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Right Active Workspace Panel — Renders ONLY Selected Option */}
        <main key={activeTab} className="vromon-modal-in space-y-6 lg:col-span-9">
          {/* OPTION 0: Overview Dashboard */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* 4 KPI Summary Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Link
                  href="/trips"
                  className="group rounded-[24px] border border-[#D5E6CF]/80 bg-white p-5 shadow-soft transition hover:border-[#2F6B2F]/40"
                >
                  <div className="flex items-center justify-between text-[12px] font-bold uppercase tracking-[0.06em] text-[#557945]">
                    <span>Saved Trips</span>
                    <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                  <p className="mt-2 text-[30px] font-extrabold text-[#1F2A1F]">
                    {tripCount ?? '—'}
                  </p>
                  <p className="mt-1 text-[13px] text-[#557945]">View itineraries &amp; shared links</p>
                </Link>

                <button
                  type="button"
                  onClick={() => selectTab('preferences')}
                  className="group rounded-[24px] border border-[#D5E6CF]/80 bg-white p-5 text-left shadow-soft transition hover:border-[#2F6B2F]/40"
                >
                  <div className="flex items-center justify-between text-[12px] font-bold uppercase tracking-[0.06em] text-[#557945]">
                    <span>Default Budget</span>
                    <Wallet className="h-4 w-4 text-[#2F6B2F]" />
                  </div>
                  <p className="mt-2 text-[28px] font-extrabold text-[#2F6B2F]">
                    {formatMoney(form.budget)}
                  </p>
                  <p className="mt-1 text-[13px] text-[#557945]">
                    {form.currency} &bull; {form.units === 'metric' ? 'Metric' : 'Imperial'}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => selectTab('profile')}
                  className="group rounded-[24px] border border-[#D5E6CF]/80 bg-white p-5 text-left shadow-soft transition hover:border-[#2F6B2F]/40"
                >
                  <div className="flex items-center justify-between text-[12px] font-bold uppercase tracking-[0.06em] text-[#557945]">
                    <span>Departure Hub</span>
                    <MapPin className="h-4 w-4 text-[#2F6B2F]" />
                  </div>
                  <p className="mt-2 truncate text-[26px] font-extrabold text-[#1F2A1F]">
                    {form.city}
                  </p>
                  <p className="mt-1 text-[13px] text-[#557945]">Used for transit fare &amp; time math</p>
                </button>

                <button
                  type="button"
                  onClick={() => selectTab('notifications')}
                  className="group rounded-[24px] border border-[#D5E6CF]/80 bg-white p-5 text-left shadow-soft transition hover:border-[#2F6B2F]/40"
                >
                  <div className="flex items-center justify-between text-[12px] font-bold uppercase tracking-[0.06em] text-[#557945]">
                    <span>Active Alerts</span>
                    <Bell className="h-4 w-4 text-[#9A6B00]" />
                  </div>
                  <p className="mt-2 text-[30px] font-extrabold text-[#1F2A1F]">
                    {enabledNotifyCount}
                    <span className="text-[16px] font-semibold text-[#557945]"> / 4</span>
                  </p>
                  <p className="mt-1 text-[13px] text-[#557945]">Safety, weather &amp; route bulletins</p>
                </button>
              </div>

              {/* 2-Column Workspace Snapshot */}
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                <div className="rounded-[28px] border border-[#D5E6CF]/80 bg-white p-6 shadow-soft sm:p-7 xl:col-span-7">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <Avatar size="h-16 w-16 shrink-0" text="text-[26px]" />
                      <div className="min-w-0">
                        <h2 className="truncate text-[20px] font-bold text-[#1F2A1F]">{form.name}</h2>
                        <p className="text-[14px] text-[#557945]">
                          Departs from {form.city}, Bangladesh
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => selectTab('profile')}
                      className="shrink-0 rounded-full bg-[#EAF7E6] px-4 py-2 text-[13px] font-bold text-[#145219] transition hover:bg-[#D5E6CF]"
                    >
                      Edit Profile
                    </button>
                  </div>

                  <p className="mt-5 rounded-2xl bg-[#F6FAF3] p-4 text-[14px] leading-relaxed text-[#41493E]">
                    {form.bio.trim() || 'No expedition bio added yet. Add a short intro in Public Profile so shared trips carry your travel vibe.'}
                  </p>

                  <div className="mt-5">
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-bold uppercase tracking-[0.06em] text-[#557945]">
                        Selected Travel Affinities
                      </span>
                      <button
                        type="button"
                        onClick={() => selectTab('preferences')}
                        className="text-[13px] font-semibold text-[#2F6B2F] hover:underline"
                      >
                        Customize
                      </button>
                    </div>
                    {form.interests.length > 0 ? (
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {form.interests.map((item) => (
                          <span
                            key={item}
                            className="rounded-full bg-[#EEF5EC] px-3.5 py-1.5 text-[13px] font-semibold text-[#145219]"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-2 text-[14px] text-[#557945]">
                        No terrain tags selected yet — add affinities to calibrate AI recommendations.
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-4 rounded-[28px] border border-[#D5E6CF]/80 bg-white p-6 shadow-soft sm:p-7 xl:col-span-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[18px] font-bold text-[#1F2A1F]">Session &amp; Shortcuts</h2>
                    <button
                      type="button"
                      onClick={() => selectTab('security')}
                      className="text-[13px] font-semibold text-[#2F6B2F] hover:underline"
                    >
                      Security
                    </button>
                  </div>

                  <div className="flex items-center gap-3 rounded-2xl bg-[#F6FAF3] p-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#2F6B2F] shadow-sm">
                      <SessionIcon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-bold text-[#1F2A1F]">{session.device}</p>
                      <p className="text-[12px] text-[#557945]">Current active session &bull; Encrypted</p>
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    <Link
                      href="/plan"
                      className="flex items-center justify-between rounded-2xl bg-[#EEF5EC] px-4 py-3 text-[14px] font-semibold text-[#1F2A1F] transition hover:bg-[#D5E6CF]"
                    >
                      <span>Start new AI trip recommendation</span>
                      <ArrowUpRight className="h-4 w-4 text-[#2F6B2F]" />
                    </Link>
                    <Link
                      href="/compare"
                      className="flex items-center justify-between rounded-2xl bg-[#F6FAF3] px-4 py-3 text-[14px] font-semibold text-[#1F2A1F] transition hover:bg-[#EAF7E6]"
                    >
                      <span>Compare two Bangladesh destinations</span>
                      <ArrowUpRight className="h-4 w-4 text-[#2F6B2F]" />
                    </Link>
                    <Link
                      href="/explore"
                      className="flex items-center justify-between rounded-2xl bg-[#F6FAF3] px-4 py-3 text-[14px] font-semibold text-[#1F2A1F] transition hover:bg-[#EAF7E6]"
                    >
                      <span>Browse all 64 district guides</span>
                      <ArrowUpRight className="h-4 w-4 text-[#2F6B2F]" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* OPTION 1: Public Profile */}
          {activeTab === 'profile' && (
          <section className="rounded-[28px] border border-[#D5E6CF]/80 bg-white p-7 shadow-soft md:p-9">
            <div className="flex items-center gap-2.5">
              <Contact className="h-6 w-6 text-[#2F6B2F]" />
              <h2 className="text-[24px] font-semibold text-[#1F2A1F]">Public Profile</h2>
            </div>
            <p className="mt-1 text-[16px] text-[#41493E]">
              Information visible across your shared trip plans and co-curated journeys.
            </p>

            <div className="mt-8 flex flex-col gap-6 rounded-2xl bg-[#F6FAF3] p-6 sm:flex-row sm:items-center">
              <div className="relative shrink-0">
                <Avatar size="h-24 w-24" text="text-[40px]" />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  aria-label="Change profile photo"
                  className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full bg-[#2F6B2F] text-white shadow-sm"
                >
                  <Camera className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="rounded-full bg-[#2F6B2F] px-6 py-3 text-[15px] font-semibold text-white shadow-sm transition hover:bg-[#145219]"
                  >
                    Upload photo
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAvatarError('');
                      patch('avatar', null);
                    }}
                    disabled={!form.avatar}
                    className="rounded-full bg-[#E5F0E0] px-6 py-3 text-[15px] font-semibold text-[#1F2A1F] transition hover:bg-[#D5E6CF] disabled:opacity-50"
                  >
                    Remove
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={handleAvatarFile}
                  />
                </div>
                <p className="text-[14px] text-[#557945]">
                  JPG, PNG or WebP under 5MB. It is cropped to a square automatically.
                </p>
                {avatarError && (
                  <p className="flex items-center gap-1.5 text-[14px] font-semibold text-[#BA1A1A]">
                    <AlertCircle className="h-4 w-4" />
                    {avatarError}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label htmlFor="full-name" className="text-[15px] font-semibold text-[#1F2A1F]">
                  Full Name
                </label>
                <input
                  id="full-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => patch('name', e.target.value)}
                  className="w-full rounded-2xl bg-[#F6FAF3] px-5 py-4 text-[16px] text-[#1F2A1F] focus:outline-none focus:ring-2 focus:ring-[#2F6B2F]"
                />
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="email" className="text-[15px] font-semibold text-[#1F2A1F]">
                    Email Address
                  </label>
                  {user.is_verified && (
                    <span className="inline-flex items-center gap-1 text-[13px] font-semibold uppercase tracking-[0.06em] text-[#2F6B2F]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Verified
                    </span>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="email"
                    type="email"
                    value={user.email}
                    readOnly
                    className="w-full cursor-not-allowed rounded-2xl bg-[#F6FAF3] py-4 pl-5 pr-12 text-[16px] text-[#41493E] focus:outline-none"
                  />
                  <MailCheck className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#2F6B2F]" />
                </div>
              </div>

              <div className="flex flex-col gap-2 md:col-span-2">
                <label htmlFor="home-city" className="text-[15px] font-semibold text-[#1F2A1F]">
                  Home City / Departure Point
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#557945]" />
                  <select
                    id="home-city"
                    value={form.city}
                    onChange={(e) => patch('city', e.target.value)}
                    className="w-full cursor-pointer appearance-none rounded-2xl bg-[#F6FAF3] py-4 pl-12 pr-12 text-[16px] text-[#1F2A1F] focus:outline-none focus:ring-2 focus:ring-[#2F6B2F]"
                  >
                    {catalogMeta.starting_cities.map((c) => (
                      <option key={c} value={c}>
                        {c}, Bangladesh
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#557945]" />
                </div>
              </div>

              <div className="flex flex-col gap-2 md:col-span-2">
                <label htmlFor="bio" className="text-[15px] font-semibold text-[#1F2A1F]">
                  Bio &amp; Expedition Style
                </label>
                <textarea
                  id="bio"
                  rows={3}
                  maxLength={240}
                  value={form.bio}
                  onChange={(e) => patch('bio', e.target.value)}
                  placeholder="Tell fellow explorers what kind of trips you love."
                  className="w-full resize-none rounded-2xl bg-[#F6FAF3] p-5 text-[16px] text-[#1F2A1F] placeholder:text-[#557945]/60 focus:outline-none focus:ring-2 focus:ring-[#2F6B2F]"
                />
                <span className="text-right text-[14px] text-[#557945]">{form.bio.length} / 240 characters</span>
              </div>
            </div>
          </section>
          )}

          {/* OPTION 2: Travel & AI Preferences */}
          {activeTab === 'preferences' && (
          <section className="rounded-[28px] border border-[#D5E6CF]/80 bg-white p-7 shadow-soft md:p-9">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-6 w-6 text-[#2F6B2F]" />
              <h2 className="text-[24px] font-semibold text-[#1F2A1F]">Travel &amp; AI Preferences</h2>
            </div>
            <p className="mt-1 text-[16px] text-[#41493E]">
              Fine-tune destination recommendations, geography affinity, and budget constraints.
            </p>

            <div className="mt-8 flex flex-col gap-8">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-[15px] font-semibold text-[#1F2A1F]">Terrain &amp; Activity Affinities</span>
                  <span className="text-[14px] font-semibold text-[#2F6B2F]">{form.interests.length} Selected</span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {interestOptions.map((item) => {
                    const on = form.interests.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        aria-pressed={on}
                        onClick={() =>
                          patch(
                            'interests',
                            on ? form.interests.filter((i) => i !== item) : [...form.interests, item],
                          )
                        }
                        className={`inline-flex items-center gap-2 rounded-full px-5 py-3 text-[15px] font-semibold transition ${
                          on
                            ? 'bg-[#2F6B2F] text-white shadow-sm'
                            : 'bg-[#EEF5EC] text-[#1F2A1F] hover:bg-[#D5E6CF]'
                        }`}
                      >
                        {on && <Check className="h-[18px] w-[18px]" />}
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-4 rounded-2xl bg-[#F6FAF3] p-6">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <span className="block text-[15px] font-semibold text-[#1F2A1F]">Default Trip Budget (৳)</span>
                    <span className="text-[14px] text-[#557945]">
                      Pre-fills Plan &amp; the home search, and flags Fits / Tight / Over budget badges
                    </span>
                  </div>
                  <div className="shrink-0 rounded-full bg-white px-4 py-2 shadow-sm">
                    <span className="text-[24px] font-bold text-[#2F6B2F]">{formatMoney(form.budget)}</span>{' '}
                    <span className="text-[14px] text-[#557945]">/ trip</span>
                  </div>
                </div>
                <div className="pt-1">
                  <input
                    type="range"
                    min={5000}
                    max={40000}
                    step={1000}
                    value={form.budget}
                    onChange={(e) => patch('budget', Number(e.target.value))}
                    aria-label="Default trip budget"
                    className="h-3 w-full cursor-pointer appearance-none rounded-lg bg-[#D5E6CF] accent-[#FFCB3D]"
                  />
                  <div className="mt-2 flex justify-between text-[14px] text-[#557945]">
                    <span>৳5,000 (Backpacker)</span>
                    <span>৳20,000 (Comfort)</span>
                    <span>৳40,000+ (Luxury)</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <label htmlFor="currency" className="text-[15px] font-semibold text-[#1F2A1F]">
                    Display Currency
                  </label>
                  <div className="relative">
                    <select
                      id="currency"
                      value={form.currency}
                      onChange={(e) => patch('currency', e.target.value)}
                      className="w-full cursor-pointer appearance-none rounded-2xl bg-[#F6FAF3] px-5 py-4 pr-12 text-[16px] text-[#1F2A1F] focus:outline-none focus:ring-2 focus:ring-[#2F6B2F]"
                    >
                      {CURRENCIES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#557945]" />
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-[15px] font-semibold text-[#1F2A1F]">Measurement System</span>
                  <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[#F6FAF3] p-1.5">
                    {(
                      [
                        { id: 'metric', label: 'Metric (km, °C)' },
                        { id: 'imperial', label: 'Imperial (mi, °F)' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => patch('units', opt.id)}
                        className={`rounded-xl py-3 text-[15px] font-semibold transition ${
                          form.units === opt.id
                            ? 'bg-[#2F6B2F] text-white shadow-sm'
                            : 'text-[#1F2A1F] hover:bg-[#E5F0E0]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>
          )}

          {/* OPTION 3: Security & Access */}
          {activeTab === 'security' && (
          <section className="rounded-[28px] border border-[#D5E6CF]/80 bg-white p-7 shadow-soft md:p-9">
            {pwStep === 'idle' ? (
              <>
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="h-6 w-6 text-[#2F6B2F]" />
                  <h2 className="text-[24px] font-semibold text-[#1F2A1F]">Security &amp; Access</h2>
                </div>
                <p className="mt-1 text-[16px] text-[#41493E]">
                  Manage your credentials, authentication methods, and active browser sessions.
                </p>

                {/* Clean Password Trigger Card */}
                <div className="mt-8 flex flex-col justify-between gap-4 rounded-2xl border border-[#E5F0E0] bg-[#F6FAF3] p-5 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-[#9A6B00] shadow-sm">
                      <KeyRound className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-[16px] font-bold text-[#1F2A1F]">Password &amp; Credentials</h3>
                      <p className="mt-0.5 text-[14px] text-[#41493E]">
                        Want to change the password? Verify your current passphrase in a quick guided flow.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => resetPwWizard('current')}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#2F6B2F] px-5 py-2.5 text-[14px] font-semibold text-white shadow-sm transition hover:bg-[#145219]"
                  >
                    <span>Click here to change</span>
                    <ArrowRight className="h-4 w-4 text-[#FFCB3D]" />
                  </button>
                </div>

                <div className="mt-8 flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="flex items-center gap-2 text-[16px] font-semibold text-[#1F2A1F]">
                      <Monitor className="h-5 w-5 text-[#2F6B2F]" />
                      Active Authenticated Sessions
                    </h3>
                    <button
                      type="button"
                      onClick={handleLogoutOthers}
                      className="text-[15px] font-semibold text-[#BA1A1A] hover:underline"
                    >
                      Log out all other devices
                    </button>
                  </div>

                  <div className="flex items-center justify-between rounded-2xl bg-[#F6FAF3] p-4">
                    <div className="flex items-center gap-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#2F6B2F] shadow-sm">
                        <SessionIcon className="h-6 w-6" />
                      </div>
                      <div className="flex flex-col">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[16px] font-semibold text-[#1F2A1F]">{session.device}</span>
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5F0E0] px-2.5 py-0.5 text-[13px] font-semibold text-[#145219]">
                            <span className="h-2 w-2 rounded-full bg-[#2F6B2F]" />
                            Current Session
                          </span>
                        </div>
                        <span className="text-[14px] text-[#557945]">This browser &bull; signed in with {user.email}</span>
                      </div>
                    </div>
                    <span className="px-4 text-[15px] font-semibold text-[#2F6B2F]">Active now</span>
                  </div>

                  {sessionMessage && (
                    <p className="flex items-center gap-2 text-[15px] font-semibold text-[#2F6B2F]">
                      <CheckCircle2 className="h-4 w-4" />
                      {sessionMessage}
                    </p>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={openLogoutModal}
                      className="rounded-full bg-[#E5F0E0] px-5 py-2.5 text-[15px] font-semibold text-[#1F2A1F] transition hover:bg-[#D5E6CF]"
                    >
                      Log out of this device
                    </button>
                  </div>
                </div>
              </>
            ) : (
              /* Dedicated Step-by-Step Password Change View */
              <div key={pwStep} className="vromon-modal-in mx-auto max-w-xl py-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => resetPwWizard('idle')}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#F6FAF3] px-3.5 py-1.5 text-[13px] font-bold text-[#1F2A1F] transition hover:bg-[#EAF7E6]"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back to Security</span>
                  </button>

                  {pwStep !== 'done' && (
                    <div className="flex items-center gap-2">
                      {(
                        [
                          { id: 'current', num: 1, label: 'Current' },
                          { id: 'new', num: 2, label: 'New' },
                          { id: 'confirm', num: 3, label: 'Confirm' },
                        ] as const
                      ).map((s, idx) => {
                        const order = { current: 1, new: 2, confirm: 3 }[pwStep];
                        const isActive = order === s.num;
                        const isComplete = order > s.num;
                        return (
                          <div key={s.id} className="flex items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold ${
                                isActive
                                  ? 'bg-[#2F6B2F] text-white'
                                  : isComplete
                                    ? 'bg-[#EAF7E6] text-[#145219]'
                                    : 'bg-[#F6FAF3] text-[#557945]'
                              }`}
                            >
                              {isComplete ? <Check className="h-3 w-3" /> : <span>{s.num}.</span>}
                              <span>{s.label}</span>
                            </span>
                            {idx < 2 && <span className="h-px w-3 bg-[#D5E6CF]" />}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Step 1: Enter Current Password */}
                {pwStep === 'current' && (
                  <form onSubmit={handlePasswordStepOne} className="mt-7 space-y-5">
                    <div>
                      <span className="text-[12px] font-bold uppercase tracking-[0.06em] text-[#557945]">
                        Step 1 of 3
                      </span>
                      <h2 className="mt-1 text-[24px] font-bold text-[#1F2A1F]">
                        Verify your current password
                      </h2>
                      <p className="mt-1 text-[15px] text-[#41493E]">
                        Enter your existing password first so we can verify it&apos;s really you.
                      </p>
                    </div>

                    <div className="flex flex-col gap-2">
                      <label htmlFor="wizard-curr-pass" className="text-[14px] font-semibold text-[#1F2A1F]">
                        Current Password
                      </label>
                      <div className="relative">
                        <input
                          id="wizard-curr-pass"
                          type={showCurrPw ? 'text' : 'password'}
                          autoComplete="current-password"
                          autoFocus
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          placeholder="Enter current password"
                          className="w-full rounded-2xl bg-[#F6FAF3] py-4 pl-5 pr-12 text-[16px] text-[#1F2A1F] placeholder:text-[#557945]/60 focus:outline-none focus:ring-2 focus:ring-[#2F6B2F]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowCurrPw((v) => !v)}
                          aria-label={showCurrPw ? 'Hide password' : 'Show password'}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-[#557945] hover:text-[#1F2A1F]"
                        >
                          {showCurrPw ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                        </button>
                      </div>
                      <div className="flex justify-end">
                        <Link
                          href="/forgot-password"
                          className="text-[13px] font-semibold text-[#2F6B2F] hover:underline"
                        >
                          Signed in with Google or forgot password?
                        </Link>
                      </div>
                    </div>

                    {pwMessage && (
                      <p className="flex items-center gap-2 text-[14px] font-semibold text-[#BA1A1A]">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        {pwMessage.text}
                      </p>
                    )}

                    <div className="flex items-center justify-end gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => resetPwWizard('idle')}
                        className="rounded-full border border-[#D5E6CF] px-5 py-2.5 text-[14px] font-semibold text-[#41493E] hover:bg-[#F6FAF3]"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={!currentPassword}
                        className="inline-flex items-center gap-2 rounded-full bg-[#2F6B2F] px-6 py-2.5 text-[14px] font-semibold text-white shadow-sm transition hover:bg-[#145219] disabled:opacity-55"
                      >
                        <span>Continue</span>
                        <ArrowRight className="h-4 w-4 text-[#FFCB3D]" />
                      </button>
                    </div>
                  </form>
                )}

                {/* Step 2: Create New Password */}
                {pwStep === 'new' && (
                  <form onSubmit={handlePasswordStepTwo} className="mt-7 space-y-5">
                    <div>
                      <span className="text-[12px] font-bold uppercase tracking-[0.06em] text-[#557945]">
                        Step 2 of 3
                      </span>
                      <h2 className="mt-1 text-[24px] font-bold text-[#1F2A1F]">
                        Create a strong new password
                      </h2>
                      <p className="mt-1 text-[15px] text-[#41493E]">
                        Choose a unique passphrase with at least 6 characters (8+ with numbers &amp; symbols recommended).
                      </p>
                    </div>

                    <div className="flex flex-col gap-2">
                      <label htmlFor="wizard-new-pass" className="text-[14px] font-semibold text-[#1F2A1F]">
                        New Password
                      </label>
                      <div className="relative">
                        <input
                          id="wizard-new-pass"
                          type={showNewPw ? 'text' : 'password'}
                          autoComplete="new-password"
                          autoFocus
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Enter new password"
                          className="w-full rounded-2xl bg-[#F6FAF3] py-4 pl-5 pr-12 text-[16px] text-[#1F2A1F] placeholder:text-[#557945]/60 focus:outline-none focus:ring-2 focus:ring-[#2F6B2F]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPw((v) => !v)}
                          aria-label={showNewPw ? 'Hide password' : 'Show password'}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-[#557945] hover:text-[#1F2A1F]"
                        >
                          {showNewPw ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 rounded-2xl bg-[#F6FAF3] p-4">
                      <div className="flex gap-1">
                        {[0, 1, 2, 3].map((i) => (
                          <span
                            key={i}
                            className={`h-2 w-7 rounded-full ${
                              newPassword && i < strength.score
                                ? 'bg-[#2F6B2F]'
                                : i === strength.score && newPassword
                                  ? 'bg-[#FFCB3D]'
                                  : 'bg-[#D5E6CF]'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-[14px] font-semibold text-[#2F6B2F]">
                        {newPassword ? `${strength.label} strength` : 'Choose a strong password'}
                      </span>
                    </div>

                    {pwMessage && (
                      <p className="flex items-center gap-2 text-[14px] font-semibold text-[#BA1A1A]">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        {pwMessage.text}
                      </p>
                    )}

                    <div className="flex items-center justify-between gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPwMessage(null);
                          setPwStep('current');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#D5E6CF] px-5 py-2.5 text-[14px] font-semibold text-[#41493E] hover:bg-[#F6FAF3]"
                      >
                        <ArrowLeft className="h-4 w-4" />
                        <span>Back</span>
                      </button>
                      <button
                        type="submit"
                        disabled={!newPassword}
                        className="inline-flex items-center gap-2 rounded-full bg-[#2F6B2F] px-6 py-2.5 text-[14px] font-semibold text-white shadow-sm transition hover:bg-[#145219] disabled:opacity-55"
                      >
                        <span>Continue</span>
                        <ArrowRight className="h-4 w-4 text-[#FFCB3D]" />
                      </button>
                    </div>
                  </form>
                )}

                {/* Step 3: Confirm & Submit */}
                {pwStep === 'confirm' && (
                  <form onSubmit={handlePasswordUpdate} className="mt-7 space-y-5">
                    <div>
                      <span className="text-[12px] font-bold uppercase tracking-[0.06em] text-[#557945]">
                        Step 3 of 3
                      </span>
                      <h2 className="mt-1 text-[24px] font-bold text-[#1F2A1F]">
                        Confirm &amp; update password
                      </h2>
                      <p className="mt-1 text-[15px] text-[#41493E]">
                        Re-enter your new password once more to save changes and sign out all other devices.
                      </p>
                    </div>

                    <div className="flex flex-col gap-2">
                      <label htmlFor="wizard-confirm-pass" className="text-[14px] font-semibold text-[#1F2A1F]">
                        Confirm New Password
                      </label>
                      <div className="relative">
                        <input
                          id="wizard-confirm-pass"
                          type={showConfPw ? 'text' : 'password'}
                          autoComplete="new-password"
                          autoFocus
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Repeat new password"
                          className="w-full rounded-2xl bg-[#F6FAF3] py-4 pl-5 pr-12 text-[16px] text-[#1F2A1F] placeholder:text-[#557945]/60 focus:outline-none focus:ring-2 focus:ring-[#2F6B2F]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfPw((v) => !v)}
                          aria-label={showConfPw ? 'Hide password' : 'Show password'}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-[#557945] hover:text-[#1F2A1F]"
                        >
                          {showConfPw ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                        </button>
                      </div>
                      {confirmPassword && (
                        <p
                          className={`text-[13px] font-semibold ${
                            confirmPassword === newPassword ? 'text-[#2F6B2F]' : 'text-[#9A6B00]'
                          }`}
                        >
                          {confirmPassword === newPassword ? 'Passwords match' : 'Passwords do not match yet'}
                        </p>
                      )}
                    </div>

                    {pwMessage && (
                      <p
                        className={`flex items-center gap-2 text-[14px] font-semibold ${
                          pwMessage.ok ? 'text-[#2F6B2F]' : 'text-[#BA1A1A]'
                        }`}
                      >
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        {pwMessage.text}
                      </p>
                    )}

                    <div className="flex items-center justify-between gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPwMessage(null);
                          setPwStep('new');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#D5E6CF] px-5 py-2.5 text-[14px] font-semibold text-[#41493E] hover:bg-[#F6FAF3]"
                      >
                        <ArrowLeft className="h-4 w-4" />
                        <span>Back</span>
                      </button>
                      <button
                        type="submit"
                        disabled={pwBusy || !confirmPassword}
                        className="inline-flex items-center gap-2 rounded-full bg-[#2F6B2F] px-6 py-2.5 text-[14px] font-semibold text-white shadow-sm transition hover:bg-[#145219] disabled:opacity-55"
                      >
                        {pwBusy && <VromonCompassLoader size="inline" tone="light" />}
                        <span>Update password</span>
                      </button>
                    </div>
                  </form>
                )}

                {/* Step 4: Success Confirmation */}
                {pwStep === 'done' && (
                  <div className="mt-8 rounded-2xl bg-[#F6FAF3] p-6 text-center sm:p-8">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EAF7E6] text-[#2F6B2F]">
                      <CheckCircle2 className="h-8 w-8" />
                    </div>
                    <h2 className="mt-4 text-[22px] font-bold text-[#1F2A1F]">Password updated!</h2>
                    <p className="mt-2 text-[15px] text-[#41493E]">
                      {pwMessage?.text || 'Your password has been changed and all other devices have been signed out.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => resetPwWizard('idle')}
                      className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#2F6B2F] px-6 py-2.5 text-[14px] font-semibold text-white shadow-sm transition hover:bg-[#145219]"
                    >
                      <span>Return to Security &amp; Access</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>
          )}

          {/* OPTION 4: Notification Alerts */}
          {activeTab === 'notifications' && (
          <section className="rounded-[28px] border border-[#D5E6CF]/80 bg-white p-7 shadow-soft md:p-9">
            <div className="flex items-center gap-2.5">
              <Bell className="h-6 w-6 text-[#2F6B2F]" />
              <h2 className="text-[24px] font-semibold text-[#1F2A1F]">Notification Alerts</h2>
            </div>
            <p className="mt-1 text-[16px] text-[#41493E]">
              Choose the travel bulletins, price drops, and safety advisories you want to receive.
            </p>

            <div className="mt-8 flex flex-col gap-4">
              {NOTIFICATION_ROWS.map((row) => {
                const Icon = row.icon;
                const on = form.notify[row.key];
                return (
                  <div
                    key={row.key}
                    className="flex items-center justify-between gap-6 rounded-2xl bg-[#F6FAF3]/80 p-5 transition-colors hover:bg-[#F6FAF3]"
                  >
                    <div className="flex items-start gap-4">
                      <Icon
                        className={`mt-0.5 h-[26px] w-[26px] shrink-0 ${
                          row.priority ? 'text-[#9A6B00]' : 'text-[#2F6B2F]'
                        }`}
                      />
                      <div className="flex flex-col">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[16px] font-semibold text-[#1F2A1F]">{row.title}</span>
                          {row.priority && (
                            <span className="rounded-full bg-[#FFF1C2] px-2.5 py-0.5 text-[13px] font-semibold uppercase tracking-[0.06em] text-[#715600]">
                              High Priority
                            </span>
                          )}
                        </div>
                        <span className="text-[15px] leading-relaxed text-[#41493E]">{row.body}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={on}
                      aria-label={row.title}
                      onClick={() => patch('notify', { ...form.notify, [row.key]: !on })}
                      className={`relative h-8 w-14 shrink-0 rounded-full p-1 transition-colors ${
                        on ? 'bg-[#2F6B2F]' : 'bg-[#D5E6CF]'
                      }`}
                    >
                      <span
                        className={`block h-6 w-6 rounded-full bg-white shadow-md transition-transform ${
                          on ? 'translate-x-6' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
          )}

          {/* OPTION 5: Danger Zone */}
          {activeTab === 'danger' && (
          <section className="rounded-[28px] border border-[#BA1A1A]/15 bg-[#FFDAD6]/35 p-7 shadow-soft md:p-9">
            <span className="inline-flex rounded-full bg-[#FFDAD6] px-3 py-1 text-[13px] font-semibold uppercase tracking-[0.12em] text-[#BA1A1A]">
              Danger Zone
            </span>
            <div className="mt-4 flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="flex max-w-xl flex-col gap-2">
                <h2 className="text-[24px] font-semibold text-[#BA1A1A]">Delete Account &amp; Purge Data</h2>
                <p className="text-[16px] leading-relaxed text-[#41493E]">
                  Permanently remove your account
                  {tripCount !== null ? `, ${tripCount} saved trip${tripCount === 1 ? '' : 's'}` : ' and saved trips'}.
                  This action cannot be undone.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDeleteSecret('');
                  setDeleteError('');
                  setDeleteOpen(true);
                }}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#BA1A1A] px-7 py-3.5 text-[15px] font-semibold text-white shadow-sm transition hover:bg-[#93000A]"
              >
                <Trash2 className="h-5 w-5" />
                Delete account
              </button>
            </div>
          </section>
          )}
        </main>
      </div>

      {/* Floating glass save bar */}
      {(dirty || justSaved || saveError) && (
        <aside className="pointer-events-none fixed inset-x-0 bottom-6 z-40 mx-auto max-w-4xl px-4">
          <div className="pointer-events-auto flex flex-col items-center justify-between gap-4 rounded-full bg-white/90 px-6 py-4 shadow-2xl backdrop-blur-xl sm:flex-row md:px-8">
            <div className="flex items-center gap-2.5 text-[15px] text-[#1F2A1F]">
              {saveError ? (
                <>
                  <AlertCircle className="h-4 w-4 text-[#BA1A1A]" />
                  <span className="font-semibold text-[#BA1A1A]">{saveError}</span>
                </>
              ) : dirty ? (
                <>
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#FFCB3D]" />
                  <span>
                    You have unsaved changes in{' '}
                    <strong className="font-semibold text-[#2F6B2F]">{changedSections.join(' & ')}</strong>
                  </span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4 text-[#2F6B2F]" />
                  <span className="font-semibold text-[#2F6B2F]">Changes saved to your profile</span>
                </>
              )}
            </div>
            {dirty && (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (initial) setForm(initial);
                    setSaveError('');
                  }}
                  className="rounded-full px-5 py-2.5 text-[15px] font-semibold text-[#1F2A1F] transition hover:bg-[#E5F0E0]"
                >
                  Discard
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-full bg-[#2F6B2F] px-7 py-2.5 text-[15px] font-semibold text-white shadow-sm transition hover:bg-[#145219] disabled:opacity-60"
                >
                  {saving ? <VromonCompassLoader size="inline" tone="light" /> : <Check className="h-4 w-4" />}
                  Save changes
                </button>
              </div>
            )}
          </div>
        </aside>
      )}

      {/* Delete account confirmation (portaled to body for full-viewport backdrop blur) */}
      {mounted &&
        deleteOpen &&
        createPortal(
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setDeleteOpen(false);
            }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#1F2A1F]/50 p-4 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-label="Delete account"
          >
            <div className="vromon-modal-in w-full max-w-md rounded-[28px] bg-white p-8 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FFDAD6] text-[#BA1A1A]">
                <Trash2 className="h-6 w-6" />
              </div>
              <button
                type="button"
                onClick={() => setDeleteOpen(false)}
                aria-label="Close"
                className="rounded-full p-2 text-[#557945] hover:bg-[#F6FAF3]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <h3 className="mt-4 text-[24px] font-semibold text-[#1F2A1F]">Delete your account?</h3>
            <p className="mt-2 text-[16px] leading-relaxed text-[#41493E]">
              Enter your account password to confirm. If you signed up with Google and have no
              password, type DELETE instead.
            </p>
            <input
              type="password"
              value={deleteSecret}
              onChange={(e) => setDeleteSecret(e.target.value)}
              placeholder="Password or DELETE"
              autoFocus
              className="mt-5 w-full rounded-2xl bg-[#F6FAF3] px-5 py-4 text-[16px] text-[#1F2A1F] focus:outline-none focus:ring-2 focus:ring-[#BA1A1A]"
            />
            {deleteError && (
              <p className="mt-3 flex items-center gap-2 text-[15px] font-semibold text-[#BA1A1A]">
                <AlertCircle className="h-4 w-4" />
                {deleteError}
              </p>
            )}
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setDeleteOpen(false)}
                className="h-12 flex-1 rounded-full bg-[#E5F0E0] text-[15px] font-semibold text-[#1F2A1F] hover:bg-[#D5E6CF]"
              >
                Keep my account
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleteBusy || !deleteSecret}
                className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#BA1A1A] text-[15px] font-semibold text-white hover:bg-[#93000A] disabled:opacity-55"
              >
                {deleteBusy && <VromonCompassLoader size="inline" tone="light" />}
                Delete forever
              </button>
            </div>
          </div>
        </div>,
          document.body,
        )}
    </div>
  );
}
