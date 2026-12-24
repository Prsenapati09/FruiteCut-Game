"use client";

import { KnifeArt } from "./KnifeArt";
import { KNIFE_LIST, type KnifeId } from "@/lib/knives";

type KnifeRailProps = {
  knifeId: KnifeId;
  onSelect: (id: KnifeId) => void;
  className?: string;
};

function withAlpha(hex: string, alpha: number) {
  const clean = hex.replace("#", "");
  const num = Number.parseInt(clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Floating vertical blade picker that stays on the left edge of the stage. */
export function KnifeRail({ knifeId, onSelect, className = "" }: KnifeRailProps) {
  const selectedKnife = KNIFE_LIST.find((knife) => knife.id === knifeId) ?? KNIFE_LIST[0];

  return (
    <div
      className={`absolute left-2.5 top-1/2 z-50 -translate-y-1/2 sm:left-5 ${className}`}
    >
      <div
        role="radiogroup"
        aria-label="Choose your blade"
        className="no-scrollbar flex max-h-[calc(100dvh-7rem)] flex-col items-center gap-1.5 overflow-y-auto rounded-[22px] border border-white/10 bg-forest-950/65 p-1.5 shadow-[0_26px_60px_-24px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:gap-2 sm:rounded-[26px] sm:p-2"
      >
        <span className="pt-0.5 text-[7.5px] font-bold uppercase tracking-[0.22em] text-cream/35 sm:text-[8.5px]">
          Blade
        </span>

        {KNIFE_LIST.map((knife, index) => {
          const selected = knife.id === knifeId;
          const glow = knife.trail.glow;
          return (
            <button
              key={knife.id}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={`${knife.name} — ${knife.tagline}`}
              onClick={(event) => {
                // Pointer clicks release focus so Space keeps pausing / starting the round.
                if (event.detail > 0) event.currentTarget.blur();
                onSelect(knife.id);
              }}
              className={`group relative grid h-11 w-11 shrink-0 place-items-center rounded-[15px] border transition-all duration-200 hover:scale-[1.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cream/70 focus-visible:ring-offset-2 focus-visible:ring-offset-forest-950 sm:h-[52px] sm:w-[52px] sm:rounded-[18px] ${
                selected
                  ? ""
                  : "border-white/[0.07] bg-white/[0.04] hover:border-white/20 hover:bg-white/[0.09]"
              }`}
              style={
                selected
                  ? {
                      borderColor: withAlpha(glow, 0.72),
                      background: `linear-gradient(135deg, ${withAlpha(glow, 0.27)} 0%, rgba(255,255,255,0.045) 78%)`,
                      boxShadow: `0 0 0 1px ${withAlpha(glow, 0.16)}, 0 14px 26px -14px ${glow}`,
                    }
                  : undefined
              }
            >
              <span
                className={`absolute left-1.5 top-1 text-[7px] font-bold leading-none sm:left-2 sm:top-1.5 sm:text-[8px] ${
                  selected ? "text-cream/70" : "text-cream/30"
                }`}
                aria-hidden="true"
              >
                {index + 1}
              </span>

              <KnifeArt
                knife={knife}
                selected={selected}
                className="h-8 w-10 sm:h-10 sm:w-11"
              />

              {selected && (
                <span
                  aria-hidden="true"
                  className="absolute right-1 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full sm:right-1.5"
                  style={{ backgroundColor: glow, boxShadow: `0 0 10px ${glow}` }}
                />
              )}

              {/* Desktop hover / focus card */}
              <span className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 hidden -translate-y-1/2 flex-col whitespace-nowrap rounded-2xl border border-white/10 bg-forest-900/95 px-3.5 py-2.5 text-left shadow-[0_22px_50px_-20px_rgba(0,0,0,0.95)] backdrop-blur-xl lg:group-hover:flex lg:group-focus-visible:flex">
                <span className="flex items-center gap-2 text-[12.5px] font-semibold text-cream">
                  {knife.name}
                  <span className="rounded-full border border-white/10 px-1.5 py-0.5 text-[8.5px] font-bold tracking-[0.1em] text-cream/45">
                    KEY {index + 1}
                  </span>
                </span>
                <span className="mt-0.5 text-[11px] text-cream/55">{knife.tagline}</span>
              </span>
            </button>
          );
        })}

        <span className="h-px w-6 shrink-0 bg-white/10" aria-hidden="true" />
        <span className="max-w-[54px] shrink-0 pb-0.5 text-center text-[7.5px] font-semibold uppercase leading-[1.35] tracking-[0.1em] text-cream/45 sm:max-w-[66px] sm:pb-1 sm:text-[8px]">
          {selectedKnife.name}
        </span>
      </div>
    </div>
  );
}
