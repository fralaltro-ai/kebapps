/**
 * Pre-deploy guard for the main Cloudflare Worker (`npm run deploy:cf`).
 *
 * Ensures:
 *  - .open-next/worker.js exists
 *  - No localhost dev URL or test overrides leaked into the bundle
 *  - Google Maps & Turnstile public keys are bundled for production
 *  - Controller name and city/province location (Art. 13 GDPR) are configured
 *  - Zero backend secrets leaked into client/env bundles
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const LOCAL_URL = "localhost:8787";

const DUMMY_TURNSTILE_SITE_KEYS = new Set([
  "1x00000000000000000000AA",
  "2x00000000000000000000AB",
  "1x00000000000000000000BB",
  "2x00000000000000000000BB",
  "3x00000000000000000000FF",
]);

const DUMMY_TURNSTILE_SECRET_KEYS = new Set([
  "1x0000000000000000000000000000000AA",
  "2x0000000000000000000000000000000AA",
  "3x0000000000000000000000000000000AA",
]);

const FORBIDDEN_CONTROLLER_NAMES = new Set([
  "",
  "kebapps",
  "team kebapps",
  "nome cognome",
  "nome cognome reali del titolare",
]);

const FORBIDDEN_CONTROLLER_LOCATIONS = new Set([
  "",
  "italia",
  "italy",
  "città (pr), italia",
  "citta (pr), italia",
  "tua città (pr), italia",
  "tua citta (pr), italia",
  "luogo di residenza",
]);

const CONTROLLER_LOCATION_REGEX =
  /^[A-Za-zÀ-ÖØ-öø-ÿ'’.\-\s]{2,}\([A-Z]{2}\)\s*,\s*[A-Za-zÀ-ÖØ-öø-ÿ'’.\-\s]{2,}$/;

const DEPRECATED_ENV_KEYS = new Set([
  "NEXT_PUBLIC_TURNSTILE_SUPPORT_SITE_KEY",
  "TURNSTILE_SUPPORT_SECRET_KEY",
  "LOCAL_TURNSTILE_SUPPORT_SITE_KEY",
  "LOCAL_TURNSTILE_SUPPORT_SECRET_KEY",
  "SUPPORT_EMAIL",
]);

const PERSONAL_EMAIL_DOMAIN_REGEX = /@(?:gmail\.com|icloud\.com|hotmail\.|yahoo\.|outlook\.)/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEnvValue(raw) {
  let value = (raw || "").trim();
  if (
    value.length >= 2 &&
    ((value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'")))
  ) {
    value = value.slice(1, -1).trim();
  }
  return value;
}

export function isValidProductionControllerLocation(rawLocation) {
  const location = normalizeEnvValue(rawLocation);
  if (!location || FORBIDDEN_CONTROLLER_LOCATIONS.has(location.toLowerCase())) {
    return false;
  }
  return CONTROLLER_LOCATION_REGEX.test(location);
}

/**
 * Validates production build env vars against GDPR, Google Maps EEA, and secret-hygiene rules.
 *
 * @param {Record<string, string | undefined>} [production]
 * @param {{ localKeys?: Set<string> | null; prodKeys?: Set<string> }} [options]
 * @returns {string[]}
 */
