import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eye, FilterX, Loader2, SearchX, ShieldCheck } from 'lucide-react';
import rawFallbackLeads from './data/mockLeads.json';
import type {
  FilterState,
  FollowUpStatus,
  LeadRecord,
  MobilePane,
  ToastMessage,
  ViewMode,
} from './types/lead';
import {
  DEFAULT_FILTERS,
  applyFilters,
  computePipelineCounts,
  countActiveFilters,
  hasContactInfo,
  isSmallHouseLead,
} from './utils/filters';
import { exportLeadsToCsv, formatNorwegianDate } from './utils/format';
import { extractRawLeadArray, normalizeLeads } from './utils/normalizeLead';
import { useLocalCrm } from './hooks/useLocalCrm';
import { Header } from './components/Header';
import { KpiStrip } from './components/KpiStrip';
import { FilterBar } from './components/FilterBar';
import { LeadCard } from './components/LeadCard';
import { LeadTable } from './components/LeadTable';
import { LeadMap } from './components/LeadMap';
import { LeadDrawer } from './components/LeadDrawer';
import { DataInfoModal } from './components/DataInfoModal';
import { LandingPage } from './components/LandingPage';
import { Toast } from './components/Toast';

const FALLBACK_LEADS = normalizeLeads(rawFallbackLeads as unknown[]);
const DEFAULT_DATA_URL = `${import.meta.env.BASE_URL}data/leads_master.json`;
const PAGE_SIZE = 40;

