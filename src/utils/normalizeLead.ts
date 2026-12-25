import type { LeadRecord, PartInfo } from '../types/lead';

function asString(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

function asNullableString(value: unknown): string | null {
  const s = asString(value);
  return s.length > 0 ? s : null;
}

function asNullableNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const cleaned = value.trim().replace(',', '.');
    if (!cleaned) return null;
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function normalizeOsloLabel(value: string, kommunenummer: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    return kommunenummer === '0301' ? 'Oslo' : '';
  }
  const lower = trimmed.toLowerCase();
  if (
    kommunenummer === '0301' ||
    lower === 'oslo - oslove' ||
    lower === 'oslo-oslove' ||
    lower.startsWith('oslo - ') ||
    lower === 'oslove'
  ) {
    return 'Oslo';
  }
  return trimmed;
}

function normalizeLeaderRole(raw: unknown): 'DAGL' | 'LEDE' | null {
  const s = asString(raw).toUpperCase();
  if (s === 'DAGL') return 'DAGL';
  if (s === 'LEDE') return 'LEDE';
  return null;
}

function asNullableStringArray(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  const items = value
    .map((entry) => asString(entry))
    .filter((entry) => entry.length > 0);
  return items.length > 0 ? items : null;
}

/**
 * Normaliserer en part (ansvarlig_soker eller tiltakshaver) fra tekststreng,
 * rikt Brreg-objekt eller null.
 */
function normalizePart(raw: unknown, fallbackName = 'Ukjent part'): PartInfo | null {
  if (!raw) return null;
  if (typeof raw === 'string') {
    const navn = raw.trim();
    return navn ? { navn } : null;
  }
  if (typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    const navn = asString(obj.navn ?? obj.name);
    const part_type = asString(obj.part_type);
    const orgnr = asString(obj.orgnr ?? obj.org_nr);
    const telefon = asString(obj.telefon ?? obj.tlf ?? obj.phone);
    const telefon_kilde = asNullableString(obj.telefon_kilde);
    const epost = asString(obj.epost ?? obj.email);
    const epost_kilde = asNullableString(obj.epost_kilde);
    const daglig_leder = asNullableString(obj.daglig_leder);
    const daglig_leder_rolle = normalizeLeaderRole(obj.daglig_leder_rolle);
    const nettside = asString(obj.nettside ?? obj.hjemmeside ?? obj.website);
    const brreg_adresse = asString(obj.brreg_adresse ?? obj.forretningsadresse);
    const organisasjonsform = asString(obj.organisasjonsform);
    const naering = asString(obj.naering ?? obj.naeringskode);
    const brreg_url = asString(obj.brreg_url);

    if (
      !navn &&
      !orgnr &&
      !telefon &&
      !epost &&
      !daglig_leder &&
      !nettside &&
      !brreg_adresse &&
      !naering
    ) {
      return null;
    }

    return {
      navn: navn || fallbackName,
      ...(part_type ? { part_type } : {}),
      ...(orgnr ? { orgnr } : {}),
      ...(telefon ? { telefon } : {}),
      ...(telefon_kilde ? { telefon_kilde } : {}),
      ...(epost ? { epost } : {}),
      ...(epost_kilde ? { epost_kilde } : {}),
      ...(daglig_leder ? { daglig_leder } : {}),
      ...(daglig_leder_rolle ? { daglig_leder_rolle } : {}),
      ...(nettside ? { nettside } : {}),
      ...(brreg_adresse ? { brreg_adresse } : {}),
      ...(organisasjonsform ? { organisasjonsform } : {}),
      ...(naering ? { naering } : {}),
      ...(brreg_url ? { brreg_url } : {}),
    };
  }
  return null;
}

