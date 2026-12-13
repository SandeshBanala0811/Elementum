import { useEffect, useRef, useState } from 'react';
import { Check, SkipForward } from 'lucide-react';
import { ELEMENTS } from '../data/elements';
import type { ElementData } from '../data/types';
import { useTranslations } from '../i18n';
import { useElementumStore } from '../store/useElementumStore';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { playMilestoneChord } from '../utils/audio';

export interface QuizChallenge {
  target: ElementData;
  kind?: 'symbol' | 'name' | 'period-mass' | 'clue';
  prompt: string;
  hint: string;
}

export function generateChallenge(streak: number, excludeZ?: number): QuizChallenge {
  const pool = ELEMENTS.filter(
    (e) => e.atomicNumber <= (streak >= 5 ? 92 : 54) && e.atomicNumber !== excludeZ
  );
  const target = pool[Math.floor(Math.random() * pool.length)] ?? ELEMENTS[78];

  if (streak < 3) {
    const useSymbol = Math.random() > 0.5;
    return {
      target,
      kind: useSymbol ? 'symbol' : 'name',
      prompt: useSymbol
        ? `Locate the element with symbol "${target.symbol}"`
        : `Locate ${target.name} on the table`,
      hint: `Period ${target.period}${target.group ? ` · Group ${target.group}` : ''}`,
    };
  }

  if (streak < 6) {
    return {
      target,
      kind: 'period-mass',
      prompt: `Find the ${target.category.replace(/-/g, ' ')} in Period ${target.period} with atomic mass ~${Math.round(
        target.atomicMass ?? target.massNumberFallback ?? target.atomicNumber * 2
      )} u`,
      hint: `Electron shells: ${target.shells.join(' · ')}`,
    };
  }

  const clue = target.whereYouMeetIt[0];
  return {
    target,
    kind: 'clue',
    prompt: clue
      ? `Clue: ${clue.detail}`
      : `Locate atomic number ${target.atomicNumber} (${target.phaseSTP} at STP)`,
    hint: `Discovered ${target.discoveryYearLabel} · Block ${target.block.toUpperCase()}`,
  };
}

interface QuizPanelProps {
  challenge: QuizChallenge;
  feedback: 'idle' | 'correct' | 'wrong';
  lastPicked: ElementData | null;
  streak: number;
  onNext: () => void;
}

export function QuizPanel({
  challenge,
  feedback,
  lastPicked,
  streak,
  onNext,
}: QuizPanelProps) {
  const bestQuizStreak = useElementumStore((s) => s.bestQuizStreak);
  const audioEnabled = useElementumStore((s) => s.audioEnabled);
  const language = useElementumStore((s) => s.language);
  const t = useTranslations(language);
  const reducedMotion = useReducedMotion();

  const [elapsedSec, setElapsedSec] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const confettiRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    setElapsedSec(0);
    setShowHint(false);
    const id = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [challenge]);

  // Trigger milestone confetti + vortex pulse on streak milestones (3, 5, 10, 15, ...)
  useEffect(() => {
    if (
      feedback === 'correct' &&
      streak > 0 &&
      (streak === 3 || streak % 5 === 0) &&
      !reducedMotion
    ) {
      if (streak % 5 === 0) {
        playMilestoneChord(audioEnabled);
      }
      const canvas = confettiRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      canvas.width = window.innerWidth;
      canvas.height = 240;

      const particles = Array.from({ length: 48 }, () => ({
        x: canvas.width * (0.25 + Math.random() * 0.5),
        y: 60,
        vx: (Math.random() - 0.5) * 8,
        vy: -Math.random() * 7 - 2,
        size: 3 + Math.random() * 4,
        color: ['#E2B857', '#6CB8CC', '#98B47E', '#C48A9E'][
          Math.floor(Math.random() * 4)
        ],
      }));

      let frame = 0;
      let raf = 0;
      const draw = () => {
        frame++;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (const p of particles) {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.25;
          ctx.fillStyle = p.color;
          ctx.globalAlpha = Math.max(0, 1 - frame / 65);
          ctx.fillRect(p.x, p.y, p.size, p.size * 0.6);
        }
        if (frame < 65) {
          raf = requestAnimationFrame(draw);
        } else {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
      };
      raf = requestAnimationFrame(draw);
      return () => cancelAnimationFrame(raf);
    }
  }, [feedback, streak, audioEnabled, reducedMotion]);

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 pb-3 relative">
      <canvas
        ref={confettiRef}
        className="pointer-events-none fixed top-14 left-0 right-0 z-50 h-60 w-full"
        aria-hidden="true"
      />

      <div className="rounded-lg border border-white/12 bg-[#0A0E1A]/92 p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-3 text-[11px] text-slate-400">
            <span className="uppercase tracking-wider font-semibold text-amber-200">
              {t.labels.quizTitle}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{elapsedSec}s</span>
            {showHint && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-cyan-200">{challenge.hint}</span>
              </>
            )}
          </div>
          <p className="text-sm sm:text-base font-medium text-white">
            {challenge.kind === 'symbol'
              ? `${t.labels.quizPromptSymbol} "${challenge.target.symbol}"`
              : challenge.kind === 'name'
              ? `${t.labels.quizPromptName} ${
                  t.elementNames[challenge.target.atomicNumber] ?? challenge.target.name
                }`
              : challenge.prompt}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {/* Feedback badge */}
          {feedback === 'correct' && (
            <span className="text-xs font-medium text-emerald-300 flex items-center gap-1.5">
              <Check className="w-4 h-4" />
              {t.labels.quizCorrect}: {challenge.target.symbol} (
              {t.elementNames[challenge.target.atomicNumber] ?? challenge.target.name})
            </span>
          )}
          {feedback === 'wrong' && lastPicked && (
            <span className="text-xs text-rose-300">
              {lastPicked.symbol} (
              {t.elementNames[lastPicked.atomicNumber] ?? lastPicked.name}) — {t.labels.quizTryAgain}
            </span>
          )}

          {/* Streak counters */}
          <div className="flex items-center gap-3 px-3 py-1.5 rounded bg-white/[0.04] border border-white/10 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">{t.labels.quizStreak}</span>
              <span className="font-mono-tabular font-semibold text-amber-200">
                {streak}
              </span>
            </div>
            <span className="text-white/15">|</span>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">{t.labels.quizBestStreak}</span>
              <span className="font-mono-tabular font-semibold text-slate-100">
                {bestQuizStreak}
              </span>
            </div>
          </div>

          {!showHint && feedback !== 'correct' && (
            <button
              type="button"
              onClick={() => setShowHint(true)}
              className="px-3 py-1.5 rounded border border-white/12 bg-white/[0.04] hover:bg-white/[0.08] text-xs text-slate-300 cursor-pointer"
            >
              {t.labels.quizHint}
            </button>
          )}

          <button
            type="button"
            onClick={onNext}
            className="px-3 py-1.5 rounded border border-white/15 bg-white/10 hover:bg-white/15 text-xs font-medium text-white flex items-center gap-1.5 cursor-pointer"
          >
            <span>{t.labels.quizNextChallenge}</span>
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
