export interface PartInfo {
  navn: string;
  part_type?: string;
  orgnr?: string;
  telefon?: string;
  telefon_kilde?: string | null;
  epost?: string;
  epost_kilde?: string | null;
  daglig_leder?: string | null;
  daglig_leder_rolle?: 'DAGL' | 'LEDE' | null;
  nettside?: string;
  brreg_adresse?: string;
  organisasjonsform?: string;
  naering?: string;
  brreg_url?: string;
}

export type AnsvarligSoker = PartInfo;

/**
 * Delt datakontrakt for src/data/mockLeads.json og ekte JSON-filer (bl.a. leads_master.json).
 * `tiltakshaver` normaliseres alltid til `string | null` for trygg JSX-visning,
 * mens rike Brreg-felt bevares i `tiltakshaver_detaljer`.
 */
export interface LeadRecord {
  id: string;
  source: string;
  kommunenummer: string;
  kommunenavn: string;
  fylkesnavn: string;
  adresse: string | null;
  adresser?: string[] | null;
  gnr: number | null;
  bnr: number | null;
  fnr: number | null;
  snr: number | null;
  lat: number | null;
  lng: number | null;
  bygningstype_kode: string;
  bygningstype_label: string;
  segment: string;
  status: string;
  status_label: string;
  dato: string; // YYYY-MM-DD (eller '' hvis mangler)
  saksnummer: string | null;
  tittel: string;
  tiltakshaver: string | null;
  tiltakshaver_detaljer?: PartInfo | null;
  ansvarlig_soker: PartInfo | null;
  kilde_url: string | null;
  byggesak_sok_url?: string | null;
  tomteareal_m2?: number | null;
  tomteareal_teig_m2?: number | null;
  antall_enheter?: number | null;
  under_enheter?: LeadRecord[] | null;
  matrikkel_treff?: boolean;
  ny_superlead?: boolean;
  daglig_leder?: string | null;
  daglig_leder_rolle?: 'DAGL' | 'LEDE' | null;
  personvern_flagg?: string | null;
  ai_tolket: boolean;
}

export type CanonicalStatus =
  | 'RA'
  | 'SOKNAD'
  | 'ETT_TRINN'
  | 'IG'
  | 'FRADELING'
  | 'FA'
  | 'ANNET';

export type CanonicalSegment =
  | 'enebolig'
  | 'tomannsbolig'
  | 'rekkehus'
  | 'fradeling'
  | 'blokk'
  | 'naering'
  | 'garasje'
  | 'vedlikehold'
  | 'annet';

export type FollowUpStatus =
  | 'ikke_kontaktet'
  | 'kontaktet'
  | 'tilbud_sendt'
  | 'interessant'
  | 'ikke_relevant';

export interface LeadCrmEntry {
  saved?: boolean;
  followUp?: FollowUpStatus;
  note?: string;
  updatedAt?: string;
}

export type LeadCrmMap = Record<string, LeadCrmEntry>;

export type SortOption =
  | 'contact_first'
  | 'date_desc'
  | 'date_asc'
  | 'status_priority'
  | 'municipality_asc';

export type PeriodOption = 'all' | '7' | '14' | '30' | '90' | '180';

export type BoenheterFilter = 'all' | '2plus' | '3plus' | '5plus' | '1';

export type ViewMode = 'cards' | 'table';

export type MobilePane = 'list' | 'map';

export interface FilterState {
  search: string;
  onlySmallHouse: boolean;
  hidePrivate: boolean;
  boenheter: BoenheterFilter;
  onlySaved: boolean;
  onlyWithContact: boolean;
  onlyAiParsed: boolean;
  fylke: string; // 'ALL' eller fylkesnavn
  kommuner: string[]; // tom array = alle kommuner
  status: CanonicalStatus | 'ALL' | 'BYGGESTART_GROUP';
  segment: CanonicalSegment | 'ALL';
  period: PeriodOption;
  followUp: FollowUpStatus | 'ALL';
  sort: SortOption;
}

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'success' | 'info';
}
