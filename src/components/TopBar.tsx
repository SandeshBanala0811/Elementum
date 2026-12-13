import {
  HelpCircle,
  Palette,
  Search,
  Volume2,
  VolumeX,
  RotateCcw,
} from 'lucide-react';
import type { AppMode, LanguageCode } from '../data/types';
import { AVAILABLE_LANGUAGES, useTranslations } from '../i18n';
import { useElementumStore } from '../store/useElementumStore';

const MODE_LIST: Array<{ id: AppMode; shortcut: string }> = [
  { id: 'table', shortcut: '1' },
  { id: 'trends', shortcut: '2' },
  { id: 'timeline', shortcut: '3' },
  { id: 'compare', shortcut: '4' },
  { id: 'quiz', shortcut: '5' },
  { id: 'ask', shortcut: '6' },
];

export function TopBar() {
  const mode = useElementumStore((s) => s.mode);
  const setMode = useElementumStore((s) => s.setMode);
  const selectElement = useElementumStore((s) => s.selectElement);
  const setCommandOpen = useElementumStore((s) => s.setCommandOpen);
  const setAboutOpen = useElementumStore((s) => s.setAboutOpen);
  const language = useElementumStore((s) => s.language);
  const setLanguage = useElementumStore((s) => s.setLanguage);
  const colorblindSafe = useElementumStore((s) => s.colorblindSafe);
  const toggleColorblindSafe = useElementumStore((s) => s.toggleColorblindSafe);
  const audioEnabled = useElementumStore((s) => s.audioEnabled);
  const toggleAudio = useElementumStore((s) => s.toggleAudio);
  const replayIntro = useElementumStore((s) => s.replayIntro);
  const introStage = useElementumStore((s) => s.introStage);

  const t = useTranslations(language);

  const showTopBar = introStage === 'sweep' || introStage === 'settled';

  return (
    <header
      className={`relative z-30 border-b border-white/10 bg-[#05070D]/88 px-3 sm:px-4 lg:px-6 transition-opacity duration-500 ${
        showTopBar ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
      aria-label="Primary navigation"
    >
      <div className="max-w-[1440px] mx-auto h-14 flex items-center justify-between gap-2 sm:gap-4">
        {/* Zone 1: Brand wordmark */}
        <div className="flex items-center gap-4 shrink-0">
          <button
            type="button"
            onClick={() => {
              selectElement(null);
              setMode('table');
            }}
            className="text-left group flex items-baseline gap-3 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span
              data-brand-wordmark="true"
              className="font-display text-base sm:text-lg font-semibold tracking-tight text-[#F4F7FC] group-hover:text-amber-200 transition-colors"
            >
              Elementum
            </span>
            {introStage === 'settled' && (
              <span className="hidden xl:inline text-xs text-slate-400 font-normal">
                {t.tagline}
              </span>
            )}
          </button>
        </div>

        {/* Zone 2: Mode switches with single-key shortcuts */}
        <nav
          className="hidden lg:flex items-center gap-1 overflow-x-auto no-scrollbar"
          aria-label="Observatory modes"
        >
          {MODE_LIST.map((m) => {
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1.5 ${
                  active
                    ? 'bg-white/12 text-[#F8FAFC] border border-white/15'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-white/5 border border-transparent'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <span>{t.modes[m.id]}</span>
                <span className="font-mono-tabular text-[10px] text-slate-400">
                  {m.shortcut}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary search, accessibility & info controls */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="h-8 sm:h-9 px-2 sm:px-3 rounded-md border border-white/12 bg-white/[0.04] hover:bg-white/[0.08] text-xs text-slate-300 flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            aria-label="Open command search"
          >
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <span className="hidden sm:inline">{t.labels.searchLabel}</span>
            <kbd className="hidden sm:inline font-mono-tabular text-[10px] text-slate-400">
              ⌘K
            </kbd>
          </button>

          <label className="sr-only" htmlFor="language-select">
            {t.labels.language}
          </label>
          <select
            id="language-select"
            value={language}
            onChange={(e) => setLanguage(e.target.value as LanguageCode)}
            className="h-8 sm:h-9 px-1.5 sm:px-2 rounded-md border border-white/12 bg-[#0B0F1A] text-xs text-slate-200 hover:border-white/25 transition-colors cursor-pointer"
            aria-label={t.labels.language}
          >
            {AVAILABLE_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={toggleColorblindSafe}
            aria-pressed={colorblindSafe}
            title={t.labels.colorblindPalette}
            aria-label={t.labels.colorblindPalette}
            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-md border flex items-center justify-center transition-colors cursor-pointer ${
              colorblindSafe
                ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                : 'border-white/12 bg-white/[0.03] text-slate-400 hover:text-slate-100 hover:bg-white/[0.08]'
            }`}
          >
            <Palette className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={toggleAudio}
            aria-pressed={audioEnabled}
            title={t.labels.soundEffects}
            aria-label={t.labels.soundEffects}
            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-md border flex items-center justify-center transition-colors cursor-pointer ${
              audioEnabled
                ? 'border-cyan-400/45 bg-cyan-400/12 text-cyan-200'
                : 'border-white/12 bg-white/[0.03] text-slate-400 hover:text-slate-100 hover:bg-white/[0.08]'
            }`}
          >
            {audioEnabled ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setAboutOpen(true)}
            title={t.labels.aboutTitle}
            aria-label={t.labels.aboutTitle}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-md border border-white/12 bg-white/[0.03] text-slate-400 hover:text-slate-100 hover:bg-white/[0.08] flex items-center justify-center transition-colors cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={replayIntro}
            title="Replay opening sequence"
            aria-label="Replay opening sequence"
            className="hidden sm:flex w-9 h-9 rounded-md border border-white/12 bg-white/[0.03] text-slate-400 hover:text-slate-100 hover:bg-white/[0.08] items-center justify-center transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Mobile compact mode switcher */}
      <nav
        className="flex lg:hidden items-center md:justify-center gap-1 pb-2 pr-4 overflow-x-auto no-scrollbar"
        aria-label="Mobile observatory modes"
      >
        {MODE_LIST.map((m) => {
          const active = mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`min-h-[38px] px-2.5 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-white/14 text-white border border-white/20'
                  : 'text-slate-400 hover:text-slate-100 bg-white/[0.02]'
              }`}
            >
              {t.modes[m.id]}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
