import { parseElectronConfiguration } from '../utils/physics';
import type { ElementData, ValidationResult } from './types';

const VALID_CATEGORIES = new Set([
  'alkali-metal',
  'alkaline-earth',
  'transition-metal',
  'post-transition',
  'metalloid',
  'reactive-nonmetal',
  'noble-gas',
  'lanthanide',
  'actinide',
  'unknown-properties',
]);

const VALID_BLOCKS = new Set(['s', 'p', 'd', 'f']);
const VALID_PHASES = new Set(['Solid', 'Liquid', 'Gas', 'Unknown']);

export function validateElements(elements: ElementData[]): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const seenNumbers = new Set<number>();
  const seenSymbols = new Set<string>();

  if (elements.length !== 118) {
    errors.push(`Expected 118 elements, found ${elements.length}.`);
  }

  for (const el of elements) {
    if (!el.name || !el.symbol) {
      errors.push(`Element #${el.atomicNumber} missing name or symbol.`);
    }
    if (seenNumbers.has(el.atomicNumber)) {
      errors.push(`Duplicate atomic number: ${el.atomicNumber} (${el.symbol}).`);
    }
    seenNumbers.add(el.atomicNumber);

    if (seenSymbols.has(el.symbol)) {
      errors.push(`Duplicate symbol: ${el.symbol}.`);
    }
    seenSymbols.add(el.symbol);

    if (!VALID_CATEGORIES.has(el.category)) {
      errors.push(`Invalid category "${el.category}" on ${el.symbol}.`);
    }
    if (!VALID_BLOCKS.has(el.block)) {
      errors.push(`Invalid block "${el.block}" on ${el.symbol}.`);
    }
    if (!VALID_PHASES.has(el.phaseSTP)) {
      errors.push(`Invalid phaseSTP "${el.phaseSTP}" on ${el.symbol}.`);
    }
    if (!Array.isArray(el.shells) || el.shells.length === 0) {
      errors.push(`Missing shells array on ${el.symbol}.`);
    } else {
      const shellSum = el.shells.reduce((acc, n) => acc + n, 0);
      if (shellSum !== el.atomicNumber) {
        errors.push(
          `Shell sum mismatch on ${el.symbol} (Z=${el.atomicNumber}): shells [${el.shells.join(', ')}] sum to ${shellSum}.`
        );
      }
    }

    if (!el.electronConfiguration) {
      errors.push(`Missing electronConfiguration on ${el.symbol}.`);
    } else {
      const parsed = parseElectronConfiguration(el.electronConfiguration);
      const subSum = parsed.reduce((acc, o) => acc + o.electrons, 0);
      if (subSum !== el.atomicNumber) {
        errors.push(
          `Electron configuration sum mismatch on ${el.symbol} (Z=${el.atomicNumber}): "${el.electronConfiguration}" sums to ${subSum}.`
        );
      }
    }

    if (!el.discoverer || !el.discoveryYearLabel) {
      errors.push(`Missing discovery metadata on ${el.symbol}.`);
    }
    if (!el.whereYouMeetIt || el.whereYouMeetIt.length < 3) {
      warnings.push(`${el.symbol} has fewer than 3 "Where you meet it" entries.`);
    }
  }

  for (let z = 1; z <= 118; z++) {
    if (!seenNumbers.has(z)) {
      errors.push(`Missing atomic number ${z}.`);
    }
  }

  return {
    valid: errors.length === 0,
    totalElements: elements.length,
    errors,
    warnings,
  };
}