function mergePart(
  existing: PartInfo | null | undefined,
  incoming: PartInfo | null | undefined,
  fallbackName: string
): PartInfo | null {
  if (!existing && !incoming) return null;
  if (!existing) return incoming ?? null;
  if (!incoming) return existing;
  return {
    navn: existing.navn || incoming.navn || fallbackName,
    part_type: existing.part_type || incoming.part_type,
    orgnr: existing.orgnr || incoming.orgnr,
    telefon: existing.telefon || incoming.telefon,
    telefon_kilde: existing.telefon_kilde ?? incoming.telefon_kilde,
    epost: existing.epost || incoming.epost,
    epost_kilde: existing.epost_kilde ?? incoming.epost_kilde,
    daglig_leder: existing.daglig_leder ?? incoming.daglig_leder,
    daglig_leder_rolle: existing.daglig_leder_rolle ?? incoming.daglig_leder_rolle,
    nettside: existing.nettside || incoming.nettside,
    brreg_adresse: existing.brreg_adresse || incoming.brreg_adresse,
    organisasjonsform: existing.organisasjonsform || incoming.organisasjonsform,
    naering: existing.naering || incoming.naering,
    brreg_url: existing.brreg_url || incoming.brreg_url,
  };
}

function normalizeDate(raw: unknown): string {
  const s = asString(raw);
  if (!s) return '';
  const match = s.match(/(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : s.slice(0, 10);
}

function inferSegment(rawSegment: string, code: string, status: string, tittel: string): string {
  if (rawSegment) return rawSegment;
  if (/^11[1-3]$/.test(code)) return 'enebolig';
  if (/^12[1-4]$/.test(code)) return 'tomannsbolig';
  if (/^13[1-6]$/.test(code)) return 'rekkehus';
  if (/^14[1-9]$|^15[1-9]$/.test(code)) return 'blokk';
  if (/^18[1-3]$|^19[3-9]$/.test(code)) return 'garasje';
  if (/^[2-8]\d\d$/.test(code)) return 'naering';
  const upper = status.toUpperCase();
  if (upper.includes('FRADEL') || upper.includes('DELING')) return 'fradeling';
  const lowerTitle = tittel.toLowerCase();
  if (lowerTitle.includes('enebolig')) return 'enebolig';
  if (lowerTitle.includes('tomannsbolig')) return 'tomannsbolig';
  if (lowerTitle.includes('rekkehus') || lowerTitle.includes('kjedehus') || lowerTitle.includes('småhus')) {
    return 'rekkehus';
  }
  if (lowerTitle.includes('fradeling')) return 'fradeling';
  if (lowerTitle.includes('boligblokk') || lowerTitle.includes('leilighetsbygg')) return 'blokk';
  if (lowerTitle.includes('garasje') && !lowerTitle.includes('bolig')) return 'garasje';
  if (lowerTitle.includes('vedlikehold') || lowerTitle.includes('mindre tiltak')) return 'vedlikehold';
  return 'annet';
}

function defaultStatusLabel(status: string): string {
  const u = status.toUpperCase();
  if (u === 'RA' || u.includes('RAMME')) return 'Rammetillatelse gitt';
  if (u === 'SOKNAD' || u === 'SOEKNAD' || u.includes('SØKNAD') || u.includes('SOKNAD')) {
    return 'Søknad mottatt';
  }
  if (
    u === 'ETT_TRINN' ||
    u === 'ETTRINNS' ||
    u.includes('ETT-TRINN') ||
    u.includes('ETT_TRINN') ||
    u.includes('ETTRINN')
  ) {
    return 'Ett-trinns tillatelse';
  }
  if (u === 'IG' || u.includes('IGANG')) return 'Igangsettingstillatelse';
  if (u === 'FRADELING' || u.includes('DELING')) return 'Fradeling av tomt';
  if (u === 'FA' || u.includes('FERDIGATTEST') || u.includes('BRUKSTILLATELSE')) {
    return 'Ferdigattest / brukstillatelse';
  }
  return status || 'Ukjent status';
}

/**
 * Normaliserer én rå post fra mockLeads.json, leads_master.json,
 * matrikkel_enriched.json eller einnsyn_ai_leads.json.
 */
export function normalizeLead(
  raw: unknown,
  fallbackIndex = 0,
  includeSubUnits = true
): LeadRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;

  const kommunenummer = asString(r.kommunenummer ?? r.kommune_nr ?? r.komnr);
  const rawKommune = asString(r.kommunenavn ?? r.kommune);
  const rawFylke = asString(r.fylkesnavn ?? r.fylke);
  const kommunenavn =
    normalizeOsloLabel(rawKommune, kommunenummer) || 'Ukjent kommune';
  const fylkesnavn =
    normalizeOsloLabel(rawFylke, kommunenummer) ||
    (kommunenavn === 'Oslo' ? 'Oslo' : 'Ukjent fylke');

  const source = asString(r.source ?? r.kilde) || 'ukjent_kilde';
  const rawStatus = asString(r.status ?? r.sakstype) || 'ANNET';
  const statusLabel = asString(r.status_label) || defaultStatusLabel(rawStatus);
  const bygningstypeKode = asString(r.bygningstype_kode ?? r.bygningstypeKode);
  const bygningstypeLabel = asString(r.bygningstype_label ?? r.bygningstypeLabel);
  const tittel =
    asString(r.tittel ?? r.beskrivelse ?? r.title) ||
    bygningstypeLabel ||
    `${statusLabel} — ${kommunenavn}`;
  const segment = inferSegment(
    asString(r.segment),
    bygningstypeKode,
    rawStatus,
    tittel
  );

  const rawId = asString(r.id);
  const id =
    rawId ||
    `${source}-${kommunenummer || '0000'}-${asString(r.saksnummer) || fallbackIndex}`;

  const lat = asNullableNumber(r.lat ?? r.latitude);
  const lng = asNullableNumber(r.lng ?? r.lon ?? r.longitude);
  const hasGeo =
    lat !== null &&
    lng !== null &&
    !(lat === 0 && lng === 0) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180;

  const tiltakshaverPart = normalizePart(r.tiltakshaver, 'Ukjent tiltakshaver');
  const ansvarligSokerPart = normalizePart(r.ansvarlig_soker, 'Ukjent søker');

  const adresser = asNullableStringArray(r.adresser);
  const tomtearealM2 = asNullableNumber(r.tomteareal_m2);
  const tomtearealTeigM2 = asNullableNumber(r.tomteareal_teig_m2);
  const antallEnheter = asNullableNumber(r.antall_enheter);
  const underEnheter =
    includeSubUnits && Array.isArray(r.under_enheter)
      ? r.under_enheter
          .map((sub, subIdx) => normalizeLead(sub, subIdx, false))
          .filter((item): item is LeadRecord => item !== null)
      : null;

  return {
    id,
    source,
    kommunenummer,
    kommunenavn,
    fylkesnavn,
    adresse: asNullableString(r.adresse),
    ...(adresser ? { adresser } : {}),
    gnr: asNullableNumber(r.gnr),
    bnr: asNullableNumber(r.bnr),
    fnr: asNullableNumber(r.fnr),
    snr: asNullableNumber(r.snr),
    lat: hasGeo ? lat : null,
    lng: hasGeo ? lng : null,
    bygningstype_kode: bygningstypeKode,
    bygningstype_label: bygningstypeLabel || segment,
    segment,
    status: rawStatus,
    status_label: statusLabel,
    dato: normalizeDate(r.dato ?? r.oppdateringsdato ?? r.journaldato),
    saksnummer: asNullableString(r.saksnummer ?? r.saksnr),
    tittel,
    // Alltid string | null for trygg JSX-visning; rike Brreg-felt ligger i tiltakshaver_detaljer
    tiltakshaver: tiltakshaverPart?.navn ?? null,
    tiltakshaver_detaljer: tiltakshaverPart,
    ansvarlig_soker: ansvarligSokerPart,
    kilde_url: asNullableString(r.kilde_url ?? r.url),
    byggesak_sok_url: asNullableString(r.byggesak_sok_url),
    tomteareal_m2: tomtearealM2 !== null && tomtearealM2 > 0 ? tomtearealM2 : null,
    tomteareal_teig_m2:
      tomtearealTeigM2 !== null && tomtearealTeigM2 > 0 ? tomtearealTeigM2 : null,
    antall_enheter: antallEnheter !== null && antallEnheter > 0 ? Math.round(antallEnheter) : null,
    under_enheter: underEnheter && underEnheter.length > 0 ? underEnheter : null,
    matrikkel_treff: typeof r.matrikkel_treff === 'boolean' ? r.matrikkel_treff : undefined,
    ny_superlead: typeof r.ny_superlead === 'boolean' ? r.ny_superlead : undefined,
    daglig_leder: asNullableString(r.daglig_leder),
    daglig_leder_rolle: normalizeLeaderRole(r.daglig_leder_rolle),
    personvern_flagg: asNullableString(r.personvern_flagg),
    ai_tolket: Boolean(r.ai_tolket),
  };
}

/**
 * Pakker ut array fra rå JSON (støtter [...], { prosjekter/leads/items/data/results: [...] }).
 */
export function extractRawLeadArray(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    for (const key of ['prosjekter', 'leads', 'items', 'data', 'results']) {
      if (Array.isArray(obj[key])) return obj[key] as unknown[];
    }
  }
  throw new Error('JSON-filen må inneholde en liste (array) med byggesaker.');
}

