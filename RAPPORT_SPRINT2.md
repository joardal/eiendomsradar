# Sprint 2-rapport — TomteRadar Østlandet (frontend)

## 1. Hva som ble endret
- Opprettet `src/utils/normalizeLead.ts` som normaliserer `"Oslo - Oslove"` (og `kommunenummer === "0301"`) → `"Oslo"` (både kommune og fylke), håndterer `ansvarlig_soker` som `string | object | null`, utleder manglende `segment`/`status`, støtter JSON-omslag (`array`, `leads`, `items`, `data`, `results`), og dedupliserer på `id` ved sammenslåing.
- Oppdatert datakontrakt (`src/types/lead.ts`), hjelpere (`src/utils/format.ts`, `src/utils/filters.ts`) og visningskomponenter (`LeadCard`, `LeadTable`, `LeadDrawer`) til å tåle `null` uten krasj med pene reservelabels («Adresse ikke registrert», «Ukjent søker», «Matrikkel ikke oppgitt»).
- Lagt til **«Importer JSON»** (multi-filstøtte) og **«Tilbakestill til demodata»** i `Header.tsx`, `DataInfoModal.tsx` og `App.tsx`, med tydelig badge-bytte fra **Demodata** til **Ekte data (X leads)**.
- Oppdatert `LeadMap.tsx` til å bruke streng type-guard for `lat`/`lng`, hoppe over saker uten koordinater og vise en diskret **`X mangler kartkoordinater`**-badge i kartheaderen.
- Lagt til **`Siste 180 dager`** i datofilteret (`FilterBar.tsx`); standardvalget er beholdt på **`Alle datoer`** slik at eldre Matrikkelen `RA`-poster (2020–2026) vises direkte.

## 2. Slik laster du inn ekte JSON-filer i appen
1. Start appen lokalt:
   ```powershell
   cd C:\Byggfakta\frontend
   npm install
   npm run dev
   ```
2. Klikk **«Importer JSON»** øverst i topplinjen (eller åpne **Demodata**-badgen → **«Importer JSON-filer»**).
3. Marker **begge filene samtidig** i filvelgeren (`Ctrl`-klikk): `C:\Byggfakta\shared\matrikkel_enriched.json` og `C:\Byggfakta\shared\einnsyn_ai_leads.json`.
4. Appen slår dem sammen, normaliserer og dedupliserer på `id`, og bytter badgen til **«Ekte data (X leads)»**.
5. Bruk **tilbakestill-knappen** (pil i sirkel i headeren eller **«Tilbakestill til demodata»** i datavinduet) for å gå tilbake til `mockLeads.json`.

## 3. Status på `npm run build`
- **Ikke kjørt pga. arbeidsmappe:** Terminalen i denne økten feiler før oppstart fordi standard arbeidsmappe `d:\Hyper` ikke finnes.
- Kjør lokalt for verifisering:
  ```powershell
  cd C:\Byggfakta\frontend
  npm install && npm run build
  ```
