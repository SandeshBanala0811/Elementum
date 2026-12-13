import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ELEMENTS, ELEMENT_BY_NUMBER, TREND_METRICS } from '../data/elements';
import { getCategoryPalette } from '../data/categories';
import type { ElementCategory, ElementData } from '../data/types';
import { useTranslations } from '../i18n';
import { useElementumStore } from '../store/useElementumStore';
import { useReducedMotion } from '../hooks/useReducedMotion';
import {
  getTrendValue,
  interpolateHeatmapColor,
  normalizeTrendValue,
} from '../utils/physics';
import { playSelectChime } from '../utils/audio';
import { CategoryLegend } from './CategoryLegend';
import { ElementTile } from './ElementTile';
import { MobileMinimap } from './MobileMinimap';

interface PeriodicTableProps {
  materializedCount: number;
  noblePulseZ: number | null;
  quizOverrideSelect?: (el: ElementData) => void;
}

export function PeriodicTable({
  materializedCount,
  noblePulseZ,
  quizOverrideSelect,
}: PeriodicTableProps) {
  const mode = useElementumStore((s) => s.mode);
  const introStage = useElementumStore((s) => s.introStage);
  const hoveredCategory = useElementumStore((s) => s.hoveredCategory);
  const hoveredElementNumber = useElementumStore((s) => s.hoveredElementNumber);
  const setHoveredElementNumber = useElementumStore(
    (s) => s.setHoveredElementNumber
  );
  const setHoveredCategory = useElementumStore((s) => s.setHoveredCategory);
  const selectElement = useElementumStore((s) => s.selectElement);
  const trendProperty = useElementumStore((s) => s.trendProperty);
  const trendAxisSelection = useElementumStore((s) => s.trendAxisSelection);
  const setTrendAxisSelection = useElementumStore(
    (s) => s.setTrendAxisSelection
  );
  const timelineYear = useElementumStore((s) => s.timelineYear);
  const language = useElementumStore((s) => s.language);
  const colorblindSafe = useElementumStore((s) => s.colorblindSafe);
  const audioEnabled = useElementumStore((s) => s.audioEnabled);
  const showTryGoldHint = useElementumStore((s) => s.showTryGoldHint);

  const [lockedCategory, setLockedCategory] = useState<ElementCategory | null>(
    null
  );
  const t = useTranslations(language);
  const reducedMotion = useReducedMotion();

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const tileGridRef = useRef<HTMLDivElement>(null);
  const cursorHighlightRef = useRef<HTMLDivElement>(null);
  const [mobileScale, setMobileScale] = useState(1);
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartScaleRef = useRef<number>(1);
  const [scrollState, setScrollState] = useState({
    rx: 0,
    ry: 0,
    vx: 0.35,
    vy: 0.7,
  });

  const activeCategory = lockedCategory ?? hoveredCategory;
  const isSettled = introStage === 'settled';
  const showChrome = introStage === 'sweep' || isSettled;

  const hoveredElement =
    hoveredElementNumber !== null ? ELEMENT_BY_NUMBER[hoveredElementNumber] : null;

  const activeTrendMeta = useMemo(
    () => TREND_METRICS.find((m) => m.id === trendProperty) ?? TREND_METRICS[0],
    [trendProperty]
  );

  // Desktop cursor soft radial highlight across tiles (pointer: fine only)
  useEffect(() => {
    if (!isSettled || reducedMotion) return;
    if (
      typeof window === 'undefined' ||
      !window.matchMedia?.('(pointer: fine)').matches
    ) {
      return;
    }
    const grid = tileGridRef.current;
    const highlight = cursorHighlightRef.current;
    if (!grid || !highlight) return;

    const onMove = (e: PointerEvent) => {
      const rect = grid.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      highlight.style.setProperty('--mx', `${x.toFixed(1)}px`);
      highlight.style.setProperty('--my', `${y.toFixed(1)}px`);
      highlight.style.opacity = '1';
    };
    const onLeave = () => {
      highlight.style.opacity = '0';
    };

    grid.addEventListener('pointermove', onMove, { passive: true });
    grid.addEventListener('pointerleave', onLeave, { passive: true });
    return () => {
      grid.removeEventListener('pointermove', onMove);
      grid.removeEventListener('pointerleave', onLeave);
    };
  }, [isSettled, reducedMotion]);

  const handleTileSelect = useCallback(
    (atomicNumber: number) => {
      const el = ELEMENT_BY_NUMBER[atomicNumber];
      if (!el) return;
      playSelectChime(audioEnabled, atomicNumber);
      if (quizOverrideSelect) {
        quizOverrideSelect(el);
        return;
      }
      selectElement(atomicNumber);
    },
    [audioEnabled, quizOverrideSelect, selectElement]
  );

  // Keyboard grid arrow navigation when focus is on an element tile
  const handleGridKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const activeEl = document.activeElement as HTMLElement | null;
    const numAttr = activeEl?.getAttribute('data-atomic-number');
    if (!numAttr) return;
    const current = ELEMENT_BY_NUMBER[Number(numAttr)];
    if (!current) return;

    let dCol = 0;
    let dRow = 0;
    if (e.key === 'ArrowRight') dCol = 1;
    else if (e.key === 'ArrowLeft') dCol = -1;
    else if (e.key === 'ArrowDown') dRow = 1;
    else if (e.key === 'ArrowUp') dRow = -1;
    else return;

    e.preventDefault();
    const targetCol = current.gridCol + dCol;
    const targetRow = current.gridRow + dRow;

    // Find closest tile in that direction
    let candidate = ELEMENTS.find(
      (el) => el.gridCol === targetCol && el.gridRow === targetRow
    );
    if (!candidate && dCol !== 0) {
      const sameRow = ELEMENTS.filter((el) => el.gridRow === current.gridRow)
        .filter((el) =>
          dCol > 0 ? el.gridCol > current.gridCol : el.gridCol < current.gridCol
        )
        .sort((a, b) =>
          dCol > 0 ? a.gridCol - b.gridCol : b.gridCol - a.gridCol
        );
      candidate = sameRow[0];
    }
    if (!candidate && dRow !== 0) {
      const sameCol = ELEMENTS.filter((el) => el.gridCol === current.gridCol)
        .filter((el) =>
          dRow > 0 ? el.gridRow > current.gridRow : el.gridRow < current.gridRow
        )
        .sort((a, b) =>
          dRow > 0 ? a.gridRow - b.gridRow : b.gridRow - a.gridRow
        );
      candidate = sameCol[0];
    }

    if (candidate) {
      const targetBtn = scrollContainerRef.current?.querySelector(
        `button[data-atomic-number="${candidate.atomicNumber}"]`
      ) as HTMLElement | null;
      targetBtn?.focus();
    }
  };

  // Mobile scroll tracking for minimap
  const updateScrollState = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const maxScrollX = Math.max(1, el.scrollWidth - el.clientWidth);
    const maxScrollY = Math.max(1, el.scrollHeight - el.clientHeight);
    setScrollState({
      rx: el.scrollLeft / maxScrollX,
      ry: el.scrollTop / maxScrollY,
      vx: Math.min(1, el.clientWidth / Math.max(1, el.scrollWidth)),
      vy: Math.min(1, el.clientHeight / Math.max(1, el.scrollHeight)),
    });
  }, []);

  useEffect(() => {
    updateScrollState();
    window.addEventListener('resize', updateScrollState);
    return () => window.removeEventListener('resize', updateScrollState);
  }, [updateScrollState, mobileScale]);

  const handleMinimapJump = (rx: number, ry: number) => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({
      left: rx * (el.scrollWidth - el.clientWidth),
      top: ry * (el.scrollHeight - el.clientHeight),
      behavior: 'smooth',
    });
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartDistRef.current = Math.hypot(dx, dy);
      pinchStartScaleRef.current = mobileScale;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStartDistRef.current !== null) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const ratio = dist / Math.max(1, pinchStartDistRef.current);
      setMobileScale(Math.min(1.65, Math.max(0.75, pinchStartScaleRef.current * ratio)));
    }
  };

  const handleTouchEnd = () => {
    pinchStartDistRef.current = null;
  };

  const lanthPalette = getCategoryPalette('lanthanide', colorblindSafe);
  const actPalette = getCategoryPalette('actinide', colorblindSafe);

  return (
    <section
      className={`relative z-10 max-w-[1440px] mx-auto px-3 sm:px-5 pb-24 lg:pb-4 ${
        isSettled ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
      aria-label="Periodic table of elements"
    >
      {/* Category Legend */}
      <div
        className={`transition-opacity duration-500 ${
          showChrome ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <CategoryLegend
          lockedCategory={lockedCategory}
          onToggleLock={setLockedCategory}
        />
      </div>

      {/* Pannable / Pinch-zoomable Table Container on Mobile, full fit on Desktop */}
      <div
        ref={scrollContainerRef}
        onScroll={updateScrollState}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onKeyDown={handleGridKeyDown}
        className="w-full overflow-x-auto lg:overflow-visible pb-2"
      >
        <div
          className="min-w-[1040px] lg:min-w-0 origin-top-left transition-transform duration-150"
          style={{
            transform:
              typeof window !== 'undefined' && window.innerWidth < 1024
                ? `scale(${mobileScale})`
                : undefined,
          }}
        >
          {/* Optional Group column headers in Trends mode for row/column selection */}
          {mode === 'trends' && (
            <div
              className="grid gap-1 mb-1 pl-7"
              style={{ gridTemplateColumns: 'repeat(18, minmax(0, 1fr))' }}
            >
              {Array.from({ length: 18 }, (_, i) => i + 1).map((g) => {
                const selected =
                  trendAxisSelection?.kind === 'group' &&
                  trendAxisSelection.index === g;
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() =>
                      setTrendAxisSelection(
                        selected ? null : { kind: 'group', index: g }
                      )
                    }
                    className={`h-5 rounded text-[10px] font-mono-tabular transition-colors cursor-pointer ${
                      selected
                        ? 'bg-amber-400/25 text-amber-200 border border-amber-300/40'
                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                    }`}
                    title={`Inspect Group ${g}`}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex items-stretch gap-1">
            {/* Period row headers in Trends mode */}
            {mode === 'trends' && (
              <div
                className="grid gap-1 w-6 shrink-0"
                style={{ gridTemplateRows: 'repeat(10, minmax(0, auto))' }}
              >
                {[1, 2, 3, 4, 5, 6, 7].map((p) => {
                  const selected =
                    trendAxisSelection?.kind === 'period' &&
                    trendAxisSelection.index === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() =>
                        setTrendAxisSelection(
                          selected ? null : { kind: 'period', index: p }
                        )
                      }
                      style={{ gridRow: p }}
                      className={`rounded text-[10px] font-mono-tabular transition-colors cursor-pointer ${
                        selected
                          ? 'bg-amber-400/25 text-amber-200 border border-amber-300/40'
                          : 'text-slate-400 hover:text-white hover:bg-white/5'
                      }`}
                      title={`Inspect Period ${p}`}
                    >
                      P{p}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Authentic 18-column Periodic Grid */}
            <div
              ref={tileGridRef}
              className="flex-1 grid gap-1 sm:gap-1.5 relative"
              style={{
                gridTemplateColumns: 'repeat(18, minmax(0, 1fr))',
                gridTemplateRows:
                  'repeat(7, auto) 14px repeat(2, auto)',
              }}
              data-testid="periodic-grid"
            >
              {/* Soft radial cursor highlight across tiles (desktop pointer:fine only) */}
              <div
                ref={cursorHighlightRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-300"
                style={{
                  opacity: 0,
                  background:
                    'radial-gradient(240px circle at var(--mx, 50%) var(--my, 50%), rgba(174, 203, 255, 0.11), transparent 72%)',
                }}
              />

              {/* Period 6 & 7 Bridge Markers (57–71 & 89–103) */}
              <button
                type="button"
                style={{ gridColumn: 3, gridRow: 6, borderColor: lanthPalette.border }}
                onMouseEnter={() => setHoveredCategory('lanthanide')}
                onMouseLeave={() => setHoveredCategory(null)}
                onClick={() =>
                  setLockedCategory(
                    lockedCategory === 'lanthanide' ? null : 'lanthanide'
                  )
                }
                aria-label={t.labels.lanthanides}
                className={`h-[54px] sm:h-[58px] xl:h-[62px] rounded-[6px] border border-dashed flex flex-col items-center justify-center text-center transition-opacity duration-500 cursor-pointer hover:bg-white/[0.04] ${
                  showChrome ? 'opacity-100' : 'opacity-0'
                }`}
                data-bridge="lanthanides"
              >
                <span
                  className="font-mono-tabular text-[10px] font-medium"
                  style={{ color: lanthPalette.accent }}
                >
                  57–71
                </span>
                <span className="text-[8px] text-slate-300 mt-0.5">La–Lu</span>
              </button>

              <button
                type="button"
                style={{ gridColumn: 3, gridRow: 7, borderColor: actPalette.border }}
                onMouseEnter={() => setHoveredCategory('actinide')}
                onMouseLeave={() => setHoveredCategory(null)}
                onClick={() =>
                  setLockedCategory(
                    lockedCategory === 'actinide' ? null : 'actinide'
                  )
                }
                aria-label={t.labels.actinides}
                className={`h-[54px] sm:h-[58px] xl:h-[62px] rounded-[6px] border border-dashed flex flex-col items-center justify-center text-center transition-opacity duration-500 cursor-pointer hover:bg-white/[0.04] ${
                  showChrome ? 'opacity-100' : 'opacity-0'
                }`}
                data-bridge="actinides"
              >
                <span
                  className="font-mono-tabular text-[10px] font-medium"
                  style={{ color: actPalette.accent }}
                >
                  89–103
                </span>
                <span className="text-[8px] text-slate-300 mt-0.5">Ac–Lr</span>
              </button>

              {/* Visual hairline link connecting Group 3 gap down to f-block rows */}
              <div
                style={{ gridColumn: 3, gridRow: '8 / 11' }}
                className={`pointer-events-none flex flex-col items-center justify-center relative transition-opacity duration-500 ${
                  showChrome ? 'opacity-100' : 'opacity-0'
                }`}
                aria-hidden="true"
              >
                <div className="w-px h-full bg-gradient-to-b from-white/20 via-white/10 to-transparent" />
                <div className="absolute top-[42%] right-0 w-1/2 h-px bg-white/15" />
                <div className="absolute bottom-[24%] right-0 w-1/2 h-px bg-white/15" />
              </div>

              {/* All 118 Element Tiles */}
              {ELEMENTS.map((el) => {
                const matchesCat =
                  activeCategory === null || el.category === activeCategory;
                const dimmed = activeCategory !== null && !matchesCat;
                const spotlighted =
                  activeCategory !== null && el.category === activeCategory;

                // Fisheye falloff relative to hovered tile
                let fisheyeScale = 1;
                let fisheyeZ = 1;
                if (hoveredElement && isSettled && !reducedMotion) {
                  const dist = Math.hypot(
                    el.gridCol - hoveredElement.gridCol,
                    el.gridRow - hoveredElement.gridRow
                  );
                  if (dist === 0) {
                    fisheyeScale = 1.13;
                    fisheyeZ = 25;
                  } else if (dist <= 1.45) {
                    fisheyeScale = 1.055;
                    fisheyeZ = 15;
                  } else if (dist <= 2.3) {
                    fisheyeScale = 1.02;
                    fisheyeZ = 8;
                  }
                }

                // Trends heatmap
                let heatmapColor: string | null = null;
                let heatmapDimmed = false;
                if (mode === 'trends') {
                  const val = getTrendValue(el, trendProperty);
                  const norm = normalizeTrendValue(
                    val,
                    activeTrendMeta.min,
                    activeTrendMeta.max,
                    activeTrendMeta.useLog
                  );
                  if (norm === null) {
                    heatmapDimmed = true;
                  } else {
                    heatmapColor = interpolateHeatmapColor(norm, colorblindSafe);
                  }
                  if (trendAxisSelection) {
                    const inAxis =
                      trendAxisSelection.kind === 'period'
                        ? el.period === trendAxisSelection.index
                        : el.group === trendAxisSelection.index;
                    if (!inAxis) heatmapDimmed = true;
                  }
                }

                // Timeline visibility
                let timelineDiscovered = true;
                let timelineLatest = false;
                if (mode === 'timeline') {
                  const year = el.discoveryYear ?? -3000;
                  timelineDiscovered = year <= timelineYear;
                  timelineLatest =
                    timelineDiscovered &&
                    year >= timelineYear - 12 &&
                    timelineYear > -2500;
                }

                return (
                  <ElementTile
                    key={el.atomicNumber}
                    element={el}
                    localizedName={t.elementNames[el.atomicNumber] ?? el.name}
                    dimmed={dimmed}
                    spotlighted={spotlighted}
                    revealed={isSettled || el.atomicNumber <= materializedCount}
                    noblePulsing={noblePulseZ === el.atomicNumber}
                    isSettled={isSettled}
                    showGoldHint={
                      el.atomicNumber === 79 &&
                      showTryGoldHint &&
                      mode === 'table' &&
                      !quizOverrideSelect
                    }
                    tryGoldLabel={t.tryGold}
                    heatmapColor={heatmapColor}
                    heatmapDimmed={heatmapDimmed}
                    timelineDiscovered={timelineDiscovered}
                    timelineLatest={timelineLatest}
                    fisheyeScale={fisheyeScale}
                    fisheyeZ={fisheyeZ}
                    reducedMotion={reducedMotion}
                    onSelect={handleTileSelect}
                    onHoverChange={setHoveredElementNumber}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Minimap */}
      {isSettled && (
        <MobileMinimap
          scrollRatioX={scrollState.rx}
          scrollRatioY={scrollState.ry}
          visibleFractionX={scrollState.vx}
          visibleFractionY={scrollState.vy}
          onJump={handleMinimapJump}
        />
      )}
    </section>
  );
}
