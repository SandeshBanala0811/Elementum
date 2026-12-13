import type { ElementData, MatterPhase, TrendProperty } from '../data/types';

export interface OrbitalOccupancy {
  n: number;
  subshell: 's' | 'p' | 'd' | 'f';
  electrons: number;
}

const NOBLE_CORE_MAP: Record<string, OrbitalOccupancy[]> = {
  He: [{ n: 1, subshell: 's', electrons: 2 }],
  Ne: [
    { n: 1, subshell: 's', electrons: 2 },
    { n: 2, subshell: 's', electrons: 2 },
    { n: 2, subshell: 'p', electrons: 6 },
  ],
  Ar: [
    { n: 1, subshell: 's', electrons: 2 },
    { n: 2, subshell: 's', electrons: 2 },
    { n: 2, subshell: 'p', electrons: 6 },
    { n: 3, subshell: 's', electrons: 2 },
    { n: 3, subshell: 'p', electrons: 6 },
  ],
  Kr: [
    { n: 1, subshell: 's', electrons: 2 },
    { n: 2, subshell: 's', electrons: 2 },
    { n: 2, subshell: 'p', electrons: 6 },
    { n: 3, subshell: 's', electrons: 2 },
    { n: 3, subshell: 'p', electrons: 6 },
    { n: 3, subshell: 'd', electrons: 10 },
    { n: 4, subshell: 's', electrons: 2 },
    { n: 4, subshell: 'p', electrons: 6 },
  ],
  Xe: [
    { n: 1, subshell: 's', electrons: 2 },
    { n: 2, subshell: 's', electrons: 2 },
    { n: 2, subshell: 'p', electrons: 6 },
    { n: 3, subshell: 's', electrons: 2 },
    { n: 3, subshell: 'p', electrons: 6 },
    { n: 3, subshell: 'd', electrons: 10 },
    { n: 4, subshell: 's', electrons: 2 },
    { n: 4, subshell: 'p', electrons: 6 },
    { n: 4, subshell: 'd', electrons: 10 },
    { n: 5, subshell: 's', electrons: 2 },
    { n: 5, subshell: 'p', electrons: 6 },
  ],
  Rn: [
    { n: 1, subshell: 's', electrons: 2 },
    { n: 2, subshell: 's', electrons: 2 },
    { n: 2, subshell: 'p', electrons: 6 },
    { n: 3, subshell: 's', electrons: 2 },
    { n: 3, subshell: 'p', electrons: 6 },
    { n: 3, subshell: 'd', electrons: 10 },
    { n: 4, subshell: 's', electrons: 2 },
    { n: 4, subshell: 'p', electrons: 6 },
    { n: 4, subshell: 'd', electrons: 10 },
    { n: 4, subshell: 'f', electrons: 14 },
    { n: 5, subshell: 's', electrons: 2 },
    { n: 5, subshell: 'p', electrons: 6 },
    { n: 5, subshell: 'd', electrons: 10 },
    { n: 6, subshell: 's', electrons: 2 },
    { n: 6, subshell: 'p', electrons: 6 },
  ],
};

const SUPERSCRIPT_DIGITS: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
};

export function normalizeSuperscripts(input: string): string {
  return input.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (ch) => SUPERSCRIPT_DIGITS[ch] ?? ch);
}

/**
 * Parses an electron configuration string (with noble-gas shorthand and Unicode superscripts)
 * into individual subshell occupancies, e.g. "[Ar] 3d¹⁰ 4s¹" -> full list of Orbitals.
 */
