# Informativa sulla Privacy (GDPR) — KebApps (Versione Local-First)

**Versione:** 2.7
**Data ultimo aggiornamento:** 28 Novembre 2026

La presente Informativa descrive in modo trasparente le modalità di funzionamento di **KebApps** (di seguito, il **"Servizio"**), applicazione web progressiva (PWA) con archiviazione locale dei dati personali dell'utente, ai sensi dell'articolo 13 del Regolamento (UE) 2016/679 (**GDPR**), del D.Lgs. 196/2003 (Codice Privacy come modificato dal D.Lgs. 101/2018) e della normativa ePrivacy (Direttiva 2002/58/CE / art. 122 Codice Privacy).

---

## 1. Titolare del Trattamento e Contatti

I riferimenti completi del Titolare del Trattamento per l'istanza pubblica (nome e cognome, luogo di residenza completo di città e provincia e indirizzo email dedicato) sono **sempre esposti e leggibili direttamente** nel riquadro informativo pubblico in testata delle pagine legali del Servizio (`/privacy-policy`, `/cookie-policy`, `/terms`) e nella sezione **Profilo → Supporto, Info & Documenti**, senza richiedere l'esecuzione di script di terze parti o il superamento di verifiche anti-bot (risultando accessibili anche offline o con blocchi di contenuti).

---

## 2. Architettura "Dati sul Dispositivo & Zero Database Server"

**KebApps** non dispone di un database remoto applicativo, non prevede registrazione o account utente e non archivia sui propri server né profili, né recensioni, né liste desideri.

I contenuti che inserisci volontariamente nell'app (nickname locale, avatar scelto, valutazioni nel Diario, note personali, luoghi salvati nella Wishlist) rimangono esclusivamente nella memoria del tuo browser/dispositivo tramite **IndexedDB** e **localStorage**.

**Distinzione giuridica importante:** l'assenza di un database server non esclude che la navigazione web e le funzioni opzionali comportino trattamenti di dati tecnici di rete (come l'indirizzo IP pubblico, gli header HTTP, le coordinate dell'area di mappa consultata o i parametri delle ricerche inviate) da parte dell'infrastruttura CDN/edge e dei fornitori esterni descritti alla Sezione 5.

---

## 3. Dati Conservati Localmente sul Tuo Dispositivo

Quando utilizzi l'app, i seguenti dati sono salvati solo nel tuo browser:

1. **Database locale IndexedDB (`kebapps_local_db`):**
   - `profile`: scritto in modo **differito (lazy)** esclusivamente quando salvi una modifica al profilo locale (nickname e scelta fra 5 mascotte SVG predefinite) o aggiungi una voce al Diario/Wishlist; la semplice consultazione iniziale dell'app non crea alcun record persistente di profilo;
   - `diary`: schede personali delle degustazioni (etichetta testuale scelta dall'utente, voti da 1 a 5, eventuale nota fino a 280 caratteri, data visita, eventuale nome/luogo inserito o confermato dall'utente); le eventuali coordinate associate derivate da Google Maps vengono azzerate **automaticamente sia all'avvio dell'applicazione sia su lettura** allo scadere dei **30 giorni solari** (`GOOGLE_COORDS_TTL_MS`) e sono sempre escluse dall'esportazione JSON;
   - `wishlist`: locali da provare inseriti o salvati dall'utente (etichetta, eventuale nota fino a 200 caratteri, ordinamento personalizzato, data di aggiunta), anch'essi soggetti all'azzeramento automatico **sia all'avvio dell'applicazione sia su lettura** dopo **30 giorni solari** per eventuali coordinate derivate da Google Maps ed esclusi dal backup JSON;
   - `map_cache`: cache tecnica effimera delle sole coppie `place_id` + coordinate (`latitude`, `longitude`) con scadenza automatica massima di **24 ore** (`MAP_CACHE_TTL_MS`) e tetto massimo di **150 voci** con rimozione LRU; non contiene nomi né indirizzi di locali forniti da Google e non viene mai esportata nei backup.
