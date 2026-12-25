import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  ZoomControl,
  useMap,
} from 'react-leaflet';
import {
  Compass,
  Layers,
  Maximize2,
  Phone,
  ArrowUpRight,
} from 'lucide-react';
import type { LeadRecord } from '../types/lead';
import {
  STATUS_META,
  hasValidCoords,
  isSmallHouseLead,
  normalizeStatus,
} from '../utils/filters';
import {
  formatAddressLine,
  formatMatrikkel,
  formatNorwegianDate,
  normalizeTelHref,
} from '../utils/format';

interface LeadMapProps {
  leads: LeadRecord[];
  selectedId: string | null;
  hoveredId: string | null;
  isVisible: boolean;
  onSelect: (lead: LeadRecord, openDrawer?: boolean) => void;
  onHover: (leadId: string | null) => void;
  focusSeq: number;
}

type BaseLayer = 'kartverket_gray' | 'kartverket_color' | 'osm';

const BASE_LAYER_META: Record<BaseLayer, { label: string; shortLabel: string }> = {
  kartverket_gray: { label: 'Gråtone (Kartverket)', shortLabel: 'Gråtone' },
  kartverket_color: { label: 'Farge (Kartverket)', shortLabel: 'Farge' },
  osm: { label: 'OpenStreetMap', shortLabel: 'OSM' },
};

const BASE_LAYER_ORDER: BaseLayer[] = ['osm', 'kartverket_gray', 'kartverket_color'];

const OSTLANDET_CENTER: [number, number] = [59.88, 10.65];
const OSTLANDET_ZOOM = 7;

const iconCache = new Map<string, L.DivIcon>();

function getPinIcon(
  color: string,
  ring: string,
  isSelected: boolean,
  isHovered: boolean,
  isSmallHouse: boolean
): L.DivIcon {
  const key = `${color}|${ring}|${isSelected ? 1 : 0}|${isHovered ? 1 : 0}|${
    isSmallHouse ? 1 : 0
  }`;
  const cached = iconCache.get(key);
  if (cached) return cached;

  const size = isSmallHouse ? 24 : 20;
  const classes = [
    'tomteradar-pin',
    isSelected ? 'is-selected' : '',
    !isSelected && isHovered ? 'is-hovered' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const opacityStyle = isSmallHouse ? '' : 'opacity:0.78;';
  const icon = L.divIcon({
    className: 'tomteradar-pin-wrapper',
    html: `<div class="${classes}" style="width:${size}px;height:${size}px;background:${color};--pin-color:${color};--pin-ring:${ring};${opacityStyle}"><span class="tomteradar-pin-dot"></span></div>`,
    iconSize: [size, size + 6],
    iconAnchor: [size / 2, size + 5],
    popupAnchor: [0, -(size + 2)],
  });
  iconCache.set(key, icon);
  return icon;
}

type MappableLead = LeadRecord & { lat: number; lng: number };

interface MapControllerProps {
  leads: MappableLead[];
  selectedLead: MappableLead | null;
  isVisible: boolean;
  fitTrigger: number;
  resetTrigger: number;
  focusSeq: number;
}

function MapController({
  leads,
  selectedLead,
  isVisible,
  fitTrigger,
  resetTrigger,
  focusSeq,
}: MapControllerProps) {
  const map = useMap();
  const prevFitRef = useRef(fitTrigger);
  const prevResetRef = useRef(resetTrigger);
  const prevFocusRef = useRef(focusSeq);

  // Sikre korrekt flis-rendring når panelet blir synlig på mobil eller endrer størrelse
  useEffect(() => {
    if (!isVisible) return;
    const timer = window.setTimeout(() => {
      map.invalidateSize({ animate: false });
    }, 80);

    const container = map.getContainer();
    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            map.invalidateSize({ animate: false });
          })
        : null;
    observer?.observe(container);

    return () => {
      window.clearTimeout(timer);
      observer?.disconnect();
    };
  }, [isVisible, map]);

  // Tilpass utsnitt til alle synlige markører
  useEffect(() => {
    if (fitTrigger === prevFitRef.current) return;
    prevFitRef.current = fitTrigger;
    if (leads.length === 0) return;
    if (leads.length === 1) {
      map.flyTo([leads[0].lat, leads[0].lng], 12, { duration: 0.45 });
      return;
    }
    const bounds = L.latLngBounds(leads.map((l) => [l.lat, l.lng] as [number, number]));
    map.fitBounds(bounds, { padding: [46, 46], maxZoom: 13, animate: true });
  }, [fitTrigger, leads, map]);

  // Tilbakestill til hele Østlandet
  useEffect(() => {
    if (resetTrigger === prevResetRef.current) return;
    prevResetRef.current = resetTrigger;
    map.flyTo(OSTLANDET_CENTER, OSTLANDET_ZOOM, { duration: 0.45 });
  }, [resetTrigger, map]);

  // Panorer til valgt sak når valgt fra liste
  useEffect(() => {
    if (focusSeq === prevFocusRef.current) return;
    prevFocusRef.current = focusSeq;
    if (!selectedLead || !hasValidCoords(selectedLead)) return;
    map.flyTo([selectedLead.lat, selectedLead.lng], Math.max(map.getZoom(), 11), {
      duration: 0.5,
    });
  }, [focusSeq, selectedLead, map]);

  return null;
}

