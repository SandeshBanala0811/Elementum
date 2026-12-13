import { useMemo } from 'react';
import { ELEMENTS, ELEMENT_BY_NUMBER, TABLE_STAT_BOUNDS } from '../data/elements';
import { getCategoryPalette } from '../data/categories';
import type { ElementData } from '../data/types';
import { useTranslations } from '../i18n';
import type { TranslationBundle } from '../i18n/types';
import { useElementumStore } from '../store/useElementumStore';
import { formatValueOrNotMeasured } from '../utils/physics';

function buildComparisonSummary(
  a: ElementData,
  b: ElementData,
  t: TranslationBundle
): string {
  const nameA = t.elementNames[a.atomicNumber] ?? a.name;
  const nameB = t.elementNames[b.atomicNumber] ?? b.name;

  if (a.atomicNumber === b.atomicNumber) {
    return t.labels.compareSameElement;
  }

  if (t.code === 'hi') {
    const parts = [
      `${nameA} (${a.shells.length} ${t.labels.shells}) और ${nameB} (${b.shells.length} ${t.labels.shells}) क्रमशः ${t.categories[a.category]} और ${t.categories[b.category]} वर्गों से हैं।`,
    ];
    if (a.densityGcm3 !== null && b.densityGcm3 !== null) {
      const heavier = a.densityGcm3 > b.densityGcm3 ? nameA : nameB;
      const ratio =
        Math.max(a.densityGcm3, b.densityGcm3) /
        Math.max(1e-5, Math.min(a.densityGcm3, b.densityGcm3));
      if (ratio >= 1.2) {
        parts.push(
          `${heavier} लगभग ${ratio >= 10 ? ratio.toFixed(0) : ratio.toFixed(1)}× अधिक सघन है।`
        );
      }
    }
    if (a.meltingPointK !== null && b.meltingPointK !== null) {
      const higher = a.meltingPointK > b.meltingPointK ? nameA : nameB;
      const diff = Math.round(Math.abs(a.meltingPointK - b.meltingPointK));
      parts.push(`${higher} का गलनांक ${diff.toLocaleString('en-US')} K अधिक है।`);
    }
    return parts.join(' ');
  }

  if (t.code === 'te') {
    const parts = [
      `${nameA} (${a.shells.length} ${t.labels.shells}) మరియు ${nameB} (${b.shells.length} ${t.labels.shells}) వరుసగా ${t.categories[a.category]} మరియు ${t.categories[b.category]} వర్గాలకు చెందినవి.`,
    ];
    if (a.densityGcm3 !== null && b.densityGcm3 !== null) {
      const heavier = a.densityGcm3 > b.densityGcm3 ? nameA : nameB;
      const ratio =
        Math.max(a.densityGcm3, b.densityGcm3) /
        Math.max(1e-5, Math.min(a.densityGcm3, b.densityGcm3));
      if (ratio >= 1.2) {
        parts.push(
          `${heavier} సుమారు ${ratio >= 10 ? ratio.toFixed(0) : ratio.toFixed(1)}× ఎక్కువ సాంద్రత కలిగి ఉంటుంది.`
        );
      }
    }
    if (a.meltingPointK !== null && b.meltingPointK !== null) {
      const higher = a.meltingPointK > b.meltingPointK ? nameA : nameB;
      const diff = Math.round(Math.abs(a.meltingPointK - b.meltingPointK));
      parts.push(`${higher} ద్రవీభవన స్థానం ${diff.toLocaleString('en-US')} K ఎక్కువ.`);
    }
    return parts.join(' ');
  }

  const parts: string[] = [];
  if (a.group === b.group && a.group !== null) {
    parts.push(
      `${nameA} and ${nameB} share Group ${a.group}, giving them matching outer-valence chemistry despite different atomic sizes.`
    );
  } else if (a.period === b.period) {
    parts.push(
      `Both sit in Period ${a.period}, so their electrons occupy ${a.shells.length} shells while increasing nuclear charge pulls ${a.atomicNumber > b.atomicNumber ? a.symbol : b.symbol} tighter.`
    );
  } else {
    parts.push(
      `${nameA} (${a.shells.length} shells) and ${nameB} (${b.shells.length} shells) belong to distinct families (${t.categories[a.category]} vs ${t.categories[b.category]}).`
    );
  }

  if (a.densityGcm3 !== null && b.densityGcm3 !== null) {
    const heavier = a.densityGcm3 > b.densityGcm3 ? nameA : nameB;
    const lighter = heavier === nameA ? nameB : nameA;
    const ratio =
      Math.max(a.densityGcm3, b.densityGcm3) /
      Math.max(1e-5, Math.min(a.densityGcm3, b.densityGcm3));
    if (ratio >= 1.2) {
      parts.push(
        `${heavier} is ${ratio >= 10 ? ratio.toFixed(0) : ratio.toFixed(1)}× denser than ${lighter}.`
      );
    }
  }

  if (a.meltingPointK !== null && b.meltingPointK !== null) {
    const higher = a.meltingPointK > b.meltingPointK ? nameA : nameB;
    const diff = Math.round(Math.abs(a.meltingPointK - b.meltingPointK));
    parts.push(
      `${higher} melts ${diff.toLocaleString('en-US')} K higher, reflecting stronger interatomic bonding.`
    );
  }

  return parts.join(' ');
}

