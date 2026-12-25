import {
  CheckCircle2,
  Clock,
  Hammer,
  Layers,
  LandPlot,
  TrendingUp,
} from 'lucide-react';
import type { FilterState } from '../types/lead';
import type { PipelineCounts } from '../utils/filters';

interface KpiStripProps {
  counts: PipelineCounts;
  activeStatus: FilterState['status'];
  onSelectStatus: (status: FilterState['status']) => void;
  onlySmallHouse: boolean;
}

export function KpiStrip({
  counts,
  activeStatus,
  onSelectStatus,
  onlySmallHouse,
}: KpiStripProps) {
  const cards: Array<{
    key: FilterState['status'];
    label: string;
    value: number;
    sub: string;
    icon: typeof Layers;
    activeRing: string;
    iconWrap: string;
    dotColor?: string;
  }> = [
    {
      key: 'ALL',
      label: onlySmallHouse ? 'Aktive småhus-saker' : 'Alle byggesaker',
      value: counts.total,
      sub:
        counts.newLast7Days > 0
          ? `${counts.newLast7Days} nye siste 7 dager`
          : 'Basert på aktive filtre',
      icon: Layers,
      activeRing: 'border-brand-600 bg-brand-50/45 ring-1 ring-brand-600/20',
      iconWrap: 'bg-brand-50 text-brand-700',
    },
    {
      key: 'RA',
      label: 'Rammetillatelse gitt',
      value: counts.ra,
      sub: 'Høyest salgsverdi (RA)',
      icon: CheckCircle2,
      activeRing: 'border-emerald-500 bg-emerald-50/55 ring-1 ring-emerald-500/25',
      iconWrap: 'bg-emerald-50 text-emerald-700',
      dotColor: '#10b981',
    },
    {
      key: 'SOKNAD',
      label: 'Søknad mottatt',
      value: counts.soknad,
      sub: 'Tidlig kontaktvindu',
      icon: Clock,
      activeRing: 'border-amber-500 bg-amber-50/55 ring-1 ring-amber-500/25',
      iconWrap: 'bg-amber-50 text-amber-700',
      dotColor: '#f59e0b',
    },
    {
      key: 'BYGGESTART_GROUP',
      label: 'Ett-trinns / IG',
      value: counts.byggestart,
      sub: 'Klart for utførelse',
      icon: Hammer,
      activeRing: 'border-teal-600 bg-teal-50/55 ring-1 ring-teal-600/25',
      iconWrap: 'bg-teal-50 text-teal-700',
      dotColor: '#14b8a6',
    },
    {
      key: 'FRADELING',
      label: 'Fradeling av tomt',
      value: counts.fradeling,
      sub: 'Tidligste tomtemulighet',
      icon: LandPlot,
      activeRing: 'border-violet-500 bg-violet-50/55 ring-1 ring-violet-500/25',
      iconWrap: 'bg-violet-50 text-violet-700',
      dotColor: '#8b5cf6',
    },
  ];

  return (
    <section
      aria-label="Nøkkeltall og hurtigfilter"
      className="border-b border-slate-200/80 bg-white px-3 py-2.5 sm:px-5"
    >
      <div className="no-scrollbar flex gap-2 overflow-x-auto sm:grid sm:grid-cols-3 lg:grid-cols-5">
        {cards.map((card) => {
          const isActive = activeStatus === card.key;
          const Icon = card.icon;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() =>
                onSelectStatus(
                  card.key === 'ALL'
                    ? 'ALL'
                    : isActive
                    ? 'ALL'
                    : card.key
                )
              }
              aria-pressed={isActive}
              className={`group flex min-w-[168px] shrink-0 items-center justify-between gap-2.5 rounded-xl border px-3 py-2 text-left transition sm:min-w-0 ${
                isActive
                  ? card.activeRing
                  : 'border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50/70'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  {card.dotColor && (
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: card.dotColor }}
                    />
                  )}
                  <span className="truncate text-[11px] font-medium text-slate-600">
                    {card.label}
                  </span>
                </div>
                <div className="mt-0.5 flex items-baseline gap-2">
                  <span className="font-mono text-xl font-bold tracking-tight tabular-nums text-slate-900">
                    {card.value}
                  </span>
                  {card.key === 'ALL' && counts.newLast7Days > 0 && (
                    <span className="hidden items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 xl:inline-flex">
                      <TrendingUp className="h-2.5 w-2.5" />+{counts.newLast7Days}
                    </span>
                  )}
                </div>
                <p className="truncate text-[11px] text-slate-500">{card.sub}</p>
              </div>
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition ${card.iconWrap}`}
              >
                <Icon className="h-4 w-4" />
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
