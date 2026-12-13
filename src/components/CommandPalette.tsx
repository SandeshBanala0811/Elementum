import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { ELEMENTS } from '../data/elements';
import { getCategoryPalette } from '../data/categories';
import { useTranslations } from '../i18n';
import { useElementumStore } from '../store/useElementumStore';
import { searchElements } from '../utils/search';
import { playSelectChime } from '../utils/audio';
import { useFocusTrap } from '../hooks/usePerformanceHooks';

const QUICK_PROMPTS = [
  'liquid at room temperature',
  'noble gas',
  'Gold',
  'magnetic',
  'big bang',
];

export function CommandPalette() {
  const commandOpen = useElementumStore((s) => s.commandOpen);
  const setCommandOpen = useElementumStore((s) => s.setCommandOpen);
  const selectElement = useElementumStore((s) => s.selectElement);
  const colorblindSafe = useElementumStore((s) => s.colorblindSafe);
  const audioEnabled = useElementumStore((s) => s.audioEnabled);
  const language = useElementumStore((s) => s.language);
  const t = useTranslations(language);

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useFocusTrap(commandOpen, dialogRef);

  const results = useMemo(() => searchElements(ELEMENTS, query), [query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (commandOpen) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [commandOpen]);

  if (!commandOpen) return null;

  const chooseElement = (atomicNumber: number) => {
    playSelectChime(audioEnabled, atomicNumber);
    setCommandOpen(false);
    selectElement(atomicNumber);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      setCommandOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault();
      chooseElement(results[activeIndex].atomicNumber);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-start justify-center pt-[12vh] px-4"
      onClick={() => setCommandOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette search"
    >
      <div
        ref={dialogRef}
        className="w-full max-w-xl rounded-xl border border-white/15 bg-[#0A0E1A] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-white/10">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchPlaceholder}
            className="flex-1 bg-transparent text-sm text-white placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setCommandOpen(false)}
            aria-label="Close search"
            className="w-8 h-8 rounded flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Suggested property filters */}
        {!query.trim() && (
          <div className="px-4 py-2 border-b border-white/[0.06] flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setQuery(q)}
                className="px-2.5 py-1 rounded text-[11px] bg-white/[0.04] hover:bg-white/[0.1] text-slate-300 border border-white/10 cursor-pointer transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {/* Results */}
        <div className="max-h-80 overflow-y-auto divide-y divide-white/[0.05]">
          {results.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">
              {t.labels.commandNoResults}
            </div>
          ) : (
            results.map((el, idx) => {
              const pal = getCategoryPalette(el.category, colorblindSafe);
              const active = idx === activeIndex;
              return (
                <button
                  key={el.atomicNumber}
                  type="button"
                  onClick={() => chooseElement(el.atomicNumber)}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${
                    active ? 'bg-white/[0.08]' : 'hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-9 h-9 rounded border flex items-center justify-center font-display text-sm font-semibold text-white shrink-0"
                      style={{ borderColor: pal.border, backgroundColor: pal.tintBg }}
                    >
                      {el.symbol}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-white truncate">
                        {t.elementNames[el.atomicNumber] ?? el.name}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        #{el.atomicNumber} · {t.categories[el.category]} · {el.phaseSTP}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-tabular text-xs text-slate-400 shrink-0">
                    {el.electronConfiguration}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
