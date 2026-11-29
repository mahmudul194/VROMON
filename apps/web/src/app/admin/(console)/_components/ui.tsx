'use client';

import React, { useEffect } from 'react';
import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { VromonCompassLoader } from '@/components/VromonCompassLoader';

/* ------------------------------------------------------------------ pills */

type PillTone = 'success' | 'warning' | 'danger' | 'neutral' | 'info';

const PILL_TONES: Record<PillTone, string> = {
  success: 'bg-[#E5F0E0] text-[#145219]',
  warning: 'bg-[#FFF1C2] text-[#7A5A00]',
  danger: 'bg-[#FBE4E4] text-[#B3261E]',
  neutral: 'bg-[#EEF2EB] text-[#41493E]',
  info: 'bg-[#D5E6CF] text-[#2F6B2F]',
};

export function StatusPill({
  tone = 'neutral',
  children,
  className = '',
}: {
  tone?: PillTone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-[14px] font-semibold leading-5 ${PILL_TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function importTone(status: string): PillTone {
  if (status === 'Success') return 'success';
  if (status === 'Partial') return 'warning';
  return 'danger';
}

/* ------------------------------------------------------------------- card */

export function Card({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-[24px] bg-white shadow-soft ${className}`}>{children}</div>
  );
}

/* ----------------------------------------------------------- page header */

export function PageHeader({
  title,
  subtitle,
  chip,
  actions,
}: {
  title: string;
  subtitle: React.ReactNode;
  chip?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <div className="flex items-center gap-3">
          <h1 className="text-[40px] font-bold leading-[48px] tracking-tight text-[#131E14]">
            {title}
          </h1>
          {chip && (
            <span className="inline-flex items-center gap-2 rounded-full bg-[#D5E6CF] px-3 py-1 text-[14px] font-semibold text-[#145219]">
              <span className="h-2 w-2 rounded-full bg-[#2F6B2F]" />
              {chip}
            </span>
          )}
        </div>
        <p className="mt-1 text-[16px] text-[#557945]">{subtitle}</p>
      </div>
      {actions && <div className="flex items-center gap-3">{actions}</div>}
    </div>
  );
}

/* --------------------------------------------------------------- buttons */

export function PrimaryButton({
  children,
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#2F6B2F] px-6 text-[14px] font-semibold text-white shadow-soft transition hover:bg-[#145219] disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      {children}
    </button>
  );
}

export function SecondaryButton({
  children,
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex h-12 items-center justify-center gap-2 rounded-full border border-[#D5E6CF] bg-white px-6 text-[14px] font-semibold text-[#1F2A1F] shadow-soft transition hover:bg-[#F6FAF3] disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      {children}
    </button>
  );
}

export const inputClass =
  'h-12 w-full rounded-2xl border border-transparent bg-[#F6FAF3] px-4 text-[14px] text-[#1F2A1F] outline-none transition placeholder:text-[#7B8977] focus:border-[#5D9253] focus:bg-white focus:ring-2 focus:ring-[#5D9253]/20';

export const labelClass = 'mb-2 block text-[14px] font-semibold text-[#1F2A1F]';

export const thClass =
  'px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wider text-[#557945]';

/* -------------------------------------------------------------- feedback */

export function Notice({
  tone,
  children,
  onDismiss,
}: {
  tone: 'success' | 'error';
  children: React.ReactNode;
  onDismiss?: () => void;
}) {
  const isOk = tone === 'success';
  return (
    <div
      role={isOk ? 'status' : 'alert'}
      className={`mb-4 flex items-start gap-3 rounded-2xl px-4 py-3 text-[14px] font-medium ${
        isOk ? 'bg-[#E5F0E0] text-[#145219]' : 'bg-[#FBE4E4] text-[#B3261E]'
      }`}
    >
      {isOk ? (
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
      ) : (
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
      )}
      <span className="flex-1">{children}</span>
      {onDismiss && (
        <button type="button" onClick={onDismiss} aria-label="Dismiss" className="shrink-0">
          <X className="h-5 w-5" />
        </button>
      )}
    </div>
  );
}

export function LoadingBlock({ label = 'Loading' }: { label?: string }) {
  return <VromonCompassLoader size="card" label={`${label}...`} className="py-16" />;
}

export function EmptyRow({ children }: { children: React.ReactNode }) {
  return <div className="py-14 text-center text-[14px] text-[#557945]">{children}</div>;
}

/* ------------------------------------------------------------ pagination */

function pageList(page: number, pageCount: number): (number | 'gap-start' | 'gap-end')[] {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, i) => i + 1);
  const pages: (number | 'gap-start' | 'gap-end')[] = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(pageCount - 1, page + 1);
  if (start > 2) pages.push('gap-start');
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < pageCount - 1) pages.push('gap-end');
  pages.push(pageCount);
  return pages;
}

export function Pagination({
  page,
  pageSize,
  total,
  noun,
  onPage,
}: {
  page: number;
  pageSize: number;
  total: number;
  noun: string;
  onPage: (page: number) => void;
}) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const btn =
    'flex h-10 w-10 items-center justify-center rounded-full border border-[#D5E6CF] bg-white text-[14px] font-semibold text-[#1F2A1F] transition hover:bg-[#F6FAF3] disabled:cursor-not-allowed disabled:opacity-40';

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5F0E0] pt-5">
      <p className="text-[14px] text-[#557945]">
        Showing <span className="font-semibold text-[#1F2A1F]">{from}</span> to{' '}
        <span className="font-semibold text-[#1F2A1F]">{to}</span> of{' '}
        <span className="font-semibold text-[#1F2A1F]">{total}</span> {noun}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className={btn}
          onClick={() => onPage(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        {pageList(page, pageCount).map((p) =>
          typeof p === 'number' ? (
            <button
              key={p}
              type="button"
              onClick={() => onPage(p)}
              aria-current={p === page ? 'page' : undefined}
              className={`flex h-10 w-10 items-center justify-center rounded-full text-[14px] font-semibold transition ${
                p === page
                  ? 'bg-[#2F6B2F] text-white shadow-soft'
                  : 'border border-[#D5E6CF] bg-white text-[#1F2A1F] hover:bg-[#F6FAF3]'
              }`}
            >
              {p}
            </button>
          ) : (
            <span key={p} className="px-1 text-[14px] text-[#557945]">
              ...
            </span>
          ),
        )}
        <button
          type="button"
          className={btn}
          onClick={() => onPage(page + 1)}
          disabled={page >= pageCount}
          aria-label="Next page"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- drawer */

export function Drawer({
  open,
  onClose,
  header,
  footer,
  children,
}: {
  open: boolean;
  onClose: () => void;
  header: React.ReactNode;
  footer: React.ReactNode;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-[#1F2A1F]/25"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        className="vromon-drawer-in fixed bottom-4 right-4 top-4 z-50 flex w-[480px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-[24px] bg-white shadow-ambient"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E5F0E0] px-7 py-6">
          <div className="min-w-0">{header}</div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F6FAF3] text-[#1F2A1F] transition hover:bg-[#D5E6CF]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-7 py-6">{children}</div>
        <div className="flex items-center justify-between gap-3 border-t border-[#E5F0E0] px-7 py-5">
          {footer}
        </div>
      </aside>
    </>
  );
}

/* --------------------------------------------------------------- confirm */

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  busy,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: React.ReactNode;
  confirmLabel: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#1F2A1F]/40 p-4">
      <div role="alertdialog" aria-modal="true" className="vromon-modal-in w-full max-w-[440px] rounded-[24px] bg-white p-7 shadow-ambient">
        <h2 className="text-[20px] font-bold text-[#131E14]">{title}</h2>
        <p className="mt-2 text-[14px] leading-6 text-[#41493E]">{message}</p>
        <div className="mt-6 flex justify-end gap-3">
          <SecondaryButton onClick={onCancel} disabled={busy}>
            Cancel
          </SecondaryButton>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#B3261E] px-6 text-[14px] font-semibold text-white shadow-soft transition hover:bg-[#8C1D18] disabled:opacity-60"
          >
            {busy && <VromonCompassLoader size="inline" tone="light" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
