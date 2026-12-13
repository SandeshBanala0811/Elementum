import { useEffect, useState } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface AnimatedMetricBarProps {
  label: string;
  value: number | null;
  unit: string;
  tableMax: number;
  accentColor: string;
  decimals?: number;
  notMeasuredLabel: string;
  overrideDisplay?: string;
}

export function AnimatedMetricBar({
  label,
  value,
  unit,
  tableMax,
  accentColor,
  decimals = 2,
  notMeasuredLabel,
  overrideDisplay,
}: AnimatedMetricBarProps) {
  const reducedMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState<number>(value ?? 0);

  useEffect(() => {
    if (value === null || reducedMotion) {
      setDisplayValue(value ?? 0);
      return;
    }

    const start = performance.now();
    const duration = 520;
    let rafId = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplayValue(value * eased);
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplayValue(value);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, reducedMotion]);

  const ratio =
    value !== null && tableMax > 0
      ? Math.min(100, Math.max(2, (value / tableMax) * 100))
      : 0;

  const formattedNum =
    overrideDisplay ??
    (value === null
      ? notMeasuredLabel
      : displayValue >= 1000
      ? Math.round(displayValue).toLocaleString('en-US')
      : Number(displayValue.toFixed(decimals)).toString());

  return (
    <div className="py-1.5 border-b border-white/[0.06] last:border-b-0">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[11px] text-slate-400">{label}</span>
        <span className="font-mono-tabular text-xs font-medium text-slate-100">
          {value === null ? (
            <span className="text-slate-400 font-sans font-normal">
              {notMeasuredLabel}
            </span>
          ) : (
            <>
              {formattedNum}
              {unit ? (
                <span className="text-[10px] text-slate-400 ml-1">{unit}</span>
              ) : null}
            </>
          )}
        </span>
      </div>
      <div className="mt-1.5 h-1 w-full rounded-full bg-white/[0.06] overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{
            width: `${ratio}%`,
            backgroundColor: value === null ? 'transparent' : accentColor,
            opacity: 0.85,
          }}
        />
      </div>
    </div>
  );
}
