'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  Compass,
  ExternalLink,
  Globe,
  Info,
  LayoutTemplate,
  Megaphone,
  MessageSquareQuote,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  type CmsContent,
  type CmsPreset,
  type CmsTestimonial,
  DEFAULT_CMS_CONTENT,
} from '@vromon/shared';
import { VromonCompassLoader } from '@/components/VromonCompassLoader';
import { adminApiFetch } from '@/lib/api';
import { setCachedCms } from '@/lib/cms';
import { type AdminDestination, errorMessage, formatDateTime } from '../admin-utils';
import {
  Card,
  LoadingBlock,
  Notice,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  inputClass,
  labelClass,
} from '../ui';

type CmsSectionTab =
  | 'announcement'
  | 'hero'
  | 'featured'
  | 'presets'
  | 'testimonials'
  | 'footer';

const CMS_SECTIONS: { id: CmsSectionTab; label: string; icon: typeof Megaphone }[] = [
  { id: 'announcement', label: 'Banner & Alerts', icon: Megaphone },
  { id: 'hero', label: 'Hero & CTA', icon: LayoutTemplate },
  { id: 'featured', label: 'Featured Picks', icon: Compass },
  { id: 'presets', label: 'Planner Presets', icon: Sparkles },
  { id: 'testimonials', label: 'Testimonials', icon: MessageSquareQuote },
  { id: 'footer', label: 'Footer & Brand', icon: Globe },
];

const CITIES = [
  'Dhaka',
  'Chattogram',
  'Sylhet',
  'Rajshahi',
  'Khulna',
  'Barishal',
  'Rangpur',
  'Mymensingh',
];