export function ComparePanel() {
  const comparePair = useElementumStore((s) => s.comparePair);
  const setCompareSlot = useElementumStore((s) => s.setCompareSlot);
  const selectElement = useElementumStore((s) => s.selectElement);
  const colorblindSafe = useElementumStore((s) => s.colorblindSafe);
  const language = useElementumStore((s) => s.language);
  const t = useTranslations(language);

  const elA = ELEMENT_BY_NUMBER[comparePair[0]] ?? ELEMENTS[28];
  const elB = ELEMENT_BY_NUMBER[comparePair[1]] ?? ELEMENTS[78];

  const palA = getCategoryPalette(elA.category, colorblindSafe);
  const palB = getCategoryPalette(elB.category, colorblindSafe);

  const summary = useMemo(
    () => buildComparisonSummary(elA, elB, t),
    [elA, elB, t]
  );

  const rows: Array<{
    label: string;
    valA: number | null;
    valB: number | null;
    max: number;
    unit: string;
    decimals?: number;
  }> = [
    {
      label: t.labels.atomicMass,
      valA: elA.atomicMass,
      valB: elB.atomicMass,
      max: TABLE_STAT_BOUNDS.atomicMassMax,
      unit: 'u',
      decimals: 2,
    },
    {
      label: t.labels.density,
      valA: elA.densityGcm3,
      valB: elB.densityGcm3,
      max: TABLE_STAT_BOUNDS.densityMax,
      unit: 'g/cm³',
      decimals: 3,
    },
    {
      label: t.labels.meltingPoint,
      valA: elA.meltingPointK,
      valB: elB.meltingPointK,
      max: TABLE_STAT_BOUNDS.meltingPointMax,
      unit: 'K',
      decimals: 1,
    },
    {
      label: t.labels.boilingPoint,
      valA: elA.boilingPointK,
      valB: elB.boilingPointK,
      max: TABLE_STAT_BOUNDS.boilingPointMax,
      unit: 'K',
      decimals: 1,
    },
    {
      label: t.labels.electronegativity,
      valA: elA.electronegativity,
      valB: elB.electronegativity,
      max: TABLE_STAT_BOUNDS.electronegativityMax,
      unit: '',
      decimals: 2,
    },
    {
      label: t.labels.ionizationEnergy,
      valA: elA.ionizationEnergyEv,
      valB: elB.ionizationEnergyEv,
      max: TABLE_STAT_BOUNDS.ionizationEnergyMax,
      unit: 'eV',
      decimals: 2,
    },
    {
      label: t.labels.atomicRadius,
      valA: elA.atomicRadiusPm,
      valB: elB.atomicRadiusPm,
      max: TABLE_STAT_BOUNDS.atomicRadiusMax,
      unit: 'pm',
      decimals: 0,
    },
  ];

  return (
    <section
      className="max-w-[1120px] mx-auto px-4 sm:px-6 py-6 space-y-5"
      aria-label="Element comparison"
    >
      {/* Dual Element Selectors */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[
          { slot: 0 as const, el: elA, pal: palA, label: t.labels.compareSelectFirst },
          { slot: 1 as const, el: elB, pal: palB, label: t.labels.compareSelectSecond },
        ].map(({ slot, el, pal, label }) => (
          <div
            key={slot}
            className="rounded-lg border border-white/12 bg-[#0A0E1A]/90 p-4 flex items-center justify-between gap-4"
          >
            <div className="min-w-0 flex-1">
              <span className="text-[11px] text-slate-400 block mb-1">
                {label}
              </span>
              <select
                value={el.atomicNumber}
                onChange={(e) => setCompareSlot(slot, Number(e.target.value))}
                aria-label={label}
                className="w-full bg-[#111728] border border-white/15 rounded-md px-3 py-2 text-sm text-white cursor-pointer"
              >
                {ELEMENTS.map((item) => (
                  <option key={item.atomicNumber} value={item.atomicNumber}>
                    {String(item.atomicNumber).padStart(3, '0')} · {item.symbol} —{' '}
                    {t.elementNames[item.atomicNumber] ?? item.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => selectElement(el.atomicNumber)}
              className="w-16 h-16 rounded-lg border flex flex-col items-center justify-center shrink-0 cursor-pointer hover:bg-white/[0.06] transition-colors"
              style={{ borderColor: pal.border, backgroundColor: pal.tintBg }}
              title={`${t.elementNames[el.atomicNumber] ?? el.name} (${el.symbol})`}
            >
              <span className="font-mono-tabular text-[10px] text-slate-400">
                {el.atomicNumber}
              </span>
              <span className="font-display text-xl font-semibold text-white">
                {el.symbol}
              </span>
            </button>
          </div>
        ))}
      </div>

      {/* Mirrored Comparison Bars */}
      <div className="rounded-lg border border-white/12 bg-[#0A0E1A]/90 p-4 sm:p-5 space-y-3.5">
        {rows.map((row) => {
          const pctA =
            row.valA !== null ? Math.min(100, Math.max(3, (row.valA / row.max) * 100)) : 0;
          const pctB =
            row.valB !== null ? Math.min(100, Math.max(3, (row.valB / row.max) * 100)) : 0;

          return (
            <div key={row.label} className="space-y-1.5">
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-xs">
                <span className="font-mono-tabular text-right text-slate-200">
                  {formatValueOrNotMeasured(
                    row.valA,
                    row.unit,
                    row.decimals,
                    t.notMeasured
                  )}
                </span>
                <span className="text-[11px] text-slate-400 min-w-[110px] sm:min-w-[120px] text-center">
                  {row.label}
                </span>
                <span className="font-mono-tabular text-left text-slate-200">
                  {formatValueOrNotMeasured(
                    row.valB,
                    row.unit,
                    row.decimals,
                    t.notMeasured
                  )}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5 h-2">
                <div className="bg-white/[0.06] rounded-l-full overflow-hidden flex justify-end">
                  <div
                    className="h-full rounded-l-full transition-all duration-300"
                    style={{
                      width: `${pctA}%`,
                      backgroundColor: palA.accent,
                    }}
                  />
                </div>
                <div className="bg-white/[0.06] rounded-r-full overflow-hidden flex justify-start">
                  <div
                    className="h-full rounded-r-full transition-all duration-300"
                    style={{
                      width: `${pctB}%`,
                      backgroundColor: palB.accent,
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}

        {/* Electron Configs row */}
        <div className="pt-3 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="flex justify-between gap-2 bg-white/[0.03] rounded p-2.5">
            <span className="text-slate-400 shrink-0">
              {elA.symbol} {t.labels.compareConfigSuffix}
            </span>
            <span className="font-mono-tabular text-slate-200 text-right">
              {elA.electronConfiguration}
            </span>
          </div>
          <div className="flex justify-between gap-2 bg-white/[0.03] rounded p-2.5">
            <span className="text-slate-400 shrink-0">
              {elB.symbol} {t.labels.compareConfigSuffix}
            </span>
            <span className="font-mono-tabular text-slate-200 text-right">
              {elB.electronConfiguration}
            </span>
          </div>
        </div>
      </div>

      {/* Plain-language difference summary */}
      <div className="rounded-lg border border-white/12 bg-[#0A0E1A]/90 p-4">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
          {t.labels.compareSummaryTitle}
        </h2>
        <p className="text-sm text-slate-200 leading-relaxed">{summary}</p>
      </div>
    </section>
  );
}