const LEGEND_ITEMS: Array<{ label: string; color: string }> = [
  { label: 'Rammetillatelse (RA)', color: STATUS_META.RA.markerColor },
  { label: 'Søknad mottatt', color: STATUS_META.SOKNAD.markerColor },
  { label: 'Ett-trinns / IG', color: STATUS_META.ETT_TRINN.markerColor },
  { label: 'Fradeling', color: STATUS_META.FRADELING.markerColor },
];

export function LeadMap({
  leads,
  selectedId,
  hoveredId,
  isVisible,
  onSelect,
  onHover,
  focusSeq,
}: LeadMapProps) {
  const [baseLayer, setBaseLayer] = useState<BaseLayer>('osm');
  const [fitTrigger, setFitTrigger] = useState(0);
  const [resetTrigger, setResetTrigger] = useState(0);

  const mappableLeads = useMemo<MappableLead[]>(
    () => leads.filter(hasValidCoords),
    [leads]
  );
  const selectedLead = useMemo<MappableLead | null>(
    () => mappableLeads.find((l) => l.id === selectedId) ?? null,
    [mappableLeads, selectedId]
  );

  // Tilpass automatisk første gang når det finnes koordinater
  useEffect(() => {
    if (mappableLeads.length > 0 && fitTrigger === 0) {
      setFitTrigger(1);
    }
  }, [mappableLeads.length, fitTrigger]);

  return (
    <div className="relative h-full w-full bg-[#edf1f0]">
      <MapContainer
        center={OSTLANDET_CENTER}
        zoom={OSTLANDET_ZOOM}
        scrollWheelZoom
        zoomControl={false}
        className="h-full w-full"
      >
        <ZoomControl position="topright" />

        {baseLayer === 'kartverket_gray' ? (
          <TileLayer
            key="kartverket_gray"
            url="https://cache.kartverket.no/v1/wmts/1.0.0/topograatone/default/webmercator/{z}/{y}/{x}.png"
            maxZoom={18}
            attribution='&copy; <a href="https://www.kartverket.no/">Kartverket</a>'
          />
        ) : baseLayer === 'kartverket_color' ? (
          <TileLayer
            key="kartverket_color"
            url="https://cache.kartverket.no/v1/wmts/1.0.0/topo/default/webmercator/{z}/{y}/{x}.png"
            maxZoom={18}
            attribution='&copy; <a href="https://www.kartverket.no/">Kartverket</a>'
          />
        ) : (
          <TileLayer
            key="osm"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            maxZoom={19}
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> bidragsytere'
          />
        )}

        <MapController
          leads={mappableLeads}
          selectedLead={selectedLead}
          isVisible={isVisible}
          fitTrigger={fitTrigger}
          resetTrigger={resetTrigger}
          focusSeq={focusSeq}
        />

        {mappableLeads.map((lead) => {
          const stKey = normalizeStatus(lead.status);
          const st = STATUS_META[stKey];
          const isSmallHouse = isSmallHouseLead(lead);
          const isSelected = lead.id === selectedId;
          const isHovered = lead.id === hoveredId;
          const markerColor = isSmallHouse ? st.markerColor : '#64748b';
          const markerRing = isSmallHouse
            ? st.markerRing
            : 'rgba(100, 116, 139, 0.28)';
          const tel = lead.ansvarlig_soker?.telefon?.trim() || '';

          return (
            <Marker
              key={lead.id}
              position={[lead.lat, lead.lng]}
              icon={getPinIcon(
                markerColor,
                markerRing,
                isSelected,
                isHovered,
                isSmallHouse
              )}
              zIndexOffset={isSelected ? 1000 : isHovered ? 500 : 0}
              eventHandlers={{
                click: () => onSelect(lead, false),
                mouseover: () => onHover(lead.id),
                mouseout: () => onHover(null),
              }}
            >
              <Popup className="tomteradar-popup" closeButton>
                <div className="p-3">
                  <div className="flex items-center gap-1.5 pr-5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${st.badgeClass}`}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: st.dotColor }}
                      />
                      {lead.status_label || st.label}
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      {formatNorwegianDate(lead.dato)}
                    </span>
                  </div>

                  <p className="mt-2 text-[13px] font-semibold leading-snug text-slate-900">
                    {lead.tittel}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-600">
                    {formatAddressLine(lead, false)}
                  </p>
                  <p className="font-mono text-[10px] text-slate-400">
                    {formatMatrikkel(lead)} · {lead.bygningstype_label}
                  </p>

                  {lead.ansvarlig_soker?.navn && (
                    <div className="mt-2 border-t border-slate-100 pt-2 text-[11px]">
                      <span className="text-slate-400">Søker: </span>
                      <span className="font-semibold text-slate-800">
                        {lead.ansvarlig_soker.navn}
                      </span>
                    </div>
                  )}

                  <div className="mt-2.5 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSelect(lead, true)}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-brand-700 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-brand-800"
                    >
                      <span>Se detaljer</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                    {tel && (
                      <a
                        href={normalizeTelHref(tel)}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-brand-800 transition hover:bg-brand-100"
                        title={`Ring ${tel}`}
                      >
                        <Phone className="h-3 w-3" />
                        <span>Ring</span>
                      </a>
                    )}
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Øvre venstre: Hurtigkontroller */}
      <div className="pointer-events-none absolute left-3 top-3 z-[500] flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setFitTrigger((v) => v + 1)}
          disabled={mappableLeads.length === 0}
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg border border-slate-200/95 bg-white/95 px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur transition hover:bg-white hover:text-brand-800 disabled:opacity-45"
          title="Zoom inn på alle synlige treff"
        >
          <Maximize2 className="h-3.5 w-3.5 text-slate-500" />
          <span>Tilpass ({mappableLeads.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setResetTrigger((v) => v + 1)}
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg border border-slate-200/95 bg-white/95 px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur transition hover:bg-white hover:text-brand-800"
          title="Vis hele Østlandet"
        >
          <Compass className="h-3.5 w-3.5 text-slate-500" />
          <span className="hidden sm:inline">Østlandet</span>
        </button>

        <button
          type="button"
          onClick={() =>
            setBaseLayer((prev) => {
              const idx = BASE_LAYER_ORDER.indexOf(prev);
              return BASE_LAYER_ORDER[(idx + 1) % BASE_LAYER_ORDER.length];
            })
          }
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg border border-slate-200/95 bg-white/95 px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur transition hover:bg-white hover:text-brand-800"
          title={`Kartlag: ${BASE_LAYER_META[baseLayer].label} — klikk for å bytte (OpenStreetMap / Gråtone / Farge)`}
        >
          <Layers className="h-3.5 w-3.5 text-slate-500" />
          <span>{BASE_LAYER_META[baseLayer].shortLabel}</span>
        </button>
      </div>

      {/* Nedre venstre: Tegnforklaring */}
      <div className="pointer-events-none absolute bottom-5 left-3 z-[500] max-w-[calc(100%-24px)]">
        <div className="pointer-events-auto flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-slate-200/95 bg-white/95 px-3 py-2 text-[11px] font-medium text-slate-700 shadow-sm backdrop-blur">
          {LEGEND_ITEMS.map((item) => (
            <span key={item.label} className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full border border-white shadow-sm"
                style={{ backgroundColor: item.color }}
              />
              <span>{item.label}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Tomt treff-varsel over kartet */}
      {mappableLeads.length === 0 && (
        <div className="pointer-events-none absolute inset-0 z-[450] flex items-center justify-center p-6">
          <div className="rounded-xl border border-slate-200 bg-white/95 px-5 py-4 text-center shadow-float backdrop-blur">
            <p className="text-sm font-semibold text-slate-900">
              Ingen kartmarkører matcher filtrene
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Prøv å justere kommune, status eller søkeord.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