2. **`localStorage` e `sessionStorage`:**
   - Consensi versionati (`kebapp_maps_consent`, `kebapp_gps_consent`) salvati in formato JSON con versione policy corrente (`2.7`) e durata massima di **180 giorni**; in modalità dimostrativa Zero-Cost (senza chiave Google Maps attiva) nessun consenso Google Maps viene richiesto o memorizzato;
   - Preferenze tecniche strettamente necessarie all'interfaccia (`kebapp_theme` per tema Chiaro/Scuro/Sistema e `kebapp_onboarding_seen` alla chiusura della schermata introduttiva, non mostrata sulle pagine legali); nessun contatore di sessioni o banner PWA automatico viene memorizzato (l'installazione PWA è avviata esclusivamente su clic esplicito dell'utente);
   - Posizione GPS effimera solo di scheda (`sessionStorage` chiave `kebapp_last_user_pos`, solo previo consenso GPS), cancellata alla chiusura della scheda o immediatamente alla revoca del consenso GPS.

Puoi esportare il backup JSON locale (privo di `map_cache` e di coordinate derivate da Google soggette a scadenza), importarlo o cancellare integralmente tutti i dati applicativi locali dalla sezione **Profilo → Gestione Dati**. Il tema grafico (`kebapp_theme`) e le risorse statiche pre-scaricate dal browser restano gestibili dalle impostazioni del browser stesso.

---

## 4. Ricerca Luoghi, Bounding Box Quantizzato e Geolocalizzazione

- **Mappa Google e Place Details (solo previo consenso):** l'SDK di Google Maps (`@react-google-maps/api`) e il widget ufficiale Google Places UI Kit (`<gmp-place-details-compact>`) vengono caricati sul tuo browser **solo dopo consenso esplicito** nel gate `MapConsentGate`. Una volta accettato, il caricamento delle tile di mappa e delle schede dettaglio avviene direttamente dal tuo browser verso i server Google in base all'area geografica visualizzata (viewport).
- **Proxy API Stateless `/api/shops` e `/api/geocode-search`:**
  - `/api/shops` trasmette ai server Google Places API (New) una **bounding box quantizzata a griglia di `0,005°` (~550 m × 550 m)** centrata sull'area di mappa visibile (ampliata con un margine di copertura circostante e una dimensione minima di riquadro entro il tetto massimo consentito — ridotta in caso di zoom ravvicinato su aree dense — per limitare le chiamate API durante l'esplorazione), senza utilizzare le coordinate GPS grezze esatte del singolo utente. L'endpoint richiede esclusivamente `places.id` e `places.location` (zero campi descrittivi, zero `types`, zero dati personali).
  - `/api/geocode-search` si attiva esclusivamente su invio esplicito (**On-Submit**, nessun completamento automatico lettera per lettera) per tradurre un indirizzo o località digitata in una coppia di coordinate per centrare la mappa, restituendo al massimo 1 risultato (`place_id`, `lat`, `lon`).
  - Entrambi gli endpoint sono 100% **stateless** e restituiscono header `Cache-Control: no-store, max-age=0`.
- **Geolocalizzazione GPS e Bussola (`deviceorientation`):** l'accesso al GPS del dispositivo e all'eventuale orientamento bussola avviene solo dopo tua azione e consenso esplicito (`GeoPermissionPrompt` o toggle in **Profilo → Preferenze** + permesso del sistema operativo). Le coordinate GPS vengono elaborate localmente nel browser per calcolare distanze e centrare la mappa e **non vengono inviate ad alcun database o API proprietaria del Titolare**.

---

## 5. Infrastruttura di Rete, Destinatari, Ruoli GDPR, Basi Giuridiche e Trasferimenti Extra-UE

Per ciascun fornitore esterno si applica **una qualificazione giuridica determinata** e **una singola base giuridica**:

