import { useEffect, useRef } from 'react';
import {
  Bookmark,
  Database,
  Download,
  List,
  Map as MapIcon,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { MobilePane } from '../types/lead';

interface HeaderProps {
  search: string;
  onSearchChange: (value: string) => void;
  onlySmallHouse: boolean;
  onToggleSmallHouse: () => void;
  excludedCount: number;
  onlySaved: boolean;
  onToggleSaved: () => void;
  savedCount: number;
  onExportCsv: () => void;
  filteredCount: number;
  mobilePane: MobilePane;
  onMobilePaneChange: (pane: MobilePane) => void;
  onOpenDataInfo: () => void;
  onShowIntro: () => void;
  latestDateLabel: string;
  totalLeadsCount: number;
}

export function Header({
  search,
  onSearchChange,
  onlySmallHouse,
  onToggleSmallHouse,
  excludedCount,
  onlySaved,
  onToggleSaved,
  savedCount,
  onExportCsv,
  filteredCount,
  mobilePane,
  onMobilePaneChange,
  onOpenDataInfo,
  onShowIntro,
  latestDateLabel,
  totalLeadsCount,
}: HeaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const inInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (e.key === '/' && !inInput) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const formattedTotal = totalLeadsCount.toLocaleString('nb-NO');

  return (
    <header className="sticky top-0 z-[1000] border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
      <div className="flex h-14 items-center justify-between gap-3 px-3 sm:h-[60px] sm:px-5">
        {/* Venstre: Merkevare */}
        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onShowIntro}
            title="Tilbake til åpningssiden"
            aria-label="Tilbake til åpningssiden"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-700 shadow-sm ring-1 ring-inset ring-brand-800/30 transition hover:bg-brand-800 focus:outline-none focus:ring-2 focus:ring-brand-600/40"
          >
            <svg
              viewBox="0 0 36 36"
              fill="none"
              className="h-7 w-7"
              aria-hidden="true"
            >
              <circle
                cx="18"
                cy="18"
                r="11.5"
                stroke="#75B6A8"
                strokeWidth="1.5"
                strokeOpacity="0.45"
              />
              <circle
                cx="18"
                cy="18"
                r="7"
                stroke="#A9D3C9"
                strokeWidth="1.5"
                strokeOpacity="0.7"
              />
              <path
                d="M11.5 18.8L18 13l6.5 5.8V24a1 1 0 0 1-1 1h-3.6v-4.2a1 1 0 0 0-1-1h-1.8a1 1 0 0 0-1 1V25H12.5a1 1 0 0 1-1-1v-5.2Z"
                fill="#FFFFFF"
              />
              <circle
                cx="25.5"
                cy="10.5"
                r="2.8"
                fill="#10B981"
                stroke="#0F4C45"
                strokeWidth="1.3"
              />
            </svg>
          </button>
          <div className="leading-tight">
            <button
              type="button"
              onClick={onShowIntro}
              title="Tilbake til åpningssiden"
              className="flex items-center gap-1.5 text-left transition hover:opacity-80"
            >
              <span className="text-[15px] font-bold tracking-tight text-slate-900">
                TomteRadar
              </span>
              <span className="hidden rounded-md bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-700 ring-1 ring-inset ring-brand-200/80 sm:inline-block">
                Østlandet
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenDataInfo}
              className="hidden items-center gap-1 text-[11px] font-medium text-slate-500 transition hover:text-brand-700 sm:inline-flex"
              title={`Siste sak: ${latestDateLabel}. Klikk for datakilder og import.`}
            >
              <Database className="h-2.5 w-2.5" />
              <span>Oppdatert · {formattedTotal} saker</span>
            </button>
          </div>
        </div>

        {/* Midt: Globalt søkefelt (desktop) */}
        <div className="relative hidden max-w-md flex-1 md:block lg:max-w-lg">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            ref={inputRef}
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Søk i adresse, gnr/bnr, arkitekt, tiltakshaver, saksnr…"
            aria-label="Søk i byggesaker"
            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/80 pl-9 pr-16 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-600/15"
          />
          {search ? (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Tøm søk"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 items-center gap-0.5 rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-400 lg:inline-flex">
              /
            </kbd>
          )}
        </div>

        {/* Høyre: Kjernefilter & handlinger */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Signatur-toggle: Kun småhus / blokker ekskludert */}
          <button
            type="button"
            onClick={onToggleSmallHouse}
            aria-pressed={onlySmallHouse}
            title={
              onlySmallHouse
                ? `Viser kun enebolig, tomannsbolig, rekkehus og fradeling. ${excludedCount} saker (blokk, næring og garasje) er skjult. Klikk for å vise alt.`
                : 'Viser alle byggesaker inkl. blokker, næringsbygg og garasjer. Klikk for å skjule støy.'
            }
            className={`group flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition sm:px-3 ${
              onlySmallHouse
                ? 'border-brand-700/20 bg-brand-50 text-brand-800 hover:bg-brand-100/80'
                : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
            }`}
          >
            <ShieldCheck
              className={`h-3.5 w-3.5 shrink-0 ${
                onlySmallHouse ? 'text-brand-700' : 'text-amber-600'
              }`}
            />
            <span className="hidden sm:inline">
              {onlySmallHouse ? 'Kun småhus' : 'Viser alt'}
            </span>
            <span
              className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums leading-none ${
                onlySmallHouse
                  ? 'bg-white text-brand-800 ring-1 ring-inset ring-brand-200'
                  : 'bg-amber-200/80 text-amber-900'
              }`}
            >
              {onlySmallHouse ? `${excludedCount} skjult` : `+${excludedCount}`}
            </span>
          </button>

          {/* Lagrede leads */}
          <button
            type="button"
            onClick={onToggleSaved}
            aria-pressed={onlySaved}
            title="Vis bare lagrede favoritter"
            className={`flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition ${
              onlySaved
                ? 'border-amber-300 bg-amber-50 text-amber-900'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Bookmark
              className={`h-3.5 w-3.5 ${
                onlySaved ? 'fill-amber-500 text-amber-500' : 'text-slate-500'
              }`}
            />
            <span className="hidden lg:inline">Lagrede</span>
            {savedCount > 0 && (
              <span className="rounded-full bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums leading-none text-slate-700">
                {savedCount}
              </span>
            )}
          </button>

          {/* Eksporter CSV */}
          <button
            type="button"
            onClick={onExportCsv}
            disabled={filteredCount === 0}
            title={`Eksporter ${filteredCount} filtrerte byggesaker som Excel-vennlig CSV`}
            className="hidden h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-45 sm:inline-flex"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span className="hidden xl:inline">Eksporter CSV</span>
            <span className="xl:hidden">CSV</span>
          </button>

          {/* Mobil: bytt mellom Liste og Kart */}
          <div
            className="flex h-9 items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 lg:hidden"
            role="tablist"
            aria-label="Visning"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mobilePane === 'list'}
              onClick={() => onMobilePaneChange('list')}
              className={`flex h-full items-center gap-1 rounded-md px-2 text-xs font-semibold transition ${
                mobilePane === 'list'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>Liste</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mobilePane === 'map'}
              onClick={() => onMobilePaneChange('map')}
              className={`flex h-full items-center gap-1 rounded-md px-2 text-xs font-semibold transition ${
                mobilePane === 'map'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              <span>Kart</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobil søkerad */}
      <div className="border-t border-slate-100 px-3 py-2 md:hidden">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Søk adresse, gnr/bnr, arkitekt…"
            aria-label="Søk i byggesaker"
            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-600/15"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Tøm søk"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