function mergeTwoLeads(existing: LeadRecord, incoming: LeadRecord): LeadRecord {
  const mergedTiltakshaver = mergePart(
    existing.tiltakshaver_detaljer,
    incoming.tiltakshaver_detaljer,
    'Ukjent tiltakshaver'
  );
  const mergedSoker = mergePart(
    existing.ansvarlig_soker,
    incoming.ansvarlig_soker,
    'Ukjent søker'
  );

  return {
    ...existing,
    adresse: existing.adresse ?? incoming.adresse,
    adresser: existing.adresser ?? incoming.adresser,
    gnr: existing.gnr ?? incoming.gnr,
    bnr: existing.bnr ?? incoming.bnr,
    fnr: existing.fnr ?? incoming.fnr,
    snr: existing.snr ?? incoming.snr,
    lat: existing.lat ?? incoming.lat,
    lng: existing.lng ?? incoming.lng,
    saksnummer: existing.saksnummer ?? incoming.saksnummer,
    tiltakshaver:
      mergedTiltakshaver?.navn ?? existing.tiltakshaver ?? incoming.tiltakshaver,
    tiltakshaver_detaljer: mergedTiltakshaver,
    kilde_url: existing.kilde_url ?? incoming.kilde_url,
    byggesak_sok_url: existing.byggesak_sok_url ?? incoming.byggesak_sok_url,
    tomteareal_m2: existing.tomteareal_m2 ?? incoming.tomteareal_m2,
    tomteareal_teig_m2: existing.tomteareal_teig_m2 ?? incoming.tomteareal_teig_m2,
    antall_enheter: existing.antall_enheter ?? incoming.antall_enheter,
    under_enheter: existing.under_enheter ?? incoming.under_enheter,
    matrikkel_treff: existing.matrikkel_treff || incoming.matrikkel_treff || undefined,
    ny_superlead: existing.ny_superlead || incoming.ny_superlead || undefined,
    daglig_leder: existing.daglig_leder ?? incoming.daglig_leder,
    daglig_leder_rolle: existing.daglig_leder_rolle ?? incoming.daglig_leder_rolle,
    personvern_flagg: existing.personvern_flagg ?? incoming.personvern_flagg,
    ansvarlig_soker: mergedSoker,
    dato: existing.dato >= incoming.dato ? existing.dato : incoming.dato,
    ai_tolket: existing.ai_tolket || incoming.ai_tolket,
  };
}

/**
 * Normaliserer og dedupliserer leads på `id`.
 */
export function normalizeLeads(rawItems: unknown[]): LeadRecord[] {
  const byId = new Map<string, LeadRecord>();
  rawItems.forEach((item, idx) => {
    const normalized = normalizeLead(item, idx);
    if (!normalized) return;
    const prev = byId.get(normalized.id);
    byId.set(
      normalized.id,
      prev ? mergeTwoLeads(prev, normalized) : normalized
    );
  });
  return Array.from(byId.values());
}
