import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { ELEMENT_BY_NUMBER } from '../data/elements';
import { useTranslations } from '../i18n';
import { useElementumStore, type IntroStage } from '../store/useElementumStore';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { playIntroSwell } from '../utils/audio';
import HydrogenIntroCanvas from '../scenes/HydrogenIntroCanvas';

interface IntroOverlayProps {
  onMaterializeProgress: (count: number, noblePulseZ: number | null) => void;
}

const WORDMARK_LETTERS = ['E', 'l', 'e', 'm', 'e', 'n', 't', 'u', 'm'];
const NOBLE_GASES = new Set([2, 10, 18, 36, 54, 86, 118]);

/**
 * Restored original Elementum intro sequence (< 7.5s):
 * 0.0s: Black + point of light + optional soft audio swell
 * 0.5s: Continuous 3D Hydrogen atom
 * 1.5s: Camera pulls back while elements 1..118 materialize row-by-row with accelerating counter
 * 5.0s: Light sweep + letter-by-letter "Elementum" wordmark & tagline
 * 6.5s: Settles into interactive periodic table with "Try Gold" pulsing on Au
 */
export function IntroOverlay({ onMaterializeProgress }: IntroOverlayProps) {
  const introStage = useElementumStore((s) => s.introStage);
  const introRunId = useElementumStore((s) => s.introRunId);
  const setIntroStage = useElementumStore((s) => s.setIntroStage);
  const skipIntro = useElementumStore((s) => s.skipIntro);
  const audioEnabled = useElementumStore((s) => s.audioEnabled);
  const toggleAudio = useElementumStore((s) => s.toggleAudio);
  const language = useElementumStore((s) => s.language);
  const t = useTranslations(language);
  const reducedMotion = useReducedMotion();

  const [displayZ, setDisplayZ] = useState(1);
  const [pointOpacity, setPointOpacity] = useState(0);
  const [sweepActive, setSweepActive] = useState(false);
  const [showWordmark, setShowWordmark] = useState(false);
  const [announcedLoaded, setAnnouncedLoaded] = useState(false);

  const progressCbRef = useRef(onMaterializeProgress);
  useEffect(() => {
    progressCbRef.current = onMaterializeProgress;
  }, [onMaterializeProgress]);

  const handleSkip = useCallback(() => {
    progressCbRef.current(118, null);
    setSweepActive(false);
    setShowWordmark(false);
    setAnnouncedLoaded(true);
    skipIntro();
  }, [skipIntro]);

  // Escape key skips the intro cleanly
  useEffect(() => {
    if (introStage === 'settled') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSkip, introStage]);

  // Master rAF intro sequence
  useEffect(() => {
    if (useElementumStore.getState().introStage === 'settled') {
      progressCbRef.current(118, null);
      return;
    }

    setDisplayZ(1);
    setPointOpacity(0);
    setSweepActive(false);
    setShowWordmark(false);
    setAnnouncedLoaded(false);
    progressCbRef.current(0, null);

    if (useElementumStore.getState().audioEnabled) {
      playIntroSwell(true);
    }

    // Reduced-motion fast fade (~0.65s)
    if (reducedMotion) {
      setIntroStage('sweep');
      setShowWordmark(true);
      progressCbRef.current(118, null);
      const timer = window.setTimeout(() => {
        setShowWordmark(false);
        setAnnouncedLoaded(true);
        setIntroStage('settled');
      }, 650);
      return () => window.clearTimeout(timer);
    }

    let rafId = 0;
    let active = true;
    const startMs = performance.now();
    let lastStage: IntroStage = 'black';
    let lastZ = 0;
    let lastNobleZ: number | null = null;
    let prewarmed = false;
    let sweepStarted = false;

    const tick = (nowMs: number) => {
      const store = useElementumStore.getState();
      if (!active || store.introSkipped || store.introStage === 'settled') {
        active = false;
        return;
      }
      const elapsed = (nowMs - startMs) / 1000;

      // Determine phase:
      // 0.0 - 0.5s: black + point of light
      // 0.5 - 1.5s: hydrogen
      // 1.5 - 5.0s: materializing (1 -> 118)
      // 5.0 - 6.6s: sweep + wordmark reveal
      // 6.6s+: settled
      let nextStage: IntroStage = 'black';
      if (elapsed >= 6.6) nextStage = 'settled';
      else if (elapsed >= 5.0) nextStage = 'sweep';
      else if (elapsed >= 1.5) nextStage = 'materializing';
      else if (elapsed >= 0.5) nextStage = 'hydrogen';

      if (elapsed < 0.45) {
        setPointOpacity(Math.min(1, elapsed / 0.35));
      } else if (elapsed < 0.75) {
        setPointOpacity(Math.max(0, 1 - (elapsed - 0.45) / 0.3));
      } else {
        setPointOpacity(0);
      }

      if (nextStage !== lastStage) {
        lastStage = nextStage;
        setIntroStage(nextStage);
      }

      // Pre-warm Atom3DCanvas during materialization so first element click is instant
      if (elapsed >= 1.6 && !prewarmed) {
        prewarmed = true;
        void import('../scenes/Atom3DCanvas');
      }

      // 1.5s -> 5.0s: accelerating 1 -> 118 counter & row-staggered tile reveal
      if (elapsed >= 1.5 && elapsed < 5.0) {
        const u = Math.min(1, (elapsed - 1.5) / 3.5);
        // Accelerating drum-roll ease-in curve
        const eased = Math.pow(u, 1.45);
        const z = Math.min(118, Math.max(1, Math.floor(1 + eased * 117)));
        if (z !== lastZ) {
          lastZ = z;
          setDisplayZ(z);
          if (NOBLE_GASES.has(z)) {
            lastNobleZ = z;
          }
          progressCbRef.current(z, lastNobleZ);
        }
      } else if (elapsed >= 5.0 && lastZ < 118) {
        lastZ = 118;
        setDisplayZ(118);
        progressCbRef.current(118, 118);
      }

      // 5.0s: light sweep + letter-by-letter wordmark reveal
      if (elapsed >= 5.0 && !sweepStarted) {
        sweepStarted = true;
        setSweepActive(true);
        setShowWordmark(true);
      }

      if (elapsed >= 6.6) {
        setSweepActive(false);
        setShowWordmark(false);
        setAnnouncedLoaded(true);
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      active = false;
      cancelAnimationFrame(rafId);
    };
  }, [introRunId, reducedMotion, setIntroStage]);

  const currentEl = ELEMENT_BY_NUMBER[displayZ];

  return (
    <>
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcedLoaded ? t.periodicTableLoaded : ''}
      </div>

      {introStage !== 'settled' && (
        <div
          className="fixed inset-0 z-40 pointer-events-none"
          data-testid="intro-overlay"
        >
          {/* Skip & Audio Controls */}
          <div className="fixed bottom-6 right-6 z-50 flex flex-row-reverse items-center gap-2.5 pointer-events-auto">
            <button
              type="button"
              onClick={handleSkip}
              className="min-h-[44px] px-5 py-2 rounded-md border border-white/20 bg-[#0B101E]/90 hover:bg-[#151E34] text-xs font-medium text-slate-100 transition-colors cursor-pointer"
              aria-label={t.skipIntro}
              data-testid="intro-skip-button"
            >
              {t.skipIntro}
            </button>

            <button
              type="button"
              onClick={toggleAudio}
              aria-pressed={audioEnabled}
              aria-label={t.labels.soundEffects}
              title={t.labels.soundEffects}
              className={`min-h-[44px] w-[44px] rounded-md border flex items-center justify-center transition-colors cursor-pointer ${
                audioEnabled
                  ? 'border-cyan-300/45 bg-cyan-400/15 text-cyan-100'
                  : 'border-white/20 bg-[#0B101E]/90 hover:bg-[#151E34] text-slate-300'
              }`}
            >
              {audioEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* 0.0s -> 0.75s: Single point of light crossfading into Hydrogen proton */}
          {pointOpacity > 0.01 && (
            <div
              className="fixed inset-0 flex items-center justify-center"
              style={{ opacity: pointOpacity }}
            >
              <div
                className="w-3.5 h-3.5 rounded-full bg-white"
                style={{
                  boxShadow:
                    '0 0 28px 10px rgba(174, 214, 255, 0.78), 0 0 70px 24px rgba(108, 184, 204, 0.38)',
                }}
              />
            </div>
          )}

          {/* 0.0s -> 5.0s: Pre-warmed at t=0, visible at 0.5s, continuous pull-back at 1.5s */}
          {(introStage === 'black' ||
            introStage === 'hydrogen' ||
            introStage === 'materializing') &&
            !reducedMotion && (
              <div className="fixed inset-0">
                <HydrogenIntroCanvas
                  active={
                    introStage === 'hydrogen' || introStage === 'materializing'
                  }
                  pullingBack={introStage === 'materializing'}
                />
              </div>
            )}

          {/* 1.5s -> 5.0s: Thin tabular monospace counter 001 -> 118 */}
          {introStage === 'materializing' && (
            <div
              className="fixed bottom-14 left-1/2 -translate-x-1/2 flex items-baseline gap-3 px-6 py-2.5 rounded-full border border-white/10 bg-[#05070D]/80 backdrop-blur-sm"
              data-testid="intro-counter"
            >
              <span className="font-mono-tabular text-2xl sm:text-3xl font-light tracking-[0.2em] text-[#F2F5FA]">
                {String(displayZ).padStart(3, '0')}
              </span>
              <span className="font-display text-sm sm:text-base font-medium text-cyan-300 min-w-[2ch]">
                {currentEl?.symbol ?? 'H'}
              </span>
            </div>
          )}

          {/* 5.0s: Single light sweep across the table */}
          {sweepActive && !reducedMotion && (
            <div className="fixed inset-0 overflow-hidden" aria-hidden="true">
              <div className="intro-light-sweep" />
            </div>
          )}

          {/* 5.0s - 6.6s: Letter-by-letter "Elementum" wordmark + tagline */}
          {showWordmark && (
            <div className="fixed inset-0 flex flex-col items-center justify-center bg-[#05070D]/68 backdrop-blur-[2px]">
              <div
                className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-white flex items-center"
                data-testid="intro-wordmark"
              >
                {WORDMARK_LETTERS.map((ch, idx) => (
                  <span
                    key={idx}
                    className={
                      reducedMotion
                        ? 'inline-block text-[#F4F7FC]'
                        : 'inline-block intro-letter-resolve'
                    }
                    style={
                      reducedMotion
                        ? undefined
                        : {
                            animationDelay: `${idx * 28}ms`,
                            color: idx === 0 ? '#AEE6FF' : '#F4F7FC',
                            textShadow:
                              idx === 0
                                ? '0 0 30px rgba(159, 224, 255, 0.9)'
                                : '0 2px 18px rgba(5, 7, 13, 0.9)',
                          }
                    }
                  >
                    {ch}
                  </span>
                ))}
              </div>
              <p
                className={`mt-3 text-sm sm:text-base text-slate-200 tracking-wide ${
                  reducedMotion ? '' : 'intro-letter-resolve'
                }`}
                style={reducedMotion ? undefined : { animationDelay: '140ms' }}
              >
                {t.tagline}
              </p>
            </div>
          )}
        </div>
      )}
    </>
  );
}
