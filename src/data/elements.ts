import { ELEMENTS_PART_1 } from './elementsPart1';
import { ELEMENTS_PART_2 } from './elementsPart2';
import type { ElementData, TrendProperty } from './types';

export const ELEMENTS: ElementData[] = [...ELEMENTS_PART_1, ...ELEMENTS_PART_2];

export const ELEMENT_BY_NUMBER: Record<number, ElementData> = Object.fromEntries(
  ELEMENTS.map((el) => [el.atomicNumber, el])
);

export const ELEMENT_BY_SYMBOL: Record<string, ElementData> = Object.fromEntries(
  ELEMENTS.map((el) => [el.symbol.toLowerCase(), el])
);

export interface TrendMetricConfig {
  id: TrendProperty;
  label: string;
  unit: string;
  useLog: boolean;
  min: number;
  max: number;
}

export const TREND_METRICS: TrendMetricConfig[] = [
  {
    id: 'electronegativity',
    label: 'Electronegativity',
    unit: 'Pauling',
    useLog: false,
    min: 0.7,
    max: 3.98,
  },
  {
    id: 'atomicRadius',
    label: 'Atomic Radius',
    unit: 'pm',
    useLog: false,
    min: 31,
    max: 298,
  },
  {
    id: 'ionizationEnergy',
    label: 'Ionization Energy',
    unit: 'eV',
    useLog: false,
    min: 3.89,
    max: 24.59,
  },
  {
    id: 'density',
    label: 'Density',
    unit: 'g/cm³',
    useLog: true,
    min: 0.00009,
    max: 22.59,
  },
  {
    id: 'meltingPoint',
    label: 'Melting Point',
    unit: 'K',
    useLog: false,
    min: 13.99,
    max: 3823,
  },
  {
    id: 'abundanceCrust',
    label: 'Crustal Abundance',
    unit: 'ppm',
    useLog: true,
    min: 0.00003,
    max: 461000,
  },
];

export const TABLE_STAT_BOUNDS = {
  atomicMassMax: 294,
  densityMax: 22.59,
  meltingPointMax: 3823,
  boilingPointMax: 6203,
  electronegativityMax: 3.98,
  ionizationEnergyMax: 24.587,
  atomicRadiusMax: 298,
};