export function App() {
  const [hasEntered, setHasEntered] = useState(false);
  const [defaultLeads, setDefaultLeads] = useState<LeadRecord[]>(FALLBACK_LEADS);
  const [defaultFileLabel, setDefaultFileLabel] = useState<string>('mockLeads.json');
  const [isLoadingDefault, setIsLoadingDefault] = useState<boolean>(true);
  const [customLeads, setCustomLeads] = useState<LeadRecord[] | null>(null);
  const [customFileNames, setCustomFileNames] = useState<string[]>([]);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [mobilePane, setMobilePane] = useState<MobilePane>('list');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [focusSeq, setFocusSeq] = useState(0);
  const [dataInfoOpen, setDataInfoOpen] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  const toastTimerRef = useRef<number | null>(null);
  const { crmMap, toggleSaved, setFollowUp, setNote, savedCount } = useLocalCrm();

  const isCustomUpload = customLeads !== null;
  const allLeads = customLeads ?? defaultLeads;
  const loadedFiles = isCustomUpload ? customFileNames : [defaultFileLabel];

  // Last ekte leads_master.json automatisk fra public/data/ (raskt bygg for Cloudflare Pages)
  useEffect(() => {
    let active = true;
    async function loadMasterData() {
      try {
        const res = await fetch(DEFAULT_DATA_URL, { cache: 'no-cache' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json: unknown = await res.json();
        const normalized = normalizeLeads(extractRawLeadArray(json));
        if (active && normalized.length > 0) {
          setDefaultLeads(normalized);
          setDefaultFileLabel('leads_master.json');
        }
      } catch {
        // Fallback til mockLeads.json hvis leads_master.json ikke er kopiert inn ennå
      } finally {
        if (active) setIsLoadingDefault(false);
      }
    }
    loadMasterData();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), text, tone });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  const handleCopy = useCallback(
    async (text: string, label: string) => {
      try {
        await navigator.clipboard.writeText(text);
        showToast(`${label} kopiert`);
      } catch {
        showToast(`Kunne ikke kopiere ${label.toLowerCase()}`, 'info');
      }
    },
    [showToast]
  );

  const updateFilters = useCallback((patch: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setVisibleLimit(PAGE_SIZE);
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    setVisibleLimit(PAGE_SIZE);
  }, []);

  const handleImportFiles = useCallback(
    async (fileList: FileList) => {
      const files = Array.from(fileList);
      if (files.length === 0) return;

      try {
        const combinedRaw: unknown[] = [];
        const fileNames: string[] = [];

        for (const file of files) {
          const text = await file.text();
          const parsed: unknown = JSON.parse(text);
          const arr = extractRawLeadArray(parsed);
          combinedRaw.push(...arr);
          fileNames.push(file.name);
        }

        const normalized = normalizeLeads(combinedRaw);
        if (normalized.length === 0) {
          showToast('Ingen gyldige byggesaker funnet i filen(e)', 'info');
          return;
        }

        setCustomLeads(normalized);
        setCustomFileNames(fileNames);
        setFilters(DEFAULT_FILTERS);
        setSelectedId(null);
        setDrawerOpen(false);
        setVisibleLimit(PAGE_SIZE);
        setDataInfoOpen(false);
        showToast(
          `Lastet ${normalized.length.toLocaleString('nb-NO')} unike saker fra ${fileNames.length} ${
            fileNames.length === 1 ? 'fil' : 'filer'
          }`
        );
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Ugyldig JSON-format';
        showToast(`Import feilet: ${message}`, 'info');
      }
    },
    [showToast]
  );

  const handleResetToDefault = useCallback(() => {
    setCustomLeads(null);
    setCustomFileNames([]);
    setFilters(DEFAULT_FILTERS);
    setSelectedId(null);
    setDrawerOpen(false);
    setVisibleLimit(PAGE_SIZE);
    showToast('Tilbakestilt til standarddata', 'info');
  }, [showToast]);

  const excludedTotalCount = useMemo(
    () => allLeads.filter((lead) => !isSmallHouseLead(lead)).length,
    [allLeads]
  );

  const latestDateLabel = useMemo(() => {
    let maxDate = '';
    for (const l of allLeads) {
      if (l.dato && l.dato > maxDate) maxDate = l.dato;
    }
    return maxDate ? formatNorwegianDate(maxDate) : 'i dag';
  }, [allLeads]);

  const baseLeadsForGeo = useMemo(
    () =>
      filters.onlySmallHouse
        ? allLeads.filter(isSmallHouseLead)
        : allLeads,
    [allLeads, filters.onlySmallHouse]
  );

  const fylkeOptions = useMemo(() => {
    const map = new Map<string, number>();
    for (const l of baseLeadsForGeo) {
      map.set(l.fylkesnavn, (map.get(l.fylkesnavn) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'nb'));
  }, [baseLeadsForGeo]);

  const kommuneOptions = useMemo(() => {
    const map = new Map<string, number>();
    for (const l of baseLeadsForGeo) {
      if (filters.fylke !== 'ALL' && l.fylkesnavn !== filters.fylke) continue;
      map.set(l.kommunenavn, (map.get(l.kommunenavn) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name, 'nb'));
  }, [baseLeadsForGeo, filters.fylke]);

  const kpiBaseLeads = useMemo(
    () => applyFilters(allLeads, filters, crmMap, { ignoreStatus: true }),
    [allLeads, filters, crmMap]
  );
  const pipelineCounts = useMemo(
    () => computePipelineCounts(kpiBaseLeads),
    [kpiBaseLeads]
  );

  const filteredLeads = useMemo(
    () => applyFilters(allLeads, filters, crmMap),
    [allLeads, filters, crmMap]
  );

  const hiddenMatchesCount = useMemo(() => {
    if (!filters.onlySmallHouse || filteredLeads.length > 0) return 0;
    const allMatches = applyFilters(allLeads, filters, crmMap, {
      ignoreSmallHouse: true,
    });
    return allMatches.length;
  }, [allLeads, filters, crmMap, filteredLeads.length]);

  const visibleLeads = useMemo(
    () => filteredLeads.slice(0, visibleLimit),
    [filteredLeads, visibleLimit]
  );

  const selectedIndex = useMemo(
    () => filteredLeads.findIndex((l) => l.id === selectedId),
    [filteredLeads, selectedId]
  );

  const selectedLead = useMemo(
    () =>
      drawerOpen
        ? allLeads.find((l) => l.id === selectedId) ?? null
        : null,
    [allLeads, drawerOpen, selectedId]
  );

  const nearbyLeads = useMemo(() => {
    if (!selectedLead) return [];
    return allLeads
      .filter(
        (l) =>
          l.id !== selectedLead.id &&
          l.kommunenavn === selectedLead.kommunenavn &&
          (!filters.onlySmallHouse || isSmallHouseLead(l))
      )
      .slice(0, 3);
  }, [allLeads, selectedLead, filters.onlySmallHouse]);

  const handleSelectFromList = useCallback((lead: LeadRecord) => {
    setSelectedId(lead.id);
    setDrawerOpen(true);
    setFocusSeq((v) => v + 1);
  }, []);

  const handleSelectFromMap = useCallback(
    (lead: LeadRecord, openDrawer = false) => {
      setSelectedId(lead.id);
      if (openDrawer) {
        setDrawerOpen(true);
      }
      const el =
        document.getElementById(`lead-card-${lead.id}`) ??
        document.getElementById(`lead-row-${lead.id}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    },
    []
  );

  const handlePrevLead = useCallback(() => {
    if (selectedIndex > 0) {
      const next = filteredLeads[selectedIndex - 1];
      setSelectedId(next.id);
      setFocusSeq((v) => v + 1);
    }
  }, [selectedIndex, filteredLeads]);

  const handleNextLead = useCallback(() => {
    if (selectedIndex >= 0 && selectedIndex < filteredLeads.length - 1) {
      const next = filteredLeads[selectedIndex + 1];
      setSelectedId(next.id);
      setFocusSeq((v) => v + 1);
    }
  }, [selectedIndex, filteredLeads]);

  const handleToggleSaved = useCallback(
    (leadId: string) => {
      const nowSaved = toggleSaved(leadId);
      showToast(nowSaved ? 'Lagret i favoritter' : 'Fjernet fra favoritter', 'info');
    },
    [toggleSaved, showToast]
  );

  const handleSetFollowUp = useCallback(
    (leadId: string, status: FollowUpStatus) => {
      setFollowUp(leadId, status);
      showToast('Oppfølgingsstatus oppdatert');
    },
    [setFollowUp, showToast]
  );

  const handleExportCsv = useCallback(() => {
    if (filteredLeads.length === 0) return;
    exportLeadsToCsv(filteredLeads, crmMap);
    showToast(`Eksporterte ${filteredLeads.length.toLocaleString('nb-NO')} saker til CSV`);
  }, [filteredLeads, crmMap, showToast]);

  const landingStats = useMemo(() => {
    const smallHouse = allLeads.filter(isSmallHouseLead);
    const municipalities = new Set(smallHouse.map((l) => l.kommunenavn));
    const withContact = smallHouse.filter(hasContactInfo).length;
    return {
      totalCount: allLeads.length,
      smallHouseCount: smallHouse.length,
      municipalityCount: municipalities.size,
      withContactCount: withContact,
      latestDateLabel,
    };
  }, [allLeads, latestDateLabel]);

  const activeFilterCount = countActiveFilters(filters);

  if (!hasEntered) {
    return (
      <LandingPage
        stats={landingStats}
        isLoadingData={isLoadingDefault && !isCustomUpload}
        onEnter={() => setHasEntered(true)}
      />
    );
  }

  return (
    <div className="flex h-screen min-h-[600px] flex-col overflow-hidden bg-canvas">
      <Header
        search={filters.search}
        onSearchChange={(search) => updateFilters({ search })}
        onlySmallHouse={filters.onlySmallHouse}
        onToggleSmallHouse={() => {
          const next = !filters.onlySmallHouse;
          updateFilters({
            onlySmallHouse: next,
            segment:
              next &&
              ['blokk', 'naering', 'garasje', 'vedlikehold'].includes(filters.segment)
                ? 'ALL'
                : filters.segment,
          });
          showToast(
            next
              ? `Småhusfokus aktivert (${excludedTotalCount} støy-saker skjult)`
              : 'Viser nå også blokker, næring, garasjer og vedlikehold',
            'info'
          );
        }}
        excludedCount={excludedTotalCount}
        onlySaved={filters.onlySaved}
        onToggleSaved={() => updateFilters({ onlySaved: !filters.onlySaved })}
        savedCount={savedCount}
        onExportCsv={handleExportCsv}
        filteredCount={filteredLeads.length}
        mobilePane={mobilePane}
        onMobilePaneChange={setMobilePane}
        onOpenDataInfo={() => setDataInfoOpen(true)}
        onShowIntro={() => setHasEntered(false)}
        latestDateLabel={latestDateLabel}
        totalLeadsCount={allLeads.length}
      />

      <KpiStrip
        counts={pipelineCounts}
        activeStatus={filters.status}
        onSelectStatus={(status) => updateFilters({ status })}
        onlySmallHouse={filters.onlySmallHouse}
      />

      <FilterBar
        filters={filters}
        onChange={updateFilters}
        onReset={resetFilters}
        activeFilterCount={activeFilterCount}
        fylkeOptions={fylkeOptions}
        kommuneOptions={kommuneOptions}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        resultCount={filteredLeads.length}
        totalSourceCount={allLeads.length}
        onOpenDataInfo={() => setDataInfoOpen(true)}
      />

      <main className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Liste / Tabell */}
        <section
          aria-label="Byggesaksliste"
          className={`custom-scrollbar min-h-0 flex-1 overflow-y-auto px-3 py-3 sm:px-5 sm:py-4 lg:w-[55%] lg:flex-none xl:w-[52%] ${
            mobilePane === 'list' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <div className="flex flex-wrap items-center gap-2">
              <span>
                <strong className="font-mono tabular-nums text-slate-900">
                  {filteredLeads.length.toLocaleString('nb-NO')}
                </strong>{' '}
                {filteredLeads.length === 1 ? 'treff' : 'treff'} på Østlandet
              </span>
              {filters.onlySmallHouse && (
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-800 ring-1 ring-inset ring-brand-200/70">
                  <ShieldCheck className="h-3 w-3" />
                  Blokker, næring og garasjer ekskludert
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setDataInfoOpen(true)}
              className="text-[11px] font-medium text-slate-400 underline-offset-2 transition hover:text-brand-700 hover:underline"
            >
              Data / Import
            </button>
          </div>

          {isLoadingDefault && !isCustomUpload ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-brand-700" />
              <p className="mt-3 text-sm font-medium text-slate-700">
                Laster byggesaker for Østlandet…
              </p>
            </div>
          ) : filteredLeads.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                {hiddenMatchesCount > 0 ? (
                  <SearchX className="h-6 w-6 text-amber-500" />
                ) : (
                  <FilterX className="h-6 w-6" />
                )}
              </div>
              <h3 className="mt-3 text-base font-semibold text-slate-900">
                Ingen byggesaker matcher filtrene
              </h3>
              {hiddenMatchesCount > 0 ? (
                <>
                  <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
                    Fant{' '}
                    <strong className="text-slate-800">{hiddenMatchesCount}</strong>{' '}
                    skjulte {hiddenMatchesCount === 1 ? 'sak' : 'saker'} som er
                    filtrert bort av «Kun småhus» (blokk, næring eller garasje).
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateFilters({ onlySmallHouse: false })}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-amber-700"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Vis ekskluderte saker
                    </button>
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      Nullstill filtre
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
                    Prøv å utvide periode, fjerne et kommunevalg eller nullstille
                    søkefeltet for å se flere ferske småhusprosjekter.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-4 rounded-lg bg-brand-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-800"
                  >
                    Nullstill alle filtre
                  </button>
                </>
              )}
            </div>
          ) : viewMode === 'cards' ? (
            <div className="space-y-2.5 pb-6">
              {visibleLeads.map((lead) => (
                <LeadCard
                  key={lead.id}
                  lead={lead}
                  isSelected={lead.id === selectedId}
                  isHovered={lead.id === hoveredId}
                  crm={crmMap[lead.id]}
                  onSelect={handleSelectFromList}
                  onHover={setHoveredId}
                  onToggleSaved={handleToggleSaved}
                  onCopy={handleCopy}
                />
              ))}
            </div>
          ) : (
            <div className="pb-6">
              <LeadTable
                leads={visibleLeads}
                selectedId={selectedId}
                crmMap={crmMap}
                onSelect={handleSelectFromList}
                onHover={setHoveredId}
                onToggleSaved={handleToggleSaved}
              />
            </div>
          )}

          {filteredLeads.length > visibleLimit && (
            <div className="flex justify-center pb-6">
              <button
                type="button"
                onClick={() => setVisibleLimit((n) => n + PAGE_SIZE)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800"
              >
                Vis flere ({visibleLimit.toLocaleString('nb-NO')} av{' '}
                {filteredLeads.length.toLocaleString('nb-NO')})
              </button>
            </div>
          )}
        </section>

        {/* Interaktivt kart */}
        <section
          aria-label="Kart over byggesaker på Østlandet"
          className={`relative min-h-0 flex-1 border-l border-slate-200/90 ${
            mobilePane === 'map' ? 'block' : 'hidden lg:block'
          }`}
        >
          <LeadMap
            leads={filteredLeads}
            selectedId={selectedId}
            hoveredId={hoveredId}
            isVisible={isDesktop || mobilePane === 'map'}
            onSelect={handleSelectFromMap}
            onHover={setHoveredId}
            focusSeq={focusSeq}
          />
        </section>
      </main>

      <LeadDrawer
        lead={selectedLead}
        crm={selectedLead ? crmMap[selectedLead.id] : undefined}
        nearbyLeads={nearbyLeads}
        canPrev={selectedIndex > 0}
        canNext={selectedIndex >= 0 && selectedIndex < filteredLeads.length - 1}
        onPrev={handlePrevLead}
        onNext={handleNextLead}
        onClose={() => setDrawerOpen(false)}
        onSelectNearby={handleSelectFromList}
        onToggleSaved={handleToggleSaved}
        onSetFollowUp={handleSetFollowUp}
        onSetNote={setNote}
        onCopy={handleCopy}
      />

      <DataInfoModal
        open={dataInfoOpen}
        onClose={() => setDataInfoOpen(false)}
        leads={allLeads}
        isCustomUpload={isCustomUpload}
        loadedFiles={loadedFiles}
        onImportFiles={handleImportFiles}
        onResetToDefault={handleResetToDefault}
      />

      <Toast toast={toast} />
    </div>
  );
}

export default App;
