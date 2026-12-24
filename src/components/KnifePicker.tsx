"use client";

import { KnifeArt } from "./KnifeArt";
import { KNIFE_LIST, type KnifeId } from "@/lib/knives";

type KnifePickerProps = {
  knifeId: KnifeId;
  onSelect: (id: KnifeId) => void;
};

function withAlpha(hex: string, alpha: number) {
  const clean = hex.replace("#", "");
  const num = Number.parseInt(clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Home-page blade picker: cards stacked on desktop, a snap rail on mobile. */
export function KnifePicker({ knifeId, onSelect }: KnifePickerProps) {
  return (
    <section aria-label="Choose your knife" className="min-w-0">
      <p className="eyebrow">Pick your cutter</p>

      <div
        role="radiogroup"
        aria-label="Knife"
        className="no-scrollbar -mx-4 mt-3 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-4 pb-1.5 sm:-mx-5 sm:px-5 lg:mx-0 lg:flex-col lg:gap-2 lg:overflow-visible lg:px-0 lg:pb-0"
      >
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
                // Pointer clicks release focus so Space keeps starting / pausing the round.
                if (event.detail > 0) event.currentTarget.blur();
                onSelect(knife.id);
              }}
              className={`knife-card group relative flex min-w-[156px] shrink-0 snap-start flex-col rounded-[22px] border p-3.5 pt-3 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cream/70 focus-visible:ring-offset-2 focus-visible:ring-offset-forest-950 sm:min-w-[172px] lg:min-w-0 lg:flex-row lg:items-center lg:gap-3 lg:rounded-[20px] lg:px-3 lg:py-2 ${
                selected ? "knife-card-selected" : ""
              }`}
              style={
                selected
                  ? {
                      borderColor: withAlpha(glow, 0.62),
                      background: `linear-gradient(135deg, ${withAlpha(glow, 0.19)} 0%, rgba(255, 255, 255, 0.04) 72%)`,
                      boxShadow: `0 16px 36px -24px ${glow}, inset 0 1px 0 rgba(255,255,255,0.08)`,
                    }
                  : {
                      borderColor: "rgba(255,255,255,0.06)",
                      background: "rgba(255,255,255,0.025)",
                    }
              }
            >
              <span className="flex items-center justify-between lg:hidden">
                <span
                  className={`grid h-5 w-5 place-items-center rounded-md border text-[9px] font-bold leading-none ${
                    selected
                      ? "border-white/20 bg-white/10 text-cream/85"
                      : "border-white/[0.07] bg-white/[0.03] text-cream/35"
                  }`}
                >
                  {index + 1}
                </span>
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full transition-opacity duration-200"
                  style={{
                    backgroundColor: glow,
                    boxShadow: selected ? `0 0 10px ${glow}` : undefined,
                    opacity: selected ? 1 : 0.35,
                  }}
                />
              </span>

              <span className="mt-1.5 flex h-10 items-center justify-center lg:mt-0 lg:h-11 lg:w-14 lg:shrink-0">
                <KnifeArt
                  knife={knife}
                  selected={selected}
                  className="h-10 w-[92px] transition-transform duration-200 group-hover:-translate-y-0.5 lg:h-11 lg:w-[52px]"
                />
              </span>

              <span className="mt-2 flex min-w-0 flex-1 flex-col lg:mt-0">
                <span className="flex items-center gap-2">
                  <span
                    className={`truncate font-display text-[16px] font-medium leading-tight tracking-[-0.015em] ${
                      selected ? "text-cream" : "text-cream/80 group-hover:text-cream"
                    }`}
                  >
                    {knife.name}
                  </span>
                  <span
                    className={`hidden h-4 shrink-0 items-center rounded-md border px-1.5 text-[8.5px] font-bold leading-none lg:inline-flex ${
                      selected
                        ? "border-white/15 bg-white/[0.08] text-cream/65"
                        : "border-white/[0.06] bg-white/[0.02] text-cream/30"
                    }`}
                  >
                    {index + 1}
                  </span>
                </span>
                <span className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-cream/45">
                  {knife.tagline}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
