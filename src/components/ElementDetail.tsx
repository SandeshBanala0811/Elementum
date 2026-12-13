import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  MessageSquare,
  AlertTriangle,
} from 'lucide-react';
import {
  ELEMENT_BY_NUMBER,
  TABLE_STAT_BOUNDS,
} from '../data/elements';
import { COSMIC_ORIGINS, getCategoryPalette } from '../data/categories';
import { useTranslations } from '../i18n';
import { useElementumStore } from '../store/useElementumStore';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useIsMobile } from '../hooks/useViewport';
import { useFocusTrap } from '../hooks/usePerformanceHooks';
import {
  getPhaseAtTemperature,
  wavelengthNmToColor,
} from '../utils/physics';
import { AnimatedMetricBar } from './AnimatedMetricBar';
import { CosmicOriginIcon } from './CosmicOriginIcon';
import { SceneErrorBoundary } from './SceneErrorBoundary';

const Atom3DCanvas = lazy(() => import('../scenes/Atom3DCanvas'));

export function ElementDetail() {
  const selectedNumber = useElementumStore((s) => s.selectedElementNumber);
  const selectElement = useElementumStore((s) => s.selectElement);
  const setMode = useElementumStore((s) => s.setMode);
  const setAskElementNumber = useElementumStore((s) => s.setAskElementNumber);
  const temperatureK = useElementumStore((s) => s.temperatureK);
  const setTemperatureK = useElementumStore((s) => s.setTemperatureK);
  const atomViewMode = useElementumStore((s) => s.atomViewMode);
  const setAtomViewMode = useElementumStore((s) => s.setAtomViewMode);
  const colorblindSafe = useElementumStore((s) => s.colorblindSafe);
  const language = useElementumStore((s) => s.language);

  const reducedMotion = useReducedMotion();
  const isMobile = useIsMobile(1024);
  const t = useTranslations(language);

  const [sheetExpanded, setSheetExpanded] = useState(false);
  const touchStartXRef = useRef<number | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const element =
    selectedNumber !== null ? ELEMENT_BY_NUMBER[selectedNumber] : null;

  useFocusTrap(element !== null, dialogRef);

  useEffect(() => {
    if (!element) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'Escape') {
        selectElement(null);
      } else if (e.key === 'ArrowLeft') {
        selectElement(element.atomicNumber > 1 ? element.atomicNumber - 1 : 118);
      } else if (e.key === 'ArrowRight') {
        selectElement(element.atomicNumber < 118 ? element.atomicNumber + 1 : 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [element, selectElement]);

  const phaseInfo = useMemo(() => {
    if (!element) return { phase: 'Unknown' as const, note: null, noteKey: null };
    return getPhaseAtTemperature(element, temperatureK);
  }, [element, temperatureK]);

  if (!element) return null;

  const palette = getCategoryPalette(element.category, colorblindSafe);
  const localizedName = t.elementNames[element.atomicNumber] ?? element.name;
  const originInfo = COSMIC_ORIGINS[element.cosmicOrigin];
  const tempC = Math.round(temperatureK - 273.15);

  const goPrev = () =>
    selectElement(element.atomicNumber > 1 ? element.atomicNumber - 1 : 118);
  const goNext = () =>
    selectElement(element.atomicNumber < 118 ? element.atomicNumber + 1 : 1);

  const mpPercent =
    element.meltingPointK !== null
      ? Math.min(100, Math.max(0, (element.meltingPointK / 6000) * 100))
      : null;
  const bpPercent =
    element.boilingPointK !== null
      ? Math.min(100, Math.max(0, (element.boilingPointK / 6000) * 100))
      : null;

  const detailMetrics = (
    <div className="space-y-4">
      {/* Header block */}
      <div>
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span className="font-mono-tabular">
            #{String(element.atomicNumber).padStart(3, '0')}
          </span>
          <span aria-hidden="true">·</span>
          <span style={{ color: palette.accent }}>
            {t.categories[element.category]}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {t.labels.blockLabel} {element.block.toUpperCase()}
          </span>
        </div>
        <div className="flex items-baseline gap-3 mt-1">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-white">
            {localizedName}
          </h1>
          <span
            className="font-display text-xl font-medium"
            style={{ color: palette.accent }}
          >
            {element.symbol}
          </span>
        </div>
        <p className="text-sm text-slate-300 mt-2 leading-relaxed">
          {element.summary}
        </p>
      </div>

      {/* Electron configuration & shells */}
      <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-slate-400">
            {t.labels.electronConfig}
          </span>
          <span className="font-mono-tabular text-xs text-slate-100">
            {element.electronConfiguration}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-slate-400">{t.labels.shells}</span>
          <span className="font-mono-tabular text-xs text-slate-300">
            {element.shells.join(' · ')}
          </span>
        </div>
      </div>

      {/* Animated Count-up Physical Properties */}
      <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3">
        <AnimatedMetricBar
          label={t.labels.atomicMass}
          value={element.atomicMass}
          unit="u"
          tableMax={TABLE_STAT_BOUNDS.atomicMassMax}
          accentColor={palette.accent}
          decimals={3}
          notMeasuredLabel={t.notMeasured}
          overrideDisplay={
            element.massNumberFallback ? `[${element.massNumberFallback}]` : undefined
          }
        />
        <AnimatedMetricBar
          label={t.labels.density}
          value={element.densityGcm3}
          unit="g/cm³"
          tableMax={TABLE_STAT_BOUNDS.densityMax}
          accentColor={palette.accent}
          decimals={3}
          notMeasuredLabel={t.notMeasured}
        />
        <AnimatedMetricBar
          label={t.labels.meltingPoint}
          value={element.meltingPointK}
          unit="K"
          tableMax={TABLE_STAT_BOUNDS.meltingPointMax}
          accentColor={palette.accent}
          decimals={1}
          notMeasuredLabel={t.notMeasured}
        />
        <AnimatedMetricBar
          label={t.labels.boilingPoint}
          value={element.boilingPointK}
          unit="K"
          tableMax={TABLE_STAT_BOUNDS.boilingPointMax}
          accentColor={palette.accent}
          decimals={1}
          notMeasuredLabel={t.notMeasured}
        />
        <AnimatedMetricBar
          label={t.labels.electronegativity}
          value={element.electronegativity}
          unit="Pauling"
          tableMax={TABLE_STAT_BOUNDS.electronegativityMax}
          accentColor={palette.accent}
          decimals={2}
          notMeasuredLabel={t.notMeasured}
        />
        <AnimatedMetricBar
          label={t.labels.ionizationEnergy}
          value={element.ionizationEnergyEv}
          unit="eV"
          tableMax={TABLE_STAT_BOUNDS.ionizationEnergyMax}
          accentColor={palette.accent}
          decimals={2}
          notMeasuredLabel={t.notMeasured}
        />
        <AnimatedMetricBar
          label={t.labels.atomicRadius}
          value={element.atomicRadiusPm}
          unit="pm"
          tableMax={TABLE_STAT_BOUNDS.atomicRadiusMax}
          accentColor={palette.accent}
          decimals={0}
          notMeasuredLabel={t.notMeasured}
        />
      </div>
    </div>
  );

  const storyColumn = (
    <div className="space-y-4">
      {/* Where you meet it */}
      <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
          {t.labels.whereYouMeetIt}
        </h2>
        <div className="space-y-2.5">
          {element.whereYouMeetIt.map((item) => (
            <div key={item.place} className="text-xs leading-relaxed">
              <span className="font-semibold text-slate-100">{item.place}: </span>
              <span className="text-slate-300">{item.detail}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Cosmic Origin Story */}
      <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
          {t.labels.originStory}
        </h2>
        <div className="flex items-start gap-3">
          <CosmicOriginIcon
            origin={element.cosmicOrigin}
            accentColor={palette.accent}
          />
          <div>
            <div className="text-sm font-semibold text-slate-100">
              {originInfo.title}
            </div>
            <div className="text-[11px] text-slate-400">
              {originInfo.subtitle}
            </div>
            <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
              {originInfo.detail}
            </p>
          </div>
        </div>
      </div>

      {/* Optical Emission Spectrum */}
      <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3.5">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {t.labels.emissionSpectrum}
          </h2>
          {element.emissionLinesNm && (
            <span className="font-mono-tabular text-[10px] text-slate-400">
              380–750 nm
            </span>
          )}
        </div>
        {element.emissionLinesNm && element.emissionLinesNm.length > 0 ? (
          <div>
            <div className="relative h-9 w-full rounded bg-[#020307] border border-white/10 overflow-hidden">
              {element.emissionLinesNm.map((nm) => {
                const pos = Math.min(99, Math.max(1, ((nm - 380) / (750 - 380)) * 100));
                const col = wavelengthNmToColor(nm);
                return (
                  <div
                    key={nm}
                    title={`${nm} nm`}
                    style={{
                      left: `${pos}%`,
                      backgroundColor: col,
                      boxShadow: `0 0 8px ${col}`,
                    }}
                    className="absolute top-0 bottom-0 w-[2.5px]"
                  />
                );
              })}
            </div>
            <div className="flex flex-wrap gap-x-2.5 gap-y-1 mt-2 font-mono-tabular text-[10px] text-slate-400">
              {element.emissionLinesNm.map((nm) => (
                <span key={nm}>{nm} nm</span>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-400">{t.labels.noSpectrumData}</p>
        )}
      </div>

      {/* Discovery Card */}
      <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
          {t.labels.discovery}
        </h2>
        <div className="flex items-center justify-between text-xs text-slate-300 mb-1.5">
          <span>{element.discoverer}</span>
          <span className="font-mono-tabular text-slate-200">
            {element.discoveryYearLabel}
          </span>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          {element.discoveryStory}
        </p>
      </div>

      {/* Factual safety note if applicable */}
      {element.hazardNote && (
        <div className="rounded-lg border border-amber-400/25 bg-amber-400/[0.06] p-3 flex items-start gap-2.5 text-xs text-amber-100/90">
          <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
          <span>{element.hazardNote}</span>
        </div>
      )}
    </div>
  );

  const atomControlsDock = (
    <div className="rounded-lg border border-white/15 bg-[#090D18]/92 px-3.5 py-2.5 space-y-2.5 shadow-xl">
      {/* Top row: Bohr vs Orbitals + Phase readout */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="inline-flex rounded-md bg-white/[0.05] p-0.5 border border-white/10"
          role="group"
          aria-label="Atomic model mode"
        >
          <button
            type="button"
            onClick={() => setAtomViewMode('bohr')}
            className={`px-3 py-1 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              atomViewMode === 'bohr'
                ? 'bg-white/15 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {t.labels.bohrModel}
          </button>
          <button
            type="button"
            onClick={() => setAtomViewMode('orbitals')}
            className={`px-3 py-1 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              atomViewMode === 'orbitals'
                ? 'bg-white/15 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {t.labels.orbitalClouds}
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-400">{t.labels.phaseAtTemp}:</span>
          <span
            className="font-medium"
            style={{ color: palette.accent }}
            data-testid="phase-readout"
          >
            {t.phases[phaseInfo.phase]}
          </span>
        </div>
      </div>

      {/* Temperature slider 0..6000 K with MP/BP tick markers */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-xs">
          <label
            htmlFor="temperature-slider"
            className="text-slate-400"
          >
            {t.labels.temperature}
          </label>
          <div className="font-mono-tabular text-slate-200 flex items-center gap-2">
            <span>{Math.round(temperatureK)} K</span>
            <span className="text-slate-400">({tempC} °C)</span>
          </div>
        </div>

        <div className="relative pt-2 pb-1">
          {/* Melting and Boiling marker ticks */}
          {mpPercent !== null && (
            <button
              type="button"
              onClick={() => setTemperatureK(element.meltingPointK!)}
              style={{ left: `${mpPercent}%` }}
              title={`Melting point: ${element.meltingPointK} K`}
              className="absolute top-0 -translate-x-1/2 text-[9px] font-mono-tabular text-cyan-300 hover:text-white cursor-pointer"
            >
              Tm
            </button>
          )}
          {bpPercent !== null && (
            <button
              type="button"
              onClick={() => setTemperatureK(element.boilingPointK!)}
              style={{ left: `${bpPercent}%` }}
              title={`Boiling point: ${element.boilingPointK} K`}
              className="absolute top-0 -translate-x-1/2 text-[9px] font-mono-tabular text-amber-300 hover:text-white cursor-pointer"
            >
              Tb
            </button>
          )}
          <input
            id="temperature-slider"
            type="range"
            min={0}
            max={6000}
            step={1}
            value={Math.round(temperatureK)}
            onChange={(e) => setTemperatureK(Number(e.target.value))}
            className="w-full accent-amber-400 cursor-pointer"
          />
        </div>

        {(phaseInfo.noteKey || phaseInfo.note) && (
          <div className="text-[11px] text-slate-300">
            {phaseInfo.noteKey ? t.labels[phaseInfo.noteKey] : phaseInfo.note}
          </div>
        )}
        <p className="text-[11px] text-slate-400 leading-relaxed pt-0.5 border-t border-white/8">
          {t.labels.clusterExplanation}
        </p>
      </div>
    </div>
  );

  const fallbackAtom2D = (
    <div className="w-full h-full flex items-center justify-center relative">
      <div
        className="w-40 h-40 rounded-full border flex items-center justify-center"
        style={{
          borderColor: palette.border,
          background: `radial-gradient(circle, ${palette.glow} 0%, rgba(5,7,13,0.9) 72%)`,
        }}
      >
        <span className="font-display text-4xl font-semibold text-white">
          {element.symbol}
        </span>
      </div>
    </div>
  );

  return (
    <motion.div
      ref={dialogRef}
      layoutId={reducedMotion ? undefined : `element-card-${element.atomicNumber}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reducedMotion ? 0.15 : 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 bg-[#05070D] flex flex-col overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`${element.name} detail view`}
      data-testid="element-detail-view"
      onTouchStart={(e) => {
        if (e.touches.length === 1) {
          touchStartXRef.current = e.touches[0].clientX;
        }
      }}
      onTouchEnd={(e) => {
        if (touchStartXRef.current === null || e.changedTouches.length !== 1) return;
        const dx = e.changedTouches[0].clientX - touchStartXRef.current;
        touchStartXRef.current = null;
        if (Math.abs(dx) > 75) {
          if (dx > 0) goPrev();
          else goNext();
        }
      }}
    >
      {/* Top Bar inside Element Experience */}
      <div className="h-14 shrink-0 border-b border-white/10 px-4 lg:px-6 flex items-center justify-between gap-4 bg-[#060912]">
        <button
          type="button"
          onClick={() => selectElement(null)}
          className="min-h-[40px] px-3 rounded-md border border-white/12 bg-white/[0.04] hover:bg-white/[0.1] text-xs font-medium text-slate-200 flex items-center gap-2 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.labels.backToTable}</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={goPrev}
            aria-label={t.labels.previousElement}
            className="w-10 h-10 rounded-md border border-white/12 bg-white/[0.04] hover:bg-white/[0.1] flex items-center justify-center text-slate-200 cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="px-3 text-center min-w-[120px]">
            <span className="font-mono-tabular text-xs text-slate-400">
              {String(element.atomicNumber).padStart(3, '0')} · {element.symbol}
            </span>
          </div>
          <button
            type="button"
            onClick={goNext}
            aria-label={t.labels.nextElement}
            className="w-10 h-10 rounded-md border border-white/12 bg-white/[0.04] hover:bg-white/[0.1] flex items-center justify-center text-slate-200 cursor-pointer transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setAskElementNumber(element.atomicNumber);
            setMode('ask');
          }}
          className="min-h-[40px] px-3 rounded-md border border-white/12 bg-white/[0.04] hover:bg-white/[0.1] text-xs font-medium text-slate-200 flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
        >
          <MessageSquare className="w-3.5 h-3.5 text-amber-300" />
          <span className="hidden sm:inline">{t.modes.ask}</span>
        </button>
      </div>

      {/* Desktop 3-Zone Layout: Metrics Left | Unobstructed 3D Atom Center | Story Right */}
      {!isMobile ? (
        <div className="flex-1 min-h-0 grid grid-cols-[330px_1fr_360px] max-w-[1600px] w-full mx-auto">
          <aside className="border-r border-white/10 p-5 overflow-y-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={element.atomicNumber}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                {detailMetrics}
              </motion.div>
            </AnimatePresence>
          </aside>

          <main className="relative min-w-0 flex flex-col justify-between">
            <div className="absolute inset-0">
              <SceneErrorBoundary fallback={fallbackAtom2D}>
                <Suspense
                  fallback={
                    <div className="w-full h-full flex items-center justify-center">
                      <div className="w-16 h-16 rounded-full border border-white/15 border-t-amber-300 animate-spin" />
                    </div>
                  }
                >
                  <Atom3DCanvas
                    element={element}
                    atomViewMode={atomViewMode}
                    temperatureK={temperatureK}
                    phase={phaseInfo.phase}
                    colorblindSafe={colorblindSafe}
                    reducedMotion={reducedMotion}
                  />
                </Suspense>
              </SceneErrorBoundary>
            </div>

            <div className="relative z-10 pointer-events-none p-4 flex justify-between items-start">
              <span className="text-[11px] text-slate-400 bg-[#05070D]/75 px-2.5 py-1 rounded border border-white/10">
                {t.labels.dragToRotate}
              </span>
              {atomViewMode === 'orbitals' && (
                <div className="flex items-center gap-3 text-[10px] font-mono-tabular bg-[#05070D]/80 px-2.5 py-1 rounded border border-white/10">
                  <span className="text-[#9ED9EA]">s</span>
                  <span className="text-[#6CB8CC]">p</span>
                  <span className="text-[#E2B857]">d</span>
                  <span className="text-[#C48A9E]">f</span>
                </div>
              )}
            </div>

            <div className="relative z-10 p-4 mt-auto max-w-[600px] w-full mx-auto space-y-2">
              <div className="pointer-events-none inline-flex items-center gap-2 text-[11px] text-slate-300 bg-[#05070D]/80 px-2.5 py-1 rounded border border-white/10">
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: palette.accent }}
                  aria-hidden="true"
                />
                <span>
                  {t.labels.clusterPreviewLabel} ·{' '}
                  <span style={{ color: palette.accent }}>
                    {t.phases[phaseInfo.phase]}
                  </span>
                </span>
              </div>
              {atomControlsDock}
            </div>
          </main>

          <aside className="border-l border-white/10 p-5 overflow-y-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={element.atomicNumber}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                {storyColumn}
              </motion.div>
            </AnimatePresence>
          </aside>
        </div>
      ) : (
        /* Mobile Layout: 3D Atom Top + Draggable Bottom Sheet */
        <div className="flex-1 min-h-0 relative flex flex-col">
          <div className="h-[44%] w-full relative shrink-0">
            <SceneErrorBoundary fallback={fallbackAtom2D}>
              <Suspense
                fallback={
                  <div className="w-full h-full flex items-center justify-center">
                    <div className="w-12 h-12 rounded-full border border-white/15 border-t-amber-300 animate-spin" />
                  </div>
                }
              >
                <Atom3DCanvas
                  element={element}
                  atomViewMode={atomViewMode}
                  temperatureK={temperatureK}
                  phase={phaseInfo.phase}
                  colorblindSafe={colorblindSafe}
                  reducedMotion={reducedMotion}
                />
              </Suspense>
            </SceneErrorBoundary>
            <div className="absolute bottom-2 left-3 z-10 pointer-events-none inline-flex items-center gap-1.5 text-[10px] text-slate-300 bg-[#05070D]/80 px-2 py-0.5 rounded border border-white/10">
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: palette.accent }}
                aria-hidden="true"
              />
              <span>
                {t.labels.clusterPreviewLabel} · {t.phases[phaseInfo.phase]}
              </span>
            </div>
          </div>

          <motion.div
            animate={{
              height: sheetExpanded ? '88%' : '58%',
            }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="mt-auto w-full rounded-t-2xl border-t border-white/15 bg-[#090D18] flex flex-col z-20 overflow-hidden"
          >
            <button
              type="button"
              onClick={() => setSheetExpanded((s) => !s)}
              className="w-full min-h-[44px] flex items-center justify-center gap-2 border-b border-white/10 text-xs text-slate-300 shrink-0"
              aria-label={sheetExpanded ? 'Collapse details' : 'Expand details'}
            >
              <span className="w-9 h-1 rounded-full bg-white/25" />
              {sheetExpanded ? (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronUp className="w-4 h-4 text-slate-400" />
              )}
            </button>

            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              {atomControlsDock}
              {detailMetrics}
              {storyColumn}
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
}