export default function CmsPanel() {
  const [subTab, setSubTab] = useState<CmsSectionTab>('announcement');
  const [content, setContent] = useState<CmsContent>(DEFAULT_CMS_CONTENT);
  const [savedSnapshot, setSavedSnapshot] = useState<CmsContent>(DEFAULT_CMS_CONTENT);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [catalog, setCatalog] = useState<AdminDestination[]>([]);
  const [destFilter, setDestFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadCms = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [cmsRes, destRes] = await Promise.all([
        adminApiFetch<{ content: CmsContent; updated_at: string | null }>('/admin/cms'),
        adminApiFetch<AdminDestination[]>('/admin/destinations').catch(() => [] as AdminDestination[]),
      ]);
      const loaded = cmsRes?.content || DEFAULT_CMS_CONTENT;
      setContent(loaded);
      setSavedSnapshot(loaded);
      setUpdatedAt(cmsRes?.updated_at ?? null);
      setCatalog(Array.isArray(destRes) ? destRes : []);
    } catch (err) {
      setError(errorMessage(err, 'Unable to load CMS configuration.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCms();
  }, [loadCms]);

  const dirty = useMemo(
    () => JSON.stringify(content) !== JSON.stringify(savedSnapshot),
    [content, savedSnapshot],
  );

  const handlePublish = async () => {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const res = await adminApiFetch<{ content: CmsContent; updated_at: string }>('/admin/cms', {
        method: 'PUT',
        body: JSON.stringify(content),
      });
      setContent(res.content);
      setSavedSnapshot(res.content);
      setUpdatedAt(res.updated_at);
      setCachedCms(res.content);
      setNotice('CMS changes published live across VROMON.');
    } catch (err) {
      setError(errorMessage(err, 'Failed to publish CMS changes.'));
    } finally {
      setSaving(false);
    }
  };

  const handleResetSection = async () => {
    const sectionMap: Record<CmsSectionTab, keyof CmsContent> = {
      announcement: 'announcement',
      hero: 'hero',
      featured: 'featured_destinations',
      presets: 'planner_presets',
      testimonials: 'testimonials',
      footer: 'footer',
    };
    const key = sectionMap[subTab];
    setResetting(true);
    setError('');
    setNotice('');
    try {
      const res = await adminApiFetch<{ content: CmsContent; updated_at: string }>(
        '/admin/cms/reset',
        {
          method: 'POST',
          body: JSON.stringify({ section: key }),
        },
      );
      setContent(res.content);
      setSavedSnapshot(res.content);
      setUpdatedAt(res.updated_at);
      setCachedCms(res.content);
      setNotice('Section restored to default copy.');
    } catch (err) {
      setError(errorMessage(err, 'Could not reset section.'));
    } finally {
      setResetting(false);
    }
  };

  const toggleFeaturedDestination = (name: string) => {
    setContent((prev) => {
      const exists = prev.featured_destinations.some(
        (d) => d.toLowerCase() === name.toLowerCase(),
      );
      if (exists) {
        return {
          ...prev,
          featured_destinations: prev.featured_destinations.filter(
            (d) => d.toLowerCase() !== name.toLowerCase(),
          ),
        };
      }
      if (prev.featured_destinations.length >= 12) return prev;
      return {
        ...prev,
        featured_destinations: [...prev.featured_destinations, name],
      };
    });
  };

  const moveFeatured = (idx: number, dir: -1 | 1) => {
    setContent((prev) => {
      const next = [...prev.featured_destinations];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...prev, featured_destinations: next };
    });
  };

  const filteredCatalog = useMemo(() => {
    const q = destFilter.trim().toLowerCase();
    if (!q) return catalog;
    return catalog.filter(
      (d) => d.name.toLowerCase().includes(q) || d.division.toLowerCase().includes(q),
    );
  }, [catalog, destFilter]);

  if (loading) {
    return <LoadingBlock label="Loading CMS content studio..." />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="CMS Management"
        chip={dirty ? 'Unsaved Edits' : 'Live Synced'}
        subtitle={
          updatedAt
            ? `Control public banners, landing copy, curated prompts, featured districts & footer • Last published ${formatDateTime(updatedAt)}`
            : 'Control public banners, landing copy, curated prompts, featured districts & footer'
        }
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <Link href="/" target="_blank">
              <SecondaryButton type="button">
                <ExternalLink className="h-4 w-4 text-[#557945]" />
                <span>Preview site</span>
              </SecondaryButton>
            </Link>
            <SecondaryButton
              type="button"
              onClick={handleResetSection}
              disabled={resetting || saving}
            >
              {resetting ? (
                <VromonCompassLoader size="inline" tone="dark" />
              ) : (
                <RotateCcw className="h-4 w-4 text-[#557945]" />
              )}
              <span>Reset section</span>
            </SecondaryButton>
            <PrimaryButton type="button" onClick={handlePublish} disabled={saving || !dirty}>
              {saving ? <VromonCompassLoader size="inline" tone="light" /> : <Check className="h-4 w-4" />}
              <span>{saving ? 'Publishing...' : 'Publish changes'}</span>
            </PrimaryButton>
          </div>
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

      {/* Sub-Section Pill Bar */}
      <div className="flex flex-wrap items-center gap-2 rounded-[24px] border border-[#D5E6CF]/70 bg-white/80 p-3 backdrop-blur-sm">
        {CMS_SECTIONS.map((sec) => {
          const Icon = sec.icon;
          const active = subTab === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => setSubTab(sec.id)}
              className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-[14px] font-semibold transition ${
                active
                  ? 'bg-[#2F6B2F] text-white shadow-sm'
                  : 'border border-[#D5E6CF] bg-white text-[#41493E] hover:bg-[#F6FAF3] hover:text-[#1F2A1F]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{sec.label}</span>
            </button>
          );
        })}
      </div>

      {/* SECTION 1: Live Travel Advisory & Announcement Banner */}
      {subTab === 'announcement' && (
        <Card className="space-y-6 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5F0E0] pb-5">
            <div>
              <h2 className="text-[20px] font-bold text-[#131E14]">
                Global Travel Advisory Banner
              </h2>
              <p className="mt-1 text-[14px] text-[#557945]">
                Broadcast urgent weather warnings, highway/convoy updates, or seasonal promotions across public pages.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={content.announcement.enabled}
              onClick={() =>
                setContent((p) => ({
                  ...p,
                  announcement: { ...p.announcement, enabled: !p.announcement.enabled },
                }))
              }
              className={`inline-flex items-center gap-2.5 rounded-full px-4 py-2 text-[14px] font-bold transition ${
                content.announcement.enabled
                  ? 'bg-[#2F6B2F] text-white'
                  : 'border border-[#D5E6CF] bg-[#F6FAF3] text-[#41493E]'
              }`}
            >
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  content.announcement.enabled ? 'bg-[#FFCB3D]' : 'bg-[#7B8977]'
                }`}
              />
              <span>{content.announcement.enabled ? 'Live on site' : 'Disabled'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label className={labelClass}>Banner Tone</label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'info', label: 'Info' },
                    { id: 'warning', label: 'Advisory' },
                    { id: 'success', label: 'Promo' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() =>
                      setContent((p) => ({
                        ...p,
                        announcement: { ...p.announcement, tone: t.id },
                      }))
                    }
                    className={`h-11 rounded-full text-[14px] font-semibold transition ${
                      content.announcement.tone === t.id
                        ? 'bg-[#2F6B2F] text-white shadow-sm'
                        : 'border border-[#D5E6CF] bg-[#F6FAF3] text-[#1F2A1F] hover:bg-[#E5F0E0]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Button Label (Optional)</label>
                <input
                  type="text"
                  value={content.announcement.link_label}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      announcement: { ...p.announcement, link_label: e.target.value },
                    }))
                  }
                  placeholder="Explore 64 Districts"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Button Route</label>
                <input
                  type="text"
                  value={content.announcement.link_href}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      announcement: { ...p.announcement, link_href: e.target.value },
                    }))
                  }
                  placeholder="/explore"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className={labelClass}>Announcement Message</label>
              <input
                type="text"
                maxLength={240}
                value={content.announcement.message}
                onChange={(e) =>
                  setContent((p) => ({
                    ...p,
                    announcement: { ...p.announcement, message: e.target.value },
                  }))
                }
                placeholder="Write a concise alert or seasonal notice..."
                className={inputClass}
              />
            </div>
          </div>

          {/* Live Preview Strip */}
          <div className="space-y-2 rounded-2xl border border-[#E5F0E0] bg-[#F6FAF3] p-4">
            <span className="text-[12px] font-bold uppercase tracking-[0.06em] text-[#557945]">
              Live Banner Preview
            </span>
            <div
              className={`flex items-center justify-between gap-3 rounded-full border px-4 py-2.5 text-[13px] font-semibold ${
                content.announcement.tone === 'warning'
                  ? 'border-[#FFCB3D]/60 bg-[#FFF5D6] text-[#7A5A00]'
                  : content.announcement.tone === 'success'
                    ? 'border-[#2F6B2F] bg-[#2F6B2F] text-white'
                    : 'border-[#D5E6CF] bg-[#EAF7E6] text-[#145219]'
              }`}
            >
              <div className="flex items-center gap-2">
                {content.announcement.tone === 'warning' ? (
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                ) : (
                  <Info className="h-4 w-4 shrink-0" />
                )}
                <span>{content.announcement.message || 'Your message preview appears here.'}</span>
              </div>
              {content.announcement.link_label && (
                <span className="shrink-0 rounded-full bg-white/90 px-3 py-0.5 text-[12px] font-bold text-[#1F2A1F]">
                  {content.announcement.link_label}
                </span>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* SECTION 2: Home Hero & CTA Banner */}
      {subTab === 'hero' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="space-y-4 p-6 sm:p-7">
            <h2 className="text-[20px] font-bold text-[#131E14]">Landing Hero Section</h2>
            <div>
              <label className={labelClass}>Top Badge Pill</label>
              <input
                type="text"
                value={content.hero.badge}
                onChange={(e) =>
                  setContent((p) => ({ ...p, hero: { ...p.hero, badge: e.target.value } }))
                }
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className={labelClass}>Headline Line 1</label>
                <input
                  type="text"
                  value={content.hero.headline_line1}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      hero: { ...p.hero, headline_line1: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Headline Line 2</label>
                <input
                  type="text"
                  value={content.hero.headline_line2}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      hero: { ...p.hero, headline_line2: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Underlined Word</label>
                <input
                  type="text"
                  value={content.hero.headline_highlight}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      hero: { ...p.hero, headline_highlight: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label className={labelClass}>Subheadline</label>
              <textarea
                rows={3}
                value={content.hero.subheadline}
                onChange={(e) =>
                  setContent((p) => ({ ...p, hero: { ...p.hero, subheadline: e.target.value } }))
                }
                className="w-full rounded-2xl border border-[#D5E6CF] bg-[#F6FAF3] p-4 text-[14px] text-[#1F2A1F] outline-none focus:border-[#2F6B2F] focus:bg-white"
              />
            </div>
            <div>
              <label className={labelClass}>Search Prompt Placeholder</label>
              <input
                type="text"
                value={content.hero.search_placeholder}
                onChange={(e) =>
                  setContent((p) => ({
                    ...p,
                    hero: { ...p.hero, search_placeholder: e.target.value },
                  }))
                }
                className={inputClass}
              />
            </div>
          </Card>

          <Card className="space-y-4 p-6 sm:p-7">
            <h2 className="text-[20px] font-bold text-[#131E14]">Bottom Call-To-Action Banner</h2>
            <div>
              <label className={labelClass}>CTA Headline</label>
              <input
                type="text"
                value={content.cta.title}
                onChange={(e) =>
                  setContent((p) => ({ ...p, cta: { ...p.cta, title: e.target.value } }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>CTA Subtitle</label>
              <textarea
                rows={3}
                value={content.cta.subtitle}
                onChange={(e) =>
                  setContent((p) => ({ ...p, cta: { ...p.cta, subtitle: e.target.value } }))
                }
                className="w-full rounded-2xl border border-[#D5E6CF] bg-[#F6FAF3] p-4 text-[14px] text-[#1F2A1F] outline-none focus:border-[#2F6B2F] focus:bg-white"
              />
            </div>
            <div>
              <label className={labelClass}>Input Placeholder</label>
              <input
                type="text"
                value={content.cta.placeholder}
                onChange={(e) =>
                  setContent((p) => ({ ...p, cta: { ...p.cta, placeholder: e.target.value } }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Button Label</label>
              <input
                type="text"
                value={content.cta.button_label}
                onChange={(e) =>
                  setContent((p) => ({ ...p, cta: { ...p.cta, button_label: e.target.value } }))
                }
                className={inputClass}
              />
            </div>
          </Card>
        </div>
      )}

      {/* SECTION 3: Featured Season Picks Carousel */}
      {subTab === 'featured' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="space-y-4 p-6 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-bold text-[#131E14]">Selected Spotlight Order</h2>
              <span className="rounded-full bg-[#EAF7E6] px-3 py-1 text-[12px] font-bold text-[#145219]">
                {content.featured_destinations.length} / 12
              </span>
            </div>
            <p className="text-[13px] text-[#557945]">
              First 4–8 spots appear first in &ldquo;Best picks for this season&rdquo; on the landing page.
            </p>
            <div className="space-y-2">
              {content.featured_destinations.map((name, idx) => (
                <div
                  key={name}
                  className="flex items-center justify-between rounded-2xl border border-[#E5F0E0] bg-[#F6FAF3] px-4 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#2F6B2F] text-[12px] font-bold text-white">
                      {idx + 1}
                    </span>
                    <span className="truncate text-[14px] font-bold text-[#1F2A1F]">{name}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveFeatured(idx, -1)}
                      disabled={idx === 0}
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#41493E] hover:bg-[#E5F0E0] disabled:opacity-35"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveFeatured(idx, 1)}
                      disabled={idx === content.featured_destinations.length - 1}
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#41493E] hover:bg-[#E5F0E0] disabled:opacity-35"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleFeaturedDestination(name)}
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#B3261E] hover:bg-[#FBE4E4]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="space-y-4 p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[18px] font-bold text-[#131E14]">Pick from Verified Catalog</h2>
              <input
                type="text"
                value={destFilter}
                onChange={(e) => setDestFilter(e.target.value)}
                placeholder="Filter 70 destinations..."
                className="h-10 w-56 rounded-full border border-[#D5E6CF] bg-[#F6FAF3] px-4 text-[13px] font-medium outline-none focus:border-[#2F6B2F] focus:bg-white"
              />
            </div>
            <div className="flex max-h-[380px] flex-wrap gap-2 overflow-y-auto pr-1">
              {filteredCatalog.map((d) => {
                const picked = content.featured_destinations.some(
                  (f) => f.toLowerCase() === d.name.toLowerCase(),
                );
                return (
                  <button
                    key={d.destination_id}
                    type="button"
                    onClick={() => toggleFeaturedDestination(d.name)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-semibold transition ${
                      picked
                        ? 'bg-[#2F6B2F] text-white shadow-sm'
                        : 'border border-[#D5E6CF] bg-[#F6FAF3] text-[#1F2A1F] hover:bg-[#E5F0E0]'
                    }`}
                  >
                    {picked && <Check className="h-3.5 w-3.5 text-[#FFCB3D]" />}
                    <span>{d.name}</span>
                  </button>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {/* SECTION 4: Planner Quick Prompt Presets */}
      {subTab === 'presets' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-[14px] text-[#41493E]">
              Shown under &ldquo;Try a prompt&rdquo; on <code className="font-semibold">/plan</code> (max 8 scenarios).
            </p>
            <SecondaryButton
              type="button"
              disabled={content.planner_presets.length >= 8}
              onClick={() => {
                const blank: CmsPreset = {
                  title: 'New Curated Escape',
                  subtitle: '2 travelers • ৳12,000',
                  wishes: 'Peaceful nature retreat in Bandarban under 12000 taka for 2 people',
                  budget: 12000,
                  travelers: 2,
                  days: 3,
                  month: 12,
                  city: 'Dhaka',
                };
                setContent((p) => ({ ...p, planner_presets: [...p.planner_presets, blank] }));
              }}
            >
              <Plus className="h-4 w-4 text-[#2F6B2F]" />
              <span>Add preset</span>
            </SecondaryButton>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {content.planner_presets.map((preset, idx) => (
              <Card key={idx} className="space-y-3.5 p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[#EAF7E6] px-3 py-1 text-[12px] font-bold text-[#145219]">
                    Preset #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setContent((p) => ({
                        ...p,
                        planner_presets: p.planner_presets.filter((_, i) => i !== idx),
                      }))
                    }
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[#B3261E] hover:bg-[#FBE4E4]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Card Title</label>
                    <input
                      type="text"
                      value={preset.title}
                      onChange={(e) => {
                        const val = e.target.value;
                        setContent((p) => ({
                          ...p,
                          planner_presets: p.planner_presets.map((row, i) =>
                            i === idx ? { ...row, title: val } : row,
                          ),
                        }));
                      }}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Subtitle Pill</label>
                    <input
                      type="text"
                      value={preset.subtitle}
                      onChange={(e) => {
                        const val = e.target.value;
                        setContent((p) => ({
                          ...p,
                          planner_presets: p.planner_presets.map((row, i) =>
                            i === idx ? { ...row, subtitle: val } : row,
                          ),
                        }));
                      }}
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Prompt Text</label>
                  <textarea
                    rows={2}
                    value={preset.wishes}
                    onChange={(e) => {
                      const val = e.target.value;
                      setContent((p) => ({
                        ...p,
                        planner_presets: p.planner_presets.map((row, i) =>
                          i === idx ? { ...row, wishes: val } : row,
                        ),
                      }));
                    }}
                    className="w-full rounded-2xl border border-[#D5E6CF] bg-[#F6FAF3] p-3 text-[13px] text-[#1F2A1F] outline-none focus:border-[#2F6B2F] focus:bg-white"
                  />
                </div>

                <div className="grid grid-cols-4 gap-2.5">
                  <div>
                    <label className={labelClass}>Budget</label>
                    <input
                      type="number"
                      min={1000}
                      value={preset.budget}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 1000;
                        setContent((p) => ({
                          ...p,
                          planner_presets: p.planner_presets.map((row, i) =>
                            i === idx ? { ...row, budget: val } : row,
                          ),
                        }));
                      }}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>People</label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={preset.travelers}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 1;
                        setContent((p) => ({
                          ...p,
                          planner_presets: p.planner_presets.map((row, i) =>
                            i === idx ? { ...row, travelers: val } : row,
                          ),
                        }));
                      }}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Days</label>
                    <input
                      type="number"
                      min={1}
                      max={15}
                      value={preset.days}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 1;
                        setContent((p) => ({
                          ...p,
                          planner_presets: p.planner_presets.map((row, i) =>
                            i === idx ? { ...row, days: val } : row,
                          ),
                        }));
                      }}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>From</label>
                    <select
                      value={preset.city}
                      onChange={(e) => {
                        const val = e.target.value;
                        setContent((p) => ({
                          ...p,
                          planner_presets: p.planner_presets.map((row, i) =>
                            i === idx ? { ...row, city: val } : row,
                          ),
                        }));
                      }}
                      className={inputClass}
                    >
                      {CITIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 5: Testimonials */}
      {subTab === 'testimonials' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-[14px] text-[#41493E]">
              Traveler reviews shown on the landing page (mark one as Featured emerald card).
            </p>
            <SecondaryButton
              type="button"
              disabled={content.testimonials.length >= 9}
              onClick={() => {
                const blank: CmsTestimonial = {
                  quote: 'Seamless transport & budget clarity across our weekend trip.',
                  initials: 'VR',
                  name: 'New Explorer',
                  meta: 'Dhaka · Weekend Trip',
                  featured: false,
                };
                setContent((p) => ({ ...p, testimonials: [...p.testimonials, blank] }));
              }}
            >
              <Plus className="h-4 w-4 text-[#2F6B2F]" />
              <span>Add review</span>
            </SecondaryButton>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {content.testimonials.map((t, idx) => (
              <Card key={idx} className="space-y-3 p-5">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() =>
                      setContent((p) => ({
                        ...p,
                        testimonials: p.testimonials.map((row, i) =>
                          i === idx ? { ...row, featured: !row.featured } : row,
                        ),
                      }))
                    }
                    className={`rounded-full px-3 py-1 text-[12px] font-bold ${
                      t.featured
                        ? 'bg-[#2F6B2F] text-white'
                        : 'border border-[#D5E6CF] bg-[#F6FAF3] text-[#41493E]'
                    }`}
                  >
                    {t.featured ? 'Featured Highlight' : 'Standard Card'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setContent((p) => ({
                        ...p,
                        testimonials: p.testimonials.filter((_, i) => i !== idx),
                      }))
                    }
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[#B3261E] hover:bg-[#FBE4E4]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label className={labelClass}>Name</label>
                    <input
                      type="text"
                      value={t.name}
                      onChange={(e) => {
                        const val = e.target.value;
                        setContent((p) => ({
                          ...p,
                          testimonials: p.testimonials.map((row, i) =>
                            i === idx ? { ...row, name: val } : row,
                          ),
                        }));
                      }}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Initials</label>
                    <input
                      type="text"
                      maxLength={4}
                      value={t.initials}
                      onChange={(e) => {
                        const val = e.target.value;
                        setContent((p) => ({
                          ...p,
                          testimonials: p.testimonials.map((row, i) =>
                            i === idx ? { ...row, initials: val } : row,
                          ),
                        }));
                      }}
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>City &amp; Trip Meta</label>
                  <input
                    type="text"
                    value={t.meta}
                    onChange={(e) => {
                      const val = e.target.value;
                      setContent((p) => ({
                        ...p,
                        testimonials: p.testimonials.map((row, i) =>
                          i === idx ? { ...row, meta: val } : row,
                        ),
                      }));
                    }}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Quote</label>
                  <textarea
                    rows={3}
                    value={t.quote}
                    onChange={(e) => {
                      const val = e.target.value;
                      setContent((p) => ({
                        ...p,
                        testimonials: p.testimonials.map((row, i) =>
                          i === idx ? { ...row, quote: val } : row,
                        ),
                      }));
                    }}
                    className="w-full rounded-2xl border border-[#D5E6CF] bg-[#F6FAF3] p-3 text-[13px] text-[#1F2A1F] outline-none focus:border-[#2F6B2F] focus:bg-white"
                  />
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 6: Footer & Brand */}
      {subTab === 'footer' && (
        <Card className="space-y-5 p-6 sm:p-8">
          <div>
            <h2 className="text-[20px] font-bold text-[#131E14]">Footer &amp; Brand Copy</h2>
            <p className="mt-1 text-[14px] text-[#557945]">
              Update the site-wide footer description, pricing advisory note, and copyright line.
            </p>
          </div>
          <div>
            <label className={labelClass}>Brand Tagline</label>
            <textarea
              rows={2}
              value={content.footer.tagline}
              onChange={(e) =>
                setContent((p) => ({ ...p, footer: { ...p.footer, tagline: e.target.value } }))
              }
              className="w-full rounded-2xl border border-[#D5E6CF] bg-[#F6FAF3] p-4 text-[14px] text-[#1F2A1F] outline-none focus:border-[#2F6B2F] focus:bg-white"
            />
          </div>
          <div>
            <label className={labelClass}>Advisory Note</label>
            <textarea
              rows={2}
              value={content.footer.advisory_note}
              onChange={(e) =>
                setContent((p) => ({
                  ...p,
                  footer: { ...p.footer, advisory_note: e.target.value },
                }))
              }
              className="w-full rounded-2xl border border-[#D5E6CF] bg-[#F6FAF3] p-4 text-[14px] text-[#1F2A1F] outline-none focus:border-[#2F6B2F] focus:bg-white"
            />
          </div>
          <div>
            <label className={labelClass}>Copyright Line (after &copy; Year)</label>
            <input
              type="text"
              value={content.footer.copyright}
              onChange={(e) =>
                setContent((p) => ({
                  ...p,
                  footer: { ...p.footer, copyright: e.target.value },
                }))
              }
              className={inputClass}
            />
          </div>
        </Card>
      )}
    </div>
  );
}
