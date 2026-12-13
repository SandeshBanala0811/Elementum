import type { CosmicOrigin, ElementCategory } from './types';

export interface CategoryStyle {
  id: ElementCategory;
  label: string;
  accent: string;
  glow: string;
  tintBg: string;
  border: string;
  cbAccent: string;
  cbGlow: string;
  cbTintBg: string;
  cbBorder: string;
}

export const CATEGORIES: Record<ElementCategory, CategoryStyle> = {
  'alkali-metal': {
    id: 'alkali-metal',
    label: 'Alkali Metals',
    accent: '#D98A5F',
    glow: 'rgba(217, 138, 95, 0.22)',
    tintBg: 'rgba(217, 138, 95, 0.08)',
    border: 'rgba(217, 138, 95, 0.34)',
    cbAccent: '#E69F00',
    cbGlow: 'rgba(230, 159, 0, 0.24)',
    cbTintBg: 'rgba(230, 159, 0, 0.09)',
    cbBorder: 'rgba(230, 159, 0, 0.40)',
  },
  'alkaline-earth': {
    id: 'alkaline-earth',
    label: 'Alkaline Earth Metals',
    accent: '#D9B664',
    glow: 'rgba(217, 182, 100, 0.22)',
    tintBg: 'rgba(217, 182, 100, 0.08)',
    border: 'rgba(217, 182, 100, 0.34)',
    cbAccent: '#F0E442',
    cbGlow: 'rgba(240, 228, 66, 0.22)',
    cbTintBg: 'rgba(240, 228, 66, 0.08)',
    cbBorder: 'rgba(240, 228, 66, 0.36)',
  },
  'transition-metal': {
    id: 'transition-metal',
    label: 'Transition Metals',
    accent: '#7A9EC4',
    glow: 'rgba(122, 158, 196, 0.20)',
    tintBg: 'rgba(122, 158, 196, 0.07)',
    border: 'rgba(122, 158, 196, 0.30)',
    cbAccent: '#56B4E9',
    cbGlow: 'rgba(86, 180, 233, 0.24)',
    cbTintBg: 'rgba(86, 180, 233, 0.09)',
    cbBorder: 'rgba(86, 180, 233, 0.38)',
  },
  'post-transition': {
    id: 'post-transition',
    label: 'Post-Transition Metals',
    accent: '#7FB3A8',
    glow: 'rgba(127, 179, 168, 0.20)',
    tintBg: 'rgba(127, 179, 168, 0.07)',
    border: 'rgba(127, 179, 168, 0.30)',
    cbAccent: '#009E73',
    cbGlow: 'rgba(0, 158, 115, 0.24)',
    cbTintBg: 'rgba(0, 158, 115, 0.09)',
    cbBorder: 'rgba(0, 158, 115, 0.38)',
  },
  metalloid: {
    id: 'metalloid',
    label: 'Metalloids',
    accent: '#98B47E',
    glow: 'rgba(152, 180, 126, 0.20)',
    tintBg: 'rgba(152, 180, 126, 0.07)',
    border: 'rgba(152, 180, 126, 0.30)',
    cbAccent: '#0072B2',
    cbGlow: 'rgba(0, 114, 178, 0.24)',
    cbTintBg: 'rgba(0, 114, 178, 0.09)',
    cbBorder: 'rgba(0, 114, 178, 0.40)',
  },
  'reactive-nonmetal': {
    id: 'reactive-nonmetal',
    label: 'Reactive Nonmetals',
    accent: '#6CB8CC',
    glow: 'rgba(108, 184, 204, 0.22)',
    tintBg: 'rgba(108, 184, 204, 0.08)',
    border: 'rgba(108, 184, 204, 0.34)',
    cbAccent: '#CC79A7',
    cbGlow: 'rgba(204, 121, 167, 0.24)',
    cbTintBg: 'rgba(204, 121, 167, 0.09)',
    cbBorder: 'rgba(204, 121, 167, 0.40)',
  },
  'noble-gas': {
    id: 'noble-gas',
    label: 'Noble Gases',
    accent: '#A992C9',
    glow: 'rgba(169, 146, 201, 0.22)',
    tintBg: 'rgba(169, 146, 201, 0.08)',
    border: 'rgba(169, 146, 201, 0.34)',
    cbAccent: '#D55E00',
    cbGlow: 'rgba(213, 94, 0, 0.24)',
    cbTintBg: 'rgba(213, 94, 0, 0.09)',
    cbBorder: 'rgba(213, 94, 0, 0.40)',
  },
  lanthanide: {
    id: 'lanthanide',
    label: 'Lanthanides',
    accent: '#C48A9E',
    glow: 'rgba(196, 138, 158, 0.20)',
    tintBg: 'rgba(196, 138, 158, 0.07)',
    border: 'rgba(196, 138, 158, 0.32)',
    cbAccent: '#F59E0B',
    cbGlow: 'rgba(245, 158, 11, 0.22)',
    cbTintBg: 'rgba(245, 158, 11, 0.08)',
    cbBorder: 'rgba(245, 158, 11, 0.36)',
  },
  actinide: {
    id: 'actinide',
    label: 'Actinides',
    accent: '#C97B7B',
    glow: 'rgba(201, 123, 123, 0.20)',
    tintBg: 'rgba(201, 123, 123, 0.07)',
    border: 'rgba(201, 123, 123, 0.32)',
    cbAccent: '#EC4899',
    cbGlow: 'rgba(236, 72, 153, 0.22)',
    cbTintBg: 'rgba(236, 72, 153, 0.08)',
    cbBorder: 'rgba(236, 72, 153, 0.36)',
  },
  'unknown-properties': {
    id: 'unknown-properties',
    label: 'Unknown Properties',
    accent: '#8B93A3',
    glow: 'rgba(139, 147, 163, 0.16)',
    tintBg: 'rgba(139, 147, 163, 0.06)',
    border: 'rgba(139, 147, 163, 0.24)',
    cbAccent: '#9CA3AF',
    cbGlow: 'rgba(156, 163, 175, 0.18)',
    cbTintBg: 'rgba(156, 163, 175, 0.07)',
    cbBorder: 'rgba(156, 163, 175, 0.28)',
  },
};

