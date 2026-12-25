import type { BoenheterFilter, LeadRecord } from '../types/lead';

export type BoenheterSikkerhet = 'eksakt' | 'estimat' | 'ukjent';

export interface BoenheterEstimate {
  antall: number | null;
  sikkerhet: BoenheterSikkerhet;
  forklaring: string;
}

const estimateCache = new WeakMap<LeadRecord, BoenheterEstimate>();

const WORD_NUMBERS: Record<string, number> = {
  en: 1,
  én: 1,
  ett: 1,
  to: 2,
  tre: 3,
  fire: 4,
  fem: 5,
  seks: 6,
  syv: 7,
  sju: 7,
  åtte: 8,
  ni: 9,
  ti: 10,
  elleve: 11,
  tolv: 12,
};

function parseCountToken(token: string): number | null {
  const lower = token.toLowerCase();
  if (lower in WORD_NUMBERS) return WORD_NUMBERS[lower];
  if (!/^\d+$/.test(lower)) return null;
  const n = Number(lower);
  if (!Number.isFinite(n) || n < 1 || n > 500) return null;
  // Ignorer årstall hvis et tall skulle lure seg inn
  if (n >= 1900 && n <= 2099) return null;
  return n;
}

function unitsForBuildingCode(code: string): { count: number; uncertain: boolean } | null {
  const c = (code || '').trim();
  if (!c) return null;
  if (c === '112') return { count: 2, uncertain: false }; // Enebolig m/hybel/utleiedel
  if (/^12[1-4]$/.test(c)) return { count: 2, uncertain: false }; // Tomannsbolig
  if (c === '136') return { count: 3, uncertain: true }; // Andre småhus m/3+ boliger
  if (/^(111|113|131|133|135)$/.test(c)) return { count: 1, uncertain: false };
  return null;
}

/**
 * Fjerner typiske støy-ledd før tekstanalyse av boenheter:
 * - «riving av (eksisterende) enebolig» teller ikke som nye boenheter når
 *   et prosjekt river gammelt for å bygge nytt.
 * - «gnr/bnr», «eiendom 123/45» og datoer fjernes så husnr./gnr ikke feiltolkes.
 */
