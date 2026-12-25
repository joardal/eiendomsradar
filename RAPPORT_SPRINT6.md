# Sprint 6-rapport — TomteRadar Østlandet

- **Standardsortering:** Satt `Med kontakt først` (`contact_first`) som default i `filters.ts` og `FilterBar.tsx`: (1) telefon/e-post, (2) søker/tiltakshaver-navn, (3) uten kontaktinfo — nyeste dato først innen hvert nivå.
- **Tomteareal:** Lagt til `Tomt: X m²`-chip i `LeadCard.tsx` og `LeadDrawer.tsx`, pluss bygningsteig når `tomteareal_teig_m2` avviker vesentlig (med fotnote *«Beregnet areal fra Kartverket»*).
- **Grupperte prosjekter:** Viser `X enheter`-badge på `LeadCard.tsx` og sammenleggbar seksjon *«Vis alle X enheter på tomten»* i `LeadDrawer.tsx` for `under_enheter`.
- **Daglig leder & datakilde:** Viser *«Spør etter: … (Daglig leder / Styreleder)»* i `LeadDrawer.tsx` for både søker og tiltakshaver, samt diskrete kilde-tooltips for `telefon_kilde`/`epost_kilde`.
- **`FA` og `vedlikehold`:** `status: "FA"` vises med nøytral grå badge (telles ikke i RA-KPI); `segment: "vedlikehold"` skjules automatisk når `Kun småhus` er aktivert.
- **Byggesakssøk & omslag:** Lagt til *«Søk i {kommune}s byggesaksarkiv»* i `LeadDrawer.tsx` når `kilde_url` mangler og `byggesak_sok_url` finnes; `normalizeLead.ts` støtter nå også `{ prosjekter: [...] }`.
- **Null-sikkerhet:** Alle nye felt (`tomteareal_m2`, `tomteareal_teig_m2`, `antall_enheter`, `under_enheter`, `adresser`, `byggesak_sok_url`, `daglig_leder`, `daglig_leder_rolle`, `telefon_kilde`, `epost_kilde`) er valgfrie og håndteres trygt når de er `null`/mangler.
- **Bygg:** Shell mangler fortsatt `d:\Hyper`; verifiser lokalt med `cd C:\Byggfakta\frontend && npm run build`.