export function parseElectronConfiguration(config: string): OrbitalOccupancy[] {
  const normalized = normalizeSuperscripts(config).trim();
  const tokens = normalized.split(/\s+/);
  const result: OrbitalOccupancy[] = [];

  for (const token of tokens) {
    const coreMatch = token.match(/^\[([A-Za-z]+)\]$/);
    if (coreMatch) {
      const core = NOBLE_CORE_MAP[coreMatch[1]];
      if (core) {
        for (const item of core) {
          result.push({ ...item });
        }
      }
      continue;
    }
    const subMatch = token.match(/^(\d)([spdf])(\d+)$/);
    if (subMatch) {
      result.push({
        n: Number(subMatch[1]),
        subshell: subMatch[2] as 's' | 'p' | 'd' | 'f',
        electrons: Number(subMatch[3]),
      });
    }
  }

  return result;
}

/**
 * Determines the physical phase of an element at a given temperature (in Kelvin) at 1 atm.
 * Handles sublimating elements (e.g., Carbon, Arsenic) and elements missing thermal constants.
 */
export type PhaseNoteKey =
  | 'sublimatesBelowNote'
  | 'sublimatesAboveNote'
  | 'phaseThresholdsUnknown'
  | 'meltingPointUnknown'
  | 'boilingPointUnknown';

export function getPhaseAtTemperature(
  el: Pick<ElementData, 'meltingPointK' | 'boilingPointK' | 'phaseSTP' | 'sublimates'>,
  temperatureK: number
): { phase: MatterPhase; note: string | null; noteKey: PhaseNoteKey | null } {
  const mp = el.meltingPointK;
  const bp = el.boilingPointK;

  if (el.sublimates) {
    const subPoint = bp ?? mp;
    if (subPoint === null) {
      return {
        phase: 'Unknown',
        note: 'Sublimation point not measured',
        noteKey: 'phaseThresholdsUnknown',
      };
    }
    if (temperatureK < subPoint) {
      return {
        phase: 'Solid',
        note: 'Sublimes directly to gas at 1 atm',
        noteKey: 'sublimatesBelowNote',
      };
    }
    return {
      phase: 'Gas',
      note: `Sublimated above ${subPoint} K at 1 atm`,
      noteKey: 'sublimatesAboveNote',
    };
  }

  if (mp === null && bp === null) {
    return {
      phase: 'Unknown',
      note: 'Phase thresholds not measured',
      noteKey: 'phaseThresholdsUnknown',
    };
  }

  if (mp !== null && temperatureK < mp) {
    return { phase: 'Solid', note: null, noteKey: null };
  }

  if (bp !== null && temperatureK >= bp) {
    return { phase: 'Gas', note: null, noteKey: null };
  }

  if (mp !== null && bp !== null && temperatureK >= mp && temperatureK < bp) {
    return { phase: 'Liquid', note: null, noteKey: null };
  }

  // Partial thermal data fallback (e.g., melting point known, boiling point unknown)
  if (mp !== null && bp === null && temperatureK >= mp) {
    return {
      phase: 'Liquid',
      note: 'Boiling point not measured',
      noteKey: 'boilingPointUnknown',
    };
  }
  if (mp === null && bp !== null && temperatureK < bp) {
    return {
      phase: el.phaseSTP === 'Gas' ? 'Liquid' : el.phaseSTP,
      note: 'Melting point not measured',
      noteKey: 'meltingPointUnknown',
    };
  }

  return { phase: el.phaseSTP, note: null, noteKey: null };
}

/**
 * Extracts a numeric value for a given TrendProperty from an element.
 */
export function getTrendValue(el: ElementData, prop: TrendProperty): number | null {
  switch (prop) {
    case 'electronegativity':
      return el.electronegativity;
    case 'atomicRadius':
      return el.atomicRadiusPm;
    case 'ionizationEnergy':
      return el.ionizationEnergyEv;
    case 'density':
      return el.densityGcm3;
    case 'meltingPoint':
      return el.meltingPointK;
    case 'abundanceCrust':
      return el.abundanceCrustPpm;
  }
}

/**
 * Computes normalized 0..1 ratio for a trend property (optionally logarithmic for skewed metrics like density/abundance).
 */