1. **Cloudflare, Inc. — Hosting Edge, CDN, WAF, Network Error Logging (ove attivo sulla zona) e Cloudflare Turnstile (USA / Rete Globale):**
   - **Dati trattati:** indirizzo IP, header HTTP/TLS, eventuali segnalazioni tecniche di raggiungibilità di rete (*Network Error Logging* ove attivo sulla zona DNS Cloudflare) e, **esclusivamente sulla pagina `/map` dopo consenso preventivo in `MapConsentGate`**, telemetria tecnica anti-bot di Cloudflare Turnstile sugli endpoint `/api/shops` e `/api/geocode-search`, oltre a contatori effimeri di rate-limiting in memoria RAM sui nodi edge (`10s` per `/api/geocode-search`, `60s` per `/api/shops`). Nessuno script Turnstile viene mai caricato sulle pagine informative o legali.
   - **Ruolo GDPR e Contratti:** Cloudflare, Inc. agisce in doppio ruolo:
     - come **Responsabile del trattamento (Art. 28 GDPR)** per l'erogazione tecnica di hosting edge/Workers, CDN, WAF, eventuale diagnostica di rete e fornitura del servizio Turnstile, ai sensi del [Cloudflare Customer Data Processing Addendum (DPA)](https://www.cloudflare.com/cloudflare-customer-dpa/) (incorporato automaticamente per riferimento tramite la Sez. 6.1 del *Cloudflare Self-Serve Subscription Agreement*);
     - come **Titolare autonomo del trattamento (Independent Controller)** limitatamente all'analisi dei segnali tecnici (*Signals*) trattati tramite Turnstile per migliorare e perfezionare i propri algoritmi di sicurezza e rilevamento bot, ai sensi del [Cloudflare Turnstile Privacy Addendum](https://www.cloudflare.com/turnstile-privacy-policy/) e della [Cloudflare Privacy Policy](https://www.cloudflare.com/privacypolicy/).
   - **Finalità e base giuridica:** per l'erogazione di hosting, sicurezza informatica, prevenzione abusi/DDoS e continuità tecnica dell'infrastruttura edge si applica l'**Art. 6(1)(f) GDPR** (legittimo interesse del Titolare alla sicurezza e integrità dei sistemi, che non prevale sui diritti dell'interessato trattandosi di dati minimi di trasporto privi di profilazione pubblicitaria); l'attivazione del widget anti-bot Turnstile su `/map` avviene **esclusivamente dopo consenso esplicito** in `MapConsentGate` (**Art. 6(1)(a) GDPR** e Art. 5(3) ePrivacy).
   - **Conservazione:** contatori rate-limit effimeri in RAM (`10s` / `60s`); eventuali log operativi tecnici di edge/WAF gestiti da Cloudflare secondo le finestre applicabili al piano utilizzato e le politiche Cloudflare.
   - **Trasferimento Extra-UE:** Cloudflare, Inc. aderisce all'**EU-US Data Privacy Framework (DPF)** (Decisione di adeguatezza della Commissione Europea del 10 luglio 2023 — [Certificazione EU-US DPF Cloudflare, Inc.](https://www.dataprivacyframework.gov/participant/5666)) e applica le **Clausole Contrattuali Standard (SCC, Modulo 2)** incluse nel [Cloudflare Customer DPA](https://www.cloudflare.com/cloudflare-customer-dpa/).

