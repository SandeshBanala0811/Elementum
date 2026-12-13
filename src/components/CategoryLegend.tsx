import { CATEGORY_ORDER, getCategoryPalette } from '../data/categories';
import type { ElementCategory } from '../data/types';
import { useTranslations } from '../i18n';
import { useElementumStore } from '../store/useElementumStore';

interface CategoryLegendProps {
  lockedCategory: ElementCategory | null;
  onToggleLock: (cat: ElementCategory | null) => void;
}

export function CategoryLegend({
  lockedCategory,
  onToggleLock,
}: CategoryLegendProps) {
  const hoveredCategory = useElementumStore((s) => s.hoveredCategory);
  const setHoveredCategory = useElementumStore((s) => s.setHoveredCategory);
  const colorblindSafe = useElementumStore((s) => s.colorblindSafe);
  const language = useElementumStore((s) => s.language);
  const t = useTranslations(language);

  const activeCategory = lockedCategory ?? hoveredCategory;

  return (
    <div
      className="flex flex-nowrap lg:flex-wrap items-center justify-start lg:justify-center gap-x-2 gap-y-1.5 py-2 overflow-x-auto no-scrollbar"
      role="group"
      aria-label="Element families"
    >
      {lockedCategory && (
        <button
          type="button"
          onClick={() => onToggleLock(null)}
          className="px-2.5 py-1 text-[11px] font-medium text-slate-200 bg-white/10 rounded border border-white/15 hover:bg-white/15 transition-colors whitespace-nowrap cursor-pointer"
        >
          {t.labels.allFamilies}
        </button>
      )}
      {CATEGORY_ORDER.map((cat) => {
        const pal = getCategoryPalette(cat, colorblindSafe);
        const isActive = activeCategory === cat;
        const isDimmed = activeCategory !== null && !isActive;
        return (
          <button
            key={cat}
            type="button"
            onMouseEnter={() => setHoveredCategory(cat)}
            onMouseLeave={() => setHoveredCategory(null)}
            onFocus={() => setHoveredCategory(cat)}
            onBlur={() => setHoveredCategory(null)}
            onClick={() => onToggleLock(lockedCategory === cat ? null : cat)}
            aria-pressed={lockedCategory === cat}
            className={`px-2 py-1 rounded text-[11px] font-medium flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer border ${
              isActive
                ? 'bg-white/10 text-white border-white/25'
                : 'bg-transparent text-slate-300 border-transparent hover:bg-white/[0.04]'
            } ${isDimmed ? 'opacity-40' : 'opacity-100'}`}
          >
            <span
              className="w-2 h-2 rounded-[2px] shrink-0"
              style={{ backgroundColor: pal.accent }}
              aria-hidden="true"
            />
            <span>{t.categories[cat]}</span>
          </button>
        );
      })}
    </div>
  );
}