export function normalizeTrendValue(
  value: number | null,
  min: number,
  max: number,
  useLog: boolean
): number | null {
  if (value === null || !Number.isFinite(value)) return null;
  if (max <= min) return 0.5;
  if (useLog) {
    const safeMin = Math.max(min, 1e-6);
    const safeVal = Math.max(value, safeMin);
    const lMin = Math.log10(safeMin);
    const lMax = Math.log10(Math.max(max, safeMin * 10));
    const lVal = Math.log10(safeVal);
    return Math.min(1, Math.max(0, (lVal - lMin) / (lMax - lMin)));
  }
  return Math.min(1, Math.max(0, (value - min) / (max - min)));
}

/**
 * Maps a normalized 0..1 scalar to a restrained, legible observatory heatmap color.
 */
export function interpolateHeatmapColor(t: number, colorblindSafe: boolean): string {
  const clamped = Math.min(1, Math.max(0, t));
  // Standard: deep indigo -> slate teal -> warm gold
  // Colorblind-safe: deep navy -> sky blue -> bright amber (Cividis-inspired)
  const stops = colorblindSafe
    ? [
        [24, 42, 86],
        [62, 112, 158],
        [152, 134, 76],
        [196, 146, 38],
      ]
    : [
        [30, 48, 84],
        [48, 116, 134],
        [154, 120, 60],
        [194, 136, 46],
      ];

  const scaled = clamped * (stops.length - 1);
  const idx = Math.min(stops.length - 2, Math.floor(scaled));
  const frac = scaled - idx;
  const c0 = stops[idx];
  const c1 = stops[idx + 1];
  const r = Math.round(c0[0] + (c1[0] - c0[0]) * frac);
  const g = Math.round(c0[1] + (c1[1] - c0[1]) * frac);
  const b = Math.round(c0[2] + (c1[2] - c0[2]) * frac);
  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Converts an optical wavelength in nanometers (380..750nm) to an accurate perceptual RGB hex color.
 */
export function wavelengthNmToColor(nm: number): string {
  let r = 0;
  let g = 0;
  let b = 0;
  if (nm >= 380 && nm < 440) {
    r = -(nm - 440) / (440 - 380);
    g = 0;
    b = 1;
  } else if (nm >= 440 && nm < 490) {
    r = 0;
    g = (nm - 440) / (490 - 440);
    b = 1;
  } else if (nm >= 490 && nm < 510) {
    r = 0;
    g = 1;
    b = -(nm - 510) / (510 - 490);
  } else if (nm >= 510 && nm < 580) {
    r = (nm - 510) / (580 - 510);
    g = 1;
    b = 0;
  } else if (nm >= 580 && nm < 645) {
    r = 1;
    g = -(nm - 645) / (645 - 580);
    b = 0;
  } else if (nm >= 645 && nm <= 750) {
    r = 1;
    g = 0;
    b = 0;
  }

  let factor = 1;
  if (nm >= 380 && nm < 420) {
    factor = 0.35 + (0.65 * (nm - 380)) / (420 - 380);
  } else if (nm >= 700 && nm <= 750) {
    factor = 0.35 + (0.65 * (750 - nm)) / (750 - 700);
  }

  const gamma = 0.8;
  const to255 = (c: number) =>
    c === 0 ? 0 : Math.round(255 * Math.pow(c * factor, gamma));

  const rr = to255(r).toString(16).padStart(2, '0');
  const gg = to255(g).toString(16).padStart(2, '0');
  const bb = to255(b).toString(16).padStart(2, '0');
  return `#${rr}${gg}${bb}`;
}

export function formatValueOrNotMeasured(
  value: number | null,
  unit: string,
  decimals = 2,
  notMeasuredLabel = 'Not measured'
): string {
  if (value === null || !Number.isFinite(value)) return notMeasuredLabel;
  const formatted =
    Math.abs(value) >= 1000
      ? value.toLocaleString('en-US', { maximumFractionDigits: decimals })
      : Number(value.toFixed(decimals)).toString();
  return unit ? `${formatted} ${unit}` : formatted;
}
