import type { FollowUpStatus, LeadCrmMap, LeadRecord } from '../types/lead';
import { estimateBoenheter } from './boenheter';

const NORWEGIAN_MONTHS_SHORT = [
  'jan.',
  'feb.',
  'mar.',
  'apr.',
  'mai',
  'jun.',
  'jul.',
  'aug.',
  'sep.',
  'okt.',
  'nov.',
  'des.',
];

export const FOLLOW_UP_META: Record<
  FollowUpStatus,
  { label: string; shortLabel: string; className: string; dotColor: string }
> = {
  ikke_kontaktet: {
    label: 'Ikke kontaktet',
    shortLabel: 'Ikke kontaktet',
    className: 'bg-slate-100 text-slate-600 border-slate-200',
    dotColor: '#94a3b8',
  },
  kontaktet: {
    label: 'Kontaktet',
    shortLabel: 'Kontaktet',
    className: 'bg-sky-50 text-sky-800 border-sky-200',
    dotColor: '#0ea5e9',
  },
  tilbud_sendt: {
    label: 'Tilbud sendt',
    shortLabel: 'Tilbud sendt',
    className: 'bg-brand-50 text-brand-800 border-brand-200',
    dotColor: '#0f4c45',
  },
  interessant: {
    label: 'Interessant',
    shortLabel: 'Interessant',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotColor: '#10b981',
  },
  ikke_relevant: {
    label: 'Ikke relevant',
    shortLabel: 'Avskrevet',
    className: 'bg-rose-50 text-rose-700 border-rose-200',
    dotColor: '#f43f5e',
  },
};

export const FOLLOW_UP_OPTIONS: FollowUpStatus[] = [
  'ikke_kontaktet',
  'kontaktet',
  'tilbud_sendt',
  'interessant',
  'ikke_relevant',
];

export function parseIsoDateLocal(dateStr: string): Date | null {
  if (!dateStr) return null;
  const parts = dateStr.slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

export function formatNorwegianDate(dateStr: string): string {
  const d = parseIsoDateLocal(dateStr);
  if (!d) return dateStr || 'Ukjent dato';
  const day = d.getDate();
  const month = NORWEGIAN_MONTHS_SHORT[d.getMonth()] ?? '';
  const year = d.getFullYear();
  return `${day}. ${month} ${year}`;
}

export function getDaysSince(dateStr: string, referenceDate?: Date): number | null {
  const d = parseIsoDateLocal(dateStr);
  if (!d) return null;
  const now = referenceDate ?? new Date();
  const todayLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = todayLocal.getTime() - d.getTime();
  return Math.round(diffMs / 86_400_000);
}

export function formatRelativeDate(dateStr: string, referenceDate?: Date): string | null {
  const days = getDaysSince(dateStr, referenceDate);
  if (days === null) return null;
  if (days === 0) return 'I dag';
  if (days === 1) return 'I går';
  if (days > 1 && days <= 14) return `${days} dager siden`;
  if (days < 0) return 'Kommende';
  return null;
}

export function formatAddressLine(
  lead: Pick<LeadRecord, 'adresse' | 'kommunenavn' | 'fylkesnavn'>,
  includeFylke = true
): string {
  const kommune = (lead.kommunenavn || '').trim();
  const fylke = (lead.fylkesnavn || '').trim();
  const showFylke =
    includeFylke &&
    fylke.length > 0 &&
    fylke.toLowerCase() !== kommune.toLowerCase() &&
    fylke !== 'Ukjent fylke';

  const adr = (lead.adresse || '').trim();
  if (!adr) {
    const place = kommune || 'Ukjent kommune';
    return showFylke
      ? `Adresse ikke registrert · ${place} (${fylke})`
      : `Adresse ikke registrert · ${place}`;
  }

  const adrLower = adr.toLowerCase();
  const hasKommune =
    kommune.length > 0 &&
    kommune !== 'Ukjent kommune' &&
    adrLower.includes(kommune.toLowerCase());
  const base = hasKommune || !kommune ? adr : `${adr}, ${kommune}`;
  return showFylke ? `${base} (${fylke})` : base;
}

export function formatAreaM2(value?: number | null): string | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return null;
  }
  return `${Math.round(value).toLocaleString('nb-NO')} m²`;
}

