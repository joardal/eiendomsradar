import { useEffect, useState } from 'react';
import {
  Bookmark,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Globe,
  Home,
  Layers,
  Mail,
  MapPin,
  Maximize2,
  MessageSquareText,
  Phone,
  Search,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react';
import type { FollowUpStatus, LeadCrmEntry, LeadRecord } from '../types/lead';
import { estimateBoenheter, formatBoenheterChip } from '../utils/boenheter';
import {
  FOLLOW_UP_META,
  FOLLOW_UP_OPTIONS,
  buildCallScript,
  buildSeeiendomUrl,
  formatAddressLine,
  formatAreaM2,
  formatLeaderRole,
  formatMatrikkel,
  formatNorwegianDate,
  formatOrgnr,
  formatPossessiveNo,
  formatRelativeDate,
  formatSourceLabel,
  normalizeTelHref,
  safeExternalUrl,
} from '../utils/format';
import {
  SEGMENT_META,
  STATUS_META,
  classifySegment,
  hasValidCoords,
  isSmallHouseLead,
  normalizeStatus,
} from '../utils/filters';

interface LeadDrawerProps {
  lead: LeadRecord | null;
  crm?: LeadCrmEntry;
  nearbyLeads: LeadRecord[];
  canPrev: boolean;
  canNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  onSelectNearby: (lead: LeadRecord) => void;
  onToggleSaved: (leadId: string) => void;
  onSetFollowUp: (leadId: string, status: FollowUpStatus) => void;
  onSetNote: (leadId: string, note: string) => void;
  onCopy: (text: string, label: string) => void;
}

export function LeadDrawer({
  lead,
  crm,
  nearbyLeads,
  canPrev,
  canNext,
  onPrev,
  onNext,
  onClose,
  onSelectNearby,
  onToggleSaved,
  onSetFollowUp,
  onSetNote,
  onCopy,
}: LeadDrawerProps) {
  const [scriptOpen, setScriptOpen] = useState(false);
  const [unitsOpen, setUnitsOpen] = useState(false);

  useEffect(() => {
    setScriptOpen(false);
    setUnitsOpen(false);
  }, [lead?.id]);

  useEffect(() => {
    if (!lead) return;
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const inField =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';

      if (e.key === 'Escape') {
        onClose();
      } else if (!inField && e.key === 'ArrowLeft' && canPrev) {
        onPrev();
      } else if (!inField && e.key === 'ArrowRight' && canNext) {
        onNext();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lead, canPrev, canNext, onPrev, onNext, onClose]);

  if (!lead) return null;

  const statusStyle = STATUS_META[normalizeStatus(lead.status)];
  const segmentStyle = SEGMENT_META[classifySegment(lead)];
  const isSmallHouse = isSmallHouseLead(lead);
  const relativeDate = formatRelativeDate(lead.dato);
  const followUp = crm?.followUp ?? 'ikke_kontaktet';
  const tel = lead.ansvarlig_soker?.telefon?.trim() || '';
  const email = lead.ansvarlig_soker?.epost?.trim() || '';
  const orgnr = lead.ansvarlig_soker?.orgnr?.replace(/\D/g, '') || '';
  const safeSourceUrl = safeExternalUrl(lead.kilde_url);
  const safeArchiveUrl = !safeSourceUrl ? safeExternalUrl(lead.byggesak_sok_url) : null;
  const validCoords = hasValidCoords(lead);
  const norgeskartUrl = validCoords
    ? `https://www.norgeskart.no/#!?project=norgeskart&layers=1002&zoom=16&lat=${lead.lat}&lon=${lead.lng}`
    : null;
  const callScript = buildCallScript(lead);
  const seeiendomUrl = buildSeeiendomUrl(lead);
  const fullMatrikkel = formatMatrikkel(lead, true);
  const hasMatrikkel = lead.gnr !== null || lead.bnr !== null;
  const totalAreaLabel = formatAreaM2(lead.tomteareal_m2);
  const hasDistinctTeig =
    typeof lead.tomteareal_m2 === 'number' &&
    typeof lead.tomteareal_teig_m2 === 'number' &&
    lead.tomteareal_m2 > 0 &&
    lead.tomteareal_teig_m2 > 0 &&
    Math.abs(lead.tomteareal_m2 - lead.tomteareal_teig_m2) > 10 &&
    Math.abs(lead.tomteareal_m2 - lead.tomteareal_teig_m2) / lead.tomteareal_m2 >= 0.05;
  const teigAreaLabel = hasDistinctTeig ? formatAreaM2(lead.tomteareal_teig_m2) : null;
  const unitCount =
    typeof lead.antall_enheter === 'number' && lead.antall_enheter > 1
      ? lead.antall_enheter
      : null;
  const boenheterEst = estimateBoenheter(lead);
  const boenheterChip = formatBoenheterChip(boenheterEst);
  const subUnits = Array.isArray(lead.under_enheter) ? lead.under_enheter : [];

  function copySummary() {
    if (!lead) return;
    const lines = [
      lead.tittel,
      `${lead.status_label} (${formatNorwegianDate(lead.dato)})`,
      `${lead.adresse || 'Adresse ikke registrert'}, ${lead.kommunenummer ? `${lead.kommunenummer} ` : ''}${lead.kommunenavn} (${fullMatrikkel})`,
      `Ansvarlig søker: ${lead.ansvarlig_soker?.navn || 'Ukjent søker'}`,
      tel ? `Telefon: ${tel}` : null,
      email ? `E-post: ${email}` : null,
      lead.tiltakshaver ? `Tiltakshaver: ${lead.tiltakshaver}` : null,
      lead.saksnummer ? `Saksnummer: ${lead.saksnummer}` : null,
    ].filter(Boolean);
    onCopy(lines.join('\n'), 'Sakssammendrag');
  }

  const soker = lead.ansvarlig_soker;
  const sokerLeader = soker?.daglig_leder?.trim() || '';
  const sokerLeaderRole = formatLeaderRole(soker?.daglig_leder_rolle);
  const sokerTelSource = soker?.telefon_kilde?.trim() || '';
  const sokerEmailSource = soker?.epost_kilde?.trim() || '';
  const th = lead.tiltakshaver_detaljer ?? null;
  const thLeader = th?.daglig_leder?.trim() || '';
  const thLeaderRole = formatLeaderRole(th?.daglig_leder_rolle);
  const thTelSource = th?.telefon_kilde?.trim() || '';
  const thEmailSource = th?.epost_kilde?.trim() || '';
  const sokerBrregUrl =
    safeExternalUrl(soker?.brreg_url) ??
    (orgnr ? `https://virksomhet.brreg.no/nb/oppslag/enheter/${orgnr}` : null);
  const sokerWebUrl = safeExternalUrl(soker?.nettside);
  const thOrgnr = th?.orgnr?.replace(/\D/g, '') || '';
  const thBrregUrl =
    safeExternalUrl(th?.brreg_url) ??
    (thOrgnr ? `https://virksomhet.brreg.no/nb/oppslag/enheter/${thOrgnr}` : null);
  const thWebUrl = safeExternalUrl(th?.nettside);
  const thTel = th?.telefon?.trim() || '';
  const thEmail = th?.epost?.trim() || '';

  return (
    <div
      className="fixed inset-0 z-[1150] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-title"
    >
      {/* Bakgrunnsslør */}
      <div
        className="animate-fade-in absolute inset-0 bg-slate-900/25 backdrop-blur-[1px]"
        onClick={onClose}
      />

      {/* Slide-over panel */}
      <aside className="animate-slide-in-right relative flex h-full w-full max-w-[520px] flex-col border-l border-slate-200 bg-white shadow-drawer">
        {/* Topplinje */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3 sm:px-5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onPrev}
              disabled={!canPrev}
              aria-label="Forrige sak"
              title="Forrige sak (piltast venstre)"
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onNext}
              disabled={!canNext}
              aria-label="Neste sak"
              title="Neste sak (piltast høyre)"
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <span className="ml-2 font-mono text-[11px] text-slate-400">
              {lead.saksnummer ? `Sak ${lead.saksnummer}` : lead.id}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={copySummary}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              title="Kopier kort sammendrag"
            >
              <Copy className="h-3.5 w-3.5 text-slate-500" />
              <span className="hidden sm:inline">Kopier</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleSaved(lead.id)}
              aria-pressed={Boolean(crm?.saved)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                crm?.saved
                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Bookmark
                className={`h-3.5 w-3.5 ${
                  crm?.saved ? 'fill-amber-500 text-amber-500' : 'text-slate-500'
                }`}
              />
              <span>{crm?.saved ? 'Lagret' : 'Lagre'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Lukk detaljpanel"
              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollbart innhold */}
        <div className="custom-scrollbar flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-5">
          {/* Status, segment og tittel */}
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusStyle.badgeClass}`}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: statusStyle.dotColor }}
                />
                {lead.status_label || statusStyle.label}
              </span>
              <span
                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${segmentStyle.badgeClass}`}
              >
                {segmentStyle.label}
              </span>
              {boenheterChip && (
                <span
                  title={`${boenheterEst.forklaring} (${
                    boenheterEst.sikkerhet === 'eksakt' ? 'eksakt' : 'estimat'
                  })`}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium tabular-nums ${
                    boenheterEst.antall !== null && boenheterEst.antall >= 2
                      ? 'border-emerald-200 bg-emerald-50/75 text-emerald-800'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  <Home className="h-3 w-3 shrink-0 opacity-75" />
                  {boenheterChip}
                </span>
              )}
              {unitCount && (
                <span className="inline-flex items-center gap-1 rounded-md border border-brand-200 bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-800">
                  <Layers className="h-3.5 w-3.5 text-brand-700" />
                  {unitCount} enheter
                </span>
              )}
              {totalAreaLabel && (
                <span
                  title="Beregnet areal fra Kartverket"
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium tabular-nums text-slate-700"
                >
                  <Maximize2 className="h-3 w-3 text-slate-400" />
                  Tomt: {totalAreaLabel}
                  {teigAreaLabel ? ` · Teig: ${teigAreaLabel}` : ''}
                </span>
              )}
              {!isSmallHouse && (
                <span className="inline-flex items-center rounded-md bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                  Utenfor småhusfokus
                </span>
              )}
            </div>

            <h2
              id="drawer-title"
              className="mt-3 text-xl font-bold leading-snug tracking-tight text-slate-900"
            >
              {lead.tittel}
            </h2>

            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                <MapPin className="h-3.5 w-3.5 text-brand-700" />
                {formatAddressLine(lead)}
              </span>
              <span className="font-mono text-[11px] tabular-nums text-slate-500">
                {formatNorwegianDate(lead.dato)}
                {relativeDate ? ` · ${relativeDate}` : ''}
              </span>
            </div>
          </div>

          {/* Primært kontaktkort: Ansvarlig søker */}
          <section className="rounded-2xl border border-brand-700/15 bg-gradient-to-br from-brand-50/75 via-white to-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-700">
                  Ansvarlig søker / kontaktpunkt
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <Building2 className="h-4 w-4 shrink-0 text-brand-700" />
                  <h3 className="truncate text-base font-bold text-slate-900">
                    {lead.ansvarlig_soker?.navn || 'Ukjent søker'}
                  </h3>
                </div>
                {sokerLeader && (
                  <p className="mt-1 text-xs text-slate-700">
                    <span className="text-slate-500">Spør etter:</span>{' '}
                    <span className="font-semibold text-slate-900">{sokerLeader}</span>
                    {sokerLeaderRole && (
                      <span className="text-slate-500"> ({sokerLeaderRole})</span>
                    )}
                  </p>
                )}
                {orgnr && (
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    <button
                      type="button"
                      onClick={() => onCopy(orgnr, 'Org.nr')}
                      className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums text-slate-600 hover:text-brand-800"
                      title="Kopier organisasjonsnummer"
                    >
                      Org.nr {formatOrgnr(orgnr)}
                      <Copy className="h-3 w-3 opacity-60" />
                    </button>
                    {sokerBrregUrl && (
                      <a
                        href={sokerBrregUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 text-[11px] font-medium text-brand-700 hover:underline"
                      >
                        Brreg
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    )}
                    {sokerWebUrl && (
                      <a
                        href={sokerWebUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 text-[11px] font-medium text-brand-700 hover:underline"
                      >
                        <Globe className="h-2.5 w-2.5" />
                        {soker?.nettside}
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {tel ? (
                <a
                  href={normalizeTelHref(tel)}
                  title={sokerTelSource ? `Kilde: ${sokerTelSource}` : undefined}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-700 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-800"
                >
                  <Phone className="h-4 w-4" />
                  <span className="font-mono tabular-nums">{tel}</span>
                </a>
              ) : (
                <div className="inline-flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-500">
                  <Phone className="h-4 w-4" />
                  <span>Telefon ikke registrert</span>
                </div>
              )}

              {email ? (
                <a
                  href={`mailto:${email}?subject=${encodeURIComponent(
                    `Henvendelse om ${lead.adresse || lead.tittel} (${lead.kommunenavn})`
                  )}`}
                  title={sokerEmailSource ? `Kilde: ${sokerEmailSource}` : undefined}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-brand-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-brand-800 transition hover:bg-brand-50"
                >
                  <Mail className="h-4 w-4" />
                  <span className="truncate">Send e-post</span>
                </a>
              ) : (
                <div className="inline-flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-500">
                  <Mail className="h-4 w-4" />
                  <span>E-post ikke registrert</span>
                </div>
              )}
            </div>

            {(tel || email) && (
              <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">
                {email && (
                  <button
                    type="button"
                    onClick={() => onCopy(email, 'E-postadresse')}
                    title={sokerEmailSource ? `Kilde: ${sokerEmailSource}` : 'Kopier e-postadresse'}
                    className="inline-flex items-center gap-1 hover:text-brand-800"
                  >
                    <Copy className="h-3 w-3" />
                    <span className="truncate">{email}</span>
                  </button>
                )}
                {(sokerTelSource || sokerEmailSource) && (
                  <span
                    className="text-[10px] text-slate-400"
                    title={[
                      sokerTelSource ? `Telefon: ${sokerTelSource}` : null,
                      sokerEmailSource ? `E-post: ${sokerEmailSource}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  >
                    Kilde:{' '}
                    {Array.from(
                      new Set([sokerTelSource, sokerEmailSource].filter(Boolean))
                    ).join(' / ')}
                  </span>
                )}
              </div>
            )}

            {/* Tiltakshaver (med ev. Brreg-berikelse) */}
            {(lead.tiltakshaver || th) && (
              <div className="mt-3 border-t border-brand-700/10 pt-3 text-xs">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <UserRound className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span className="text-slate-500">Tiltakshaver:</span>
                  <span className="font-semibold text-slate-800">
                    {lead.tiltakshaver || th?.navn}
                  </span>
                  {th?.organisasjonsform && (
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                      {th.organisasjonsform}
                    </span>
                  )}
                </div>

                {th &&
                  (thLeader || thOrgnr || th.naering || th.brreg_adresse || thTel || thEmail || thWebUrl) && (
                    <div className="mt-2 space-y-1.5 rounded-xl border border-slate-200/80 bg-white/90 p-2.5 text-[11px] text-slate-600">
                      {thLeader && (
                        <p className="text-slate-700">
                          <span className="text-slate-400">Spør etter:</span>{' '}
                          <span className="font-semibold text-slate-900">{thLeader}</span>
                          {thLeaderRole && (
                            <span className="text-slate-500"> ({thLeaderRole})</span>
                          )}
                        </p>
                      )}
                      {(thOrgnr || thBrregUrl || thWebUrl) && (
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          {thOrgnr && (
                            <button
                              type="button"
                              onClick={() => onCopy(thOrgnr, 'Org.nr (tiltakshaver)')}
                              className="inline-flex items-center gap-1 font-mono tabular-nums hover:text-brand-800"
                            >
                              Org.nr {formatOrgnr(thOrgnr)}
                              <Copy className="h-2.5 w-2.5 opacity-60" />
                            </button>
                          )}
                          {thBrregUrl && (
                            <a
                              href={thBrregUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-0.5 font-medium text-brand-700 hover:underline"
                            >
                              Brreg
                              <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          )}
                          {thWebUrl && (
                            <a
                              href={thWebUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline"
                            >
                              <Globe className="h-3 w-3" />
                              {th.nettside}
                            </a>
                          )}
                        </div>
                      )}
                      {th.naering && (
                        <p className="text-slate-600">
                          <span className="text-slate-400">Næring:</span> {th.naering}
                        </p>
                      )}
                      {th.brreg_adresse && (
                        <p className="text-slate-600">
                          <span className="text-slate-400">Adresse:</span> {th.brreg_adresse}
                        </p>
                      )}
                      {(thTel || thEmail) && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {thTel && (
                            <a
                              href={normalizeTelHref(thTel)}
                              title={thTelSource ? `Kilde: ${thTelSource}` : undefined}
                              className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-2 py-1 font-mono text-[11px] font-semibold text-brand-800 hover:bg-brand-100"
                            >
                              <Phone className="h-3 w-3" />
                              {thTel}
                            </a>
                          )}
                          {thEmail && (
                            <a
                              href={`mailto:${thEmail}`}
                              title={thEmailSource ? `Kilde: ${thEmailSource}` : undefined}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800"
                            >
                              <Mail className="h-3 w-3" />
                              {thEmail}
                            </a>
                          )}
                          {(thTelSource || thEmailSource) && (
                            <span
                              className="text-[10px] text-slate-400"
                              title={[
                                thTelSource ? `Telefon: ${thTelSource}` : null,
                                thEmailSource ? `E-post: ${thEmailSource}` : null,
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            >
                              Kilde:{' '}
                              {Array.from(
                                new Set([thTelSource, thEmailSource].filter(Boolean))
                              ).join(' / ')}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  )}
              </div>
            )}

            {/* Sammenleggbar åpningsreplikk */}
            <div className="mt-3 border-t border-brand-700/10 pt-3">
              <button
                type="button"
                onClick={() => setScriptOpen((v) => !v)}
                className="flex w-full items-center justify-between text-xs font-semibold text-brand-800 hover:text-brand-900"
              >
                <span className="inline-flex items-center gap-1.5">
                  <MessageSquareText className="h-3.5 w-3.5" />
                  Forslag til åpningsreplikk ved oppringing
                </span>
                <ChevronDown
                  className={`h-4 w-4 transition ${scriptOpen ? 'rotate-180' : ''}`}
                />
              </button>
              {scriptOpen && (
                <div className="mt-2 rounded-xl border border-brand-100 bg-white p-3 text-xs leading-relaxed text-slate-700">
                  <p>{callScript}</p>
                  <button
                    type="button"
                    onClick={() => onCopy(callScript, 'Åpningsreplikk')}
                    className="mt-2 inline-flex items-center gap-1 rounded-md bg-brand-50 px-2 py-1 text-[11px] font-semibold text-brand-800 hover:bg-brand-100"
                  >
                    <Copy className="h-3 w-3" />
                    Kopier replikk
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Min oppfølging (lokalt i nettleseren) */}
          <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">
                Min oppfølging
              </h3>
              <span className="text-[10px] font-medium text-slate-400">
                Lagres lokalt i nettleseren
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {FOLLOW_UP_OPTIONS.map((option) => {
                const meta = FOLLOW_UP_META[option];
                const active = followUp === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => onSetFollowUp(lead.id, option)}
                    aria-pressed={active}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                      active
                        ? `${meta.className} ring-2 ring-slate-900/10`
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: meta.dotColor }}
                    />
                    {meta.label}
                  </button>
                );
              })}
            </div>

            <textarea
              rows={3}
              value={crm?.note ?? ''}
              onChange={(e) => onSetNote(lead.id, e.target.value)}
              placeholder="Skriv internt notat etter samtale (f.eks. hvem du snakket med, tidsplan, ønsket tilbud)…"
              className="mt-3 w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/15"
            />
          </section>

          {/* Eiendoms- og saksfakta */}
          <section>
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Eiendoms- og saksfakta
            </h3>
            <dl className="mt-2.5 grid grid-cols-1 gap-x-4 gap-y-2.5 rounded-xl border border-slate-200 bg-white p-4 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-[11px] text-slate-400">Kommune / Fylke</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  <span className="font-mono text-[11px] text-slate-500">
                    {lead.kommunenummer}
                  </span>{' '}
                  {lead.kommunenavn} · {lead.fylkesnavn}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-slate-400">Matrikkelident</dt>
                <dd className="mt-0.5 flex items-center gap-1.5 font-mono text-[11px] font-medium tabular-nums text-slate-900">
                  <span>{fullMatrikkel}</span>
                  {hasMatrikkel && (
                    <button
                      type="button"
                      onClick={() => onCopy(fullMatrikkel, 'Matrikkelident')}
                      className="text-slate-400 hover:text-brand-700"
                      aria-label="Kopier matrikkelident"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-slate-400">Bygningstype (NS 3457)</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {lead.bygningstype_kode && (
                    <span className="mr-1 font-mono text-[11px] text-slate-500">
                      {lead.bygningstype_kode}
                    </span>
                  )}
                  {lead.bygningstype_label || 'Ikke spesifisert'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-slate-400">Saksnummer</dt>
                <dd className="mt-0.5 font-mono text-[11px] font-medium tabular-nums text-slate-900">
                  {lead.saksnummer || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-slate-400">Datakilde</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {formatSourceLabel(lead.source)}{' '}
                  <span className="font-mono text-[10px] text-slate-400">
                    ({lead.source})
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-slate-400">Koordinater</dt>
                <dd className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-900">
                  {validCoords
                    ? `${lead.lat.toFixed(4)}, ${lead.lng.toFixed(4)}`
                    : 'Mangler koordinater'}
                </dd>
              </div>
              {totalAreaLabel && (
                <div className="sm:col-span-2">
                  <dt className="text-[11px] text-slate-400">Tomteareal</dt>
                  <dd className="mt-0.5 flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-slate-900">
                    <span className="font-mono text-[11px] font-semibold tabular-nums">
                      Tomt: {totalAreaLabel}
                    </span>
                    {teigAreaLabel && (
                      <span className="font-mono text-[11px] tabular-nums text-slate-600">
                        Bygningsteig: {teigAreaLabel}
                      </span>
                    )}
                    <span className="text-[10px] text-slate-400">
                      Beregnet areal fra Kartverket
                    </span>
                  </dd>
                </div>
              )}
            </dl>

            {/* Grupperte underenheter på samme tomt */}
            {unitCount && subUnits.length > 0 && (
              <div className="mt-2.5 rounded-xl border border-brand-200/80 bg-brand-50/40">
                <button
                  type="button"
                  onClick={() => setUnitsOpen((v) => !v)}
                  aria-expanded={unitsOpen}
                  className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-semibold text-brand-900 transition hover:bg-brand-50/80"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-brand-700" />
                    Vis alle {unitCount} enheter på tomten
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-brand-700 transition ${
                      unitsOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {unitsOpen && (
                  <ul className="divide-y divide-brand-100 border-t border-brand-100 bg-white/90">
                    {subUnits.map((unit, idx) => {
                      const uStatus = STATUS_META[normalizeStatus(unit.status)];
                      return (
                        <li
                          key={unit.id || `unit-${idx}`}
                          className="flex items-start justify-between gap-2 px-3.5 py-2 text-[11px]"
                        >
                          <div className="min-w-0">
                            <div className="truncate font-medium text-slate-900">
                              {unit.adresse || `Enhet ${idx + 1}`}
                            </div>
                            <div className="text-slate-500">
                              {unit.bygningstype_label || 'Ikke spesifisert'}
                              {unit.bygningstype_kode && unit.bygningstype_kode !== '000' && (
                                <span className="ml-1 font-mono text-[10px] text-slate-400">
                                  {unit.bygningstype_kode}
                                </span>
                              )}
                            </div>
                          </div>
                          <span
                            className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${uStatus.badgeClass}`}
                          >
                            {unit.status_label || uStatus.shortLabel}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}

            {/* KI-merknad */}
            {lead.ai_tolket && (
              <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-3 py-2.5 text-[11px] leading-relaxed text-indigo-900">
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600" />
                <p>
                  <strong>KI-tolket sak:</strong> Segment, bygningstype eller kontaktfelt
                  kan være strukturert automatisk fra postlistetekst. Kontroller mot
                  originalsak før kontraktsinngåelse.
                </p>
              </div>
            )}

            {/* Eksterne lenker */}
            <div className="mt-3 flex flex-wrap gap-2">
              {safeSourceUrl && (
                <a
                  href={safeSourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Åpne originalsak
                </a>
              )}
              {norgeskartUrl && (
                <a
                  href={norgeskartUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  Åpne i Norgeskart
                </a>
              )}
              {seeiendomUrl && (
                <a
                  href={seeiendomUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50/70 px-3 py-2 text-xs font-semibold text-brand-800 transition hover:border-brand-300 hover:bg-brand-100"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Se eier i Eiendomsregisteret (BankID)
                </a>
              )}
              {safeArchiveUrl && (
                <a
                  href={safeArchiveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800"
                >
                  <Search className="h-3.5 w-3.5 text-slate-500" />
                  Søk i {formatPossessiveNo(lead.kommunenavn)} byggesaksarkiv
                </a>
              )}
            </div>
            {seeiendomUrl && (
              <p className="mt-1.5 text-[11px] text-slate-400">
                Åpner Kartverkets offisielle grunnbok i ny fane (krever BankID).
              </p>
            )}
          </section>

          {/* Lignende saker i samme kommune */}
          {nearbyLeads.length > 0 && (
            <section>
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Andre saker i {lead.kommunenavn}
              </h3>
              <div className="mt-2 space-y-1.5">
                {nearbyLeads.map((other) => {
                  const st = STATUS_META[normalizeStatus(other.status)];
                  return (
                    <button
                      key={other.id}
                      type="button"
                      onClick={() => onSelectNearby(other)}
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left transition hover:border-brand-300 hover:bg-brand-50/40"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-slate-900">
                          {other.tittel}
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500">
                          <span className="truncate">
                            {other.adresse || 'Adresse ikke registrert'}
                          </span>
                          <span>·</span>
                          <span className="font-mono text-[10px]">
                            {formatNorwegianDate(other.dato)}
                          </span>
                        </div>
                      </div>
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: st.dotColor }}
                        title={other.status_label}
                      />
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </aside>
    </div>
  );
}
