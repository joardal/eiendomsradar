import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpDown,
  ChevronDown,
  Home,
  LayoutGrid,
  Phone,
  RotateCcw,
  Sparkles,
  Table2,
  UserX,
  X,
} from 'lucide-react';
import type {
  BoenheterFilter,
  CanonicalSegment,
  FilterState,
  FollowUpStatus,
  PeriodOption,
  SortOption,
  ViewMode,
} from '../types/lead';
import { FOLLOW_UP_META, FOLLOW_UP_OPTIONS } from '../utils/format';

interface KommuneOption {
  name: string;
  count: number;
}

interface FilterBarProps {
  filters: FilterState;
  onChange: (patch: Partial<FilterState>) => void;
  onReset: () => void;
  activeFilterCount: number;
  fylkeOptions: Array<{ name: string; count: number }>;
  kommuneOptions: KommuneOption[];
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  resultCount: number;
  totalSourceCount: number;
  onOpenDataInfo: () => void;
}

const SMALL_HOUSE_SEGMENT_PILLS: Array<{
  key: CanonicalSegment | 'ALL';
  label: string;
}> = [
  { key: 'ALL', label: 'Alle småhus' },
  { key: 'enebolig', label: 'Enebolig' },
  { key: 'tomannsbolig', label: 'Tomannsbolig' },
  { key: 'rekkehus', label: 'Rekkehus / småhus' },
  { key: 'fradeling', label: 'Fradeling' },
];

const EXCLUDED_SEGMENT_PILLS: Array<{
  key: CanonicalSegment;
  label: string;
}> = [
  { key: 'blokk', label: 'Blokk' },
  { key: 'naering', label: 'Næring' },
  { key: 'garasje', label: 'Garasje' },
  { key: 'vedlikehold', label: 'Vedlikehold' },
];

