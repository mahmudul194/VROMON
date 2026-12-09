'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import {
  ArrowUpRight,
  Download,
  Edit3,
  ExternalLink,
  Image as ImageIcon,
  MapPin,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { VromonCompassLoader } from '@/components/VromonCompassLoader';
import { adminApiFetch } from '@/lib/api';
import { useAdmin } from '../AdminContext';
import {
  type AdminDestination,
  downloadCsv,
  errorMessage,
  formatNumber,
  formatUpdated,
} from '../admin-utils';
import {
  Card,
  ConfirmDialog,
  EmptyRow,
  LoadingBlock,
  Notice,
  PageHeader,
  Pagination,
  PrimaryButton,
  SecondaryButton,
  StatusPill,
  inputClass,
  labelClass,
  thClass,
} from '../ui';

const PAGE_SIZE = 8;

interface DestFormState {
  destination_id?: number;
  name: string;
  name_bn: string;
  district: string;
  division: string;
  description: string;
  latitude: string;
  longitude: string;
  cost_level: 'Low' | 'Medium' | 'High';
  min_hours_needed: string;
  hotel_cost_per_room_night: string;
  food_cost_per_person_day: string;
  local_fees_per_person: string;
  image_url: string;
  tags: string[];
  best_months: number[];
}

function toFormState(d?: AdminDestination): DestFormState {
  if (!d) {
    return {
      name: '',
      name_bn: '',
      district: '',
      division: 'Sylhet',
      description: '',
      latitude: '24.3065',
      longitude: '91.7296',
      cost_level: 'Medium',
      min_hours_needed: '24',
      hotel_cost_per_room_night: '2500',
      food_cost_per_person_day: '750',
      local_fees_per_person: '200',
      image_url: '/images/destinations/sreemangal.jpg',
      tags: ['Nature'],
      best_months: [11, 12, 1, 2],
    };
  }
  return {
    destination_id: d.destination_id,
    name: d.name,
    name_bn: d.name_bn || '',
    district: d.district,
    division: d.division,
    description: d.description || '',
    latitude: String(d.latitude),
    longitude: String(d.longitude),
    cost_level: d.cost_level,
    min_hours_needed: String(d.min_hours_needed),
    hotel_cost_per_room_night: String(d.hotel_cost_per_room_night),
    food_cost_per_person_day: String(d.food_cost_per_person_day),
    local_fees_per_person: String(d.local_fees_per_person),
    image_url: d.image_url || '',
    tags: [...(d.tags || [])],
    best_months: [...(d.best_months || [])],
  };
}