2. **Google LLC / Google Ireland Limited — Google Maps Platform (Maps JS SDK, Places UI Kit, Places API New, Geocoding API):**
   - **Dati trattati:** indirizzo IP, user-agent/parametri SDK nel browser dell'utente (caricamento diretto di mappa e Places UI Kit) e bounding box quantizzata (`~550 m`) / stringa di ricerca indirizzo inviata tramite proxy stateless.
   - **Ruolo GDPR:** per tutti i servizi Google Maps Platform, **Google LLC / Google Ireland Limited agisce in qualità di Titolare autonomo del trattamento (Independent Controller)** — e non come Responsabile ex Art. 28 GDPR — ai sensi dei [Google Maps Controller-Controller Data Protection Terms](https://cloud.google.com/maps-platform/terms/maps-controller-terms), e può trattare i dati ricevuti per erogare, mantenere e migliorare i propri servizi secondo la [Privacy Policy di Google](https://policies.google.com/privacy).
   - **Finalità e base giuridica:** visualizzazione interattiva della mappa, ricerca geografica On-Submit e consultazione delle schede Google Places **solo previo consenso esplicito** dell'utente espresso tramite `MapConsentGate` ai sensi dell'**Art. 6(1)(a) GDPR** (revocabile in qualsiasi momento).
   - **Trasferimento Extra-UE:** eventuali trasferimenti di dati verso gli USA da parte di Google LLC sono presidiati dall'**EU-US Data Privacy Framework (DPF)** ([Certificazione EU-US DPF Google LLC](https://www.dataprivacyframework.gov/participant/5780)) nonché dalle Clausole Contrattuali Standard (SCC) richiamate nei [Google Maps Controller-Controller Data Protection Terms](https://cloud.google.com/maps-platform/terms/maps-controller-terms).

---

## 6. Natura del Conferimento (Art. 13(2)(e) GDPR)

- I dati tecnici di connessione HTTP verso l'edge Cloudflare sono necessari per l'erogazione tecnica della pagina web e la sicurezza di rete: il rifiuto o il blocco lato browser impedisce il caricamento del Servizio.
- Il consenso al caricamento di Google Maps / Turnstile in mappa e il consenso alla geolocalizzazione GPS sono **pienamente facoltativi**: puoi negarli o revocarli in qualunque momento continuando a usare liberamente Dashboard, Diario locale, Wishlist e gestione backup sul tuo dispositivo.

---

## 7. Diritti dell'Interessato (Artt. 15–22, 7(3) e 11 GDPR)

In ogni momento puoi esercitare i seguenti diritti:

- **Accesso, rettifica, cancellazione, limitazione e portabilità (Artt. 15–20 GDPR):** per tutti i dati salvati sul tuo dispositivo puoi consultarli, modificarli, esportarli in JSON ed eliminarli autonomamente in locale tramite **Profilo → Gestione Dati** o cancellando i dati del sito dal browser. Poiché il Titolare non conserva database applicativi né profili lato server, ai sensi dell'**Art. 11 GDPR** il Titolare non è in grado di identificare né estrarre autonomamente i dati locali presenti sul tuo dispositivo senza una tua collaborazione diretta, fermo restando il riscontro trasparente per eventuali richieste scritte indirizzate al recapito email del Titolare (direttamente visibile nel riquadro Titolare in cima alle pagine legali e in **Profilo → Supporto, Info & Documenti**).
- **Revoca del consenso in ogni momento (Art. 7(3) GDPR):** senza pregiudicare la liceità del trattamento precedente alla revoca, puoi revocare o modificare i consensi Google Maps o GPS con 1 tap tramite il collegamento persistente **"Gestisci consensi"** presente nel footer di tutte le pagine, tramite l'icona scudo presente nella pagina **Mappa**, oppure in **Profilo → Preferenze**, con effetto immediato e pulizia di `sessionStorage`.
- **Reclamo all'Autorità di Controllo (Art. 77 GDPR):** se ritieni che il trattamento violi il GDPR, hai diritto di proporre reclamo al **Garante per la protezione dei dati personali** (`www.garanteprivacy.it`) o all'autorità competente nello Stato membro UE di residenza o lavoro.

> **Diritto di Opposizione (Art. 21(1) e Art. 21(4) GDPR):** per i trattamenti tecnici di rete basati sul legittimo interesse del Titolare (Art. 6(1)(f) GDPR — sicurezza dell'infrastruttura Cloudflare, mitigazione DDoS e rate-limiting IP), hai il diritto di opporti in qualsiasi momento, per motivi connessi alla tua situazione particolare, scrivendo al recapito email del Titolare direttamente leggibile nel riquadro informativo in cima a questa pagina o in **Profilo → Supporto, Info & Documenti**. In caso di opposizione, il Titolare si asterrà dal trattamento salvo dimostrare motivi legittimi cogenti prevalenti (es. difesa da attacchi o integrità dell'infrastruttura).

---

## 8. Tutela dei Minori (Art. 8 GDPR e Art. 2-quinquies D.Lgs. 196/2003)

In Italia l'età minima per prestare autonomamente il consenso digitale all'attivazione di servizi esterni come Google Maps o la geolocalizzazione è fissata a **14 anni** (Art. 2-quinquies D.Lgs. 196/2003, come modificato dal D.Lgs. 101/2018). Se hai meno di 14 anni, il consenso per i servizi esterni richiede l'autorizzazione di chi esercita la responsabilità genitoriale. Il Servizio non raccoglie intenzionalmente dati di minori su alcun server.

---

## 9. Calcoli e Elaborazioni Locali (Art. 22 GDPR)

Tutte le metriche mostrate nell'app (punteggi esperienza, indice Kebab Index, XP, badge personali, distanze geodetiche Haversine e stime indicative dei tempi di percorrenza) sono calcolate esclusivamente lato client sul tuo dispositivo mediante formule deterministiche e non costituiscono profilazione né processi decisionali automatizzati capaci di produrre effetti giuridici ai sensi dell'Art. 22 GDPR.
