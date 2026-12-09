import { acehCulture } from "./aceh";
import { kalimantanCulture } from "./kalimantan";
import type { CultureConfig, CultureId } from "./types";

export type {
  CultureConfig,
  CultureId,
  CultureHero,
  CultureIllustrations,
  CultureFeatureCopy,
  CultureCopy,
  CultureOrnament,
} from "./types";

export const CULTURES: Record<CultureId, CultureConfig> = {
  aceh: acehCulture,
  kalimantan: kalimantanCulture,
};

export const CULTURE_LIST: CultureConfig[] = Object.values(CULTURES);

export function isCultureId(value: string | undefined | null): value is CultureId {
  return Boolean(value && value in CULTURES);
}

export function getCultureConfig(culture: string | undefined | null): CultureConfig {
  if (isCultureId(culture)) {
    return CULTURES[culture];
  }
  return CULTURES.aceh;
}

export function getGreeting(culture: string | undefined | null, index?: number): string {
  const { greetings } = getCultureConfig(culture).copy;
  if (greetings.length === 0) return "Halo!";
  const resolvedIndex =
    typeof index === "number"
      ? Math.abs(index) % greetings.length
      : Math.floor(Math.random() * greetings.length);
  return greetings[resolvedIndex];
}

