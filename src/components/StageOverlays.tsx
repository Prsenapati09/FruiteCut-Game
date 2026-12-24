"use client";

import {
  ArrowRight,
  Home,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Timer,
  Zap,
} from "lucide-react";
import { ROUND_DURATION } from "@/lib/game-engine";

type FullscreenButtonProps = {
  isFullscreen: boolean;
  onToggle: () => void;
  className?: string;
};

function FullscreenButton({ isFullscreen, onToggle, className = "" }: FullscreenButtonProps) {
  const label = isFullscreen ? "Exit fullscreen" : "Enter fullscreen";
  return (
    <button
      type="button"
      onClick={(event) => {
        // Pointer clicks release focus so Space keeps starting / pausing the round.
        if (event.detail > 0) event.currentTarget.blur();
        onToggle();
      }}
      aria-label={label}
      aria-pressed={isFullscreen}
      title={label}
      className={`glass-button pointer-events-auto grid place-items-center rounded-full text-cream transition-all duration-200 hover:scale-105 hover:bg-white/[0.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cream/70 ${className}`}
    >
      {isFullscreen ? (
        <Minimize2 className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Maximize2 className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/*  Start screen                                                       */
/* ------------------------------------------------------------------ */

export function StartOverlay({ onStart }: { onStart: () => void }) {
  return (
    <div className="absolute inset-0 z-30 flex flex-col overflow-y-auto">
      <div className="idle-scrim pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative flex min-h-full flex-col justify-center gap-6 p-5 sm:gap-8 sm:p-8 lg:p-10">
        <div className="flex items-center gap-3">
          <div className="relative grid h-[74px] w-[74px] shrink-0 place-items-center sm:h-[86px] sm:w-[86px]">
            <svg
              viewBox="0 0 86 86"
              fill="none"
              aria-hidden="true"
              className="orbit-ring absolute inset-0 h-full w-full"
            >
              <circle
                cx="43"
                cy="43"
                r="41"
                stroke="rgba(247,241,227,0.16)"
                strokeWidth="1.2"
                strokeDasharray="1.5 6.2"
              />
              <circle cx="43" cy="43" r="32.5" stroke="rgba(247,241,227,0.1)" strokeWidth="2" />
              <circle
                cx="43"
                cy="43"
                r="32.5"
                stroke="#ffb53d"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeDasharray="140 204"
                transform="rotate(-90 43 43)"
              />
              <circle cx="43" cy="10.5" r="2.7" fill="#ff7a3d" />
            </svg>
            <span className="flex flex-col items-center leading-none">
              <span className="font-display text-[27px] font-medium italic tracking-[-0.05em] text-cream sm:text-[32px]">
                60
              </span>
              <span className="mt-1 text-[7px] font-bold uppercase tracking-[0.28em] text-cream/45">
                sec
              </span>
            </span>
          </div>
        </div>

        <div className="max-w-[620px]">
          <h1 className="font-display text-[clamp(3.15rem,8.5vw,6.4rem)] font-medium leading-[0.86] tracking-[-0.052em] text-cream">
            Fruit, meet
            <br />
            <span
              className="relative inline-block pl-1 pb-1 font-light italic text-mango"
              style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}
            >
              blade.
              <svg
                viewBox="0 0 230 14"
                preserveAspectRatio="none"
                fill="none"
                aria-hidden="true"
                className="absolute -bottom-2 left-0 h-2.5 w-full text-tangerine sm:-bottom-3"
              >
                <path
                  d="M4 9.5C46 3.5 118 2.5 226 7"
                  stroke="currentColor"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h1>

          <p className="mt-7 font-display text-[clamp(1.1rem,1.9vw,1.4rem)] font-light italic tracking-[-0.01em] text-cream/65 sm:mt-8">
            Swipe fruit. Stack combos. Beat your best.
          </p>

          <div className="mt-7 sm:mt-8">
            <button
              type="button"
              onClick={onStart}
              className="group inline-flex items-center gap-3 rounded-full bg-cream py-2 pl-2 pr-5 text-[15px] font-bold tracking-[-0.01em] text-forest-950 shadow-[0_20px_45px_-18px_rgba(247,241,227,0.6)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_24px_50px_-18px_rgba(247,241,227,0.7)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mango focus-visible:ring-offset-2 focus-visible:ring-offset-forest-900 active:translate-y-0 sm:py-2.5 sm:pr-6"
            >
              <span className="grid h-9 w-9 place-items-center rounded-full bg-forest-950 text-cream transition-colors duration-200 group-hover:bg-tangerine group-hover:text-forest-950">
                <Play className="ml-0.5 h-4 w-4 fill-current" />
              </span>
              Play now
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  In-round HUD                                                       */
/* ------------------------------------------------------------------ */

function formatTime(totalSeconds: number) {
  const safe = Math.max(0, totalSeconds);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

type HudProps = {
  score: number;
  combo: number;
  timeLeft: number;
  onPause: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
};

export function Hud({
  score,
  combo,
  timeLeft,
  onPause,
  isFullscreen,
  onToggleFullscreen,
}: HudProps) {
  const seconds = Math.max(0, Math.ceil(timeLeft));
  const urgent = seconds <= 5;
  const progress = Math.max(0, Math.min(100, (timeLeft / ROUND_DURATION) * 100));

  return (
    <div className="pointer-events-none absolute inset-0 z-20 py-4 pl-[70px] pr-4 sm:py-6 sm:pl-[98px] sm:pr-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-cream/50">
            Score
          </p>
          <div className="mt-1.5 font-display text-[40px] font-medium leading-[0.82] tracking-[-0.04em] text-cream tabular-nums [text-shadow:0_10px_34px_rgba(0,0,0,0.5)] sm:text-[58px]">
            <span key={score} className="animate-score-bump inline-block">
              {score}
            </span>
          </div>
          {combo >= 2 && (
            <div
              key={combo}
              className="animate-combo-in mt-3.5 inline-flex items-center gap-1.5 rounded-full border border-mango/35 bg-mango/[0.13] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-mango shadow-[0_10px_28px_-16px_rgba(255,181,61,0.8)] backdrop-blur-md"
            >
              <Zap className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span className="font-display text-[15px] font-medium italic normal-case tracking-normal text-cream">
                {combo}×
              </span>
              combo
            </div>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <FullscreenButton
            isFullscreen={isFullscreen}
            onToggle={onToggleFullscreen}
            className="h-11 w-11"
          />
          <button
            type="button"
            onClick={onPause}
            aria-label="Pause game"
            className="glass-button pointer-events-auto grid h-11 w-11 place-items-center rounded-full text-cream transition-all duration-200 hover:scale-105 hover:bg-white/[0.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cream/70"
          >
            <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="absolute left-1/2 top-4 flex -translate-x-1/2 flex-col items-center gap-2 sm:top-6">
        <div
          className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 backdrop-blur-md transition-colors duration-300 ${
            urgent
              ? "border-berry/50 bg-berry/15 text-[#ffe1e6]"
              : "border-white/10 bg-forest-950/45 text-cream"
          }`}
        >
          <Timer
            className={`h-3.5 w-3.5 ${urgent ? "text-[#ff8a9e]" : "text-mango"}`}
            aria-hidden="true"
          />
          <span className="text-[15px] font-semibold tabular-nums tracking-tight">
            {formatTime(seconds)}
          </span>
        </div>
        <div className="h-1 w-24 overflow-hidden rounded-full bg-white/10 sm:w-36">
          <div
            className={`h-full rounded-full transition-[width] duration-300 ease-linear ${
              urgent ? "bg-berry" : "bg-gradient-to-r from-mango to-tangerine"
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Pause overlay                                                      */
/* ------------------------------------------------------------------ */

type PauseOverlayProps = {
  onResume: () => void;
  onRestart: () => void;
  onQuit: () => void;
};

export function PauseOverlay({ onResume, onRestart, onQuit }: PauseOverlayProps) {
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center overflow-y-auto bg-forest-950/60 p-4 backdrop-blur-md">
      <div className="animate-pop-in w-full max-w-[350px] rounded-[28px] border border-white/10 bg-forest-900/85 p-6 text-center shadow-[0_40px_90px_-30px_rgba(0,0,0,0.9)] backdrop-blur-2xl sm:p-7">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-white/10 bg-white/[0.05] text-cream">
          <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
        </span>
        <p className="eyebrow mt-4">Paused</p>
        <h2 className="mt-2 font-display text-[38px] font-medium leading-none tracking-[-0.035em] text-cream">
          Take a breath.
        </h2>
        <p className="mt-2.5 text-sm text-cream/55">The fruit aren&apos;t going anywhere.</p>

        <button
          type="button"
          onClick={onResume}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-cream px-5 py-3.5 text-sm font-bold text-forest-950 transition-all duration-200 hover:-translate-y-0.5 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mango focus-visible:ring-offset-2 focus-visible:ring-offset-forest-900"
        >
          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          Resume round
        </button>

        <div className="mt-3 flex items-center justify-center gap-2">
          <button type="button" onClick={onRestart} className="btn-ghost">
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Restart
          </button>
          <button type="button" onClick={onQuit} className="btn-ghost">
            <Home className="h-3.5 w-3.5" aria-hidden="true" />
            Main menu
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Game over overlay                                                  */
/* ------------------------------------------------------------------ */

export type GameResult = {
  score: number;
  sliced: number;
  bestCombo: number;
  previousBest: number;
  best: number;
  isNewBest: boolean;
};

type GameOverOverlayProps = {
  result: GameResult;
  onPlayAgain: () => void;
  onMenu: () => void;
};

const CONFETTI = [
  { left: "8%", top: "13%", color: "#c8ef5a", rotate: 18, delay: 0, duration: 3.4 },
  { left: "15%", top: "72%", color: "#ffb53d", rotate: -24, delay: 0.4, duration: 4.1 },
  { left: "24%", top: "34%", color: "#ff4d6d", rotate: 40, delay: 0.9, duration: 3.8 },
  { left: "80%", top: "20%", color: "#ff7a3d", rotate: -15, delay: 0.2, duration: 4.4 },
  { left: "89%", top: "58%", color: "#35dcc8", rotate: 32, delay: 0.7, duration: 3.6 },
  { left: "73%", top: "80%", color: "#c8ef5a", rotate: -35, delay: 1.1, duration: 4 },
  { left: "6%", top: "46%", color: "#e56bff", rotate: 12, delay: 0.6, duration: 4.6 },
  { left: "92%", top: "36%", color: "#ffb53d", rotate: 26, delay: 1.3, duration: 3.9 },
  { left: "34%", top: "8%", color: "#35dcc8", rotate: -8, delay: 0.3, duration: 4.2 },
  { left: "64%", top: "7%", color: "#ff4d6d", rotate: 22, delay: 1, duration: 3.5 },
];

export function GameOverOverlay({ result, onPlayAgain, onMenu }: GameOverOverlayProps) {
  const { score, sliced, bestCombo, previousBest, best, isNewBest } = result;

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center overflow-y-auto bg-forest-950/72 p-4 backdrop-blur-md sm:p-6">
      {isNewBest && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {CONFETTI.map((piece, index) => (
            <span
              key={index}
              className="confetti-piece"
              style={{
                left: piece.left,
                top: piece.top,
                backgroundColor: piece.color,
                animationDelay: `${piece.delay}s`,
                animationDuration: `${piece.duration}s`,
                transform: `rotate(${piece.rotate}deg)`,
              }}
            />
          ))}
        </div>
      )}

      <div
        role="status"
        aria-live="polite"
        className="animate-pop-in relative w-full max-w-[430px] rounded-[30px] border border-white/10 bg-forest-900/90 px-5 py-5 text-center shadow-[0_45px_100px_-32px_rgba(0,0,0,0.95)] backdrop-blur-2xl sm:px-8 sm:py-7"
      >
        <div className="flex justify-center">
          {isNewBest ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-lime px-3.5 py-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-forest-950 shadow-[0_10px_30px_-10px_rgba(200,239,90,0.7)]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              New personal best
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3.5 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.16em] text-cream/65">
              <Timer className="h-3.5 w-3.5 text-mango" aria-hidden="true" />
              Round complete
            </span>
          )}
        </div>

        <p className="eyebrow mt-4">Final score</p>
        <div
          className={`mt-1 font-display text-[clamp(4.2rem,16vw,6.6rem)] font-medium leading-[0.82] tracking-[-0.055em] tabular-nums ${
            isNewBest
              ? "bg-gradient-to-b from-white via-cream to-mango bg-clip-text text-transparent"
              : "text-cream"
          }`}
        >
          {score}
        </div>

        <p className="mx-auto mt-3.5 max-w-[300px] text-[13.5px] leading-relaxed text-cream/60">
          {isNewBest ? (
            previousBest > 0 ? (
              <>
                You beat your old best of{" "}
                <span className="font-semibold text-cream/90">{previousBest}</span>. Nicely
                sliced.
              </>
            ) : (
              <>Your first best is on the board. The bar is set.</>
            )
          ) : best > 0 ? (
            score === best ? (
              <>
                You matched your personal best of{" "}
                <span className="font-semibold text-cream/90">{best}</span>. One more cut
                next time!
              </>
            ) : score === 0 ? (
              <>
                Personal best is still{" "}
                <span className="font-semibold text-cream/90">{best}</span> — shake it off
                and go again.
              </>
            ) : (
              <>
                Personal best is still{" "}
                <span className="font-semibold text-cream/90">{best}</span> — {best - score}{" "}
                away from a new one.
              </>
            )
          ) : (
            <>No points this time — warm up that wrist and go again.</>
          )}
        </p>

        <div className="mx-auto mt-4 grid max-w-[300px] grid-cols-2 divide-x divide-white/[0.07] rounded-2xl border border-white/[0.07] bg-white/[0.03] py-3">
          <div>
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-cream/40">
              Fruit sliced
            </p>
            <p className="mt-1 font-display text-[26px] font-medium leading-none text-cream tabular-nums">
              {sliced}
            </p>
          </div>
          <div>
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-cream/40">
              Best chain
            </p>
            <p className="mt-1 font-display text-[26px] font-medium leading-none text-cream tabular-nums">
              {bestCombo > 1 ? `${bestCombo}×` : bestCombo === 1 ? "1×" : "—"}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-col items-stretch justify-center gap-2 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={onPlayAgain}
            className="group inline-flex items-center justify-center gap-2 rounded-full bg-cream px-6 py-3.5 text-sm font-bold text-forest-950 shadow-[0_18px_40px_-18px_rgba(247,241,227,0.55)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mango focus-visible:ring-offset-2 focus-visible:ring-offset-forest-900"
          >
            <RotateCcw className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-rotate-45" aria-hidden="true" />
            Play again
          </button>
          <button type="button" onClick={onMenu} className="btn-ghost justify-center">
            <Home className="h-3.5 w-3.5" aria-hidden="true" />
            Main menu
          </button>
        </div>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-[10.5px] font-medium text-cream/38">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Saved only in this browser. No account, no cloud.
        </p>
      </div>
    </div>
  );
}
