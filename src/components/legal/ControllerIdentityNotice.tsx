import { ShieldAlert, UserCheck } from "lucide-react";
import { SupportContactCard } from "@/components/support/SupportContactCard";

const PLACEHOLDER_CONTROLLER_NAMES = new Set([
  "",
  "kebapps",
  "team kebapps",
  "nome cognome",
  "nome cognome reali del titolare",
]);

const PLACEHOLDER_CONTROLLER_LOCATIONS = new Set([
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

export function normalizeEnvValue(raw: string | undefined): string {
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

export function isValidControllerLocation(rawLocation: string | undefined): boolean {
  const location = normalizeEnvValue(rawLocation);
  if (!location || PLACEHOLDER_CONTROLLER_LOCATIONS.has(location.toLowerCase())) {
    return false;
  }
  return CONTROLLER_LOCATION_REGEX.test(location);
}

export function getControllerIdentityConfig() {
  const rawName = normalizeEnvValue(process.env.NEXT_PUBLIC_DATA_CONTROLLER_NAME);
  const rawLocation = normalizeEnvValue(process.env.NEXT_PUBLIC_DATA_CONTROLLER_LOCATION);
  const isNameConfigured =
    Boolean(rawName) && !PLACEHOLDER_CONTROLLER_NAMES.has(rawName.toLowerCase());
  const isLocationConfigured = isValidControllerLocation(rawLocation);

  return {
    controllerName: rawName,
    location: rawLocation,
    isNameConfigured,
    isLocationConfigured,
    isConfigured: isNameConfigured && isLocationConfigured,
  };
}

export function ControllerIdentityNotice() {
  const { controllerName, location, isConfigured } = getControllerIdentityConfig();

  return (
    <div
      data-testid="controller-identity-notice"
      className="mb-4 sm:mb-6 rounded-2xl border border-border bg-muted/40 p-3.5 sm:p-4 text-xs leading-relaxed text-foreground font-quicksand"
    >
      <div className="flex items-start gap-2.5">
        {isConfigured ? (
          <UserCheck className="size-4 text-primary shrink-0 mt-0.5" />
        ) : (
          <ShieldAlert className="size-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        )}
        <div className="space-y-1.5 flex-1 min-w-0">
          <p className="font-black uppercase tracking-wider text-[11px] text-foreground">
            Titolare del Trattamento — Istanza Ufficiale (Art. 13 GDPR)
          </p>
          {isConfigured ? (
            <p className="text-muted-foreground font-medium">
              <strong className="text-foreground">{controllerName}</strong> ({location})
            </p>
          ) : (
            <p className="text-muted-foreground font-medium">
              Istanza locale/open-source senza titolare pubblico configurato in modo completo. Prima del deploy online su dominio pubblico è obbligatorio impostare{" "}
              <code>NEXT_PUBLIC_DATA_CONTROLLER_NAME</code> con nome e cognome reali del titolare e{" "}
              <code>NEXT_PUBLIC_DATA_CONTROLLER_LOCATION</code> con città e provincia di residenza (es. &quot;Milano (MI), Italia&quot;).
            </p>
          )}
          <SupportContactCard
            variant="inline"
            subject="[KebApps] Richiesta Privacy / GDPR"
          />
        </div>
      </div>
    </div>
  );
}
