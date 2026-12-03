import { useEffect, useRef, useState } from "react";
import { BarChart3, Home, PlusCircle } from "lucide-react";

export interface LiquidGlassTabBarProps {
  /** Labels for the three tabs (Beranda, Tambah Batch, Riwayat). */
  labels?: [string, string, string];
  /** Controlled active tab index (0-2). */
  activeIndex: number;
  /** Called when a tab is tapped or finger-drag snaps to a tab. */
  onChange: (index: number) => void;
  className?: string;
}

// Damped spring matching reference: ~14% overshoot, peak at 0.33s
const SPRING_Z = 0.53;
const SPRING_WN = 11.1;
const SPRING_WD = SPRING_WN * Math.sqrt(1 - SPRING_Z * SPRING_Z);
const SPRING_K = SPRING_Z / Math.sqrt(1 - SPRING_Z * SPRING_Z);

function springEase(t: number): number {
  if (t <= 0) return 0;
  return (
    1 -
    Math.exp(-SPRING_Z * SPRING_WN * t) *
      (Math.cos(SPRING_WD * t) + SPRING_K * Math.sin(SPRING_WD * t))
  );
}

const TAB_POSITIONS = [0, 1, 2] as const;

export function LiquidGlassTabBar({
  labels = ["Beranda", "Tambah", "Riwayat"],
  activeIndex,
  onChange,
  className = "",
}: LiquidGlassTabBarProps) {
  const pillRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);

  // Normalized lens center in [0..2] tab space (supports smooth fractional dragging)
  const posRef = useRef<number>(activeIndex);
  const draggingRef = useRef<boolean>(false);
  const dragMovedRef = useRef<boolean>(false);
  const startXRef = useRef<number>(0);

  const [visualIndex, setVisualIndex] = useState<number>(activeIndex);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const paintLens = (pos: number, stretch = 0) => {
    const lens = lensRef.current;
    const pill = pillRef.current;
    if (!lens || !pill) return;

    const pillW = pill.clientWidth;
    const slotW = pillW / 3;
    const lensW = slotW + 10;
    const centerPx = (pos + 0.5) * slotW;
    const leftPx = centerPx - lensW / 2;

    lens.style.width = `${lensW}px`;
    lens.style.transform = `translate3d(${leftPx}px, 0, 0) scaleX(${1 + stretch}) scaleY(${1 - stretch * 0.45})`;
  };

  const animateTo = (target: number) => {
    cancelAnimationFrame(rafRef.current);
    const from = posRef.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      posRef.current = target;
      paintLens(target, 0);
      return;
    }
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = (now - t0) / 1000;
      const p = t > 1.1 ? 1 : springEase(t);
      const next = from + (target - from) * p;
      posRef.current = next;
      paintLens(next, 0);
      if (p !== 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        posRef.current = target;
        paintLens(target, 0);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    setVisualIndex(activeIndex);
    if (!draggingRef.current) {
      animateTo(activeIndex);
    }
  }, [activeIndex]);

  useEffect(() => {
    const pill = pillRef.current;
    if (!pill) return;
    const ro = new ResizeObserver(() => paintLens(posRef.current, 0));
    ro.observe(pill);
    paintLens(posRef.current, 0);
    return () => {
      cancelAnimationFrame(rafRef.current);
      ro.disconnect();
    };
  }, []);

  const clientXToPos = (clientX: number): number => {
    const pill = pillRef.current;
    if (!pill) return activeIndex;
    const rect = pill.getBoundingClientRect();
    const slotW = rect.width / 3;
    const raw = (clientX - rect.left) / slotW - 0.5;
    // Soft rubber-band resistance past edges
    if (raw < 0) return raw * 0.22;
    if (raw > 2) return 2 + (raw - 2) * 0.22;
    return raw;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    cancelAnimationFrame(rafRef.current);
    draggingRef.current = true;
    dragMovedRef.current = false;
    startXRef.current = e.clientX;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dx = Math.abs(e.clientX - startXRef.current);
    if (dx > 6) dragMovedRef.current = true;
    if (!dragMovedRef.current) return;

    const pos = clientXToPos(e.clientX);
    const velocity = Math.min(0.14, Math.abs(pos - posRef.current) * 0.6);
    posRef.current = pos;
    paintLens(pos, velocity);

    const nearest = Math.max(0, Math.min(2, Math.round(pos)));
    if (nearest !== visualIndex) {
      setVisualIndex(nearest);
    }
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setIsDragging(false);

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const rawPos = dragMovedRef.current ? posRef.current : clientXToPos(e.clientX);
    const target = Math.max(0, Math.min(2, Math.round(rawPos)));
    setVisualIndex(target);
    animateTo(target);
    if (target !== activeIndex) {
      onChange(target);
    }
  };

  const icons = [Home, PlusCircle, BarChart3];

  return (
    <nav
      aria-label="Navigasi utama petani"
      className={`fixed bottom-4 left-1/2 z-30 w-[min(368px,calc(100%-28px))] -translate-x-1/2 select-none ${className}`}
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <div
        ref={pillRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        style={{ touchAction: "none" }}
        className="relative flex h-[74px] w-full items-center rounded-full bg-[#0B0E0C]/92 p-1 shadow-[0_22px_48px_-10px_rgba(10,18,12,0.55),0_4px_14px_rgba(0,0,0,0.28)] ring-1 ring-white/12 backdrop-blur-xl"
      >
        {/* Refractive Liquid Glass Lens */}
        <div
          ref={lensRef}
          aria-hidden="true"
          className="pointer-events-none absolute -top-[6px] left-0 z-10 h-[86px] rounded-[43px] transition-shadow duration-200"
          style={{
            background:
              "linear-gradient(180deg, rgba(255,255,255,0.24) 0%, rgba(255,255,255,0.08) 46%, rgba(46,139,71,0.16) 100%)",
            backdropFilter: "blur(14px) saturate(165%)",
            WebkitBackdropFilter: "blur(14px) saturate(165%)",
            boxShadow: isDragging
              ? "inset 0 0 0 1.5px rgba(255,255,255,0.68), inset 0 2px 6px rgba(255,255,255,0.85), inset 0 -2px 6px rgba(140,220,165,0.55), 0 14px 30px -8px rgba(0,0,0,0.5)"
              : "inset 0 0 0 1.25px rgba(240,248,242,0.52), inset 0 2px 3px rgba(255,255,255,0.8), inset 0 -2px 3px rgba(255,255,255,0.4), 0 10px 24px -10px rgba(0,0,0,0.45)",
          }}
        >
          {/* Subtle chromatic edge refraction */}
          <div
            className="absolute inset-0 rounded-[43px]"
            style={{
              boxShadow:
                "inset 3px 0 6px -2px rgba(110,190,255,0.42), inset -3px 0 6px -2px rgba(120,230,150,0.42)",
            }}
          />
        </div>

        {/* 3 Interactive Tabs */}
        {TAB_POSITIONS.map((idx) => {
          const Icon = icons[idx];
          const isActive = visualIndex === idx;
          return (
            <button
              key={labels[idx]}
              type="button"
              aria-label={labels[idx]}
              aria-current={isActive ? "page" : undefined}
              onClick={(e) => {
                // Pointer handler already handles pointer clicks; keep keyboard activation working
                if (e.detail === 0) {
                  setVisualIndex(idx);
                  animateTo(idx);
                  onChange(idx);
                }
              }}
              className="relative z-20 flex h-full flex-1 flex-col items-center justify-center gap-0.5 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[#2E8B47]"
            >
              <Icon
                className={`h-[22px] w-[22px] transition-all duration-200 ${
                  isActive
                    ? "-translate-y-0.5 scale-110 text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.65)]"
                    : "translate-y-1.5 text-white/45"
                }`}
                strokeWidth={isActive ? 2.4 : 2}
              />
              <span
                className={`text-[11px] font-semibold tracking-tight text-white transition-all duration-200 ${
                  isActive
                    ? "translate-y-0 opacity-100"
                    : "translate-y-1 opacity-0"
                }`}
              >
                {labels[idx]}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export default LiquidGlassTabBar;
