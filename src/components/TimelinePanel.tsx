import { useEffect, useMemo, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { ELEMENTS } from '../data/elements';
import { useTranslations } from '../i18n';
import type { TranslationBundle } from '../i18n/types';
import { useElementumStore } from '../store/useElementumStore';

function getEraLabel(year: number, t: TranslationBundle): string {
  if (year < 1600) return t.labels.timelineEraAntiquity;
  if (year < 1770) return t.labels.timelineEraAlchemy;
  if (year < 1860) return t.labels.timelineEraElectrolysis;
  if (year < 1913) return t.labels.timelineEraSpectroscopy;
  if (year < 1945) return t.labels.timelineEraQuantum;
  if (year < 1990) return t.labels.timelineEraCyclotron;
  return t.labels.timelineEraSuperheavy;
}

export function TimelinePanel() {
  const timelineYear = useElementumStore((s) => s.timelineYear);
  const setTimelineYear = useElementumStore((s) => s.setTimelineYear);
  const selectElement = useElementumStore((s) => s.selectElement);
  const language = useElementumStore((s) => s.language);
  const t = useTranslations(language);

  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      const next = useElementumStore.getState().timelineYear + 8;
      if (next >= 2016) {
        setTimelineYear(2016);
        setPlaying(false);
      } else {
        setTimelineYear(next);
      }
    }, 90);
    return () => window.clearInterval(id);
  }, [playing, setTimelineYear]);

  const stats = useMemo(() => {
    const discovered = ELEMENTS.filter(
      (e) => (e.discoveryYear ?? -3000) <= timelineYear
    );
    const recent = discovered
      .filter((e) => {
        if (timelineYear <= 1250) return e.discoveryYear === null;
        return (
          e.discoveryYear !== null &&
          e.discoveryYear <= timelineYear &&
          e.discoveryYear >= timelineYear - 15
        );
      })
      .slice(-5);

    return {
      count: discovered.length,
      era: getEraLabel(timelineYear, t),
      recent,
    };
  }, [timelineYear, t]);

  const yearDisplay =
    timelineYear <= 0 ? t.labels.timelineAntiquity : String(timelineYear);

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 pb-3">
      <div className="rounded-lg border border-white/10 bg-[#0A0E1A]/90 p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (!playing && timelineYear >= 2016) {
                  setTimelineYear(1600);
                }
                setPlaying((p) => !p);
              }}
              className="w-9 h-9 rounded-md border border-white/15 bg-white/[0.05] hover:bg-white/[0.1] flex items-center justify-center text-slate-100 cursor-pointer transition-colors"
              aria-label={playing ? 'Pause timeline' : 'Play timeline'}
            >
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>

            <div>
              <div className="text-[11px] text-slate-400">
                {t.labels.timelineEra}: {stats.era}
              </div>
              <div className="font-mono-tabular text-base font-semibold text-amber-200">
                {yearDisplay}
              </div>
            </div>
          </div>

          <div className="text-right">
            <div className="text-[11px] text-slate-400">
              {t.labels.timelineDiscoveredCount}
            </div>
            <div className="font-mono-tabular text-base font-semibold text-slate-100">
              {stats.count} / 118
            </div>
          </div>
        </div>

        {/* Scrubber */}
        <div className="space-y-1">
          <input
            type="range"
            min={0}
            max={2016}
            step={1}
            value={timelineYear}
            onChange={(e) => {
              setPlaying(false);
              setTimelineYear(Number(e.target.value));
            }}
            aria-label="Discovery year scrubber"
            className="w-full accent-amber-400 cursor-pointer"
          />
          <div className="flex justify-between font-mono-tabular text-[10px] text-slate-400">
            <span>{t.labels.timelineAntiquity}</span>
            <span>1700</span>
            <span>1800</span>
            <span>1900</span>
            <span>1950</span>
            <span>2016</span>
          </div>
        </div>

        {/* Newly discovered elements at current year */}
        {stats.recent.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-white/[0.06] text-xs">
            <span className="text-slate-400">{t.labels.timelineHighlights}:</span>
            {stats.recent.map((el) => (
              <button
                key={el.atomicNumber}
                type="button"
                onClick={() => selectElement(el.atomicNumber)}
                className="px-2.5 py-1 rounded bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-200 transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <span className="font-mono-tabular text-amber-200 font-semibold">
                  {el.symbol}
                </span>
                <span>{t.elementNames[el.atomicNumber] ?? el.name}</span>
                <span className="text-slate-400">
                  ({el.discoverer.split('&')[0].trim()},{' '}
                  {el.discoveryYear === null ? t.labels.timelineAntiquity : el.discoveryYearLabel})
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
