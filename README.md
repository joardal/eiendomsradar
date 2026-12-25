# TomteRadar Østlandet — Frontend-prototyp (Sprint 1)

Fokusert B2B SaaS-prototyp for **enebolig- og småhusutbyggere på Østlandet**. Viser ferske byggesaker (rammetillatelse gitt, søknad mottatt, ett-trinns, igangsetting og tomtefradeling) i både liste, tabell og interaktivt kart — uten støy fra blokker, næringsbygg og garasjer.

## Kom i gang lokalt

```bash
cd C:\Byggfakta\frontend
npm install
npm run dev
```

Bygg for produksjon:

```bash
npm run build
npm run preview
```

## Datakontrakt (`src/data/mockLeads.json`)

All visning i applikasjonen leser direkte fra én sentral fil: `src/data/mockLeads.json`. Backend-agenter (`data-matrikkel` og `data-innsyn`) kan bytte ut denne filen med ekte sammenslåtte data uten omskriving av UI-komponentene.

- **Småhus-filter (`Kun småhus`):** Skjuler automatisk `blokk`, `naering` og `garasje` (både på `segment` og fallback via NS 3457 `bygningstype_kode`). Kan slås av i topplinjen for å inspisere filtrerte saker.
- **Kartfliser:** Bruker åpne, nøkkelfrie CartoDB Positron-fliser med bryter til standard OpenStreetMap.
- **Lokal oppfølging:** Favoritter, ringestatus og interne notater lagres lokalt i nettleserens `localStorage`.
- **CSV-eksport:** Eksporterer filtrerte treff med UTF-8 BOM og semikolon-skille for korrekt visning av æ/ø/å i norsk Excel.

> **Merk:** Kontaktdata, saksnumre og prosjekter i `mockLeads.json` er syntetiske testdata laget for Sprint 1-prototypen.
