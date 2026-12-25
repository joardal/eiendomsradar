import { Bookmark, Phone, Sparkles } from 'lucide-react';
import type { LeadCrmMap, LeadRecord } from '../types/lead';
import {
  FOLLOW_UP_META,
  formatAddressLine,
  formatMatrikkel,
  formatNorwegianDate,
  normalizeTelHref,
} from '../utils/format';
import {
  SEGMENT_META,
  STATUS_META,
  classifySegment,
  normalizeStatus,
} from '../utils/filters';

interface LeadTableProps {
  leads: LeadRecord[];
  selectedId: string | null;
  crmMap: LeadCrmMap;
  onSelect: (lead: LeadRecord) => void;
  onHover: (leadId: string | null) => void;
  onToggleSaved: (leadId: string) => void;
}

export function LeadTable({
  leads,
  selectedId,
  crmMap,
  onSelect,
  onHover,
  onToggleSaved,
}: LeadTableProps) {
  return (
    <div className="custom-scrollbar overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-card">
      <table className="w-full min-w-[780px] border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            <th className="w-9 px-2 py-2.5 text-center" aria-label="Lagre" />
            <th className="px-3 py-2.5">Status</th>
            <th className="px-3 py-2.5">Dato</th>
            <th className="px-3 py-2.5">Prosjekt / Adresse</th>
            <th className="px-3 py-2.5">Kommune</th>
            <th className="px-3 py-2.5">Type</th>
            <th className="px-3 py-2.5">Ansvarlig søker</th>
            <th className="px-3 py-2.5">Telefon</th>
            <th className="px-3 py-2.5">Oppfølging</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {leads.map((lead) => {
            const st = STATUS_META[normalizeStatus(lead.status)];
            const seg = SEGMENT_META[classifySegment(lead)];
            const crm = crmMap[lead.id];
            const followUp = crm?.followUp ?? 'ikke_kontaktet';
            const fMeta = FOLLOW_UP_META[followUp];
            const isSelected = lead.id === selectedId;
            const sokerNavn = lead.ansvarlig_soker?.navn?.trim() || '';
            const hasSoker = sokerNavn.length > 0 && sokerNavn !== 'Ukjent søker';
            const contactName = hasSoker
              ? sokerNavn
              : lead.tiltakshaver?.trim() || 'Ukjent søker';
            const tel =
              lead.ansvarlig_soker?.telefon?.trim() ||
              lead.tiltakshaver_detaljer?.telefon?.trim() ||
              '';

            return (
              <tr
                key={lead.id}
                id={`lead-row-${lead.id}`}
                onClick={() => onSelect(lead)}
                onMouseEnter={() => onHover(lead.id)}
                onMouseLeave={() => onHover(null)}
                className={`cursor-pointer transition ${
                  isSelected
                    ? 'bg-brand-50/70'
                    : 'hover:bg-slate-50/90'
                }`}
              >
                <td
                  className="px-2 py-2.5 text-center"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => onToggleSaved(lead.id)}
                    aria-label={crm?.saved ? 'Fjern fra lagrede' : 'Lagre byggesak'}
                    className={`rounded p-1 transition ${
                      crm?.saved
                        ? 'text-amber-500 hover:bg-amber-50'
                        : 'text-slate-300 hover:text-slate-600'
                    }`}
                  >
                    <Bookmark
                      className={`h-3.5 w-3.5 ${crm?.saved ? 'fill-amber-500' : ''}`}
                    />
                  </button>
                </td>
                <td className="whitespace-nowrap px-3 py-2.5">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${st.badgeClass}`}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: st.dotColor }}
                    />
                    {st.shortLabel}
                  </span>
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[11px] tabular-nums text-slate-600">
                  {formatNorwegianDate(lead.dato)}
                </td>
                <td className="max-w-[260px] px-3 py-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate font-semibold text-slate-900">
                      {lead.tittel}
                    </span>
                    {lead.ai_tolket && (
                      <Sparkles
                        className="h-3 w-3 shrink-0 text-indigo-500"
                        aria-label="KI-tolket"
                      />
                    )}
                  </div>
                  <div className="truncate text-[11px] text-slate-500">
                    {formatAddressLine(lead, false)}
                    {(lead.gnr !== null || lead.bnr !== null) && (
                      <>
                        {' · '}
                        <span className="font-mono">{formatMatrikkel(lead)}</span>
                      </>
                    )}
                  </div>
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-slate-700">
                  <div className="font-medium">{lead.kommunenavn}</div>
                  {lead.fylkesnavn !== lead.kommunenavn && (
                    <div className="text-[10px] text-slate-400">{lead.fylkesnavn}</div>
                  )}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5">
                  <span
                    className={`inline-flex rounded border px-1.5 py-0.5 text-[10px] font-medium ${seg.badgeClass}`}
                  >
                    {seg.label}
                  </span>
                </td>
                <td className="max-w-[180px] truncate px-3 py-2.5 font-medium text-slate-800">
                  {contactName}
                </td>
                <td
                  className="whitespace-nowrap px-3 py-2.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  {tel ? (
                    <a
                      href={normalizeTelHref(tel)}
                      className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold tabular-nums text-brand-700 hover:underline"
                    >
                      <Phone className="h-3 w-3" />
                      {tel}
                    </a>
                  ) : (
                    <span className="text-slate-300">—</span>
                  )}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${fMeta.className}`}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: fMeta.dotColor }}
                    />
                    {fMeta.shortLabel}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