export default function AdminDestinationsPage() {
  const { search: globalSearch } = useAdmin();

  const [destinations, setDestinations] = useState<AdminDestination[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [localSearch, setLocalSearch] = useState('');
  const [divisionFilter, setDivisionFilter] = useState('All');
  const [costFilter, setCostFilter] = useState('All');
  const [tagFilter, setTagFilter] = useState('All');
  const [page, setPage] = useState(1);

  // Desktop inline right-hand editor panel + Create mode (Stitch #24)
  const [panelMode, setPanelMode] = useState<'closed' | 'edit' | 'create'>('closed');
  const [form, setForm] = useState<DestFormState | null>(null);
  const [newTag, setNewTag] = useState('');
  const [showImageInput, setShowImageInput] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [mounted, setMounted] = useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<AdminDestination | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (panelMode === 'closed') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setPanelMode('closed');
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [panelMode]);

  const loadDestinations = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await adminApiFetch<AdminDestination[]>('/admin/destinations');
      setDestinations(list);
    } catch (err) {
      setError(errorMessage(err, 'Unable to load destinations catalog.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDestinations();
  }, [loadDestinations]);

  const divisions = useMemo(
    () => ['All', ...Array.from(new Set(destinations.map((d) => d.division))).sort()],
    [destinations],
  );

  const topTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const d of destinations) {
      for (const t of d.tags || []) {
        counts.set(t, (counts.get(t) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 4);
  }, [destinations]);

  const filtered = useMemo(() => {
    const q = (localSearch || globalSearch).trim().toLowerCase();
    return destinations.filter((d) => {
      if (divisionFilter !== 'All' && d.division !== divisionFilter) return false;
      if (costFilter !== 'All' && d.cost_level !== costFilter) return false;
      if (tagFilter !== 'All' && !(d.tags || []).includes(tagFilter)) return false;
      if (!q) return true;
      return (
        d.name.toLowerCase().includes(q) ||
        d.district.toLowerCase().includes(q) ||
        d.division.toLowerCase().includes(q) ||
        (d.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [destinations, localSearch, globalSearch, divisionFilter, costFilter, tagFilter]);

  useEffect(() => {
    setPage(1);
  }, [localSearch, globalSearch, divisionFilter, costFilter, tagFilter]);

  const pageRows = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const openEdit = (d: AdminDestination) => {
    setForm(toFormState(d));
    setFormError('');
    setNewTag('');
    setShowImageInput(false);
    setPanelMode('edit');
  };

  const openCreate = () => {
    setForm(toFormState());
    setFormError('');
    setNewTag('');
    setShowImageInput(true);
    setPanelMode('create');
  };

  const handleAddTag = () => {
    if (!form) return;
    const clean = newTag.trim();
    if (!clean) return;
    if (!form.tags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      setForm({ ...form, tags: [...form.tags, clean] });
    }
    setNewTag('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setFormError('');
    setNotice('');
    try {
      const payload = {
        name: form.name.trim(),
        name_bn: form.name_bn.trim() || null,
        district: form.district.trim() || form.name.trim(),
        division: form.division.trim(),
        description: form.description,
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        cost_level: form.cost_level,
        min_hours_needed: Number(form.min_hours_needed),
        hotel_cost_per_room_night: Number(form.hotel_cost_per_room_night),
        food_cost_per_person_day: Number(form.food_cost_per_person_day),
        local_fees_per_person: Number(form.local_fees_per_person),
        image_url: form.image_url.trim() || null,
        tags: form.tags,
        best_months: form.best_months,
      };

      if (panelMode === 'edit' && form.destination_id) {
        const updated = await adminApiFetch<AdminDestination>(
          `/admin/destinations/${form.destination_id}`,
          {
            method: 'PUT',
            body: JSON.stringify(payload),
          },
        );
        setDestinations((prev) =>
          prev.map((d) => (d.destination_id === updated.destination_id ? updated : d)),
        );
        setForm(toFormState(updated));
        setNotice(`Updated "${updated.name}" in Neon PostgreSQL.`);
      } else {
        const created = await adminApiFetch<AdminDestination>('/admin/destinations', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setDestinations((prev) => [created, ...prev]);
        setForm(toFormState(created));
        setPanelMode('edit');
        setNotice(`Added "${created.name}" to the live catalog.`);
      }
    } catch (err) {
      setFormError(errorMessage(err, 'Failed to save destination.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApiFetch(`/admin/destinations/${deleteTarget.destination_id}`, {
        method: 'DELETE',
      });
      setDestinations((prev) =>
        prev.filter((d) => d.destination_id !== deleteTarget.destination_id),
      );
      if (form?.destination_id === deleteTarget.destination_id) {
        setPanelMode('closed');
        setForm(null);
      }
      setNotice(`Removed "${deleteTarget.name}" from the catalog.`);
      setDeleteTarget(null);
    } catch (err) {
      setError(errorMessage(err, 'Could not delete destination.'));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = () => {
    downloadCsv('vromon-destinations-catalog.csv', [
      [
        'ID',
        'Name',
        'Bengali Name',
        'District',
        'Division',
        'Cost Tier',
        'Hotel/Night (BDT)',
        'Food/Day (BDT)',
        'Local Fees (BDT)',
        'Min Hours',
        'Latitude',
        'Longitude',
        'Tags',
      ],
      ...filtered.map((d) => [
        d.destination_id,
        d.name,
        d.name_bn || '',
        d.district,
        d.division,
        d.cost_level,
        d.hotel_cost_per_room_night,
        d.food_cost_per_person_day,
        d.local_fees_per_person,
        d.min_hours_needed,
        d.latitude,
        d.longitude,
        (d.tags || []).join('; '),
      ]),
    ]);
  };

  if (loading && destinations.length === 0) {
    return <LoadingBlock label="Loading destinations catalog..." />;
  }

  return (
    <div>
      <PageHeader
        title="Destinations Management"
        chip="Live Catalog"
        subtitle={`Manage ${formatNumber(destinations.length)} registered locations across ${Math.max(divisions.length - 1, 8)} divisions in Bangladesh`}
        actions={
          <>
            <SecondaryButton onClick={handleExportCsv}>
              <Download className="h-4 w-4 text-[#557945]" />
              <span>Export CSV</span>
            </SecondaryButton>
            <button
              type="button"
              onClick={openCreate}
              className="group inline-flex h-12 items-center gap-2 rounded-full bg-[#2F6B2F] pl-5 pr-2.5 text-[14px] font-semibold text-white shadow-soft transition hover:bg-[#145219]"
            >
              <Plus className="h-4 w-4" />
              <span>Add destination</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FFCB3D] text-[#1F2A1F]">
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </button>
          </>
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

      <div className="space-y-5">
        {/* Full-Width Filter Controls & Tag Pills */}
        <div className="flex flex-col justify-between gap-3 rounded-[24px] border border-[#D5E6CF]/70 bg-white/75 p-4 backdrop-blur-sm xl:flex-row xl:items-center">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[240px] flex-1 sm:flex-initial">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#557945]" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Search destination, district, tag..."
                className="h-10 w-full rounded-full border border-[#D5E6CF] bg-white pl-11 pr-4 text-[14px] font-medium text-[#1F2A1F] outline-none focus:border-[#2F6B2F]"
              />
            </div>

            <select
              value={divisionFilter}
              onChange={(e) => setDivisionFilter(e.target.value)}
              aria-label="Filter by division"
              className="h-10 rounded-full border border-[#D5E6CF] bg-white px-4 text-[14px] font-semibold text-[#1F2A1F] outline-none focus:border-[#2F6B2F]"
            >
              {divisions.map((div) => (
                <option key={div} value={div}>
                  {div === 'All' ? 'All Regions' : div}
                </option>
              ))}
            </select>

            <select
              value={costFilter}
              onChange={(e) => setCostFilter(e.target.value)}
              aria-label="Filter by cost tier"
              className="h-10 rounded-full border border-[#D5E6CF] bg-white px-4 text-[14px] font-semibold text-[#1F2A1F] outline-none focus:border-[#2F6B2F]"
            >
              <option value="All">Cost Tier</option>
              <option value="Low">Low Cost</option>
              <option value="Medium">Medium Cost</option>
              <option value="High">High Cost</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTagFilter('All')}
              className={`inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-[13px] font-semibold transition ${
                tagFilter === 'All'
                  ? 'bg-[#2F6B2F] text-white shadow-sm'
                  : 'border border-[#D5E6CF] bg-white text-[#41493E] hover:bg-[#F6FAF3]'
              }`}
            >
              {tagFilter === 'All' && <span className="h-2 w-2 rounded-full bg-[#FFCB3D]" />}
              <span>All ({destinations.length})</span>
            </button>
            {topTags.map(([tag, count]) => (
              <button
                key={tag}
                type="button"
                onClick={() => setTagFilter(tagFilter === tag ? 'All' : tag)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition ${
                  tagFilter === tag
                    ? 'bg-[#2F6B2F] text-white shadow-sm'
                    : 'border border-[#D5E6CF] bg-white text-[#41493E] hover:bg-[#F6FAF3]'
                }`}
              >
                <span>
                  {tag} ({count})
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Full-Width Destinations Table */}
        <Card className="overflow-hidden p-4 sm:p-6">
          {filtered.length === 0 ? (
            <EmptyRow>No destinations match your active filters.</EmptyRow>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#E5F0E0]">
                        <th className={`${thClass} w-[72px]`}>Photo</th>
                        <th className={thClass}>Destination Name</th>
                        <th className={thClass}>Region</th>
                        <th className={thClass}>Tags &amp; Tier</th>
                        <th className={thClass}>Last Updated</th>
                        <th className={`${thClass} text-right`}>Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5F0E0]">
                      {pageRows.map((d) => {
                        const isSelected =
                          panelMode === 'edit' && form?.destination_id === d.destination_id;
                        const updated = formatUpdated(d.updated_at);
                        return (
                          <tr
                            key={d.destination_id}
                            className={`transition ${
                              isSelected ? 'bg-[#E5F0E0]/60' : 'hover:bg-[#F6FAF3]'
                            }`}
                          >
                            <td className="px-3 py-3.5 align-middle">
                              <div className="h-12 w-12 overflow-hidden rounded-2xl border border-[#D5E6CF] bg-[#F6FAF3]">
                                <img
                                  src={d.image_url || '/images/destinations/sajek-valley.jpg'}
                                  alt={d.name}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                            </td>
                            <td className="min-w-[200px] px-3 py-3.5 align-middle">
                              <div className="flex items-center gap-2">
                                <span className="truncate text-[15px] font-bold text-[#1F2A1F]">
                                  {d.name}
                                </span>
                                {isSelected && (
                                  <span className="shrink-0 rounded-full bg-[#2F6B2F] px-2.5 py-0.5 text-[12px] font-semibold uppercase tracking-wide text-white">
                                    Editing
                                  </span>
                                )}
                              </div>
                              <p className="text-[13px] text-[#557945]">{d.district}</p>
                            </td>
                            <td className="px-3 py-3.5 align-middle whitespace-nowrap">
                              <div className="flex items-center gap-1.5 text-[14px] font-semibold text-[#1F2A1F]">
                                <MapPin className="h-4 w-4 shrink-0 text-[#2F6B2F]" />
                                <span>{d.division}</span>
                              </div>
                            </td>
                            <td className="px-3 py-3.5 align-middle whitespace-nowrap">
                              <div className="flex flex-nowrap items-center gap-1.5">
                                <StatusPill
                                  tone={
                                    d.cost_level === 'Low'
                                      ? 'success'
                                      : d.cost_level === 'High'
                                        ? 'warning'
                                        : 'neutral'
                                  }
                                  className="px-2.5 py-0.5 text-[12px]"
                                >
                                  {d.cost_level}
                                </StatusPill>
                                {(d.tags || []).slice(0, 2).map((tag) => (
                                  <span
                                    key={tag}
                                    className="whitespace-nowrap rounded-full border border-[#E5F0E0] bg-[#F6FAF3] px-2.5 py-0.5 text-[12px] font-medium text-[#41493E]"
                                  >
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="px-3 py-3.5 align-middle whitespace-nowrap text-[13px] text-[#41493E]">
                              {updated.primary || 'Seeded'}
                            </td>
                            <td className="px-3 py-3.5 text-right align-middle whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openEdit(d)}
                                  title="Edit destination"
                                  aria-label={`Edit ${d.name}`}
                                  className={`flex h-9 w-9 items-center justify-center rounded-full transition ${
                                    isSelected
                                      ? 'bg-[#2F6B2F] text-white shadow-sm'
                                      : 'border border-[#D5E6CF] bg-[#F6FAF3] text-[#41493E] hover:bg-[#E5F0E0] hover:text-[#2F6B2F]'
                                  }`}
                                >
                                  <Edit3 className="h-4 w-4" />
                                </button>
                                <Link
                                  href={`/destinations/${d.destination_id}`}
                                  target="_blank"
                                  title="Open public page"
                                  aria-label={`Preview ${d.name}`}
                                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D5E6CF] bg-[#F6FAF3] text-[#41493E] transition hover:bg-white hover:text-[#1F2A1F]"
                                >
                                  <ExternalLink className="h-4 w-4" />
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(d)}
                                  title="Delete destination"
                                  aria-label={`Delete ${d.name}`}
                                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D5E6CF] bg-[#F6FAF3] text-[#41493E] transition hover:bg-[#FBE4E4] hover:text-[#B3261E]"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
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
                  noun="destinations"
                  onPage={setPage}
                />
              </>
            )}
        </Card>
      </div>

      {/* RIGHT SLIDE-OVER DRAWER: Edit / Add Destination (portaled for full-screen blur & zero table squash) */}
      {mounted &&
        panelMode !== 'closed' &&
        form &&
        createPortal(
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setPanelMode('closed');
            }}
            className="fixed inset-0 z-[100] flex justify-end bg-[#1F2A1F]/40 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-label={panelMode === 'create' ? 'Add Destination' : 'Edit Destination'}
          >
            <aside className="vromon-drawer-in flex h-full w-full max-w-[490px] flex-col border-l border-[#D5E6CF] bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-[#E5F0E0] px-6 py-5">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-[22px] font-bold text-[#131E14]">
                    {panelMode === 'create' ? 'Add Destination' : 'Edit Destination'}
                  </h2>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5F0E0] px-3 py-0.5 text-[14px] font-semibold text-[#145219]">
                    <span className="h-2 w-2 rounded-full bg-[#2F6B2F]" />
                    {panelMode === 'create' ? 'Draft' : 'Active'}
                  </span>
                </div>
                <p className="mt-1 text-[14px] text-[#557945]">
                  {panelMode === 'create'
                    ? 'Create a new verified destination cluster'
                    : `${form.name} (ID: DEST-BD-${String(form.destination_id || 0).padStart(3, '0')})`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPanelMode('closed')}
                aria-label="Close editor"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F6FAF3] text-[#1F2A1F] hover:bg-[#D5E6CF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              id="admin-dest-form"
              onSubmit={handleSave}
              className="flex-1 space-y-4 overflow-y-auto px-6 py-5"
            >
              {formError && (
                <Notice tone="error" onDismiss={() => setFormError('')}>
                  {formError}
                </Notice>
              )}

              <div>
                <label className={labelClass}>Destination Name</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Division</label>
                  <input
                    type="text"
                    required
                    disabled={panelMode === 'edit'}
                    value={form.division}
                    onChange={(e) => setForm({ ...form, division: e.target.value })}
                    className={`${inputClass} ${panelMode === 'edit' ? 'opacity-70' : ''}`}
                  />
                </div>
                <div>
                  <label className={labelClass}>District</label>
                  <input
                    type="text"
                    required
                    disabled={panelMode === 'edit'}
                    value={form.district}
                    onChange={(e) => setForm({ ...form, district: e.target.value })}
                    className={`${inputClass} ${panelMode === 'edit' ? 'opacity-70' : ''}`}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Bengali Local Name</label>
                <input
                  type="text"
                  value={form.name_bn}
                  onChange={(e) => setForm({ ...form, name_bn: e.target.value })}
                  placeholder="Optional Bengali name"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Overview &amp; Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-2xl border border-transparent bg-[#F6FAF3] p-4 text-[14px] leading-relaxed text-[#1F2A1F] outline-none focus:border-[#5D9253] focus:bg-white focus:ring-2 focus:ring-[#5D9253]/20"
                />
              </div>

              {/* Category & Tags */}
              <div>
                <label className={labelClass}>Category &amp; Tags</label>
                <div className="flex flex-wrap gap-2">
                  {form.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#E5F0E0] px-3 py-1.5 text-[14px] font-semibold text-[#145219]"
                    >
                      <span>{tag}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setForm({ ...form, tags: form.tags.filter((t) => t !== tag) })
                        }
                        aria-label={`Remove tag ${tag}`}
                        className="rounded-full text-[#2F6B2F] hover:text-[#B3261E]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="mt-2.5 flex gap-2">
                  <input
                    type="text"
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTag();
                      }
                    }}
                    placeholder="Add new tag..."
                    className="h-10 flex-1 rounded-full bg-[#F6FAF3] px-4 text-[14px] text-[#1F2A1F] outline-none focus:bg-white focus:ring-2 focus:ring-[#2F6B2F]/25"
                  />
                  <button
                    type="button"
                    onClick={handleAddTag}
                    className="h-10 rounded-full border border-[#D5E6CF] bg-white px-4 text-[14px] font-semibold text-[#1F2A1F] hover:bg-[#F6FAF3]"
                  >
                    + Add tag
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Latitude</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={form.latitude}
                    onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Longitude</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={form.longitude}
                    onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Ideal Duration (hrs)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={form.min_hours_needed}
                    onChange={(e) => setForm({ ...form, min_hours_needed: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Entry &amp; Permits (BDT)</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={form.local_fees_per_person}
                    onChange={(e) => setForm({ ...form, local_fees_per_person: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Hotel / Room / Night</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={form.hotel_cost_per_room_night}
                    onChange={(e) =>
                      setForm({ ...form, hotel_cost_per_room_night: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Food / Person / Day</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={form.food_cost_per_person_day}
                    onChange={(e) =>
                      setForm({ ...form, food_cost_per_person_day: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Cost Tier</label>
                <select
                  value={form.cost_level}
                  onChange={(e) =>
                    setForm({ ...form, cost_level: e.target.value as 'Low' | 'Medium' | 'High' })
                  }
                  className={inputClass}
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </div>

              {/* Hero Visual Cover Preview */}
              <div>
                <label className={labelClass}>Hero Visual Cover</label>
                <div className="overflow-hidden rounded-2xl border border-[#D5E6CF] bg-[#F6FAF3]">
                  <div className="relative h-32 w-full">
                    {form.image_url ? (
                      <img
                        src={form.image_url}
                        alt={form.name || 'Destination cover'}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[#557945]">
                        <ImageIcon className="h-7 w-7" />
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-[#1F2A1F]/70 px-3 py-2 text-white backdrop-blur-sm">
                      <span className="truncate text-[14px] font-medium">
                        {form.image_url || 'No image assigned'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowImageInput((v) => !v)}
                        className="ml-2 shrink-0 rounded-full bg-white px-3 py-1 text-[14px] font-semibold text-[#1F2A1F] hover:bg-[#E5F0E0]"
                      >
                        {showImageInput ? 'Done' : 'Replace'}
                      </button>
                    </div>
                  </div>
                  {showImageInput && (
                    <div className="border-t border-[#D5E6CF] p-3">
                      <input
                        type="text"
                        value={form.image_url}
                        onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                        placeholder="/images/destinations/... or https://..."
                        className="h-10 w-full rounded-xl bg-white px-3.5 text-[14px] text-[#1F2A1F] outline-none ring-1 ring-[#D5E6CF] focus:ring-2 focus:ring-[#2F6B2F]"
                      />
                    </div>
                  )}
                </div>
              </div>
            </form>

            <div className="flex items-center justify-between gap-3 border-t border-[#E5F0E0] px-6 py-4">
              <SecondaryButton
                type="button"
                onClick={() => setPanelMode('closed')}
                className="flex-1"
              >
                Cancel
              </SecondaryButton>
              <PrimaryButton
                type="submit"
                form="admin-dest-form"
                disabled={saving}
                className="flex-1"
              >
                {saving && <VromonCompassLoader size="inline" tone="light" />}
                <span>{panelMode === 'create' ? 'Create destination' : 'Save destination'}</span>
              </PrimaryButton>
            </div>
          </aside>
        </div>,
          document.body,
        )}

      <ConfirmDialog
        open={!!deleteTarget}
        title={`Delete ${deleteTarget?.name}?`}
        message="This will remove the destination and its transport options and seasonal climate records from PostgreSQL."
        confirmLabel="Delete destination"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