export function FilterBar({
  filters,
  onChange,
  onReset,
  activeFilterCount,
  fylkeOptions,
  kommuneOptions,
  viewMode,
  onViewModeChange,
  resultCount,
  totalSourceCount,
  onOpenDataInfo,
}: FilterBarProps) {
  const [kommuneOpen, setKommuneOpen] = useState(false);
  const [kommuneSearch, setKommuneSearch] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setKommuneOpen(false);
      }
    }
    if (kommuneOpen) {
      document.addEventListener('mousedown', onClickOutside);
    }
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [kommuneOpen]);

  const visibleKommuner = kommuneOptions.filter((k) =>
    k.name.toLowerCase().includes(kommuneSearch.trim().toLowerCase())
  );

  function toggleKommune(name: string) {
    const exists = filters.kommuner.includes(name);
    const next = exists
      ? filters.kommuner.filter((k) => k !== name)
      : [...filters.kommuner, name];
    onChange({ kommuner: next });
  }

  return (
    <div className="relative z-[900] border-b border-slate-200/80 bg-slate-50/90 px-3 py-2 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Venstre: Segment-pills + filterkontroller */}
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          {/* Segment-valg */}
          <div className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-slate-200/90 bg-white p-0.5">
            {SMALL_HOUSE_SEGMENT_PILLS.map((pill) => {
              const active = filters.segment === pill.key;
              return (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => onChange({ segment: pill.key })}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? 'bg-brand-700 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {pill.label === 'Alle småhus' && !filters.onlySmallHouse
                    ? 'Alle typer'
                    : pill.label}
                </button>
              );
            })}
            {!filters.onlySmallHouse &&
              EXCLUDED_SEGMENT_PILLS.map((pill) => {
                const active = filters.segment === pill.key;
                return (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => onChange({ segment: pill.key })}
                    className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition ${
                      active
                        ? 'bg-slate-700 text-white shadow-sm'
                        : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
          </div>

          {/* Fylke */}
          <select
            aria-label="Filtrer på fylke"
            value={filters.fylke}
            onChange={(e) => onChange({ fylke: e.target.value, kommuner: [] })}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/15"
          >
            <option value="ALL">Alle fylker</option>
            {fylkeOptions.map((f) => (
              <option key={f.name} value={f.name}>
                {f.name} ({f.count})
              </option>
            ))}
          </select>

          {/* Kommune multi-select */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setKommuneOpen((v) => !v)}
              aria-expanded={kommuneOpen}
              className={`flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition ${
                filters.kommuner.length > 0
                  ? 'border-brand-600/40 bg-brand-50 text-brand-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
              }`}
            >
              <span>
                {filters.kommuner.length === 0
                  ? 'Kommune'
                  : filters.kommuner.length === 1
                  ? filters.kommuner[0]
                  : `${filters.kommuner.length} kommuner`}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-slate-400 transition ${
                  kommuneOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {kommuneOpen && (
              <div className="animate-pop-up absolute left-0 top-10 z-[1050] w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-float">
                <input
                  type="text"
                  value={kommuneSearch}
                  onChange={(e) => setKommuneSearch(e.target.value)}
                  placeholder="Finn kommune…"
                  className="mb-2 h-8 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:bg-white focus:outline-none"
                />
                <div className="custom-scrollbar max-h-56 space-y-0.5 overflow-y-auto">
                  {visibleKommuner.length === 0 ? (
                    <p className="px-2 py-3 text-center text-xs text-slate-400">
                      Ingen kommuner matcher
                    </p>
                  ) : (
                    visibleKommuner.map((k) => {
                      const checked = filters.kommuner.includes(k.name);
                      return (
                        <label
                          key={k.name}
                          className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 text-xs transition hover:bg-slate-50"
                        >
                          <span className="flex items-center gap-2 text-slate-800">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleKommune(k.name)}
                              className="h-3.5 w-3.5 rounded border-slate-300 text-brand-700 focus:ring-brand-600"
                            />
                            <span className={checked ? 'font-semibold' : ''}>{k.name}</span>
                          </span>
                          <span className="font-mono text-[11px] tabular-nums text-slate-400">
                            {k.count}
                          </span>
                        </label>
                      );
                    })
                  )}
                </div>
                {filters.kommuner.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onChange({ kommuner: [] })}
                    className="mt-2 flex w-full items-center justify-center gap-1 rounded-lg border border-slate-200 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    <X className="h-3 w-3" />
                    Fjern kommunevalg
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Periode */}
          <select
            aria-label="Filtrer på periode"
            value={filters.period}
            onChange={(e) => onChange({ period: e.target.value as PeriodOption })}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/15"
          >
            <option value="all">Alle datoer</option>
            <option value="7">Siste 7 dager</option>
            <option value="14">Siste 14 dager</option>
            <option value="30">Siste 30 dager</option>
            <option value="90">Siste 90 dager</option>
            <option value="180">Siste 180 dager</option>
          </select>

          {/* Ringestatus */}
          <select
            aria-label="Filtrer på oppfølgingsstatus"
            value={filters.followUp}
            onChange={(e) =>
              onChange({ followUp: e.target.value as FollowUpStatus | 'ALL' })
            }
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/15"
          >
            <option value="ALL">Alle ringestatuser</option>
            {FOLLOW_UP_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {FOLLOW_UP_META[st].label}
              </option>
            ))}
          </select>

          {/* Boenheter-filter */}
          <div className="relative flex items-center">
            <Home
              className={`pointer-events-none absolute left-2.5 h-3 w-3 ${
                filters.boenheter !== 'all' ? 'text-brand-700' : 'text-slate-400'
              }`}
            />
            <select
              aria-label="Filtrer på antall boenheter"
              title="Filtrer på estimert antall boenheter. Tips: kombiner «2+ boenheter» med «Skjul privatpersoner» for å fjerne private selvbyggere."
              value={filters.boenheter}
              onChange={(e) =>
                onChange({ boenheter: e.target.value as BoenheterFilter })
              }
              className={`h-8 rounded-lg border pl-7 pr-2.5 text-xs font-medium transition focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/15 ${
                filters.boenheter !== 'all'
                  ? 'border-brand-600/40 bg-brand-50 text-brand-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
              }`}
            >
              <option value="all">Boenheter: Alle</option>
              <option value="2plus" title="Fjerner enkeltstående 1-boligsaker">
                2+ boenheter
              </option>
              <option value="3plus">3+ boenheter</option>
              <option value="5plus">5+ boenheter</option>
              <option value="1">Kun 1 boenhet</option>
            </select>
          </div>

          {/* Skjul privatpersoner */}
          <button
            type="button"
            onClick={() => onChange({ hidePrivate: !filters.hidePrivate })}
            aria-pressed={filters.hidePrivate}
            title="Skjuler rene privatperson-saker uten bedriftskontakt. Tips: kombiner med «2+ boenheter» for å fjerne private selvbyggere."
            className={`flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition ${
              filters.hidePrivate
                ? 'border-brand-600/40 bg-brand-50 text-brand-800'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
            }`}
          >
            <UserX className="h-3 w-3 shrink-0" />
            <span>Skjul privatpersoner</span>
          </button>

          {/* Kun med kontaktinfo */}
          <button
            type="button"
            onClick={() => onChange({ onlyWithContact: !filters.onlyWithContact })}
            aria-pressed={filters.onlyWithContact}
            className={`flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition ${
              filters.onlyWithContact
                ? 'border-brand-600/35 bg-brand-50 text-brand-800'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
            }`}
          >
            <Phone className="h-3 w-3" />
            <span>Har kontakt</span>
          </button>

          {/* Kun KI-tolket */}
          <button
            type="button"
            onClick={() => onChange({ onlyAiParsed: !filters.onlyAiParsed })}
            aria-pressed={filters.onlyAiParsed}
            className={`hidden h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition xl:flex ${
              filters.onlyAiParsed
                ? 'border-indigo-300 bg-indigo-50 text-indigo-800'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
            }`}
          >
            <Sparkles className="h-3 w-3" />
            <span>KI-tolket</span>
          </button>

          {/* Nullstill */}
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={onReset}
              className="flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Nullstill ({activeFilterCount})</span>
            </button>
          )}
        </div>

        {/* Høyre: Treff-teller, sortering og liste/tabell-veksler */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenDataInfo}
            className="hidden text-xs text-slate-500 transition hover:text-brand-700 2xl:inline"
          >
            Viser <strong className="font-mono tabular-nums text-slate-800">{resultCount}</strong> av{' '}
            <span className="font-mono tabular-nums">{totalSourceCount}</span>
          </button>

          <div className="relative flex items-center">
            <ArrowUpDown className="pointer-events-none absolute left-2.5 h-3 w-3 text-slate-400" />
            <select
              aria-label="Sorter byggesaker"
              value={filters.sort}
              onChange={(e) => onChange({ sort: e.target.value as SortOption })}
              className="h-8 rounded-lg border border-slate-200 bg-white pl-7 pr-2.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/15"
            >
              <option value="contact_first">Med kontakt først</option>
              <option value="date_desc">Nyeste først</option>
              <option value="status_priority">RA først (prioritet)</option>
              <option value="municipality_asc">Kommune A–Å</option>
              <option value="date_asc">Eldste først</option>
            </select>
          </div>

          <div
            className="hidden h-8 items-center rounded-lg border border-slate-200 bg-white p-0.5 sm:flex"
            role="group"
            aria-label="Listevisning"
          >
            <button
              type="button"
              onClick={() => onViewModeChange('cards')}
              aria-pressed={viewMode === 'cards'}
              title="Kortvisning"
              className={`flex h-full items-center gap-1 rounded-md px-2 text-xs font-medium transition ${
                viewMode === 'cards'
                  ? 'bg-slate-100 text-slate-900'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('table')}
              aria-pressed={viewMode === 'table'}
              title="Tabellvisning"
              className={`flex h-full items-center gap-1 rounded-md px-2 text-xs font-medium transition ${
                viewMode === 'table'
                  ? 'bg-slate-100 text-slate-900'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
