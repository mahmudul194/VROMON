'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, CloudUpload, FileJson, Sparkles } from 'lucide-react';
import { VromonCompassLoader } from '@/components/VromonCompassLoader';
import { adminApiFetch } from '@/lib/api';
import { errorMessage } from '../_components/admin-utils';
import {
  Card,
  Notice,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  StatusPill,
} from '../_components/ui';

const SAMPLE_JSON = `[
  {
    "name": "Sreemangal Tea Sanctuary",
    "name_bn": "শ্রীমঙ্গল",
    "division": "Sylhet",
    "district": "Moulvibazar",
    "description": "Rolling emerald tea gardens, Lawachara rainforest trails, and fresh 7-layer tea.",
    "latitude": 24.3065,
    "longitude": 91.7296,
    "cost_level": "Medium",
    "min_hours_needed": 18,
    "hotel_cost_per_room_night": 2600,
    "food_cost_per_person_day": 700,
    "local_fees_per_person": 250,
    "tags": ["Tea Gardens", "Nature", "Eco-Resort"]
  }
]`;

export default function AdminDatasetImportPage() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [jsonText, setJsonText] = useState('');
  const [fileName, setFileName] = useState('');
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    records_read: number;
    loaded: number;
    failed: number;
    errors: string[];
  } | null>(null);

  const preview = useMemo(() => {
    if (!jsonText.trim()) return { valid: false, count: 0, error: '' };
    try {
      const parsed = JSON.parse(jsonText);
      const list = Array.isArray(parsed) ? parsed : [parsed];
      return { valid: true, count: list.length, error: '' };
    } catch (e: any) {
      return { valid: false, count: 0, error: e?.message || 'Invalid JSON syntax' };
    }
  }, [jsonText]);

  const handleFile = async (file?: File) => {
    if (!file) return;
    setError('');
    setResult(null);
    setFileName(file.name);
    const text = await file.text();
    setJsonText(text);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResult(null);
    if (!preview.valid) {
      setError('Fix the JSON syntax before importing.');
      return;
    }
    setSubmitting(true);
    try {
      const parsed = JSON.parse(jsonText);
      const records = Array.isArray(parsed) ? parsed : [parsed];
      const res = await adminApiFetch<{
        records_read: number;
        loaded: number;
        failed: number;
        errors: string[];
      }>('/admin/destinations/bulk', {
        method: 'POST',
        body: JSON.stringify({ records }),
      });
      setResult(res);
    } catch (err) {
      setError(errorMessage(err, 'Bulk import failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dataset Import"
        chip="JSON Upsert"
        subtitle="Validate and upsert destination records directly into Neon PostgreSQL with audit logging"
        actions={
          <Link href="/admin/logs">
            <SecondaryButton type="button">View Ingestion Logs</SecondaryButton>
          </Link>
        }
      />

      {error && (
        <Notice tone="error" onDismiss={() => setError('')}>
          {error}
        </Notice>
      )}

      {result && (
        <Card className="border border-[#2F6B2F]/20 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-6 w-6 text-[#2F6B2F]" />
              <div>
                <p className="text-[16px] font-bold text-[#131E14]">
                  Import Completed: {result.loaded} / {result.records_read} loaded
                </p>
                <p className="text-[14px] text-[#557945]">
                  Logged automatically to ingestion history.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <StatusPill tone="success">{result.loaded} Loaded</StatusPill>
              {result.failed > 0 && <StatusPill tone="danger">{result.failed} Failed</StatusPill>}
            </div>
          </div>
          {result.errors?.length > 0 && (
            <ul className="mt-4 space-y-1.5 rounded-2xl bg-[#FBE4E4] p-4 text-[14px] text-[#B3261E]">
              {result.errors.map((errMsg, idx) => (
                <li key={idx}>{errMsg}</li>
              ))}
            </ul>
          )}
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Drag/drop file picker */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                handleFile(e.dataTransfer.files?.[0]);
              }}
              onClick={() => fileRef.current?.click()}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-[24px] border-2 border-dashed p-8 text-center transition ${
                dragging
                  ? 'border-[#2F6B2F] bg-[#E5F0E0]'
                  : 'border-[#D5E6CF] bg-[#F6FAF3] hover:border-[#5D9253]'
              }`}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#2F6B2F] shadow-sm">
                <CloudUpload className="h-6 w-6" />
              </div>
              <p className="mt-3 text-[16px] font-semibold text-[#1F2A1F]">
                {fileName ? `Loaded file: ${fileName}` : 'Drop a .json destination file or click to browse'}
              </p>
              <p className="mt-1 text-[14px] text-[#557945]">
                Accepts a single JSON object or an array matching the VROMON schema
              </p>
              <input
                ref={fileRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
            </div>

            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[14px] font-semibold text-[#1F2A1F]">JSON Payload Editor</span>
                {jsonText.trim() && (
                  <StatusPill tone={preview.valid ? 'success' : 'danger'}>
                    {preview.valid
                      ? `${preview.count} record${preview.count === 1 ? '' : 's'} validated`
                      : 'Invalid JSON'}
                  </StatusPill>
                )}
              </div>
              <textarea
                rows={10}
                value={jsonText}
                onChange={(e) => setJsonText(e.target.value)}
                placeholder={SAMPLE_JSON}
                className="w-full rounded-2xl border border-[#D5E6CF] bg-[#F6FAF3] p-4 text-[14px] leading-relaxed text-[#1F2A1F] outline-none focus:border-[#2F6B2F] focus:bg-white"
              />
              {!preview.valid && preview.error && (
                <p className="mt-2 text-[14px] font-medium text-[#B3261E]">{preview.error}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <SecondaryButton
                type="button"
                onClick={() => {
                  setJsonText(SAMPLE_JSON);
                  setFileName('');
                }}
              >
                <Sparkles className="h-4 w-4 text-[#2F6B2F]" />
                <span>Load Sample Template</span>
              </SecondaryButton>

              <PrimaryButton type="submit" disabled={submitting || !preview.valid}>
                {submitting && <VromonCompassLoader size="inline" tone="light" />}
                <span>Upload &amp; Upsert Records</span>
              </PrimaryButton>
            </div>
          </form>
        </Card>

        <Card className="space-y-4 p-6 lg:col-span-4">
          <div className="flex items-center gap-2.5">
            <FileJson className="h-5 w-5 text-[#2F6B2F]" />
            <h2 className="text-[20px] font-bold text-[#131E14]">Expected JSON Format</h2>
          </div>
          <p className="text-[14px] leading-relaxed text-[#41493E]">
            Existing destinations matching the exact <strong className="text-[#1F2A1F]">name</strong>{' '}
            update safely without overwriting stored transport matrices or historical query logs.
          </p>
          <div className="rounded-2xl bg-[#F6FAF3] p-4 text-[14px] leading-relaxed text-[#1F2A1F] whitespace-pre-wrap">
            {SAMPLE_JSON}
          </div>
        </Card>
      </div>
    </div>
  );
}