export function formatLeaderRole(rolle?: string | null): string | null {
  if (rolle === 'DAGL') return 'Daglig leder';
  if (rolle === 'LEDE') return 'Styreleder';
  return null;
}

export function formatPossessiveNo(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return 'kommunens';
  return /[sxzSXZ]$/.test(trimmed) ? `${trimmed}’` : `${trimmed}s`;
}

export function buildSeeiendomUrl(
  lead: Pick<LeadRecord, 'kommunenummer' | 'gnr' | 'bnr' | 'fnr' | 'snr'>
): string | null {
  const knr = (lead.kommunenummer || '').trim();
  if (!knr || lead.gnr === null || lead.bnr === null) return null;
  const fnr = lead.fnr ?? 0;
  const snr = lead.snr ?? 0;
  return `https://seeiendom.kartverket.no/eiendom/${encodeURIComponent(knr)}/${lead.gnr}/${lead.bnr}/${fnr}/${snr}`;
}

export function formatMatrikkel(
  lead: Pick<LeadRecord, 'gnr' | 'bnr' | 'fnr' | 'snr'>,
  full = false
): string {
  const parts: string[] = [];
  if (lead.gnr !== null) parts.push(`Gnr ${lead.gnr}`);
  if (lead.bnr !== null) parts.push(`Bnr ${lead.bnr}`);
  if (parts.length === 0) return 'Matrikkel ikke oppgitt';
  if (lead.fnr !== null && (full || lead.fnr > 0)) parts.push(`Fnr ${lead.fnr}`);
  if (lead.snr !== null && (full || lead.snr > 0)) parts.push(`Snr ${lead.snr}`);
  return parts.join(' / ');
}

