import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { ELEMENTS } from './data/elements';
import { validateElements } from './data/validation';
import type { AppMode, ElementData } from './data/types';
import { useElementumStore } from './store/useElementumStore';
import CosmicBackgroundCanvas from './scenes/CosmicBackgroundCanvas';
import { IntroOverlay } from './components/IntroOverlay';
import { TopBar } from './components/TopBar';
import { PeriodicTable } from './components/PeriodicTable';
import { ElementDetail } from './components/ElementDetail';
import { TrendsPanel } from './components/TrendsPanel';
import { TimelinePanel } from './components/TimelinePanel';
import { ComparePanel } from './components/ComparePanel';
import { QuizPanel, generateChallenge } from './components/QuizPanel';
import { AskElementumPanel } from './components/AskElementumPanel';
import { CommandPalette } from './components/CommandPalette';
import { AboutModal } from './components/AboutModal';
import { SceneErrorBoundary } from './components/SceneErrorBoundary';

const SHORTCUT_MODES: Record<string, AppMode> = {
  '1': 'table',
  '2': 'trends',
  '3': 'timeline',
  '4': 'compare',
  '5': 'quiz',
  '6': 'ask',
};

export default function App() {
  const introStage = useElementumStore((s) => s.introStage);
  const mode = useElementumStore((s) => s.mode);
  const setMode = useElementumStore((s) => s.setMode);
  const commandOpen = useElementumStore((s) => s.commandOpen);
  const setCommandOpen = useElementumStore((s) => s.setCommandOpen);
  const aboutOpen = useElementumStore((s) => s.aboutOpen);
  const setAboutOpen = useElementumStore((s) => s.setAboutOpen);
  const selectedElementNumber = useElementumStore(
    (s) => s.selectedElementNumber
  );
  const updateBestStreak = useElementumStore((s) => s.updateBestStreak);

  const [materializedCount, setMaterializedCount] = useState(() =>
    introStage === 'settled' ? 118 : 0
  );
  const [noblePulseZ, setNoblePulseZ] = useState<number | null>(null);

  const handleMaterializeProgress = useCallback(
    (count: number, nobleZ: number | null) => {
      setMaterializedCount(count);
      setNoblePulseZ(nobleZ);
    },
    []
  );

  // Quiz state
  const [quizStreak, setQuizStreak] = useState(0);
  const [quizChallenge, setQuizChallenge] = useState(() =>
    generateChallenge(0)
  );
  const [quizFeedback, setQuizFeedback] = useState<
    'idle' | 'correct' | 'wrong'
  >('idle');
  const [quizLastPicked, setQuizLastPicked] = useState<ElementData | null>(
    null
  );

  // Run dataset integrity validation in development
  useEffect(() => {
    if (import.meta.env.DEV) {
      const result = validateElements(ELEMENTS);
      if (result.valid) {
        console.info(
          `[Elementum] Dataset validated: ${result.totalElements}/118 elements verified.`
        );
      } else {
        console.error('[Elementum] Dataset validation errors:', result.errors);
      }
      if (result.warnings.length > 0) {
        console.warn('[Elementum] Dataset warnings:', result.warnings);
      }
    }
  }, []);

  // Pre-warm the 3D element scene once settled or materializing
  useEffect(() => {
    if (introStage === 'materializing' || introStage === 'settled') {
      void import('./scenes/Atom3DCanvas');
    }
  }, [introStage]);

  // Global keyboard shortcuts (1-6 modes, ? about, Ctrl/Cmd+K command palette)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (introStage !== 'settled') return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen(!commandOpen);
        return;
      }
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === '?' && selectedElementNumber === null && !commandOpen) {
        e.preventDefault();
        setAboutOpen(!aboutOpen);
        return;
      }
      if (selectedElementNumber !== null || commandOpen || aboutOpen) return;
      const targetMode = SHORTCUT_MODES[e.key];
      if (targetMode) {
        e.preventDefault();
        setMode(targetMode);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    aboutOpen,
    commandOpen,
    introStage,
    selectedElementNumber,
    setAboutOpen,
    setCommandOpen,
    setMode,
  ]);

  const handleQuizSelect = useCallback(
    (picked: ElementData) => {
      if (quizFeedback === 'correct') return;
      setQuizLastPicked(picked);
      if (picked.atomicNumber === quizChallenge.target.atomicNumber) {
        const nextStreak = quizStreak + 1;
        setQuizStreak(nextStreak);
        updateBestStreak(nextStreak);
        setQuizFeedback('correct');
      } else {
        setQuizStreak(0);
        setQuizFeedback('wrong');
      }
    },
    [quizChallenge, quizFeedback, quizStreak, updateBestStreak]
  );

  const handleNextChallenge = useCallback(() => {
    setQuizChallenge((prev) =>
      generateChallenge(quizStreak, prev.target.atomicNumber)
    );
    setQuizFeedback('idle');
    setQuizLastPicked(null);
  }, [quizStreak]);

  const showTableGrid =
    mode === 'table' ||
    mode === 'trends' ||
    mode === 'timeline' ||
    mode === 'quiz';

  return (
    <div
      className="min-h-screen bg-[#05070D] text-[#F2F5FA] relative flex flex-col"
      data-intro-stage={introStage}
      data-app-mode={mode}
    >
      {/* Subtle Cosmic Observatory Particle Background */}
      <SceneErrorBoundary fallback={null}>
        <CosmicBackgroundCanvas />
      </SceneErrorBoundary>

      {/* Observatory film grain */}
      <div className="fixed inset-0 z-20 film-grain opacity-75" aria-hidden="true" />

      {/* Opening Sequence (0.0s point -> 0.5s Hydrogen -> 1.5s tiles -> 5.0s sweep -> 6.6s settled) */}
      <IntroOverlay onMaterializeProgress={handleMaterializeProgress} />

      {/* Top Navigation */}
      <TopBar />

      {/* Main Content Stage */}
      <main className="relative z-10 flex-1 pt-2">
        {mode === 'trends' && <TrendsPanel />}
        {mode === 'timeline' && <TimelinePanel />}
        {mode === 'quiz' && (
          <QuizPanel
            challenge={quizChallenge}
            feedback={quizFeedback}
            lastPicked={quizLastPicked}
            streak={quizStreak}
            onNext={handleNextChallenge}
          />
        )}

        {showTableGrid && (
          <PeriodicTable
            materializedCount={materializedCount}
            noblePulseZ={noblePulseZ}
            quizOverrideSelect={mode === 'quiz' ? handleQuizSelect : undefined}
          />
        )}

        {mode === 'compare' && <ComparePanel />}
        {mode === 'ask' && <AskElementumPanel />}
      </main>

      {/* Full-Screen Element Detail Scene */}
      <AnimatePresence>
        {selectedElementNumber !== null && <ElementDetail />}
      </AnimatePresence>

      {/* Command Palette (Ctrl/Cmd + K) */}
      <CommandPalette />

      {/* About & Keyboard Shortcuts Modal (?) */}
      <AboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </div>
  );
}
