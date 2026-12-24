"use client";

import { useId } from "react";
import { KNIFE_SHAPES } from "@/lib/knife-shapes";
import type { KnifeDef } from "@/lib/knives";

type KnifeArtProps = {
  knife: KnifeDef;
  className?: string;
  selected?: boolean;
};

/** Detailed vector illustration of a knife, shared by the picker cards. */
export function KnifeArt({ knife, className, selected = false }: KnifeArtProps) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, "");
  const shape = KNIFE_SHAPES[knife.id];
  const bladeId = `blade-${uid}`;
  const handleId = `handle-${uid}`;
  const shadeId = `shade-${uid}`;
  const colors = knife.canvas;

  return (
    <svg
      viewBox="0 0 124 60"
      className={className}
      fill="none"
      aria-hidden="true"
      style={{
        filter: selected
          ? `drop-shadow(0 6px 9px ${knife.trail.glow}55)`
          : "drop-shadow(0 5px 6px rgba(0, 0, 0, 0.35))",
        transition: "filter 200ms ease",
      }}
    >
      <defs>
        <linearGradient id={bladeId} x1="0" y1="7" x2="0" y2="47" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ffffff" />
          <stop offset="0.48" stopColor={colors.blade} />
          <stop offset="1" stopColor={colors.bladeEdge} />
        </linearGradient>
        <linearGradient id={handleId} x1="0" y1="8" x2="0" y2="38" gradientUnits="userSpaceOnUse">
          <stop stopColor={colors.handle} />
          <stop offset="1" stopColor={colors.handleDark} />
        </linearGradient>
        <linearGradient id={shadeId} x1="0" y1="0" x2="1" y2="0" gradientUnits="objectBoundingBox">
          <stop stopColor="#ffffff" stopOpacity="0.18" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.14" />
        </linearGradient>
      </defs>

      {/* Handle */}
      <path d={shape.handle} fill={`url(#${handleId})`} stroke="rgba(0,0,0,0.35)" strokeWidth="0.9" />
      <path d={shape.handle} fill={`url(#${shadeId})`} />

      {shape.handleLines?.map((d) => (
        <path
          key={d}
          d={d}
          stroke="rgba(255,255,255,0.32)"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      ))}

      {shape.ring && (
        <>
          <circle
            cx={shape.ring.x}
            cy={shape.ring.y}
            r={shape.ring.r}
            stroke={colors.handle}
            strokeWidth="3.4"
          />
          <circle
            cx={shape.ring.x}
            cy={shape.ring.y}
            r={shape.ring.r}
            stroke="rgba(255,255,255,0.25)"
            strokeWidth="1"
          />
        </>
      )}

      {shape.rivets?.map(([cx, cy]) => (
        <circle
          key={`${cx}-${cy}`}
          cx={cx}
          cy={cy}
          r="1.55"
          fill={colors.guard}
          stroke="rgba(0,0,0,0.35)"
          strokeWidth="0.5"
        />
      ))}

      {/* Blade */}
      <path d={shape.blade} fill={`url(#${bladeId})`} stroke="rgba(20,32,30,0.38)" strokeWidth="0.9" />
      <path
        d={shape.edge}
        stroke="rgba(255,255,255,0.88)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />

      {shape.dimples?.map(([cx, cy, r]) => (
        <g key={`${cx}-${cy}`}>
          <circle cx={cx} cy={cy} r={r} fill="rgba(62,82,78,0.28)" />
          <circle cx={cx} cy={cy} r={r} stroke="rgba(255,255,255,0.5)" strokeWidth="0.55" />
        </g>
      ))}

      {shape.hole && (
        <>
          <circle cx={shape.hole[0]} cy={shape.hole[1]} r={shape.hole[2]} fill="#0a1c16" />
          <circle
            cx={shape.hole[0]}
            cy={shape.hole[1]}
            r={shape.hole[2]}
            stroke="rgba(255,255,255,0.4)"
            strokeWidth="0.6"
          />
        </>
      )}

      {/* Guard sits above the blade heel */}
      {shape.guard && (
        <path d={shape.guard} fill={colors.guard} stroke="rgba(0,0,0,0.35)" strokeWidth="0.8" />
      )}
    </svg>
  );
}
