import { memo, useRef, useState, type CSSProperties } from 'react';
import { motion } from 'motion/react';
import { getCategoryPalette } from '../data/categories';
import type { ElementData } from '../data/types';
import { playHoverTick } from '../utils/audio';
import { useElementumStore } from '../store/useElementumStore';

interface ElementTileProps {
  element: ElementData;
  localizedName: string;
  dimmed: boolean;
  spotlighted: boolean;
  revealed: boolean;
  noblePulsing: boolean;
  isSettled: boolean;
  showGoldHint: boolean;
  tryGoldLabel: string;
  heatmapColor: string | null;
  heatmapDimmed: boolean;
  timelineDiscovered: boolean;
  timelineLatest: boolean;
  fisheyeScale: number;
  fisheyeZ: number;
  reducedMotion: boolean;
  onSelect: (atomicNumber: number) => void;
  onHoverChange: (atomicNumber: number | null) => void;
}

export const ElementTile = memo(function ElementTile({
  element,
  localizedName,
  dimmed,
  spotlighted,
  revealed,
  noblePulsing,
  isSettled,
  showGoldHint,
  tryGoldLabel,
  heatmapColor,
  heatmapDimmed,
  timelineDiscovered,
  timelineLatest,
  fisheyeScale,
  fisheyeZ,
  reducedMotion,
  onSelect,
  onHoverChange,
}: ElementTileProps) {
  const colorblindSafe = useElementumStore((s) => s.colorblindSafe);
  const audioEnabled = useElementumStore((s) => s.audioEnabled);

  const pal = getCategoryPalette(element.category, colorblindSafe);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [tilt, setTilt] = useState<{ rx: number; ry: number; px: number; py: number } | null>(
    null
  );

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!isSettled || reducedMotion || e.pointerType === 'touch') return;
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - ny) * 14,
      ry: (nx - 0.5) * 14,
      px: nx * 100,
      py: ny * 100,
    });
  };

  const handlePointerEnter = () => {
    if (!isSettled) return;
    onHoverChange(element.atomicNumber);
    playHoverTick(audioEnabled, element.atomicNumber);
  };

  const handlePointerLeave = () => {
    setTilt(null);
    onHoverChange(null);
  };

  const massLabel =
    element.atomicMass !== null
      ? element.massNumberFallback
        ? `[${element.massNumberFallback}]`
        : Number(element.atomicMass.toFixed(element.atomicMass < 10 ? 3 : 2)).toString()
      : '—';

  const transformStr = tilt
    ? `perspective(520px) scale(${fisheyeScale}) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`
    : `scale(${fisheyeScale})`;

  const bgColor = heatmapColor
    ? heatmapColor
    : !timelineDiscovered
    ? 'rgba(10, 13, 22, 0.45)'
    : spotlighted
    ? pal.tintBg
    : 'rgba(13, 18, 30, 0.84)';

  const borderColor = heatmapColor
    ? 'rgba(255, 255, 255, 0.22)'
    : !timelineDiscovered
    ? 'rgba(255, 255, 255, 0.05)'
    : timelineLatest
    ? '#F3D179'
    : spotlighted
    ? pal.accent
    : 'rgba(255, 255, 255, 0.11)';

  const stateOpacity = !timelineDiscovered
    ? 0.18
    : heatmapDimmed
    ? 0.25
    : dimmed
    ? 0.22
    : 1;

  const slotStyle = {
    gridColumn: element.gridCol,
    gridRow: element.gridRow,
    zIndex: fisheyeZ,
    '--tile-glow-color': pal.accent,
    '--breathe-delay': `${((element.atomicNumber * 173) % 4500).toFixed(0)}ms`,
  } as CSSProperties;

  const slotRevealClass = !revealed
    ? 'tile-slot-hidden'
    : isSettled
    ? 'tile-slot-settled'
    : 'tile-slot-revealed';

  const buttonContent = (
    <button
      ref={buttonRef}
      type="button"
      onClick={() => isSettled && onSelect(element.atomicNumber)}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-label={`${element.name}, ${element.symbol}, atomic number ${element.atomicNumber}`}
      data-atomic-number={element.atomicNumber}
      style={{
        transform: transformStr,
        opacity: isSettled ? stateOpacity : undefined,
        backgroundColor: bgColor,
        borderColor,
        boxShadow: tilt
          ? `0 12px 26px rgba(0,0,0,0.6), inset 0 0 14px ${pal.glow}`
          : `inset 0 1px 0 rgba(255,255,255,0.06)`,
        transition:
          'transform 160ms cubic-bezier(0.16, 1, 0.3, 1), background-color 220ms ease, border-color 180ms ease, box-shadow 180ms ease, opacity 180ms ease',
      }}
      className={`element-tile-btn w-full h-[54px] sm:h-[58px] xl:h-[62px] rounded-[6px] border p-1 flex flex-col justify-between text-left relative overflow-hidden cursor-pointer ${
        showGoldHint && isSettled ? 'gold-hint-pulse border-amber-300/70' : ''
      }`}
    >
      {/* Pointer-tracking specular reflection */}
      {tilt && (
        <span
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(circle at ${tilt.px}% ${tilt.py}%, rgba(255,255,255,0.2) 0%, transparent 58%)`,
          }}
          aria-hidden="true"
        />
      )}

      {/* Top row: atomic number + subtle category bar */}
      <div className="flex items-center justify-between w-full leading-none">
        <span className="font-mono-tabular text-[9px] sm:text-[10px] text-[#94A3B8] leading-none">
          {element.atomicNumber}
        </span>
        <span
          className="w-1.5 h-1.5 rounded-[1px] shrink-0"
          style={{ backgroundColor: heatmapColor ? 'rgba(255,255,255,0.5)' : pal.accent }}
          aria-hidden="true"
        />
      </div>

      {/* Center: Element symbol */}
      <div className="w-full text-center leading-none my-auto">
        <span
          className="font-display font-semibold text-sm sm:text-base xl:text-[18px] tracking-tight leading-none block"
          style={{
            color: heatmapColor ? '#F8FAFC' : '#F2F5FA',
          }}
        >
          {element.symbol}
        </span>
      </div>

      {/* Bottom: Name + Mass (or Try Gold hint on Au) */}
      <div className="w-full leading-none space-y-0.5">
        <span
          className={`${
            showGoldHint && isSettled ? 'hidden xl:block' : 'block'
          } text-[8px] xl:text-[8.5px] text-[#CBD5E1] truncate text-center leading-none`}
        >
          {localizedName}
        </span>
        {showGoldHint && isSettled ? (
          <span className="block text-[8px] xl:text-[8.5px] font-medium text-amber-300 truncate text-center leading-none">
            {tryGoldLabel}
          </span>
        ) : (
          <span className="hidden xl:block font-mono-tabular text-[8px] text-[#94A3B8] text-center leading-none">
            {massLabel}
          </span>
        )}
      </div>
    </button>
  );

  // Attach Framer Motion shared-layout wrapper once settled
  if (isSettled && !reducedMotion) {
    return (
      <motion.div
        layoutId={`element-card-${element.atomicNumber}`}
        style={slotStyle}
        className={`${slotRevealClass} relative select-none ${
          dimmed ? 'blur-[1px] saturate-0' : ''
        }`}
        data-tile-slot={element.atomicNumber}
      >
        {buttonContent}
      </motion.div>
    );
  }

  return (
    <div
      style={slotStyle}
      className={`${slotRevealClass} ${
        noblePulsing ? 'tile-slot-noble-pulse' : ''
      } relative select-none ${dimmed ? 'blur-[1px] saturate-0' : ''}`}
      data-tile-slot={element.atomicNumber}
    >
      {buttonContent}
    </div>
  );
});
