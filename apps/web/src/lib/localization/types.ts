export type CultureId = "aceh" | "kalimantan";

export interface CultureHero {
  src: string;
  alt: string;
  label: string;
}

export interface CultureIllustrations {
  offline: string;
  passport: string;
  jurnal: string;
  screening: string;
  companion: string;
  moodFood: string;
}

export interface CultureFeatureCopy {
  title: string;
  subtitle: string;
  actionLabel?: string;
}

export interface CultureCopy {
  philosophy: string;
  communityTitle: string;
  greetings: string[];
  features: {
    offlineSurvival: CultureFeatureCopy;
    safetyPassport: CultureFeatureCopy;
    journal: CultureFeatureCopy;
    screening: CultureFeatureCopy;
    companion: CultureFeatureCopy;
    moodFood: CultureFeatureCopy;
    roleplay: CultureFeatureCopy;
  };
}

export interface CultureOrnament {
  tile: string;
  tileSize?: string;
  tilePos?: string;
  tileHole?: string;
  tileBoost?: number;
  pill?: string;
  pillSize?: string;
  pillRepeat?: string;
}

export interface CultureConfig {
  id: CultureId;
  label: string;
  themeColor: string;
  hero: CultureHero;
  ornaments: CultureOrnament;
  illustrations: CultureIllustrations;
  copy: CultureCopy;
}