function cleanTitleForCounting(rawTitle: string): string {
  return rawTitle
    .toLowerCase()
    .replace(/\b(?:gbnr|gnr|bnr|fnr|snr|eiendom|sak)\s*[\d/-]+/gi, ' ')
    .replace(/\b\d{4}-\d{2}-\d{2}\b/g, ' ')
    .replace(/\b\d+\s*\/\s*\d+(?:\s*\/\s*\d+)?\b/g, ' ')
    .replace(
      /\briving\s+av\s+(?:eksisterende\s+)?(?:(?:enebolig(?:er)?|tomannsbolig(?:er)?|rekkehus|kjedehus|bolig(?:er)?|garasje(?:r)?|uthus|anneks|bygg|bygning)(?:\s*(?:,|og)\s*)?)+/gi,
      ' '
    )
    .replace(/\beksisterende\s+(?:enebolig|tomannsbolig|rekkehus|kjedehus|bolig)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const COUNT_TOKEN = '(?:\\d+|en|én|ett|to|tre|fire|fem|seks|syv|sju|åtte|ni|ti|elleve|tolv)';

function estimateFromTitle(rawTitle: string): BoenheterEstimate | null {
  const original = (rawTitle || '').trim();
  if (!original) return null;
  const cleaned = cleanTitleForCounting(original);
  if (!cleaned) return null;

  const explicitMatches: Array<{ count: number; uncertain: boolean; reason: string }> = [];

  // 1) Eksplisitte antall foran boligord (ignorer siffer rett etter / eller -)
  const tomannsRe = new RegExp(`(?<![\\d/.-])\\b(${COUNT_TOKEN})\\s+(?:nye\\s+)?tomannsbolig(?:er)?\\b`, 'gi');
  for (const m of cleaned.matchAll(tomannsRe)) {
    const n = parseCountToken(m[1]);
    if (n !== null) {
      explicitMatches.push({
        count: n * 2,
        uncertain: false,
        reason: `${n} tomannsbolig${n > 1 ? 'er' : ''} i tittel (${n * 2} boenheter)`,
      });
    }
  }

  const eneboligRe = new RegExp(`(?<![\\d/.-])\\b(${COUNT_TOKEN})\\s+(?:nye\\s+)?enebolig(?:er)?\\b`, 'gi');
  for (const m of cleaned.matchAll(eneboligRe)) {
    const n = parseCountToken(m[1]);
    if (n !== null) {
      explicitMatches.push({
        count: n,
        uncertain: false,
        reason: `${n} enebolig${n > 1 ? 'er' : ''} i tittel`,
      });
    }
  }

  const genericRe = new RegExp(
    `(?<![\\d/.-])\\b(${COUNT_TOKEN})\\s+(?:nye\\s+)?(rekkehus|kjedehus|boenheter|boenhet|boliger|bolig|leiligheter|leilighet|tomter|tomt|parseller)\\b`,
    'gi'
  );
  for (const m of cleaned.matchAll(genericRe)) {
    const n = parseCountToken(m[1]);
    if (n === null) continue;
    const noun = m[2].toLowerCase();
    const isAtLeast = /eller\s+flere/.test(cleaned.slice((m.index ?? 0) + m[0].length, (m.index ?? 0) + m[0].length + 18));
    explicitMatches.push({
      count: n,
      uncertain: isAtLeast || noun === 'tomter' || noun === 'tomt' || noun === 'parseller',
      reason: isAtLeast
        ? `Minst ${n} ${noun} i tittel`
        : `${n} ${noun} i tittel`,
    });
  }

  // 2) N-mannsboliger
  const mannsPatterns: Array<{ re: RegExp; count: number; label: string }> = [
    { re: /\b(?:åtte|aatte|8)[- ]?mannsbolig(?:er)?\b/i, count: 8, label: '8-mannsbolig i tittel' },
    { re: /\b(?:seks|6)[- ]?mannsbolig(?:er)?\b/i, count: 6, label: '6-mannsbolig i tittel' },
    { re: /\b(?:fem|5)[- ]?mannsbolig(?:er)?\b/i, count: 5, label: '5-mannsbolig i tittel' },
    { re: /\b(?:fire|4)[- ]?mannsbolig(?:er)?\b/i, count: 4, label: '4-mannsbolig i tittel' },
    { re: /\b(?:tre|3)[- ]?mannsbolig(?:er)?\b/i, count: 3, label: '3-mannsbolig i tittel' },
  ];
  for (const pat of mannsPatterns) {
    if (pat.re.test(cleaned)) {
      explicitMatches.push({ count: pat.count, uncertain: false, reason: pat.label });
    }
  }

  // Sekundærbolig / hybel / utleiedel som tillegg til tomannsbolig eller enebolig
  const hasSecondaryUnit =
    /\b(?:hybel|hybelleilighet|utleiedel|utleieleilighet|sekundærleilighet|sekundaerleilighet|sekundærbolig|sekundaerbolig|sokkelleilighet)\b/i.test(
      cleaned
    );

  if (explicitMatches.length > 0) {
    explicitMatches.sort((a, b) => b.count - a.count);
    const best = explicitMatches[0];
    return {
      antall: best.count,
      sikkerhet: best.uncertain ? 'estimat' : 'eksakt',
      forklaring: best.reason,
    };
  }

  // 3) Kombo-tekst uten tall: «enebolig og tomannsbolig» eller «tomannsbolig med sekundærbolig»
  const hasTomanns = /\btomannsbolig\b/i.test(cleaned);
  const hasEnebolig = /\benebolig\b/i.test(cleaned);

  if (hasTomanns && hasEnebolig) {
    return {
      antall: 3,
      sikkerhet: 'estimat',
      forklaring: 'Enebolig + tomannsbolig i tittel',
    };
  }
  if (hasTomanns) {
    if (hasSecondaryUnit) {
      return {
        antall: 3,
        sikkerhet: 'estimat',
        forklaring: 'Tomannsbolig med sekundærbolig/utleiedel i tittel',
      };
    }
    return {
      antall: 2,
      sikkerhet: 'eksakt',
      forklaring: 'Tomannsbolig nevnt i tittel',
    };
  }
  if (hasEnebolig) {
    if (hasSecondaryUnit) {
      return {
        antall: 2,
        sikkerhet: 'estimat',
        forklaring: 'Enebolig med hybel/utleiedel/sekundærleilighet i tittel',
      };
    }
    return {
      antall: 1,
      sikkerhet: 'eksakt',
      forklaring: 'Enebolig nevnt i tittel',
    };
  }

  return null;
}

function estimateFromUnderEnheter(lead: LeadRecord): BoenheterEstimate | null {
  const units = lead.under_enheter;
  if (!Array.isArray(units) || units.length <= 1) return null;

  let total = 0;
  let hasUncertain = false;

  for (const unit of units) {
    const byCode = unitsForBuildingCode(unit.bygningstype_kode);
    if (byCode) {
      total += byCode.count;
      if (byCode.uncertain) hasUncertain = true;
      continue;
    }
    const seg = (unit.segment || '').toLowerCase();
    if (seg.includes('tomann')) {
      total += 2;
    } else if (seg.includes('enebolig') || seg.includes('rekke') || seg.includes('kjede') || seg.includes('smahus')) {
      total += 1;
    } else {
      total += 1;
      hasUncertain = true;
    }
  }

  return {
    antall: total,
    sikkerhet: hasUncertain ? 'estimat' : 'eksakt',
    forklaring: `Summert fra ${units.length} grupperte enheter i Matrikkelen${hasUncertain ? ' (minst)' : ''}`,
  };
}

function estimateFromFallback(lead: LeadRecord): BoenheterEstimate {
  const code = (lead.bygningstype_kode || '').trim();
  const seg = (lead.segment || '').toLowerCase();
  const multiplier =
    typeof lead.antall_enheter === 'number' && lead.antall_enheter > 1
      ? Math.round(lead.antall_enheter)
      : 1;

  if (code === '112') {
    const n = 2 * multiplier;
    return {
      antall: n,
      sikkerhet: 'eksakt',
      forklaring:
        multiplier > 1
          ? `Bygningstype 112 (m/hybel) × ${multiplier} enheter`
          : 'Bygningstype 112 (enebolig m/hybel)',
    };
  }
  if (/^12[1-4]$/.test(code) || seg.includes('tomann')) {
    const n = 2 * multiplier;
    return {
      antall: n,
      sikkerhet: 'eksakt',
      forklaring:
        multiplier > 1
          ? `${code ? `Bygningstype ${code}` : 'Tomannsbolig'} × ${multiplier} enheter`
          : code
          ? `Bygningstype ${code} (tomannsbolig)`
          : 'Segment: tomannsbolig',
    };
  }
  if (code === '136') {
    const n = 3 * multiplier;
    return {
      antall: n,
      sikkerhet: 'estimat',
      forklaring: `Bygningstype 136 (andre småhus m/3+ boliger${multiplier > 1 ? ` × ${multiplier}` : ''})`,
    };
  }
  if (code === '111' || code === '113' || seg.includes('enebolig')) {
    return {
      antall: multiplier,
      sikkerhet: 'eksakt',
      forklaring:
        multiplier > 1
          ? `${code ? `Bygningstype ${code}` : 'Enebolig'} × ${multiplier} enheter`
          : code
          ? `Bygningstype ${code} (enebolig)`
          : 'Segment: enebolig',
    };
  }
  if (/^13[135]$/.test(code) && multiplier > 1) {
    return {
      antall: multiplier,
      sikkerhet: 'estimat',
      forklaring: `Bygningstype ${code} × ${multiplier} enheter`,
    };
  }
  if (seg.includes('fradel')) {
    return {
      antall: null,
      sikkerhet: 'ukjent',
      forklaring: 'Antall tomter/boenheter ikke oppgitt',
    };
  }
  if (multiplier > 1) {
    return {
      antall: multiplier,
      sikkerhet: 'estimat',
      forklaring: `Beregnet fra ${multiplier} grupperte enheter`,
    };
  }
  return {
    antall: null,
    sikkerhet: 'ukjent',
    forklaring: 'Antall boenheter kunne ikke fastslås',
  };
}

/**
 * Estimerer antall boenheter for et prosjektkort i prioritert rekkefølge:
 * A) Summering av under_enheter (gruppert Matrikkel-prosjekt)
 * B) Eksplisitt antall/type i tittel (tar høyeste fornuftige verdi mot A)
 * C) Fallback på bygningstype_kode / segment / antall_enheter
 */
export function estimateBoenheter(lead: LeadRecord): BoenheterEstimate {
  const cached = estimateCache.get(lead);
  if (cached) return cached;

  const fromSubUnits = estimateFromUnderEnheter(lead);
  const fromTitle = estimateFromTitle(lead.tittel);

  let result: BoenheterEstimate;
  if (fromSubUnits && fromTitle && fromTitle.antall !== null && fromSubUnits.antall !== null) {
    if (fromTitle.antall > fromSubUnits.antall) {
      result = {
        antall: fromTitle.antall,
        sikkerhet: fromTitle.sikkerhet,
        forklaring: `${fromTitle.forklaring} (overstyrer ${fromSubUnits.antall} i gruppering)`,
      };
    } else {
      result = fromSubUnits;
    }
  } else if (fromSubUnits) {
    result = fromSubUnits;
  } else if (fromTitle) {
    result = fromTitle;
  } else {
    result = estimateFromFallback(lead);
  }

  estimateCache.set(lead, result);
  return result;
}

export function formatBoenheterChip(est: BoenheterEstimate): string | null {
  if (est.antall === null) return null;
  const prefix = est.sikkerhet === 'estimat' ? '~' : '';
  const unitLabel = est.antall === 1 ? 'boenhet' : 'boenheter';
  return `${prefix}${est.antall} ${unitLabel}`;
}

export function matchesBoenheterFilter(
  lead: LeadRecord,
  filter: BoenheterFilter
): boolean {
  if (filter === 'all') return true;
  const { antall } = estimateBoenheter(lead);
  if (antall === null) return false;
  switch (filter) {
    case '1':
      return antall === 1;
    case '2plus':
      return antall >= 2;
    case '3plus':
      return antall >= 3;
    case '5plus':
      return antall >= 5;
    default:
      return true;
  }
}

/**
 * Saker som ser ut til å være rene privatperson-saker uten bedriftskontakt.
 * Saker der ansvarlig søker eller tiltakshaver er en bedrift (f.eks. arkitekt/utbygger)
 * beholdes fordi de fortsatt har et B2B-kontaktpunkt.
 */
export function isPrivatePersonLead(lead: LeadRecord): boolean {
  const sokerType = lead.ansvarlig_soker?.part_type?.toLowerCase();
  const thType = lead.tiltakshaver_detaljer?.part_type?.toLowerCase();
  if (sokerType === 'bedrift' || thType === 'bedrift') {
    return false;
  }
  return (
    sokerType === 'privatperson' ||
    thType === 'privatperson' ||
    lead.personvern_flagg === 'privatperson_maa_sjekkes_for_lansering'
  );
}
