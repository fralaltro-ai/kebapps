# Informativa Cookie, Storage Locale e Strumenti di Tracciamento (ePrivacy)

**Versione:** 2.7
**Data ultimo aggiornamento:** 28 Novembre 2026

La presente Informativa integra l'Informativa Privacy e descrive l'uso di cookie, archivi locali del browser (`IndexedDB`, `localStorage`, `sessionStorage`, Cache API del Service Worker) e verifiche anti-bot in **KebApps**, ai sensi dell'Art. 122 del D.Lgs. 196/2003 (Codice Privacy), della Direttiva 2002/58/CE (ePrivacy) e delle *Linee guida cookie e altri strumenti di tracciamento* del Garante per la protezione dei dati personali (Provvedimento 10 giugno 2021, n. 231).

---

## 1. Zero Cookie di Profilazione e Zero Analytics

**KebApps non utilizza alcun cookie o identificatore per finalità pubblicitarie, di marketing, di analytics o di profilazione comportamentale cross-site**, né propri né di terze parti.

L'applicazione non imposta alcun cookie HTTP lato server per sessioni utente, autenticazione o tracciamento della navigazione.

---

## 2. Archivi Locali Tecnici e Consensi (Solo Dispositivo Utente)

Gli strumenti di memorizzazione locale utilizzati dall'applicazione sono esclusivamente i seguenti:

| Strumento / Chiave | Tipologia | Finalità | Durata | Base / Controllo |
| :--- | :--- | :--- | :--- | :--- |
| `kebapps_local_db` (`profile`, `diary`, `wishlist`) | `IndexedDB` | Salvataggio locale (lazy write sul profilo) dei dati creati dall'utente | Persistente fino a eliminazione utente (coord. Google max **30 gg**, purgate sia all'avvio app sia su lettura) | Strettamente necessario a funzioni richieste dall'utente |
| `kebapps_local_db` (`map_cache`) | `IndexedDB` | Cache effimera di soli `place_id` + coordinate per evitare chiamate duplicate | Max **24 ore** (max 150 voci LRU) | Tecnico / efficienza cache locale |
| `kebapp_maps_consent` | `localStorage` | Registrazione JSON della scelta consenso Google Maps + Turnstile (`policyVersion: "2.7"`) | Max **180 giorni** (auto-invalidato se scaduto o obsoleto) | Tecnico (prova scelta utente); **non salvato in Zero-Cost** |
| `kebapp_gps_consent` | `localStorage` | Registrazione JSON della scelta consenso GPS/bussola (`policyVersion: "2.7"`) | Max **180 giorni** (auto-invalidato se scaduto o obsoleto) | Tecnico (prova scelta utente) |
| `kebapp_theme`, `kebapp_onboarding_seen` | `localStorage` | Preferenza tema Chiaro/Scuro/Sistema e stato di chiusura dell'onboarding iniziale (non mostrato su pagine legali; nessun contatore di sessione PWA) | Persistente fino a reset browser o sezione Dati | Tecnico / UX locale |
| `kebapp_last_user_pos` | `sessionStorage` | Cache temporanea della posizione GPS in scheda attiva | Chiusura scheda o revoca immediata | Tecnico di sessione previo consenso GPS |
| Service Worker Cache (Workbox) | Cache API | Asset statici UI (`same-origin`) per vista `/~offline`; tutte le richieste esterne sono strictly `NetworkOnly` | Fino a pulizia cache o reset app | Tecnico PWA offline |

---

## 3. Servizi di Terze Parti Attivati Solo Previo Consenso

### A. Google Maps Platform (Maps JS SDK e Places UI Kit) — **Consenso Preventivo Bloccante**
Nessuno script di Google Maps viene scaricato o eseguito prima che l'utente clicchi su **"Attiva Google Maps"** all'interno del banner bloccante **`MapConsentGate`** su `/map`, dove sono presenti con pari evidenza visiva sia il pulsante **"Attiva Google Maps"** sia il pulsante **"Continua senza mappa"** e i collegamenti diretti alle informative di KebApps e Google.
Una volta espresso il consenso, il browser carica direttamente da Google le risorse necessarie per mostrare la mappa interattiva e il widget Places UI Kit (`<gmp-place-details-compact>`), nel rispetto della [Privacy Policy di Google](https://policies.google.com/privacy) e dei [Termini aggiuntivi di Google Maps](https://maps.google.com/help/terms_maps/).
- In modalità **Zero-Cost Demo** (sviluppo o istanze senza chiave Google Maps configurata), il gate non viene mostrato e nessuna scelta viene scritta in `kebapp_maps_consent`.

### B. Cloudflare Turnstile (Anti-Bot Esclusivo su `/map`) — **Dietro Consenso Preventivo**
Il servizio Cloudflare Turnstile protegge da traffico automatizzato e scraping esclusivamente i 2 endpoint proxy stateless della mappa (`/api/shops` e `/api/geocode-search`) mediante un widget in modalità **Invisible** caricato sulla pagina `/map` **soltanto dopo il consenso preventivo espresso in `MapConsentGate`**. Nessuno script Turnstile viene scaricato sulle altre rotte dell'app, sulle pagine legali né nella sezione **Profilo → Supporto, Info & Documenti** (dove il recapito email è esposto in chiaro senza verifica anti-bot).

L'eventuale cookie tecnico di sicurezza `cf_clearance` viene emesso da Cloudflare sul proprio dominio **esclusivamente qualora sia attivata la modalità opzionale *Pre-clearance* di Turnstile (disattiva di default)**; in assenza di *Pre-clearance* il controllo usa unicamente il token temporaneo di sessione secondo il [Cloudflare Turnstile Privacy Addendum](https://www.cloudflare.com/turnstile-privacy-policy/) e la [Cloudflare Privacy Policy](https://www.cloudflare.com/privacypolicy/), per prevenzione abusi e sicurezza informatica.

---

## 4. Come Gestire, Rifiutare o Revocare i Consensi

1. **Rifiuto iniziale con pari evidenza:** nel gate `MapConsentGate` (`"Continua senza mappa"`) o nel prompt GPS (`"Continua senza GPS"`) puoi chiudere o negare in qualsiasi momento; nessun consenso al caricamento Google Maps viene attivato e puoi continuare a usare il resto dell'app senza limitazioni sulle funzioni locali.
2. **Revoca o modifica in qualsiasi momento:**
   - dal collegamento persistente **"Gestisci consensi"** visibile nel footer di tutte le pagine dell'applicazione (in linea con le Linee Guida Cookie 2021 del Garante) e nella barra legale della vista locale di `/map`;
   - direttamente sulla pagina **Mappa (`/map`)** tramite il pulsante **Privacy / Revoca Consensi** (icona scudo);
   - nella sezione **Profilo → Preferenze** tramite i toggle **Google Maps** e **Geolocalizzazione GPS**.
   La revoca disattiva immediatamente la mappa / i sensori, invalida lo stato precedente e pulisce `sessionStorage`.
3. **Pulizia integrale del dispositivo:** nella sezione **Profilo → Gestione Dati → Cancella tutti i dati locali** puoi azzerare IndexedDB, preferenze onboarding, consensi, `sessionStorage` e cache private PWA (restando gestibili dal browser solo il tema UI `kebapp_theme` e i file statici della shell applicazione).
