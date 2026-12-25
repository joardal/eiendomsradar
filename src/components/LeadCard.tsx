import {
  Bookmark,
  Building2,
  Copy,
  ExternalLink,
  Home,
  Layers,
  Mail,
  MapPin,
  Maximize2,
  Phone,
  Sparkles,
  UserRound,
} from 'lucide-react';
import type { LeadCrmEntry, LeadRecord } from '../types/lead';
import { estimateBoenheter, formatBoenheterChip } from '../utils/boenheter';
import {
  FOLLOW_UP_META,
  buildSeeiendomUrl,
  formatAddressLine,
  formatAreaM2,
  formatMatrikkel,
  formatNorwegianDate,
  formatRelativeDate,
  formatSourceBadge,
  formatSourceLabel,
  normalizeTelHref,
} from '../utils/format';
import {
  SEGMENT_META,
  STATUS_META,
  classifySegment,
  isSmallHouseLead,
  normalizeStatus,
} from '../utils/filters';

interface LeadCardProps {
  lead: LeadRecord;
  isSelected: boolean;
  isHovered: boolean;
  crm?: LeadCrmEntry;
  onSelect: (lead: LeadRecord) => void;
  onHover: (leadId: string | null) => void;
  onToggleSaved: (leadId: string) => void;
  onCopy: (text: string, label: string) => void;
}

