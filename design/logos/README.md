# KebApps Logo History & Generation

Questa cartella (`design/logos`) contiene lo storico dello script usato originariamente per prototipare il logo ufficiale dell'app KebApps.

## Stato Attuale (`public/logo.svg` & `docs/logo.svg`)

I file finali `public/logo.svg` e `docs/logo.svg` utilizzati in produzione utilizzano **esclusivamente tracciati vettoriali puri (`<path>`)** per la scritta **KebApps**, senza incorporare file font o subset WOFF2 binari (`@font-face`), così da restare leggeri (~3 KB) e pienamente conformi alla **SIL Open Font License v1.1** (Condizione 3 sul *Reserved Font Name*).

> **Nota su `build-logo-with-fonts.js`:** questo script di prototipazione storica non va rieseguito direttamente sopra `public/logo.svg` o `docs/logo.svg` senza successiva conversione del testo `<text>` in tracciati `<path>` puri.

## Colori Ufficiali Usati
- Sfondo: `#ea580c` (Orange-600)
- Spiedo: `#332D2D`
- Pane in alto e Salsa in basso: `#FEF9CD`
- Carne: `#664D00`
- Testo "Keb": `#111827` (Gray-900)
- Testo "Apps": `#ea580c`
