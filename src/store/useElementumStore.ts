import { create } from 'zustand';
import type {
  AppMode,
  ElementCategory,
  LanguageCode,
  TrendProperty,
} from '../data/types';

export type IntroStage =
  | 'black'
  | 'hydrogen'
  | 'materializing'
  | 'sweep'
  | 'settled';

const STREAK_STORAGE_KEY = 'elementum_best_streak_v1';
const INTRO_SESSION_KEY = 'elementum_intro_seen_v1';

// In-memory fallback when sessionStorage is blocked in sandboxed iframes
let memoryIntroSeen = false;

function readInitialBestStreak(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(STREAK_STORAGE_KEY);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function shouldSkipIntroOnLoad(): boolean {
  if (typeof window === 'undefined') return true;
  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1' || params.get('skipIntro') === '1') {
    return true;
  }
  if (memoryIntroSeen) return true;
  try {
    return window.sessionStorage.getItem(INTRO_SESSION_KEY) === '1';
  } catch {
    return memoryIntroSeen;
  }
}

export function markIntroSeenInSession(): void {
  memoryIntroSeen = true;
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
  } catch {
    // Fallback already recorded in memoryIntroSeen
  }
}

interface ElementumState {
  introStage: IntroStage;
  introRunId: number;
  introSkipped: boolean;
  mode: AppMode;
  selectedElementNumber: number | null;
  hoveredCategory: ElementCategory | null;
  hoveredElementNumber: number | null;
  temperatureK: number;
  atomViewMode: 'bohr' | 'orbitals';
  trendProperty: TrendProperty;
  trendAxisSelection: { kind: 'period' | 'group'; index: number } | null;
  timelineYear: number;
  comparePair: [number, number];
  commandOpen: boolean;
  aboutOpen: boolean;
  askElementNumber: number;
  language: LanguageCode;
  colorblindSafe: boolean;
  audioEnabled: boolean;
  bestQuizStreak: number;
  showTryGoldHint: boolean;

  setIntroStage: (stage: IntroStage) => void;
  skipIntro: () => void;
  replayIntro: () => void;
  setMode: (mode: AppMode) => void;
  selectElement: (atomicNumber: number | null) => void;
  setHoveredCategory: (cat: ElementCategory | null) => void;
  setHoveredElementNumber: (atomicNumber: number | null) => void;
  setTemperatureK: (tempK: number) => void;
  setAtomViewMode: (view: 'bohr' | 'orbitals') => void;
  setTrendProperty: (prop: TrendProperty) => void;
  setTrendAxisSelection: (
    sel: { kind: 'period' | 'group'; index: number } | null
  ) => void;
  setTimelineYear: (year: number) => void;
  setCompareSlot: (slot: 0 | 1, atomicNumber: number) => void;
  setCommandOpen: (open: boolean) => void;
  setAboutOpen: (open: boolean) => void;
  setAskElementNumber: (atomicNumber: number) => void;
  setLanguage: (lang: LanguageCode) => void;
  toggleColorblindSafe: () => void;
  toggleAudio: () => void;
  updateBestStreak: (streak: number) => void;
  dismissGoldHint: () => void;
}

const skipInitial = shouldSkipIntroOnLoad();

export const useElementumStore = create<ElementumState>((set, get) => ({
  introStage: skipInitial ? 'settled' : 'black',
  introRunId: 1,
  introSkipped: skipInitial,
  mode: 'table',
  selectedElementNumber: null,
  hoveredCategory: null,
  hoveredElementNumber: null,
  temperatureK: 298.15,
  atomViewMode: 'bohr',
  trendProperty: 'electronegativity',
  trendAxisSelection: { kind: 'period', index: 4 },
  timelineYear: 2016,
  comparePair: [29, 79],
  commandOpen: false,
  aboutOpen: false,
  askElementNumber: 79,
  language: 'en',
  colorblindSafe: false,
  audioEnabled: false,
  bestQuizStreak: readInitialBestStreak(),
  showTryGoldHint: true,

  setIntroStage: (introStage) => {
    if (introStage === 'settled') {
      markIntroSeenInSession();
    }
    set({ introStage });
  },

  skipIntro: () => {
    markIntroSeenInSession();
    set({ introStage: 'settled', introSkipped: true });
  },

  replayIntro: () => {
    set((state) => ({
      introStage: 'black',
      introRunId: state.introRunId + 1,
      introSkipped: false,
      selectedElementNumber: null,
      mode: 'table',
      showTryGoldHint: true,
    }));
  },

  setMode: (mode) =>
    set({
      mode,
      selectedElementNumber: null,
    }),

  selectElement: (atomicNumber) =>
    set((state) => ({
      selectedElementNumber: atomicNumber,
      temperatureK: 298.15,
      showTryGoldHint:
        atomicNumber !== null ? false : state.showTryGoldHint,
    })),

  setHoveredCategory: (hoveredCategory) => set({ hoveredCategory }),
  setHoveredElementNumber: (hoveredElementNumber) => set({ hoveredElementNumber }),
  setTemperatureK: (temperatureK) => set({ temperatureK }),
  setAtomViewMode: (atomViewMode) => set({ atomViewMode }),
  setTrendProperty: (trendProperty) => set({ trendProperty }),
  setTrendAxisSelection: (trendAxisSelection) => set({ trendAxisSelection }),
  setTimelineYear: (timelineYear) => set({ timelineYear }),

  setCompareSlot: (slot, atomicNumber) => {
    const pair: [number, number] = [...get().comparePair] as [number, number];
    pair[slot] = atomicNumber;
    set({ comparePair: pair });
  },

  setCommandOpen: (commandOpen) => set({ commandOpen }),
  setAboutOpen: (aboutOpen) => set({ aboutOpen }),
  setAskElementNumber: (askElementNumber) => set({ askElementNumber }),
  setLanguage: (language) => set({ language }),
  toggleColorblindSafe: () =>
    set((s) => ({ colorblindSafe: !s.colorblindSafe })),
  toggleAudio: () => set((s) => ({ audioEnabled: !s.audioEnabled })),

  updateBestStreak: (streak) => {
    const current = get().bestQuizStreak;
    if (streak > current) {
      try {
        window.localStorage.setItem(STREAK_STORAGE_KEY, String(streak));
      } catch {
        // Ignore storage error
      }
      set({ bestQuizStreak: streak });
    }
  },

  dismissGoldHint: () => set({ showTryGoldHint: false }),
}));
