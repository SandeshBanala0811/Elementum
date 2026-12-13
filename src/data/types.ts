export type ElementCategory =
  | 'alkali-metal'
  | 'alkaline-earth'
  | 'transition-metal'
  | 'post-transition'
  | 'metalloid'
  | 'reactive-nonmetal'
  | 'noble-gas'
  | 'lanthanide'
  | 'actinide'
  | 'unknown-properties';

export type ElementBlock = 's' | 'p' | 'd' | 'f';

export type MatterPhase = 'Solid' | 'Liquid' | 'Gas' | 'Unknown';

export type CosmicOrigin =
  | 'big-bang'
  | 'cosmic-ray-fission'
  | 'dying-low-mass-stars'
  | 'exploding-massive-stars'
  | 'merging-neutron-stars'
  | 'human-made';

export type AppMode =
  | 'table'
  | 'trends'
  | 'timeline'
  | 'compare'
  | 'quiz'
  | 'ask';

export type TrendProperty =
  | 'electronegativity'
  | 'atomicRadius'
  | 'ionizationEnergy'
  | 'density'
  | 'meltingPoint'
  | 'abundanceCrust';

export type LanguageCode = 'en' | 'hi' | 'te';

export interface WhereYouMeetItem {
  place: string;
  detail: string;
}

export interface ElementData {
  atomicNumber: number;
  symbol: string;
  name: string;
  atomicMass: number | null;
  massNumberFallback?: number;
  category: ElementCategory;
  group: number | null;
  period: number;
  gridCol: number;
  gridRow: number;
  block: ElementBlock;
  electronConfiguration: string;
  shells: number[];
  phaseSTP: MatterPhase;
  meltingPointK: number | null;
  boilingPointK: number | null;
  sublimates?: boolean;
  densityGcm3: number | null;
  electronegativity: number | null;
  ionizationEnergyEv: number | null;
  atomicRadiusPm: number | null;
  abundanceCrustPpm: number | null;
  discoverer: string;
  discoveryYear: number | null;
  discoveryYearLabel: string;
  discoveryStory: string;
  cosmicOrigin: CosmicOrigin;
  emissionLinesNm: number[] | null;
  whereYouMeetIt: WhereYouMeetItem[];
  summary: string;
  hazardNote?: string;
}

export interface ValidationResult {
  valid: boolean;
  totalElements: number;
  errors: string[];
  warnings: string[];
}