export function formatOrgnr(orgnr?: string): string {
  if (!orgnr) return '';
  const digits = orgnr.replace(/\D/g, '');
  if (digits.length !== 9) return orgnr;
  return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 9)}`;
}

export function normalizeTelHref(phone?: string): string {
  if (!phone) return '';
  const cleaned = phone.replace(/[^\d+]/g, '');
  return cleaned ? `tel:${cleaned}` : '';
}

export function formatSourceLabel(source: string): string {
  const key = (source || '').toLowerCase();
  if (key.includes('acos')) return 'Postliste (ACOS)';
  if (key.includes('kombinert') || (key.includes('matrikkel') && key.includes('einnsyn'))) {
    return 'Matrikkel + eInnsyn';
  }
  if (key.includes('einnsyn')) return 'eInnsyn API';
  if (key.includes('matrikkel')) return 'Matrikkel';
  if (key.includes('dibk')) return 'DiBK';
  if (key.includes('kommunal')) return 'Kommunal postliste';
  return source || 'Ukjent kilde';
}

export function formatSourceBadge(source: string): string {
  const key = (source || '').toLowerCase();
  if (key.includes('acos')) return 'ACOS';
  if (key.includes('kombinert') || (key.includes('matrikkel') && key.includes('einnsyn'))) {
    return 'Matrikkel + eInnsyn';
  }
  if (key.includes('einnsyn')) return 'eInnsyn';
  if (key.includes('matrikkel')) return 'Matrikkel';
  if (key.includes('dibk')) return 'DiBK';
  if (key.includes('kommunal')) return 'Postliste';
  return 'Kilde';
}

export function safeExternalUrl(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  const candidate =
    /^https?:\/\//i.test(trimmed) || trimmed.includes(':')
      ? trimmed
      : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function buildCallScript(lead: LeadRecord): string {
  const kontakt = lead.ansvarlig_soker?.navn || 'dere';
  const plass = lead.adresse || `${lead.kommunenavn} (${formatMatrikkel(lead)})`;
  const sak = lead.saksnummer ? ` (sak ${lead.saksnummer})` : '';

  const rawStatus = (lead.status || '').toUpperCase();
  const detail =
    rawStatus === 'RA' || rawStatus.includes('RAMME')
      ? `vi så at det nylig ble gitt rammetillatelse for «${lead.tittel}» i ${plass}${sak}.`
      : rawStatus === 'SOKNAD' ||
        rawStatus === 'SOEKNAD' ||
        rawStatus.includes('SØKNAD') ||
        rawStatus.includes('SOKNAD')
      ? `vi så at det nylig ble sendt inn søknad for «${lead.tittel}» i ${plass}${sak}.`
      : rawStatus === 'ETT_TRINN' ||
        rawStatus === 'ETTRINNS' ||
        rawStatus.includes('ETT-TRINN') ||
        rawStatus.includes('ETT_TRINN') ||
        rawStatus.includes('ETTRINN')
      ? `vi så at det nylig ble gitt ett-trinns tillatelse for «${lead.tittel}» i ${plass}${sak}.`
      : rawStatus === 'IG' || rawStatus.includes('IGANG')
      ? `vi så at prosjektet «${lead.tittel}» i ${plass}${sak} har fått igangsettingstillatelse.`
      : rawStatus === 'FRADELING' || rawStatus.includes('DELING')
      ? `vi så at det foreligger en tomtefradeling i ${plass}${sak}.`
      : rawStatus === 'FA' || rawStatus.includes('FERDIGATTEST') || rawStatus.includes('BRUKSTILLATELSE')
      ? `vi så at prosjektet «${lead.tittel}» i ${plass}${sak} har fått ferdigattest / brukstillatelse.`
      : `vi så den ferske byggesaken «${lead.tittel}» i ${plass}${sak}.`;

  return `Hei! Jeg ringer til ${kontakt} angående ${lead.kommunenavn} – ${detail} Vi jobber spesialisert med eneboliger og småhus på Østlandet og lurer på om dere ser etter samarbeidspartner eller underentreprenør i dette prosjektet?`;
}

function escapeCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  // Beskytt mot formelinjeksjon i Excel ved fremtidig ekte backend-data
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (safe.includes(';') || safe.includes('"') || safe.includes('\n') || safe.includes('\r')) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportLeadsToCsv(leads: LeadRecord[], crmMap: LeadCrmMap): void {
  const headers = [
    'Dato',
    'Status',
    'Segment',
    'Bygningstypekode',
    'Bygningstype',
    'Boenheter (est.)',
    'Prosjekt / Tittel',
    'Adresse',
    'Kommunenr',
    'Kommune',
    'Fylke',
    'Gnr',
    'Bnr',
    'Fnr',
    'Snr',
    'Saksnummer',
    'Tiltakshaver',
    'Ansvarlig søker',
    'Org.nr',
    'Telefon',
    'E-post',
    'Oppfølging',
    'Lagret',
    'KI-tolket',
    'Datakilde',
    'Kilde-URL',
    'Notat',
  ];

  const rows = leads.map((lead) => {
    const crm = crmMap[lead.id];
    const followUpLabel = FOLLOW_UP_META[crm?.followUp ?? 'ikke_kontaktet'].label;
    return [
      lead.dato,
      lead.status_label,
      lead.segment,
      lead.bygningstype_kode,
      lead.bygningstype_label,
      estimateBoenheter(lead).antall ?? '',
      lead.tittel,
      lead.adresse,
      lead.kommunenummer,
      lead.kommunenavn,
      lead.fylkesnavn,
      lead.gnr,
      lead.bnr,
      lead.fnr,
      lead.snr,
      lead.saksnummer,
      lead.tiltakshaver,
      lead.ansvarlig_soker?.navn ?? '',
      lead.ansvarlig_soker?.orgnr ?? '',
      lead.ansvarlig_soker?.telefon ?? '',
      lead.ansvarlig_soker?.epost ?? '',
      followUpLabel,
      crm?.saved ? 'Ja' : 'Nei',
      lead.ai_tolket ? 'Ja' : 'Nei',
      lead.source,
      lead.kilde_url,
      crm?.note ?? '',
    ]
      .map(escapeCsvCell)
      .join(';');
  });

  // UTF-8 BOM + semikolon gir korrekt æ/ø/å og kolonner i norsk Excel
  const csvContent = `\uFEFF${headers.map(escapeCsvCell).join(';')}\r\n${rows.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.setAttribute('download', `tomteradar-ostlandet-${stamp}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
