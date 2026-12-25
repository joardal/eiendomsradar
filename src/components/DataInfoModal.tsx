import { useEffect, useRef } from 'react';
import { Database, RotateCcw, ShieldCheck, Upload, X } from 'lucide-react';
import type { LeadRecord } from '../types/lead';
import { SEGMENT_META, classifySegment, isSmallHouseLead } from '../utils/filters';
import { formatSourceLabel } from '../utils/format';

interface DataInfoModalProps {
  open: boolean;
  onClose: () => void;
  leads: LeadRecord[];
  isCustomUpload: boolean;
  loadedFiles: string[];
  onImportFiles: (files: FileList) => void;
  onResetToDefault: () => void;
}

export function DataInfoModal({
  open,
  onClose,
  leads,
  isCustomUpload,
  loadedFiles,
  onImportFiles,
  onResetToDefault,
}: DataInfoModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const smallHouseCount = leads.filter(isSmallHouseLead).length;
  const excludedCount = leads.length - smallHouseCount;

  const bySegment = new Map<string, number>();
  const bySource = new Map<string, number>();

  for (const lead of leads) {
    const seg = classifySegment(lead);
    bySegment.set(seg, (bySegment.get(seg) ?? 0) + 1);
    bySource.set(lead.source, (bySource.get(lead.source) ?? 0) + 1);
  }

  return (
    <div
      className="fixed inset-0 z-[1300] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="data-info-title"
    >
      <div
        className="animate-fade-in absolute inset-0 bg-slate-900/35 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="animate-pop-up relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-float">
        <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="data-info-title"
                className="text-base font-bold text-slate-900"
              >
                Data og import
              </h2>
              <p className="text-xs text-slate-500">
                {leads.length.toLocaleString('nb-NO')} saker lastet ·{' '}
                {loadedFiles.length > 0 ? loadedFiles.join(', ') : 'standard datasett'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Lukk vindu"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="custom-scrollbar max-h-[70vh] space-y-4 overflow-y-auto px-5 py-4 text-xs leading-relaxed text-slate-600">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-slate-700">
            Appen laster <code className="font-mono text-[11px]">public/data/leads_master.json</code>{' '}
            automatisk ved oppstart. Du kan også laste inn én eller flere egne{' '}
            <code className="font-mono text-[11px]">.json</code>-filer lokalt i nettleseren herfra.
          </div>

          {/* Import / tilbakestill */}
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  onImportFiles(e.target.files);
                  e.target.value = '';
                }
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-brand-800"
            >
              <Upload className="h-3.5 w-3.5" />
              Importer JSON-filer
            </button>
            {isCustomUpload && (
              <button
                type="button"
                onClick={onResetToDefault}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Tilbakestill til standarddata
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
              <div className="font-mono text-xl font-bold tabular-nums text-slate-900">
                {leads.length}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">Totalt lastet</div>
            </div>
            <div className="rounded-xl border border-brand-200 bg-brand-50/60 p-3 text-center">
              <div className="font-mono text-xl font-bold tabular-nums text-brand-800">
                {smallHouseCount}
              </div>
              <div className="mt-0.5 text-[11px] text-brand-700">Småhus / tomter</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
              <div className="font-mono text-xl font-bold tabular-nums text-slate-600">
                {excludedCount}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">Skjult støy</div>
            </div>
          </div>

          <div>
            <h3 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5 text-brand-700" />
              Segmentfordeling
            </h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {Array.from(bySegment.entries()).map(([seg, count]) => {
                const meta =
                  SEGMENT_META[seg as keyof typeof SEGMENT_META] ?? SEGMENT_META.annet;
                return (
                  <span
                    key={seg}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${meta.badgeClass}`}
                  >
                    <span>{meta.label}</span>
                    <span className="font-mono text-[10px] font-bold tabular-nums">
                      {count}
                    </span>
                  </span>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
              Datakilder i datasettet
            </h3>
            <ul className="mt-1.5 space-y-1">
              {Array.from(bySource.entries()).map(([source, count]) => (
                <li
                  key={source}
                  className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5"
                >
                  <span>
                    <strong className="text-slate-800">
                      {formatSourceLabel(source)}
                    </strong>{' '}
                    <span className="font-mono text-[10px] text-slate-400">
                      {source}
                    </span>
                  </span>
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-slate-700">
                    {count} saker
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-100 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-200"
          >
            Lukk
          </button>
        </div>
      </div>
    </div>
  );
}
