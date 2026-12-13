import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useElementumStore } from '../store/useElementumStore';
import { useTranslations } from '../i18n';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { playIntroSwell } from '../utils/audio';
import { SceneErrorBoundary } from './SceneErrorBoundary';
import HydrogenIntroCanvas from '../scenes/HydrogenIntroCanvas';

interface IntroOverlayProps {
  onMaterializeProgress: (maxZ: number) => void;
}

const NOBLE_GASES = new Set([2, 10, 18, 36, 54, 86, 118]);
const WORDMARK_LETTERS = ['E', 'l', 'e', 'm', 'e', 'n', 't', 'u', 'm'];

export function IntroOverlay({ onMaterializeProgress }: IntroOverlayProps) {
  const introStage = useElementumStore((s) => s.introStage);
  const introRunId = useElementumStore((s) => s.introRunId);
  const setIntroStage = useElementumStore((s) => s.setIntroStage);
  const skipIntro = useElementumStore((s) => s.skipIntro);
  const language = useElementumStore((s) => s.language);
  const t = useTranslations(language);
  const reducedMotion = useReducedMotion();

  const [pointVisible, setPointVisible] = useState(false);
  const [hydrogenVisible, setHydrogenVisible] = useState(false);
  const [hydrogenDone, setHydrogenDone] = useState(false);
  const [pullingBack, setPullingBack] = useState(false);
  const [counter, setCounter] = useState(1);
  const [noblePulse, setNoblePulse] = useState(false);
  const [showWordmark, setShowWordmark] = useState(false);

  useEffect(() => {
    if (useElementumStore.getState().introStage === 'settled') {
      onMaterializeProgress(118);
      return;
    }

    if (reducedMotion) {
      onMaterializeProgress(118);
      setShowWordmark(true);
      const timer = window.setTimeout(() => {
        setIntroStage('settled');
      }, 650);
      return () => window.clearTimeout(timer);
    }

    setPointVisible(false);
    setHydrogenVisible(false);
    setHydrogenDone(false);
    setPullingBack(false);
    setCounter(1);
    setNoblePulse(false);
    setShowWordmark(false);
    onMaterializeProgress(0);

    playIntroSwell(useElementumStore.getState().audioEnabled);

    const startTime = performance.now();
    let rafId = 0;
    let lastNoble = 0;
    let lastReportedZ = 0;
    let nobleTimer = 0;

    const tPoint = window.setTimeout(() => setPointVisible(true), 40);
    const tHydrogen = window.setTimeout(() => setHydrogenVisible(true), 480);
    const tMaterialize = window.setTimeout(() => {
      setPullingBack(true);
      setIntroStage('materializing');
    }, 1500);
    const tHydrogenUnmount = window.setTimeout(() => {
      setHydrogenDone(true);
    }, 2350);

    const tSweep = window.setTimeout(() => {
      setShowWordmark(true);
      onMaterializeProgress(118);
      setCounter(118);
      setIntroStage('sweep');
    }, 5000);

    const tSettle = window.setTimeout(() => {
      setIntroStage('settled');
    }, 6500);

    const tick = (now: number) => {
      const elapsedSec = (now - startTime) / 1000;
      if (elapsedSec >= 1.5 && elapsedSec < 5.0) {
        const progress = Math.min(1, (elapsedSec - 1.5) / 3.45);
        // Musical period-paced easing from 001 -> 118
        const eased = Math.pow(progress, 0.76);
        const currentZ = Math.max(1, Math.min(118, Math.round(1 + eased * 117)));

        if (currentZ !== lastReportedZ) {
          lastReportedZ = currentZ;
          setCounter(currentZ);
          onMaterializeProgress(currentZ);

          // Trigger brief pulse when crossing a Noble Gas milestone
          for (const ng of NOBLE_GASES) {
            if (currentZ >= ng && lastNoble < ng) {
              lastNoble = ng;
              setNoblePulse(true);
              window.clearTimeout(nobleTimer);
              nobleTimer = window.setTimeout(() => setNoblePulse(false), 180);
            }
          }
        }
      }
      if (elapsedSec < 5.05) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(nobleTimer);
      window.clearTimeout(tPoint);
      window.clearTimeout(tHydrogen);
      window.clearTimeout(tMaterialize);
      window.clearTimeout(tHydrogenUnmount);
      window.clearTimeout(tSweep);
      window.clearTimeout(tSettle);
    };
  }, [introRunId, reducedMotion, onMaterializeProgress, setIntroStage]);

  if (introStage === 'settled') return null;

  return (
    <div
      className="fixed inset-0 z-40 pointer-events-none flex flex-col items-center justify-center"
      data-testid="intro-overlay"
    >
      {/* Pure black backdrop during 0.0s -> 1.5s, then dissolves into soft volumetric depth */}
      <motion.div
        className="absolute inset-0 bg-[#05070D]"
        initial={{ opacity: 1 }}
        animate={{
          opacity: pullingBack || reducedMotion ? 0 : 1,
        }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
      />

      {/* Soft volumetric nebula glow & optical lens vignette during reveal */}
      <div
        className="absolute inset-0 transition-opacity duration-700"
        style={{
          opacity: pullingBack ? 1 : 0.45,
          background:
            'radial-gradient(ellipse 68% 48% at 50% 48%, rgba(108,184,204,0.08) 0%, rgba(226,184,87,0.04) 38%, rgba(5,7,13,0.72) 100%)',
        }}
        aria-hidden="true"
      />

      {/* 0.0s Point of Light */}
      <AnimatePresence>
        {pointVisible && !hydrogenVisible && !reducedMotion && (
          <motion.div
            initial={{ opacity: 0, scale: 0.3 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.8 }}
            transition={{ duration: 0.45 }}
            className="relative z-10 w-3 h-3 rounded-full bg-cyan-200 shadow-[0_0_44px_14px_rgba(126,207,226,0.75)]"
          />
        )}
      </AnimatePresence>

      {/* Pre-mounted 3D Hydrogen Atom (warms up during 0.0-0.48s, fades in smoothly, pulls back at 1.5s) */}
      {!hydrogenDone && !showWordmark && !reducedMotion && (
        <motion.div
          className="absolute inset-0 z-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: hydrogenVisible && !pullingBack ? 1 : 0 }}
          transition={{ duration: pullingBack ? 0.75 : 0.45 }}
        >
          <SceneErrorBoundary
            fallback={
              <div className="w-full h-full flex items-center justify-center">
                <div className="w-24 h-24 rounded-full bg-cyan-400/20 border border-cyan-300/40 shadow-[0_0_60px_rgba(108,184,204,0.35)]" />
              </div>
            }
          >
            <HydrogenIntroCanvas pullingBack={pullingBack} />
          </SceneErrorBoundary>
          {hydrogenVisible && !pullingBack && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15, duration: 0.4 }}
              className="absolute bottom-24 left-1/2 -translate-x-1/2 text-center"
            >
              <span className="font-mono-tabular text-xs tracking-widest text-cyan-200/85 uppercase">
                001 · Hydrogen · 1s¹
              </span>
            </motion.div>
          )}
        </motion.div>
      )}

      {/* 1.5s -> 5.0s Accelerating Counter -> Letter-by-letter Wordmark */}
      {pullingBack && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-30 text-center">
          <AnimatePresence mode="wait">
            {!showWordmark ? (
              <motion.div
                key="counter"
                initial={{ opacity: 0, y: 6 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  scale: noblePulse ? 1.09 : 1,
                }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{ duration: 0.16 }}
                className={`font-mono-tabular text-3xl sm:text-4xl font-light tracking-[0.22em] transition-colors ${
                  noblePulse ? 'text-amber-200 drop-shadow-[0_0_18px_rgba(226,184,87,0.55)]' : 'text-slate-200'
                }`}
              >
                {String(counter).padStart(3, '0')}
              </motion.div>
            ) : (
              <motion.div
                key="wordmark"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col items-center gap-1 bg-[#05070D]/85 px-7 py-2.5 rounded-lg border border-white/12 shadow-2xl"
              >
                <span className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white flex items-center">
                  {WORDMARK_LETTERS.map((ch, idx) => (
                    <motion.span
                      key={idx}
                      initial={{
                        opacity: 0,
                        y: 6,
                        filter: idx === 0 ? 'drop-shadow(0 0 14px rgba(226,184,87,0.9))' : 'none',
                      }}
                      animate={{
                        opacity: 1,
                        y: 0,
                        filter: 'drop-shadow(0 0 0px rgba(226,184,87,0))',
                      }}
                      transition={{
                        delay: idx * 0.04,
                        duration: 0.28,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className={idx === 0 ? 'text-amber-200' : 'text-white'}
                    >
                      {ch}
                    </motion.span>
                  ))}
                </span>
                <span className="text-xs sm:text-sm text-slate-300">
                  {t.tagline}
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* 5.0s Single Light Sweep across the table */}
      {introStage === 'sweep' && !reducedMotion && (
        <div className="absolute inset-0 overflow-hidden z-20 pointer-events-none">
          <div className="animate-table-sweep w-56 h-full bg-gradient-to-r from-transparent via-amber-200/22 to-transparent" />
        </div>
      )}

      {/* Skip button */}
      <button
        type="button"
        onClick={skipIntro}
        className="pointer-events-auto fixed bottom-6 right-6 z-50 min-h-[44px] px-5 py-2 rounded-md border border-white/20 bg-[#0D1322]/90 hover:bg-[#161F36] text-xs font-medium text-slate-200 transition-colors cursor-pointer"
        aria-label={t.skipIntro}
      >
        {t.skipIntro}
      </button>
    </div>
  );
}
