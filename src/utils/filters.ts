import type {
  CanonicalSegment,
  CanonicalStatus,
  FilterState,
  LeadCrmMap,
  LeadRecord,
} from '../types/lead';
import { getDaysSince } from './format';
import { isPrivatePersonLead, matchesBoenheterFilter } from './boenheter';

export const SMALL_HOUSE_SEGMENTS: ReadonlySet<CanonicalSegment> = new Set([
  'enebolig',
  'tomannsbolig',
  'rekkehus',
  'fradeling',
]);

export const EXCLUDED_SEGMENTS: ReadonlySet<CanonicalSegment> = new Set([
  'blokk',
  'naering',
  'garasje',
  'vedlikehold',
]);

export interface StatusStyle {
  label: string;
  shortLabel: string;
  badgeClass: string;
  dotColor: string;
  markerColor: string;
  markerRing: string;
  priority: number;
}

export const STATUS_META: Record<CanonicalStatus, StatusStyle> = {
  RA: {
    label: 'Rammetillatelse gitt',
    shortLabel: 'RA · Ramme gitt',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotColor: '#10b981',
    markerColor: '#059669',
    markerRing: 'rgba(16, 185, 129, 0.30)',
    priority: 1,
  },
  SOKNAD: {
    label: 'Søknad mottatt',
    shortLabel: 'Søknad mottatt',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotColor: '#f59e0b',
    markerColor: '#d97706',
    markerRing: 'rgba(245, 158, 11, 0.30)',
    priority: 2,
  },
  ETT_TRINN: {
    label: 'Ett-trinns tillatelse',
    shortLabel: 'Ett-trinns',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
    dotColor: '#14b8a6',
    markerColor: '#0f766e',
    markerRing: 'rgba(20, 184, 166, 0.30)',
    priority: 3,
  },
  IG: {
    label: 'Igangsettingstillatelse',
    shortLabel: 'IG · Igangsetting',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
    dotColor: '#3b82f6',
    markerColor: '#2563eb',
    markerRing: 'rgba(59, 130, 246, 0.28)',
    priority: 4,
  },
  FRADELING: {
    label: 'Fradeling av tomt',
    shortLabel: 'Fradeling',
    badgeClass: 'bg-violet-50 text-violet-800 border-violet-200',
    dotColor: '#8b5cf6',
    markerColor: '#7c3aed',
    markerRing: 'rgba(139, 92, 246, 0.28)',
    priority: 5,
  },
  FA: {
    label: 'Ferdigattest / brukstillatelse',
    shortLabel: 'FA · Ferdigattest',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
    dotColor: '#64748b',
    markerColor: '#64748b',
    markerRing: 'rgba(100, 116, 139, 0.25)',
    priority: 6,
  },
  ANNET: {
    label: 'Annen saksstatus',
    shortLabel: 'Annet',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    dotColor: '#64748b',
    markerColor: '#475569',
    markerRing: 'rgba(100, 116, 139, 0.25)',
    priority: 7,
  },
};

export const SEGMENT_META: Record<CanonicalSegment, { label: string; badgeClass: string }> = {
  enebolig: {
    label: 'Enebolig',
    badgeClass: 'bg-brand-50 text-brand-800 border-brand-200/80',
  },
  tomannsbolig: {
    label: 'Tomannsbolig',
    badgeClass: 'bg-cyan-50 text-cyan-800 border-cyan-200/80',
  },
  rekkehus: {
    label: 'Rekkehus / småhus',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200/80',
  },
  fradeling: {
    label: 'Fradeling',
    badgeClass: 'bg-violet-50 text-violet-800 border-violet-200/80',
  },
  blokk: {
    label: 'Blokk / leilighet',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-300/80',
  },
  naering: {
    label: 'Næring / industri',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-300/80',
  },
  garasje: {
    label: 'Garasje / uthus',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-300/80',
  },
  vedlikehold: {
    label: 'Vedlikehold / mindre tiltak',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-300/80',
  },
  annet: {
    label: 'Annet',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
  },
};

