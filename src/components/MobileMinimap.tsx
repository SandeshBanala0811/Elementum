import { ELEMENTS } from '../data/elements';
import { getCategoryPalette } from '../data/categories';
import { useElementumStore } from '../store/useElementumStore';

interface MobileMinimapProps {
  scrollRatioX: number;
  scrollRatioY: number;
  visibleFractionX: number;
  visibleFractionY: number;
  onJump: (rx: number, ry: number) => void;
}

export function MobileMinimap({
  scrollRatioX,
  scrollRatioY,
  visibleFractionX,
  visibleFractionY,
  onJump,
}: MobileMinimapProps) {
  const colorblindSafe = useElementumStore((s) => s.colorblindSafe);

  const handlePointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const ry = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    onJump(rx, ry);
  };

  return (
    <div
      className="lg:hidden fixed bottom-4 right-4 z-30 w-36 h-20 rounded-md border border-white/15 bg-[#080B14]/90 p-1.5 shadow-xl touch-none"
      onPointerDown={handlePointer}
      role="region"
      aria-label="Periodic table minimap"
    >
      <div
        className="relative w-full h-full grid gap-[1px]"
        style={{
          gridTemplateColumns: 'repeat(18, minmax(0, 1fr))',
          gridTemplateRows: 'repeat(10, minmax(0, 1fr))',
        }}
      >
        {ELEMENTS.map((el) => {
          const pal = getCategoryPalette(el.category, colorblindSafe);
          return (
            <span
              key={el.atomicNumber}
              style={{
                gridColumn: el.gridCol,
                gridRow: el.gridRow,
                backgroundColor: pal.accent,
              }}
              className="rounded-[0.5px] opacity-75"
            />
          );
        })}

        {/* Viewport indicator box */}
        <div
          className="absolute border border-white/80 bg-white/10 pointer-events-none rounded-[2px]"
          style={{
            left: `${Math.min(100 - visibleFractionX * 100, scrollRatioX * (100 - visibleFractionX * 100))}%`,
            top: `${Math.min(100 - visibleFractionY * 100, scrollRatioY * (100 - visibleFractionY * 100))}%`,
            width: `${Math.min(100, Math.max(18, visibleFractionX * 100))}%`,
            height: `${Math.min(100, Math.max(25, visibleFractionY * 100))}%`,
          }}
        />
      </div>
    </div>
  );
}
