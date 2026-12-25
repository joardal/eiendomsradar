import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Layers,
  Pause,
  Play,
  Sparkles,
} from 'lucide-react';

export interface LandingStats {
  totalCount: number;
  smallHouseCount: number;
  municipalityCount: number;
  withContactCount: number;
  latestDateLabel: string;
}

interface LandingPageProps {
  stats: LandingStats;
  isLoadingData: boolean;
  onEnter: () => void;
}

const VIDEO_SRC = `${import.meta.env.BASE_URL}media/intro-video.mp4`;
const POSTER_SRC = `${import.meta.env.BASE_URL}media/intro-poster.jpg`;

const PIPELINE_STEPS = [
  {
    step: '01',
    title: 'Alle kommuner',
    detail: 'eInnsyn og postlister overvåkes fortløpende på tvers av Østlandet.',
    icon: Building2,
  },
  {
    step: '02',
    title: 'Kobler registre',
    detail: 'Vi syr sammen Matrikkelen, Kartverket og Brønnøysundregistrene.',
    icon: Layers,
  },
  {
    step: '03',
    title: 'KI sorterer',
    detail: 'Blokk, næring og garasjer filtreres ut — kun beste småhus igjen.',
    icon: Sparkles,
  },
];

export function LandingPage({
  stats,
  isLoadingData,
  onEnter,
}: LandingPageProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isLeaving, setIsLeaving] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const vid = videoRef.current;
    if (!vid) return;
    if (prefersReduced) {
      vid.pause();
      setIsPlaying(false);
    } else {
      vid.play().catch(() => {
        setIsPlaying(false);
      });
    }
  }, []);

  function handleTogglePlay() {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  }

  function handleEnter() {
    if (isLeaving) return;
    setIsLeaving(true);
    window.setTimeout(() => {
      onEnter();
    }, 340);
  }

  const fmt = (n: number) => n.toLocaleString('nb-NO');

  return (
    <div
      className={`relative min-h-screen w-full overflow-x-hidden overflow-y-auto bg-[#071412] text-white transition-all duration-300 ease-out ${
        isLeaving ? 'scale-[1.015] opacity-0' : 'scale-100 opacity-100'
      }`}
    >
      {/* Bakgrunn: atmosfærisk gradient, blueprint-rutenett og saktegående radar */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        {/* Myke fargefelt (smaragd/petrol + varmt tre-hint som matcher videoen) */}
        <div className="absolute -left-40 -top-44 h-[560px] w-[560px] rounded-full bg-brand-600/25 blur-[130px]" />
        <div className="absolute -right-28 top-1/4 h-[520px] w-[520px] rounded-full bg-emerald-500/[0.18] blur-[140px]" />
        <div className="absolute bottom-[-160px] left-1/3 h-[420px] w-[520px] rounded-full bg-amber-300/[0.06] blur-[130px]" />

        {/* Arkitektonisk blueprint-rutenett */}
        <div className="landing-grid-bg absolute inset-0" />

        {/* Stort subtilt radarsveip bak videoen */}
        <div className="absolute right-[-180px] top-1/2 hidden h-[860px] w-[860px] -translate-y-1/2 items-center justify-center md:flex">
          <div className="absolute inset-0 rounded-full border border-emerald-300/[0.08]" />
          <div className="absolute inset-[13%] rounded-full border border-emerald-300/[0.10]" />
          <div className="absolute inset-[27%] rounded-full border border-emerald-300/[0.12]" />
          <div className="landing-radar-sweep absolute inset-0 rounded-full opacity-55" />
        </div>
      </div>

      {/* Innhold */}
      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-[1320px] flex-col px-5 py-5 sm:px-8 lg:px-12 lg:py-6">
        {/* Minimal toppheader */}
        <header className="animate-landing-rise flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-700 shadow-lg shadow-emerald-950/50 ring-1 ring-white/20">
              <svg viewBox="0 0 36 36" fill="none" className="h-7 w-7" aria-hidden="true">
                <circle
                  cx="18"
                  cy="18"
                  r="11.5"
                  stroke="#75B6A8"
                  strokeWidth="1.5"
                  strokeOpacity="0.5"
                />
                <circle
                  cx="18"
                  cy="18"
                  r="7"
                  stroke="#A9D3C9"
                  strokeWidth="1.5"
                  strokeOpacity="0.75"
                />
                <path
                  d="M11.5 18.8L18 13l6.5 5.8V24a1 1 0 0 1-1 1h-3.6v-4.2a1 1 0 0 0-1-1h-1.8a1 1 0 0 0-1 1V25H12.5a1 1 0 0 1-1-1v-5.2Z"
                  fill="#FFFFFF"
                />
                <circle
                  cx="25.5"
                  cy="10.5"
                  r="2.8"
                  fill="#34D399"
                  stroke="#0F4C45"
                  strokeWidth="1.3"
                />
              </svg>
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-white">
                  TomteRadar
                </span>
                <span className="rounded-md border border-emerald-400/25 bg-emerald-400/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-200">
                  Østlandet
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Byggesaksoversikt for småhusutbyggere
              </p>
            </div>
          </div>

          <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-emerald-100/90 backdrop-blur-md sm:inline-flex">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            <span>
              {isLoadingData
                ? 'Synkroniserer registre…'
                : `${fmt(stats.smallHouseCount)} småhus-saker klare`}
            </span>
          </div>
        </header>

        {/* Hovedflate: redaksjonell split-hero */}
        <main className="my-auto grid flex-1 grid-cols-1 items-center gap-8 py-6 md:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] md:gap-8 md:py-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:gap-12">
          {/* Venstre: Budskap, pipeline, CTA og nøkkeltall */}
          <div className="flex flex-col items-start">
            <div
              className="animate-landing-rise inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-medium text-emerald-200 backdrop-blur-sm"
              style={{ animationDelay: '60ms' }}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span>Automatisk kartlegging · Oppdatert {stats.latestDateLabel}</span>
            </div>

            <h1
              className="animate-landing-rise mt-5 text-[2.2rem] font-bold leading-[1.06] tracking-[-0.03em] text-white sm:text-[2.5rem] md:text-[2.25rem] lg:text-5xl xl:text-[3.5rem]"
              style={{ animationDelay: '120ms' }}
            >
              Rammetillatelser
              <br />
              på Østlandet{' '}
              <span className="whitespace-nowrap bg-gradient-to-r from-emerald-300 via-teal-200 to-brand-200 bg-clip-text text-transparent">
                kartlegges nå.
              </span>
            </h1>

            <p
              className="animate-landing-rise mt-4 max-w-xl text-base leading-relaxed text-slate-300 sm:text-[17px]"
              style={{ animationDelay: '180ms' }}
            >
              Vi sjekker alle kommuner, kobler sammen offentlige registre og får{' '}
              <span className="font-semibold text-white">KI til å sortere for oss</span> — slik
              at du finner de riktige enebolig- og småhusprosjektene før alle andre.
            </p>

            {/* 3-stegs prosess */}
            <div
              className="animate-landing-rise mt-6 grid w-full max-w-xl grid-cols-1 gap-2.5 sm:grid-cols-3"
              style={{ animationDelay: '240ms' }}
            >
              {PIPELINE_STEPS.map(({ step, title, detail, icon: Icon }) => (
                <div
                  key={step}
                  className="group rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 backdrop-blur-md transition hover:border-emerald-400/35 hover:bg-white/[0.065]"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-300 ring-1 ring-inset ring-emerald-400/20">
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="font-mono text-[10px] font-semibold tracking-widest text-slate-500">
                      {step}
                    </span>
                  </div>
                  <h2 className="mt-2.5 text-[13px] font-semibold text-white">{title}</h2>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{detail}</p>
                </div>
              ))}
            </div>

            {/* Primær CTA */}
            <div
              className="animate-landing-rise mt-7 flex flex-wrap items-center gap-4"
              style={{ animationDelay: '300ms' }}
            >
              <button
                type="button"
                onClick={handleEnter}
                className="group relative inline-flex items-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-400 px-7 py-4 text-sm font-bold text-[#05201c] shadow-[0_14px_40px_-10px_rgba(16,185,129,0.55)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_46px_-8px_rgba(52,211,153,0.68)] focus:outline-none focus:ring-2 focus:ring-emerald-300 focus:ring-offset-2 focus:ring-offset-[#071412] active:translate-y-0 sm:text-[15px]"
              >
                <span className="relative z-10">Åpne TomteRadar</span>
                <ArrowRight className="relative z-10 h-5 w-5 transition-transform duration-200 group-hover:translate-x-1" />
              </button>

              <div className="flex items-center gap-2 text-xs text-slate-300/90">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>Blokker, næring og garasjer filtrert bort</span>
              </div>
            </div>

            {/* Nøkkeltall fra det ekte datasettet */}
            <div
              className="animate-landing-rise mt-7 grid w-full max-w-xl grid-cols-3 gap-4 border-t border-white/10 pt-5"
              style={{ animationDelay: '360ms' }}
            >
              <div>
                <div className="font-mono text-2xl font-bold tracking-tight tabular-nums text-white sm:text-[26px]">
                  {isLoadingData ? '—' : fmt(stats.smallHouseCount)}
                </div>
                <div className="mt-0.5 text-[11px] font-medium text-slate-400">
                  Småhus & tomter
                </div>
              </div>
              <div>
                <div className="font-mono text-2xl font-bold tracking-tight tabular-nums text-white sm:text-[26px]">
                  {isLoadingData ? '—' : fmt(stats.municipalityCount)}
                </div>
                <div className="mt-0.5 text-[11px] font-medium text-slate-400">
                  Kommuner dekket
                </div>
              </div>
              <div>
                <div className="font-mono text-2xl font-bold tracking-tight tabular-nums text-emerald-300 sm:text-[26px]">
                  {isLoadingData ? '—' : fmt(stats.withContactCount)}
                </div>
                <div className="mt-0.5 text-[11px] font-medium text-slate-400">
                  Med kontaktinfo
                </div>
              </div>
            </div>
          </div>

          {/* Høyre: Vertikal 9:16-video i arkitektonisk showcase-ramme */}
          <div
            className="animate-landing-rise flex items-center justify-center md:justify-end"
            style={{ animationDelay: '220ms' }}
          >
            <div className="relative flex w-full max-w-[320px] justify-center md:w-auto md:max-w-none">
              {/* Bakre myk glød og pulsring */}
              <div
                className="pointer-events-none absolute -inset-4 rounded-[36px] bg-gradient-to-b from-emerald-400/20 via-brand-600/15 to-amber-200/10 blur-2xl"
                aria-hidden="true"
              />
              <div
                className="landing-pulse-ring pointer-events-none absolute -inset-2 rounded-[32px] border border-emerald-300/25"
                aria-hidden="true"
              />

              {/* Arkitekt-hjørnemerker */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -left-3 -top-3 h-6 w-6 rounded-tl-lg border-l-2 border-t-2 border-emerald-300/55"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -right-3 -top-3 h-6 w-6 rounded-tr-lg border-r-2 border-t-2 border-emerald-300/55"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-3 -left-3 h-6 w-6 rounded-bl-lg border-b-2 border-l-2 border-emerald-300/55"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-3 -right-3 h-6 w-6 rounded-br-lg border-b-2 border-r-2 border-emerald-300/55"
              />

              {/* Selve videokortet (tilpasset både 9:16-video og 100vh desktop!) */}
              <div className="relative aspect-[9/16] w-full overflow-hidden rounded-[26px] border border-white/15 bg-slate-950 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.85)] md:h-[min(560px,76vh)] md:w-auto lg:h-[min(640px,78vh)]">
                <video
                  ref={videoRef}
                  src={VIDEO_SRC}
                  poster={POSTER_SRC}
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="auto"
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  onTimeUpdate={(e) => {
                    const el = e.currentTarget;
                    if (el.duration > 0) {
                      setProgress((el.currentTime / el.duration) * 100);
                    }
                  }}
                  className="h-full w-full object-cover"
                  aria-label="Presentasjonsvideo for moderne småhusprosjekt"
                />

                {/* Subtile topp/bunn-gradienter — holder midten helt ren */}
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-slate-950/70 via-slate-950/25 to-transparent"
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent"
                  aria-hidden="true"
                />

                {/* Topp-badges over videoen */}
                <div className="absolute inset-x-3.5 top-3.5 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/55 px-2.5 py-1 text-[11px] font-medium text-white/95 backdrop-blur-md">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    Live radar
                  </span>
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    aria-label={isPlaying ? 'Pause video' : 'Spill av video'}
                    title={isPlaying ? 'Pause video' : 'Spill av video'}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-slate-950/55 text-white/90 backdrop-blur-md transition hover:bg-slate-900/80 hover:text-white"
                  >
                    {isPlaying ? (
                      <Pause className="h-3.5 w-3.5" />
                    ) : (
                      <Play className="h-3.5 w-3.5 translate-x-[1px]" />
                    )}
                  </button>
                </div>

                {/* Bunn-tekst & fremdriftslinje */}
                <div className="pointer-events-none absolute inset-x-4 bottom-4">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-300/90">
                    Enebolig & småhus
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-white">
                    Fra tegning til rammetillatelse
                  </p>
                  <div className="mt-2.5 h-[2px] w-full overflow-hidden rounded-full bg-white/20">
                    <div
                      className="h-full rounded-full bg-emerald-300 transition-[width] duration-150 ease-linear"
                      style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>

        {/* Minimal bunnlinje */}
        <footer className="flex flex-wrap items-center justify-between gap-2 pt-2 text-[11px] text-slate-500">
          <span>eInnsyn · Matrikkelen · Kartverket · Brønnøysundregistrene</span>
          <span>Trykk «Åpne TomteRadar» for kart og saksliste</span>
        </footer>
      </div>
    </div>
  );
}