export function normalizeAscii(value: string): string {
  return value
    .toLowerCase()
    .replace(/æ/g, 'ae')
    .replace(/ø/g, 'o')
    .replace(/å/g, 'a')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function normalizeStatus(status: string): CanonicalStatus {
  const s = normalizeAscii(status || '').toUpperCase().replace(/[^A-Z0-9_]/g, '_');
  if (s === 'RA' || s.includes('RAMME')) return 'RA';
  if (s === 'SOKNAD' || s === 'SOEKNAD' || s === 'RS' || s.includes('MOTTATT') || s.includes('SOKNAD')) {
    return 'SOKNAD';
  }
  if (s === 'ETT_TRINN' || s === 'ET' || s.includes('ETT_TRINN') || s.includes('ETTTRINN') || s.includes('ETTRINN')) {
    return 'ETT_TRINN';
  }
  if (s === 'IG' || s.includes('IGANG')) return 'IG';
  if (s === 'FRADELING' || s.includes('DELING')) return 'FRADELING';
  if (s === 'FA' || s.includes('FERDIGATTEST') || s.includes('BRUKSTILLATELSE')) return 'FA';
  return 'ANNET';
}

export function classifySegment(lead: Pick<LeadRecord, 'segment' | 'bygningstype_kode' | 'status'>): CanonicalSegment {
  const seg = normalizeAscii(lead.segment || '').trim();
  if (seg.includes('enebolig')) return 'enebolig';
  if (seg.includes('tomann')) return 'tomannsbolig';
  if (seg.includes('rekke') || seg.includes('kjede') || seg.includes('smahus')) return 'rekkehus';
  if (seg.includes('fradel') || seg.includes('tomt')) return 'fradeling';
  if (seg.includes('blokk') || seg.includes('leilighet') || seg.includes('flermann')) return 'blokk';
  if (seg.includes('naering') || seg.includes('kontor') || seg.includes('lager') || seg.includes('industri') || seg.includes('handel')) {
    return 'naering';
  }
  if (seg.includes('garasje') || seg.includes('uthus') || seg.includes('anneks')) return 'garasje';
  if (seg.includes('vedlikehold') || seg.includes('mindre')) return 'vedlikehold';

  // Fallback basert på NS 3457 bygningstypekode hvis segment ikke er satt
  const code = (lead.bygningstype_kode || '').trim();
  if (/^11[1-3]$/.test(code)) return 'enebolig';
  if (/^12[1-4]$/.test(code)) return 'tomannsbolig';
  if (/^13[1-6]$/.test(code)) return 'rekkehus';
  if (/^14[1-9]$|^15[1-9]$/.test(code)) return 'blokk';
  if (/^18[1-3]$|^19[3-9]$/.test(code)) return 'garasje';
  if (/^[2-8]\d\d$/.test(code)) return 'naering';
  if (normalizeStatus(lead.status) === 'FRADELING') return 'fradeling';
  return 'annet';
}

export function isSmallHouseLead(lead: LeadRecord): boolean {
  const seg = classifySegment(lead);
  return SMALL_HOUSE_SEGMENTS.has(seg);
}

export function hasContactInfo(lead: LeadRecord): boolean {
  return Boolean(
    lead.ansvarlig_soker?.telefon?.trim() ||
      lead.ansvarlig_soker?.epost?.trim() ||
      lead.tiltakshaver_detaljer?.telefon?.trim() ||
      lead.tiltakshaver_detaljer?.epost?.trim()
  );
}

export function getContactRank(lead: LeadRecord): number {
  if (hasContactInfo(lead)) return 0;
  const sokerNavn = lead.ansvarlig_soker?.navn?.trim() || '';
  const hasSokerNavn = sokerNavn.length > 0 && sokerNavn !== 'Ukjent søker';
  const thNavn = lead.tiltakshaver?.trim() || '';
  const hasThNavn = thNavn.length > 0 && thNavn !== 'Ukjent tiltakshaver';
  if (hasSokerNavn || hasThNavn) return 1;
  return 2;
}

export function hasValidCoords(lead: LeadRecord): lead is LeadRecord & { lat: number; lng: number } {
  return (
    typeof lead.lat === 'number' &&
    typeof lead.lng === 'number' &&
    Number.isFinite(lead.lat) &&
    Number.isFinite(lead.lng) &&
    !(lead.lat === 0 && lead.lng === 0)
  );
}

export function matchesSearch(lead: LeadRecord, rawQuery: string): boolean {
  const q = rawQuery.trim();
  if (!q) return true;
  const qNorm = normalizeAscii(q);
  const gnrBnrSlash =
    lead.gnr !== null && lead.bnr !== null ? `${lead.gnr}/${lead.bnr}` : '';
  const gnrBnrLabel =
    lead.gnr !== null && lead.bnr !== null ? `gnr ${lead.gnr} bnr ${lead.bnr}` : '';
  const haystack = normalizeAscii(
    [
      lead.tittel,
      lead.adresse,
      lead.kommunenavn,
      lead.kommunenummer,
      lead.fylkesnavn,
      lead.saksnummer,
      lead.tiltakshaver,
      lead.tiltakshaver_detaljer?.orgnr,
      lead.tiltakshaver_detaljer?.telefon,
      lead.tiltakshaver_detaljer?.epost,
      lead.tiltakshaver_detaljer?.daglig_leder,
      lead.tiltakshaver_detaljer?.nettside,
      lead.tiltakshaver_detaljer?.naering,
      lead.ansvarlig_soker?.navn,
      lead.ansvarlig_soker?.orgnr,
      lead.ansvarlig_soker?.telefon,
      lead.ansvarlig_soker?.epost,
      lead.ansvarlig_soker?.daglig_leder,
      lead.ansvarlig_soker?.nettside,
      lead.ansvarlig_soker?.naering,
      lead.bygningstype_kode,
      lead.bygningstype_label,
      lead.status_label,
      lead.segment,
      gnrBnrSlash,
      gnrBnrLabel,
    ]
      .filter(Boolean)
      .join(' ')
  );
  // Støtt flerordssøk (alle ord må treffe)
  const terms = qNorm.split(/\s+/).filter(Boolean);
  return terms.every((term) => haystack.includes(term));
}

export function matchesPeriod(lead: LeadRecord, period: FilterState['period']): boolean {
  if (period === 'all') return true;
  const days = getDaysSince(lead.dato);
  if (days === null) return false;
  return days <= Number(period);
}

export function applyFilters(
  leads: LeadRecord[],
  filters: FilterState,
  crmMap: LeadCrmMap,
  options?: { ignoreStatus?: boolean; ignoreSmallHouse?: boolean }
): LeadRecord[] {
  const filtered = leads.filter((lead) => {
    if (!options?.ignoreSmallHouse && filters.onlySmallHouse && !isSmallHouseLead(lead)) {
      return false;
    }
    if (filters.hidePrivate && isPrivatePersonLead(lead)) {
      return false;
    }
    if (!matchesBoenheterFilter(lead, filters.boenheter)) {
      return false;
    }
    if (filters.onlySaved && !crmMap[lead.id]?.saved) {
      return false;
    }
    if (filters.onlyWithContact && !hasContactInfo(lead)) {
      return false;
    }
    if (filters.onlyAiParsed && !lead.ai_tolket) {
      return false;
    }
    if (filters.fylke !== 'ALL' && lead.fylkesnavn !== filters.fylke) {
      return false;
    }
    if (filters.kommuner.length > 0 && !filters.kommuner.includes(lead.kommunenavn)) {
      return false;
    }
    if (filters.segment !== 'ALL' && classifySegment(lead) !== filters.segment) {
      return false;
    }
    if (!options?.ignoreStatus && filters.status !== 'ALL') {
      const st = normalizeStatus(lead.status);
      if (filters.status === 'BYGGESTART_GROUP') {
        if (st !== 'ETT_TRINN' && st !== 'IG') return false;
      } else if (st !== filters.status) {
        return false;
      }
    }
    if (filters.followUp !== 'ALL') {
      const current = crmMap[lead.id]?.followUp ?? 'ikke_kontaktet';
      if (current !== filters.followUp) return false;
    }
    if (!matchesPeriod(lead, filters.period)) {
      return false;
    }
    if (!matchesSearch(lead, filters.search)) {
      return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (filters.sort) {
      case 'contact_first': {
        const rankDiff = getContactRank(a) - getContactRank(b);
        return rankDiff !== 0 ? rankDiff : b.dato.localeCompare(a.dato);
      }
      case 'date_asc':
        return a.dato.localeCompare(b.dato);
      case 'status_priority': {
        const diff =
          STATUS_META[normalizeStatus(a.status)].priority -
          STATUS_META[normalizeStatus(b.status)].priority;
        return diff !== 0 ? diff : b.dato.localeCompare(a.dato);
      }
      case 'municipality_asc': {
        const cmp = a.kommunenavn.localeCompare(b.kommunenavn, 'nb');
        return cmp !== 0 ? cmp : b.dato.localeCompare(a.dato);
      }
      case 'date_desc':
      default:
        return b.dato.localeCompare(a.dato);
    }
  });
}

export interface PipelineCounts {
  total: number;
  ra: number;
  soknad: number;
  byggestart: number; // ETT_TRINN + IG
  fradeling: number;
  newLast7Days: number;
}

export function computePipelineCounts(leads: LeadRecord[]): PipelineCounts {
  const counts: PipelineCounts = {
    total: leads.length,
    ra: 0,
    soknad: 0,
    byggestart: 0,
    fradeling: 0,
    newLast7Days: 0,
  };

  for (const lead of leads) {
    const st = normalizeStatus(lead.status);
    if (st === 'RA') counts.ra += 1;
    else if (st === 'SOKNAD') counts.soknad += 1;
    else if (st === 'ETT_TRINN' || st === 'IG') counts.byggestart += 1;
    else if (st === 'FRADELING') counts.fradeling += 1;

    const days = getDaysSince(lead.dato);
    if (days !== null && days >= 0 && days <= 7) {
      counts.newLast7Days += 1;
    }
  }

  return counts;
}

export const DEFAULT_FILTERS: FilterState = {
  search: '',
  onlySmallHouse: true,
  hidePrivate: false,
  boenheter: 'all',
  onlySaved: false,
  onlyWithContact: false,
  onlyAiParsed: false,
  fylke: 'ALL',
  kommuner: [],
  status: 'ALL',
  segment: 'ALL',
  period: 'all',
  followUp: 'ALL',
  sort: 'contact_first',
};

export function countActiveFilters(filters: FilterState): number {
  let n = 0;
  if (filters.search.trim()) n += 1;
  if (!filters.onlySmallHouse) n += 1;
  if (filters.hidePrivate) n += 1;
  if (filters.boenheter !== 'all') n += 1;
  if (filters.onlySaved) n += 1;
  if (filters.onlyWithContact) n += 1;
  if (filters.onlyAiParsed) n += 1;
  if (filters.fylke !== 'ALL') n += 1;
  if (filters.kommuner.length > 0) n += 1;
  if (filters.status !== 'ALL') n += 1;
  if (filters.segment !== 'ALL') n += 1;
  if (filters.period !== 'all') n += 1;
  if (filters.followUp !== 'ALL') n += 1;
  return n;
}
