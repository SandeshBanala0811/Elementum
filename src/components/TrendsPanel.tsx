import { useMemo, useState } from 'react';
import { ELEMENTS, TREND_METRICS } from '../data/elements';
import { useTranslations } from '../i18n';
import { useElementumStore } from '../store/useElementumStore';
import { getTrendValue, interpolateHeatmapColor } from '../utils/physics';

export function TrendsPanel() {
  const trendProperty = useElementumStore((s) => s.trendProperty);
  const setTrendProperty = useElementumStore((s) => s.setTrendProperty);
  const trendAxisSelection = useElementumStore((s) => s.trendAxisSelection);
  const setTrendAxisSelection = useElementumStore((s) => s.setTrendAxisSelection);
  const selectElement = useElementumStore((s) => s.selectElement);
  const colorblindSafe = useElementumStore((s) => s.colorblindSafe);
  const language = useElementumStore((s) => s.language);
  const t = useTranslations(language);

  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const activeMetric = useMemo(
    () => TREND_METRICS.find((m) => m.id === trendProperty) ?? TREND_METRICS[0],
    [trendProperty]
  );

  const activeMetricLabel = t.labels.trendMetricLabels[activeMetric.id] ?? activeMetric.label;

  const seriesPoints = useMemo(() => {
    if (!trendAxisSelection) return [];
    const subset = ELEMENTS.filter((el) =>
      trendAxisSelection.kind === 'period'
        ? el.period === trendAxisSelection.index
        : el.group === trendAxisSelection.index
    ).sort((a, b) => a.atomicNumber - b.atomicNumber);

    return subset.map((el) => ({
      el,
      value: getTrendValue(el, trendProperty),
    }));
  }, [trendAxisSelection, trendProperty]);

  const chartGeometry = useMemo(() => {
    const validVals = seriesPoints
      .map((p) => p.value)
      .filter((v): v is number => v !== null);
    const w = 640;
    const h = 110;
    const padX = 28;
    const padY = 16;
    if (validVals.length === 0) {
      return { w, h, padX, padY, coords: [], pathD: '', maxVal: 1, minVal: 0 };
    }
    const minVal = Math.min(...validVals);
    const maxVal = Math.max(...validVals);
    const span = maxVal > minVal ? maxVal - minVal : 1;

    const coords = seriesPoints.map((pt, i) => {
      const x =
        seriesPoints.length === 1
          ? w / 2
          : padX + (i / (seriesPoints.length - 1)) * (w - padX * 2);
      const y =
        pt.value === null
          ? null
          : h - padY - ((pt.value - minVal) / span) * (h - padY * 2);
      return { ...pt, x, y };
    });

    const segments: string[] = [];
    let penDown = false;
    for (const c of coords) {
      if (c.y === null) {
        penDown = false;
        continue;
      }
      segments.push(`${penDown ? 'L' : 'M'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`);
      penDown = true;
    }

    return {
      w,
      h,
      padX,
      padY,
      coords,
      pathD: segments.join(' '),
      maxVal,
      minVal,
    };
  }, [seriesPoints]);

  const legendGradient = useMemo(() => {
    const stops = [0, 0.33, 0.66, 1].map((tVal) =>
      interpolateHeatmapColor(tVal, colorblindSafe)
    );
    return `linear-gradient(to right, ${stops.join(', ')})`;
  }, [colorblindSafe]);

  const hoveredPoint =
    hoveredIdx !== null ? chartGeometry.coords[hoveredIdx] ?? null : null;

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 pb-1.5">
      <div className="rounded-lg border border-white/10 bg-[#0A0E1A]/90 px-3 py-2 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        {/* Property Selector Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          {TREND_METRICS.map((m) => {
            const active = m.id === trendProperty;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setTrendProperty(m.id)}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-amber-400/20 text-amber-100 border border-amber-300/40'
                    : 'bg-white/[0.04] text-slate-300 border border-white/10 hover:bg-white/[0.08]'
                }`}
              >
                {t.labels.trendMetricLabels[m.id] ?? m.label}
              </button>
            );
          })}
        </div>

        {/* Heatmap Scale Legend */}
        <div className="flex items-center gap-3 text-xs shrink-0">
          <span className="font-mono-tabular text-slate-400">
            {activeMetric.min}
          </span>
          <div
            className="w-32 h-2.5 rounded-sm border border-white/15"
            style={{ background: legendGradient }}
            aria-label="Heatmap gradient scale"
          />
          <span className="font-mono-tabular text-slate-300">
            {activeMetric.max.toLocaleString('en-US')} {activeMetric.unit}
          </span>
        </div>
      </div>

      {/* Selected Period/Group Line Chart */}
      {trendAxisSelection ? (
        <div className="mt-1.5 rounded-lg border border-white/10 bg-[#0A0E1A]/90 px-3 py-2">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
            <div className="flex items-center gap-3 text-xs">
              <span className="font-semibold text-slate-100">
                {trendAxisSelection.kind === 'period'
                  ? `${t.labels.trendsPeriod} ${trendAxisSelection.index}`
                  : `${t.labels.trendsGroup} ${trendAxisSelection.index}`}{' '}
                — {activeMetricLabel}
              </span>
              {hoveredPoint && (
                <span className="font-mono-tabular text-amber-200">
                  {hoveredPoint.el.symbol} ({hoveredPoint.el.atomicNumber}):{' '}
                  {hoveredPoint.value !== null
                    ? `${hoveredPoint.value} ${activeMetric.unit}`
                    : t.notMeasured}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setTrendAxisSelection(null)}
              className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
            >
              {t.labels.trendsClearSelection}
            </button>
          </div>

          <svg
            viewBox={`0 0 ${chartGeometry.w} ${chartGeometry.h}`}
            className="w-full h-20 overflow-visible"
            role="img"
            aria-label="Periodic trend line chart"
          >
            <line
              x1={chartGeometry.padX}
              y1={chartGeometry.h - chartGeometry.padY}
              x2={chartGeometry.w - chartGeometry.padX}
              y2={chartGeometry.h - chartGeometry.padY}
              stroke="rgba(255,255,255,0.1)"
            />
            {chartGeometry.pathD && (
              <path
                d={chartGeometry.pathD}
                fill="none"
                stroke="#E2B857"
                strokeWidth="2"
              />
            )}
            {chartGeometry.coords.map((pt, idx) => (
              <g key={pt.el.atomicNumber}>
                {pt.y !== null && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={hoveredIdx === idx ? 5 : 3.2}
                    fill={hoveredIdx === idx ? '#FFF3D1' : '#E2B857'}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    onClick={() => selectElement(pt.el.atomicNumber)}
                  />
                )}
                <text
                  x={pt.x}
                  y={chartGeometry.h - 2}
                  textAnchor="middle"
                  className="fill-slate-400 text-[9px] font-mono-tabular"
                >
                  {pt.el.symbol}
                </text>
              </g>
            ))}
          </svg>
        </div>
      ) : (
        <p className="mt-2 text-center text-xs text-slate-400">
          {t.labels.trendsSelectRowCol}
        </p>
      )}
    </div>
  );
}