export function LeadCard({
  lead,
  isSelected,
  isHovered,
  crm,
  onSelect,
  onHover,
  onToggleSaved,
  onCopy,
}: LeadCardProps) {
  const statusKey = normalizeStatus(lead.status);
  const statusStyle = STATUS_META[statusKey];
  const segmentKey = classifySegment(lead);
  const segmentStyle = SEGMENT_META[segmentKey];
  const isSmallHouse = isSmallHouseLead(lead);
  const relativeDate = formatRelativeDate(lead.dato);
  const followUp = crm?.followUp ?? 'ikke_kontaktet';
  const followUpMeta = FOLLOW_UP_META[followUp];
  const sokerNavn = lead.ansvarlig_soker?.navn?.trim() || '';
  const hasSoker = sokerNavn.length > 0 && sokerNavn !== 'Ukjent søker';
  const tiltakshaverNavn = lead.tiltakshaver?.trim() || '';
  const seeiendomUrl = !hasSoker && !tiltakshaverNavn ? buildSeeiendomUrl(lead) : null;
  const promotedTiltakshaver = !hasSoker && tiltakshaverNavn.length > 0;
  const primaryLabel = promotedTiltakshaver ? 'Tiltakshaver' : 'Søker';
  const primaryName = promotedTiltakshaver
    ? tiltakshaverNavn
    : sokerNavn || 'Ukjent søker';

  const sokerTel = lead.ansvarlig_soker?.telefon?.trim() || '';
  const thTel = lead.tiltakshaver_detaljer?.telefon?.trim() || '';
  const tel = sokerTel || thTel;
  const telLabel = sokerTel ? sokerNavn || 'ansvarlig søker' : tiltakshaverNavn || 'tiltakshaver';
  const email =
    lead.ansvarlig_soker?.epost?.trim() ||
    lead.tiltakshaver_detaljer?.epost?.trim() ||
    '';
  const areaLabel = formatAreaM2(lead.tomteareal_m2);
  const unitCount =
    typeof lead.antall_enheter === 'number' && lead.antall_enheter > 1
      ? lead.antall_enheter
      : null;
  const boenheterEst = estimateBoenheter(lead);
  const boenheterChip = formatBoenheterChip(boenheterEst);

  return (
    <article
      id={`lead-card-${lead.id}`}
      onMouseEnter={() => onHover(lead.id)}
      onMouseLeave={() => onHover(null)}
      onClick={() => onSelect(lead)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onSelect(lead);
        }
      }}
      className={`group relative cursor-pointer rounded-xl border bg-white p-3.5 transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-brand-600/30 sm:p-4 ${
        isSelected
          ? 'border-brand-700 bg-brand-50/20 shadow-card-hover ring-1 ring-brand-700/20'
          : isHovered
          ? 'border-brand-300 shadow-card-hover'
          : isSmallHouse
          ? 'border-slate-200/90 shadow-card hover:border-slate-300'
          : 'border-dashed border-slate-300 bg-slate-50/75 opacity-85 hover:opacity-100'
      }`}
    >
      {/* Topprad: Status, segment, KI, dato & lagre */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${statusStyle.badgeClass}`}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: statusStyle.dotColor }}
            />
            {lead.status_label || statusStyle.label}
          </span>

          <span
            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${segmentStyle.badgeClass}`}
          >
            {segmentStyle.label}
            {lead.bygningstype_kode && lead.bygningstype_kode !== '000' && (
              <span className="ml-1 font-mono text-[10px] opacity-65">
                {lead.bygningstype_kode}
              </span>
            )}
          </span>

          {boenheterChip && (
            <span
              title={`${boenheterEst.forklaring} (${
                boenheterEst.sikkerhet === 'eksakt' ? 'eksakt' : 'estimat'
              })`}
              className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium tabular-nums ${
                boenheterEst.antall !== null && boenheterEst.antall >= 2
                  ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800'
                  : 'border-slate-200 bg-slate-50 text-slate-600'
              }`}
            >
              <Home className="h-2.5 w-2.5 shrink-0 opacity-75" />
              {boenheterChip}
            </span>
          )}

          {unitCount && (
            <span
              title={`Gruppert prosjekt med ${unitCount} enheter på samme tomt/matrikkel`}
              className="inline-flex items-center gap-1 rounded-md border border-brand-200 bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-800"
            >
              <Layers className="h-3 w-3 shrink-0 text-brand-700" />
              {unitCount} enheter
            </span>
          )}

          {areaLabel && (
            <span
              title="Beregnet totalt eiendomsareal fra Kartverket (Matrikkelen Eiendomskart Teig)"
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-slate-600"
            >
              <Maximize2 className="h-2.5 w-2.5 shrink-0 text-slate-400" />
              Tomt: {areaLabel}
            </span>
          )}

          {!isSmallHouse && (
            <span className="inline-flex items-center rounded-md bg-slate-200/90 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
              Ekskludert segment
            </span>
          )}

          {lead.ai_tolket && (
            <span
              title="Felt som segment eller tiltakshaver er strukturert med KI – verifiser mot originalsak"
              className="inline-flex items-center gap-1 rounded-md border border-indigo-200/70 bg-indigo-50/80 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700"
            >
              <Sparkles className="h-2.5 w-2.5" />
              KI
            </span>
          )}

          {lead.source && (
            <span
              title={`Datakilde: ${formatSourceLabel(lead.source)}`}
              className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${
                lead.source.toLowerCase().includes('acos')
                  ? 'border-sky-200/80 bg-sky-50/80 text-sky-800'
                  : 'border-slate-200/80 bg-slate-50 text-slate-600'
              }`}
            >
              {formatSourceBadge(lead.source)}
            </span>
          )}

          {followUp !== 'ikke_kontaktet' && (
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${followUpMeta.className}`}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: followUpMeta.dotColor }}
              />
              {followUpMeta.shortLabel}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <div className="text-right leading-tight">
            <div className="font-mono text-[11px] font-medium tabular-nums text-slate-600">
              {formatNorwegianDate(lead.dato)}
            </div>
            {relativeDate && (
              <div
                className={`text-[10px] font-semibold ${
                  relativeDate === 'I dag' || relativeDate === 'I går'
                    ? 'text-emerald-700'
                    : 'text-slate-400'
                }`}
              >
                {relativeDate}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSaved(lead.id);
            }}
            aria-label={crm?.saved ? 'Fjern fra lagrede' : 'Lagre byggesak'}
            aria-pressed={Boolean(crm?.saved)}
            className={`rounded-lg p-1.5 transition ${
              crm?.saved
                ? 'bg-amber-50 text-amber-500 hover:bg-amber-100'
                : 'text-slate-300 hover:bg-slate-100 hover:text-slate-600'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${crm?.saved ? 'fill-amber-500' : ''}`} />
          </button>
        </div>
      </div>

      {/* Tittel */}
      <h3 className="mt-2 text-[15px] font-semibold leading-snug tracking-tight text-slate-900 group-hover:text-brand-800">
        {lead.tittel}
      </h3>

      {/* Adresse og matrikkel */}
      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1 font-medium text-slate-700">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span>{formatAddressLine(lead)}</span>
        </span>
        {(lead.gnr !== null || lead.bnr !== null) && (
          <span className="font-mono text-[11px] tabular-nums text-slate-500">
            {formatMatrikkel(lead)}
          </span>
        )}
        {lead.saksnummer && (
          <span className="font-mono text-[11px] tabular-nums text-slate-400">
            Sak {lead.saksnummer}
          </span>
        )}
      </div>

      {/* Handlingsbar kontaktlinje */}
      <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-0.5 text-xs">
          <div className="flex items-center gap-1.5 text-slate-800">
            {promotedTiltakshaver ? (
              <UserRound className="h-3.5 w-3.5 shrink-0 text-brand-700" />
            ) : (
              <Building2 className="h-3.5 w-3.5 shrink-0 text-brand-700" />
            )}
            <span className="text-slate-500">{primaryLabel}:</span>
            <span className="truncate font-semibold">{primaryName}</span>
          </div>
          {!promotedTiltakshaver && tiltakshaverNavn && (
            <div className="flex items-center gap-1.5 text-slate-500">
              <UserRound className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="truncate">Tiltakshaver: {tiltakshaverNavn}</span>
            </div>
          )}
        </div>

        <div
          className="flex shrink-0 flex-wrap items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          {tel ? (
            <div className="inline-flex overflow-hidden rounded-lg border border-brand-700/20 bg-brand-50/70">
              <a
                href={normalizeTelHref(tel)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 font-mono text-xs font-semibold tabular-nums text-brand-800 transition hover:bg-brand-700 hover:text-white"
                title={`Ring ${telLabel}`}
              >
                <Phone className="h-3.5 w-3.5" />
                <span>{tel}</span>
              </a>
              <button
                type="button"
                onClick={() => onCopy(tel, 'Telefonnummer')}
                aria-label="Kopier telefonnummer"
                title="Kopier telefonnummer"
                className="border-l border-brand-700/15 px-1.5 text-brand-700 transition hover:bg-brand-100"
              >
                <Copy className="h-3 w-3" />
              </button>
            </div>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-[11px] text-slate-400">
              <Phone className="h-3 w-3" />
              <span>Ingen tlf.</span>
            </span>
          )}

          {email && (
            <a
              href={`mailto:${email}`}
              title={`Send e-post til ${email}`}
              aria-label={`Send e-post til ${email}`}
              className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800"
            >
              <Mail className="h-3.5 w-3.5" />
            </a>
          )}

          {seeiendomUrl && (
            <a
              href={seeiendomUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Se eier i Eiendomsregisteret (BankID)"
              aria-label="Se eier i Eiendomsregisteret (BankID)"
              className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-lg border border-brand-200 bg-brand-50/70 text-brand-700 transition hover:border-brand-300 hover:bg-brand-100 hover:text-brand-900"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
