import type { ElementData } from '../data/types';

export function searchElements(elements: ElementData[], rawQuery: string): ElementData[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return elements.slice(0, 18);

  const numericQuery = Number(q);
  if (Number.isInteger(numericQuery) && numericQuery >= 1 && numericQuery <= 118) {
    const exact = elements.find((e) => e.atomicNumber === numericQuery);
    if (exact) return [exact];
  }

  // Natural-language property queries
  if (q.includes('liquid') && (q.includes('room') || q.includes('stp') || q === 'liquid')) {
    return elements.filter((e) => e.phaseSTP === 'Liquid');
  }
  if (q === 'gas' || q === 'gases') {
    return elements.filter((e) => e.phaseSTP === 'Gas');
  }
  if (q.includes('radioactive') || q.includes('actinide')) {
    return elements.filter((e) => e.atomicNumber >= 84 || e.atomicNumber === 43 || e.atomicNumber === 61);
  }
  if (q.includes('noble')) {
    return elements.filter((e) => e.category === 'noble-gas');
  }
  if (q.includes('alkali') && !q.includes('earth')) {
    return elements.filter((e) => e.category === 'alkali-metal');
  }
  if (q.includes('alkaline')) {
    return elements.filter((e) => e.category === 'alkaline-earth');
  }
  if (q.includes('lanthanide') || q.includes('rare earth')) {
    return elements.filter((e) => e.category === 'lanthanide');
  }
  if (q.includes('metalloid')) {
    return elements.filter((e) => e.category === 'metalloid');
  }
  if (q.includes('magnetic')) {
    return elements.filter((e) => [26, 27, 28, 64, 66, 67].includes(e.atomicNumber));
  }
  if (q.includes('superheavy') || q.includes('synthetic')) {
    return elements.filter((e) => e.cosmicOrigin === 'human-made');
  }
  if (q.includes('big bang')) {
    return elements.filter((e) => e.cosmicOrigin === 'big-bang');
  }
  if (q.includes('neutron star')) {
    return elements.filter((e) => e.cosmicOrigin === 'merging-neutron-stars');
  }
  if (q.includes('sublim')) {
    return elements.filter((e) => Boolean(e.sublimates));
  }

  const scored: Array<{ el: ElementData; score: number }> = [];
  for (const el of elements) {
    const sym = el.symbol.toLowerCase();
    const name = el.name.toLowerCase();
    const cat = el.category.replace(/-/g, ' ');
    const summary = el.summary.toLowerCase();
    const discoverer = el.discoverer.toLowerCase();
    const places = el.whereYouMeetIt.map((w) => `${w.place} ${w.detail}`).join(' ').toLowerCase();

    let score = 0;
    if (sym === q) score = 100;
    else if (name === q) score = 95;
    else if (name.startsWith(q)) score = 80;
    else if (sym.startsWith(q)) score = 75;
    else if (name.includes(q)) score = 60;
    else if (cat.includes(q)) score = 45;
    else if (discoverer.includes(q)) score = 35;
    else if (summary.includes(q) || places.includes(q)) score = 25;

    if (score > 0) {
      scored.push({ el, score });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.el.atomicNumber - b.el.atomicNumber);
  return scored.slice(0, 24).map((s) => s.el);
}