export const CATEGORY_ORDER: ElementCategory[] = [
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
];

export function getCategoryPalette(
  category: ElementCategory,
  colorblindSafe: boolean
) {
  const c = CATEGORIES[category];
  return {
    accent: colorblindSafe ? c.cbAccent : c.accent,
    glow: colorblindSafe ? c.cbGlow : c.glow,
    tintBg: colorblindSafe ? c.cbTintBg : c.tintBg,
    border: colorblindSafe ? c.cbBorder : c.border,
  };
}

export const COSMIC_ORIGINS: Record<
  CosmicOrigin,
  { title: string; subtitle: string; detail: string }
> = {
  'big-bang': {
    title: 'Big Bang Fusion',
    subtitle: 'First 20 minutes of the universe',
    detail:
      'Forged directly from primordial protons and neutrons as the infant universe cooled.',
  },
  'cosmic-ray-fission': {
    title: 'Cosmic Ray Spallation',
    subtitle: 'High-energy interstellar collisions',
    detail:
      'Shattered off heavier carbon and oxygen nuclei struck by relativistic cosmic rays in deep space.',
  },
  'dying-low-mass-stars': {
    title: 'Dying Low-Mass Stars',
    subtitle: 'Red giant s-process shells',
    detail:
      'Slowly built by neutron capture inside aging Sun-like stars and drifted outward as planetary nebulae.',
  },
  'exploding-massive-stars': {
    title: 'Supernovae',
    subtitle: 'Core-collapse stellar explosions',
    detail:
      'Synthesized inside giant stars and blasted across galaxies when their iron cores collapsed.',
  },
  'merging-neutron-stars': {
    title: 'Neutron Star Mergers',
    subtitle: 'Kilonova r-process cataclysms',
    detail:
      'Forged in fractions of a second when ultra-dense neutron stars spiraled together and collided.',
  },
  'human-made': {
    title: 'Particle Accelerators',
    subtitle: 'Synthetic nuclear fusion',
    detail:
      'Created fleetingly in laboratories by slamming light nuclei into heavy target atoms at near-light speed.',
  },
};
