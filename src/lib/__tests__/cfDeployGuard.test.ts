import { describe, expect, it } from "vitest";
import {
  isValidProductionControllerLocation,
  validateProductionEnv,
} from "../../../scripts/cf-deploy-guard.mjs";

const VALID_PROD_ENV = {
  NEXT_PUBLIC_SITE_URL: "https://kebapps.app",
  NEXT_PUBLIC_DISABLE_PAID_APIS: "0",
  DISABLE_PAID_APIS: "0",
  NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: "AIzaSyLiveProductionKeyExample",
  NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID: "a1b2c3d4e5f6g7h8",
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: "0x4AAAAAAALiveMapSiteKey",
  GOOGLE_PLACES_BACKEND_KEY: "",
  TURNSTILE_SECRET_KEY: "",
  NEXT_PUBLIC_DATA_CONTROLLER_NAME: "Mario Rossi",
  NEXT_PUBLIC_DATA_CONTROLLER_LOCATION: "Milano (MI), Italia",
  NEXT_PUBLIC_SUPPORT_EMAIL: "support@kebapps.app",
};

describe("cf-deploy-guard validateProductionEnv", () => {
  it("accepts a complete valid production config with city + province (including wrapped quotes)", () => {
    expect(validateProductionEnv(VALID_PROD_ENV)).toEqual([]);
    expect(
      validateProductionEnv({
        ...VALID_PROD_ENV,
        NEXT_PUBLIC_DATA_CONTROLLER_NAME: '"Mario Rossi"',
        NEXT_PUBLIC_DATA_CONTROLLER_LOCATION: '"Milano (MI), Italia"',
        NEXT_PUBLIC_SUPPORT_EMAIL: '"support@kebapps.app"',
      })
    ).toEqual([]);
    expect(isValidProductionControllerLocation("L'Aquila (AQ), Italia")).toBe(true);
    expect(isValidProductionControllerLocation("Reggio nell'Emilia (RE), Italia")).toBe(true);
  });

  it("rejects missing, generic ('Italia'), placeholder, or province-less controller location", () => {
    for (const invalidLoc of [
      "",
      '""',
      "Italia",
      '"Italia"',
      "italy",
      "Milano",
      "Milano, Italia",
      "Città (PR), Italia",
      "Tua Città (PR), Italia",
      "Milano (mi), Italia",
    ]) {
      expect(isValidProductionControllerLocation(invalidLoc)).toBe(false);
      const issues = validateProductionEnv({
        ...VALID_PROD_ENV,
        NEXT_PUBLIC_DATA_CONTROLLER_LOCATION: invalidLoc,
      });
      expect(issues.some((m) => m.includes("NEXT_PUBLIC_DATA_CONTROLLER_LOCATION"))).toBe(true);
    }
  });

  it("rejects DEMO_MAP_ID, dummy Turnstile keys, backend secrets in next-env, and personal email domains", () => {
    const issues = validateProductionEnv({
      ...VALID_PROD_ENV,
      NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID: "DEMO_MAP_ID",
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
      GOOGLE_PLACES_BACKEND_KEY: "AIzaSySecret",
      NEXT_PUBLIC_SUPPORT_EMAIL: "mario.rossi@gmail.com",
    });

    expect(issues.some((m) => m.includes("DEMO_MAP_ID"))).toBe(true);
    expect(issues.some((m) => m.includes("NEXT_PUBLIC_TURNSTILE_SITE_KEY"))).toBe(true);
    expect(issues.some((m) => m.includes("GOOGLE_PLACES_BACKEND_KEY"))).toBe(true);
    expect(issues.some((m) => m.includes("NEXT_PUBLIC_SUPPORT_EMAIL"))).toBe(true);
  });

  it("ignores deprecated TURNSTILE_SUPPORT_* / SUPPORT_EMAIL keys when checking .env.local parity", () => {
    const issues = validateProductionEnv(VALID_PROD_ENV, {
      localKeys: new Set([
        "NEXT_PUBLIC_SITE_URL",
        "NEXT_PUBLIC_TURNSTILE_SUPPORT_SITE_KEY",
        "TURNSTILE_SUPPORT_SECRET_KEY",
        "SUPPORT_EMAIL",
      ]),
      prodKeys: new Set(["NEXT_PUBLIC_SITE_URL"]),
    });
    expect(issues).toEqual([]);
  });
});
