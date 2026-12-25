# Sprint 4-rapport — TomteRadar Østlandet

- Appen laster nå `public/data/leads_master.json` automatisk ved oppstart (fallback til `mockLeads.json`), raskere bygg og liten JS-bundle for Cloudflare Pages.
- Topplinjen viser ren badge (`Oppdatert · X saker`) uten «Demodata»; **Importer JSON** ligger ryddig under **Data / Import**-modalen.
- `OSM` (OpenStreetMap) er satt som standard kartlag i `LeadMap.tsx` (Gråtone og Farge fra Kartverket beholdt i bryteren), og `X mangler kartkoordinater`-badgen er fjernet.
- Når `ansvarlig_soker` mangler, vises `tiltakshaver` (med telefon/e-post) som primær kontakt i `LeadCard.tsx` og `LeadTable.tsx`.
- Ny `formatAddressLine()` i `format.ts` hindrer duplisert by-/fylkesnavn (f.eks. `1170 Oslo, Oslo (Oslo)` → `1170 Oslo`).
- **Merk (kopiering + bygg):** Shell feiler fortsatt på `d:\Hyper`, så kjør disse linjene før deploy av `dist/` til Cloudflare Pages:
  ```powershell
  New-Item -ItemType Directory -Force 'C:\Byggfakta\frontend\public\data' | Out-Null; Copy-Item -Force 'C:\Byggfakta\shared\leads_master.json' 'C:\Byggfakta\frontend\public\data\leads_master.json'; Set-Location 'C:\Byggfakta\frontend'; npm run build
  ```
