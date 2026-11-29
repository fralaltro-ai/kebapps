# Cloudflare Turnstile — Guida alla Configurazione

Questa guida spiega come configurare **Cloudflare Turnstile** per proteggere i **2 endpoint proxy stateless della mappa** in `kebapps-local` (`GET /api/shops` e `GET /api/geocode-search`) contro abusi automatizzati e consumo anomalo delle quote Google Maps.

> Nessun widget Turnstile viene mai caricato sulle pagine legali (`/privacy-policy`, `/cookie-policy`, `/terms`), in Profilo né su altre rotte: il recapito email del Titolare e del supporto è reso leggibile direttamente senza JS di terze parti tramite `<SupportContactCard />`.

---

## 1. Widget Unico `Invisible` (Dashboard Cloudflare)

`kebapps-local` utilizza un singolo widget **Turnstile Invisible** montato esclusivamente sulla rotta `/map` dietro il consenso preventivo `<MapConsentGate />`:

- **Widget Name:** `KebApps Map Proxy`
- **Hostnames:** dominio di produzione (es. `kebapps.app`, `www.kebapps.app`) e opzionalmente `localhost`.
- **Widget Mode:** **Invisible**.

---

## 2. Variabili d'Ambiente

In `.env.local` (sviluppo) e come configurazione/Secret del Worker su Cloudflare (produzione):

```env
# Widget Invisible (Mappa: /api/shops & /api/geocode-search)
NEXT_PUBLIC_TURNSTILE_SITE_KEY="site-key-invisible"
TURNSTILE_SECRET_KEY="secret-key-invisible"
```

> In ambiente locale `npm run dev` / test con `NODE_ENV !== "production"`, se `TURNSTILE_SECRET_KEY` non è impostata `validateTurnstileToken` registra un warning e consente il bypass; con la chiave di test ufficiale Cloudflare (`1x00000000000000000000AA` sempre PASS insieme alla secret `1x0000000000000000000000000000000AA`) è ammesso il bypass locale `dev-turnstile-bypass`. In produzione (`NODE_ENV === "production"`), sia l'assenza della secret sia l'uso delle chiavi di test dummy (`1x...`, `2x...`, `3x...`) vengono bloccati (`fail-closed`).

---

## 3. Integrazione nel Codice

### Client-Side (`src/hooks/useTurnstile.ts` & `src/components/KebabMap.tsx`)
- L'hook `useTurnstile` carica on-demand lo script `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit` **solo quando `InteractiveGoogleKebabMap` viene montato su `/map` dopo consenso esplicito in `MapConsentGate`**, evitando di caricare script terzi sulle altre rotte.
- Su `/map` (`KebabMap.tsx`) usa `execution: "execute"`, timeout (`15000 ms`), retry trasparente e pulizia all'unmount.
- Ogni chiamata ai proxy associa un `action` dedicato al token generato:
  - `shops_search` → `GET /api/shops` (`TURNSTILE_SECRET_KEY`)
  - `geocode_search` → `GET /api/geocode-search` (`TURNSTILE_SECRET_KEY`)

### Server-Side (`src/lib/turnstile.ts`)
`validateTurnstileToken(token, ip, expectedAction, options)`:
1. Invia `secret`, `response` e `remoteip` a `https://challenges.cloudflare.com/turnstile/v0/siteverify` con `AbortSignal.timeout(8000)`.
2. Verifica `res.ok` e `data.success === true`.
3. Impone la corrispondenza esatta `data.action === expectedAction` (fail-closed se assente).
4. In `NODE_ENV === "production"`, verifica che `data.hostname` rientri nell'allowlist (`kebapps.app`, `www.kebapps.app`, `staging.kebapps.app` e l'hostname di `NEXT_PUBLIC_SITE_URL`).

---

## 4. Risoluzione Problemi Comuni

- **Errore `110200` in locale:** l'hostname `localhost` non è autorizzato nel widget Turnstile della Dashboard Cloudflare, oppure stai usando chiavi di produzione su `localhost:8787`. Usa le chiavi di test Cloudflare in `.env.local` (`1x00000000000000000000AA` / `1x0000000000000000000000000000000AA`) o aggiungi `LOCAL_TURNSTILE_SITE_KEY` / `LOCAL_TURNSTILE_SECRET_KEY` per `scripts/cf-local.mjs`.
- **403 `Verifica anti-bot fallita` su `/api/shops` o `/api/geocode-search`:** verifica che l'header `x-turnstile-token` sia valorizzato e che `TURNSTILE_SECRET_KEY` corrisponda alla `Site Key` usata dal browser.