export function validateProductionEnv(production = {}, { localKeys = null, prodKeys = new Set() } = {}) {
  const problems = [];

  if (/localhost|127\.0\.0\.1/.test(production.NEXT_PUBLIC_SITE_URL || "")) {
    problems.push("next-env.mjs incorpora un URL locale (localhost / 127.0.0.1) in NEXT_PUBLIC_SITE_URL");
  }
  if (production.NEXT_PUBLIC_DISABLE_PAID_APIS === "1" || production.DISABLE_PAID_APIS === "1") {
    problems.push("kill-switch API a pagamento (NEXT_PUBLIC_DISABLE_PAID_APIS / DISABLE_PAID_APIS=1) attivo nella build di produzione");
  }
  if (!production.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY) {
    problems.push("NEXT_PUBLIC_GOOGLE_MAPS_API_KEY mancante nella build di produzione");
  }
  const mapId = normalizeEnvValue(production.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID);
  if (!mapId || mapId === "DEMO_MAP_ID") {
    problems.push(
      "NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID mancante o impostato su DEMO_MAP_ID in produzione (vietato dai Google Maps Platform Demo Terms: configura un Map ID reale)"
    );
  }
  if (!production.NEXT_PUBLIC_TURNSTILE_SITE_KEY) {
    problems.push("NEXT_PUBLIC_TURNSTILE_SITE_KEY mancante nella build di produzione");
  } else if (DUMMY_TURNSTILE_SITE_KEYS.has(production.NEXT_PUBLIC_TURNSTILE_SITE_KEY)) {
    problems.push("NEXT_PUBLIC_TURNSTILE_SITE_KEY usa una chiave dummy di test Cloudflare in produzione");
  }
  if (DUMMY_TURNSTILE_SECRET_KEYS.has(production.TURNSTILE_SECRET_KEY)) {
    problems.push("TURNSTILE_SECRET_KEY usa una chiave dummy di test Cloudflare in produzione");
  }
  if (production.GOOGLE_PLACES_BACKEND_KEY || production.TURNSTILE_SECRET_KEY) {
    problems.push(
      "GOOGLE_PLACES_BACKEND_KEY / TURNSTILE_SECRET_KEY incorporati in chiaro in .open-next/cloudflare/next-env.mjs: lasciali vuoti (\"\") in .env.production.local e caricali solo via `npx wrangler secret put`"
    );
  }

  const supportEmail = normalizeEnvValue(production.NEXT_PUBLIC_SUPPORT_EMAIL);
  if (supportEmail) {
    if (!EMAIL_REGEX.test(supportEmail)) {
      problems.push("NEXT_PUBLIC_SUPPORT_EMAIL valorizzato con formato email non valido in produzione");
    } else if (PERSONAL_EMAIL_DOMAIN_REGEX.test(supportEmail)) {
      problems.push(
        "NEXT_PUBLIC_SUPPORT_EMAIL usa un dominio email personale (gmail/icloud/hotmail/yahoo/outlook): usa un recapito dedicato al servizio (es. support@kebapps.app)"
      );
    }
  }

  const controllerName = normalizeEnvValue(production.NEXT_PUBLIC_DATA_CONTROLLER_NAME);
  if (!controllerName || FORBIDDEN_CONTROLLER_NAMES.has(controllerName.toLowerCase())) {
    problems.push(
      "NEXT_PUBLIC_DATA_CONTROLLER_NAME mancante o generico in produzione (obbligatorio Nome e Cognome reali ex Art. 13(1)(a) GDPR)"
    );
  }

  if (!isValidProductionControllerLocation(production.NEXT_PUBLIC_DATA_CONTROLLER_LOCATION)) {
    problems.push(
      "NEXT_PUBLIC_DATA_CONTROLLER_LOCATION mancante o troppo generico in produzione (obbligatorio formato esplicito con città e provincia, es. \"Milano (MI), Italia\")"
    );
  }

  if (localKeys) {
    const leaking = [...localKeys].filter(
      (k) => !DEPRECATED_ENV_KEYS.has(k) && !prodKeys.has(k)
    );
    if (leaking.length) {
      problems.push(
        "variabili di .env.local non ridefinite in .env.production.local: " +
          leaking.join(", ") +
          " (ridefiniscile anche vuote per evitare fallback locali)"
      );
    }
  }

  return problems;
}

const readEnvKeys = (file) => {
  const p = path.join(ROOT, file);
  if (!fs.existsSync(p)) return null;
  return new Set(
    fs
      .readFileSync(p, "utf-8")
      .split("\n")
      .map((line) => line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/)?.[1])
      .filter(Boolean)
  );
};

async function runCli() {
  const problems = [];
  const bundle = path.join(ROOT, ".open-next");
  if (!fs.existsSync(path.join(bundle, "worker.js"))) {
    console.error("\n❌ .open-next/worker.js non trovato: esegui prima la build di produzione.\n");
    process.exit(1);
  }

  if (fs.existsSync(path.join(ROOT, ".env"))) {
    problems.push("file .env presente nella root: rimuovilo e usa solo .env.local / .env.production.local per evitare leakage");
  }

  const out = spawnSync("grep", ["-rlF", LOCAL_URL, ".open-next"], { cwd: ROOT, encoding: "utf-8" });
  if (out.stdout.split("\n").filter(Boolean).length > 0) {
    problems.push(`il bundle contiene ${LOCAL_URL}: è una build locale di test`);
  }

  const nextEnvPath = path.join(bundle, "cloudflare", "next-env.mjs");
  let production = {};
  if (fs.existsSync(nextEnvPath)) {
    const mod = await import(pathToFileURL(nextEnvPath).href);
    production = mod.production || {};
  }

  const localKeys = readEnvKeys(".env.local");
  const prodKeys = readEnvKeys(".env.production.local") ?? new Set();
  problems.push(...validateProductionEnv(production, { localKeys, prodKeys }));

  if (problems.length) {
    console.error(
      "\n❌ Deploy rifiutato: questo bundle non è una build di produzione valida.\n" +
        problems.map((p) => `   - ${p}`).join("\n") +
        "\n"
    );
    process.exit(1);
  }
  console.log("✅ Bundle di produzione verificato (solo Google Maps + Turnstile mappa, identità e sede Titolare GDPR complete, zero segreti legacy).");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await runCli();
}
