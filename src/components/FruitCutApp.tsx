"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  Keyboard,
  MousePointer2,
  ShieldCheck,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { KnifePicker } from "./KnifePicker";
import { KnifeRail } from "./KnifeRail";
import {
  GameOverOverlay,
  Hud,
  PauseOverlay,
  StartOverlay,
  type GameResult,
} from "./StageOverlays";
import { sound } from "@/lib/audio";
import { FruitGame, ROUND_DURATION, type GamePhase } from "@/lib/game-engine";
import { KNIVES, KNIFE_LIST, type KnifeId } from "@/lib/knives";
import {
  clientHydrated,
  loadBestScore,
  loadKnife,
  loadMuted,
  saveBestScore,
  saveKnife,
  saveMuted,
  serverBestScore,
  serverHydrated,
  serverKnife,
  serverMuted,
  subscribeStorage,
} from "@/lib/storage";

const PLAY_HINTS = [
  {
    icon: MousePointer2,
    title: "Swipe",
    text: "across fruit to slice it.",
  },
  {
    icon: Zap,
    title: "Chain",
    text: "cuts within 0.5s for more points.",
  },
  {
    icon: Timer,
    title: "Sixty seconds",
    text: "to beat your best.",
  },
];

function BrandMark() {
  return (
    <div className="flex select-none items-center gap-2.5">
      <svg viewBox="0 0 40 40" className="h-9 w-9 shrink-0" aria-hidden="true">
        <rect width="40" height="40" rx="13" fill="#c8ef5a" />
        <path
          d="M8.5 23.4C8.5 16.2 13.9 11.4 20.6 11.4C27.2 11.4 31.6 16.3 31.6 23C31.6 28.4 27.2 31.2 20 31.2C12.8 31.2 8.5 28.2 8.5 23.4Z"
          fill="#081a14"
        />
        <path
          d="M5.5 27.2L34.2 12.4"
          stroke="#ff7a3d"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <circle cx="15.6" cy="22.4" r="1.15" fill="#c8ef5a" />
        <circle cx="22.8" cy="21.2" r="1.15" fill="#c8ef5a" />
        <circle cx="20.4" cy="26.7" r="1.15" fill="#c8ef5a" />
        <path
          d="M20.2 11.2C21.6 8.4 24.2 7.6 26.6 8.1C26.3 10.8 24 12.3 20.2 11.2Z"
          fill="#0d2a20"
        />
      </svg>
      <span className="font-display text-[23px] font-semibold leading-none tracking-[-0.035em] text-cream">
        Fruit<span className="font-medium italic text-mango">cut</span>
        <span className="text-tangerine">.</span>
      </span>
    </div>
  );
}

export default function FruitCutApp() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const engineRef = useRef<FruitGame | null>(null);

  // Local-only data lives in localStorage and is read through an external store.
  const best = useSyncExternalStore(subscribeStorage, loadBestScore, serverBestScore);
  const storedKnife = useSyncExternalStore(subscribeStorage, loadKnife, serverKnife);
  const knifeId: KnifeId = storedKnife ?? "chef";
  const muted = useSyncExternalStore(subscribeStorage, loadMuted, serverMuted);
  const hydrated = useSyncExternalStore(subscribeStorage, clientHydrated, serverHydrated);

  const [phase, setPhase] = useState<GamePhase>("idle");
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_DURATION);
  const [result, setResult] = useState<GameResult | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  /* Create the canvas engine once. */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let game: FruitGame | null = null;
    try {
      game = new FruitGame(canvas, {
        onScore: (nextScore, nextCombo) => {
          setScore(nextScore);
          setCombo(nextCombo);
        },
        onTime: (remaining) => {
          setTimeLeft(remaining);
        },
        onEnd: (stats) => {
          const previousBest = loadBestScore();
          const isNewBest = stats.score > previousBest;
          const nextBest = isNewBest ? stats.score : previousBest;
          if (isNewBest) saveBestScore(nextBest);
          setResult({
            score: stats.score,
            sliced: stats.sliced,
            bestCombo: stats.bestCombo,
            previousBest,
            best: nextBest,
            isNewBest,
          });
          setCombo(0);
          setTimeLeft(0);
          setPhase("over");
        },
      });
    } catch {
      game = null;
    }
    engineRef.current = game;

    return () => {
      engineRef.current = null;
      game?.destroy();
    };
  }, []);

  /* Keep the engine's blade and the sound engine in sync with stored preferences. */
  useEffect(() => {
    engineRef.current?.setKnife(KNIVES[knifeId]);
  }, [knifeId]);

  useEffect(() => {
    sound.setMuted(muted);
  }, [muted]);

  const startGame = useCallback(() => {
    // Playing always goes fullscreen so the blade rail sits on the left edge of the screen.
    const stage = stageRef.current;
    if (stage && !document.fullscreenElement) {
      try {
        const request = stage.requestFullscreen?.();
        if (request) void request.catch(() => {});
      } catch {
        // Unsupported or blocked (e.g. iPhone Safari): the round still plays inline.
      }
    }
    sound.unlock();
    sound.playStart();
    setResult(null);
    setScore(0);
    setCombo(0);
    setTimeLeft(ROUND_DURATION);
    engineRef.current?.setKnife(KNIVES[knifeId]);
    engineRef.current?.startRound();
    setPhase("playing");
  }, [knifeId]);

  const pauseGame = useCallback(() => {
    if (phase !== "playing") return;
    engineRef.current?.pause();
    setPhase("paused");
  }, [phase]);

  const resumeGame = useCallback(() => {
    if (phase !== "paused") return;
    sound.unlock();
    sound.playClick();
    engineRef.current?.resume();
    setPhase("playing");
  }, [phase]);

  const quitToMenu = useCallback(() => {
    sound.unlock();
    sound.playClick();
    if (document.fullscreenElement) {
      try {
        void document.exitFullscreen().catch(() => {});
      } catch {
        // Ignore: leaving fullscreen is best-effort.
      }
    }
    engineRef.current?.toIdle();
    setResult(null);
    setScore(0);
    setCombo(0);
    setTimeLeft(ROUND_DURATION);
    setPhase("idle");
  }, []);

  const handleSelectKnife = useCallback(
    (id: KnifeId) => {
      sound.unlock();
      sound.previewKnife(KNIVES[id]);
      if (id === knifeId) return;
      saveKnife(id);
      engineRef.current?.setKnife(KNIVES[id]);
    },
    [knifeId],
  );

  const toggleMute = useCallback(() => {
    const next = !muted;
    saveMuted(next);
    sound.setMuted(next);
    if (!next) {
      sound.unlock();
      sound.playClick();
    }
  }, [muted]);

  /* Fullscreen the stage so the blade rail sits right on the screen's left edge. */
  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === stageRef.current);
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    sound.unlock();
    sound.playClick();
    try {
      if (document.fullscreenElement === stage) {
        void document.exitFullscreen().catch(() => {});
      } else if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      } else {
        void stage.requestFullscreen().catch(() => {});
      }
    } catch {
      // Fullscreen can be blocked by the browser or unsupported (e.g. iPhone).
    }
  }, []);

  /* Auto-pause if the tab is hidden mid-round. */
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden" && phase === "playing") {
        engineRef.current?.pause();
        setPhase("paused");
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [phase]);

  /* Keyboard shortcuts: 1–5 blades, Space start/pause, P/Esc pause, M mute. */
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      const key = event.key.toLowerCase();

      if (key >= "1" && key <= "5") {
        const knife = KNIFE_LIST[Number(key) - 1];
        if (knife && phase !== "over") handleSelectKnife(knife.id);
        return;
      }

      if (key === "m") {
        toggleMute();
        return;
      }

      if (key === "p" || key === "escape") {
        if (phase === "playing") {
          event.preventDefault();
          pauseGame();
        } else if (phase === "paused") {
          event.preventDefault();
          resumeGame();
        }
        return;
      }

      if (key === " " || key === "spacebar") {
        const onButton =
          !!target && (target.tagName === "BUTTON" || target.tagName === "A");
        if (onButton) return; // let the focused control handle Space itself
        event.preventDefault();
        if (phase === "idle" || phase === "over") startGame();
        else if (phase === "playing") pauseGame();
        else if (phase === "paused") resumeGame();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase, startGame, pauseGame, resumeGame, handleSelectKnife, toggleMute]);

  const showHud = phase === "playing" || phase === "paused";

  return (
    <div className="app-bg relative flex min-h-dvh flex-col overflow-x-clip text-cream lg:h-dvh lg:overflow-hidden">
      <div className="grain pointer-events-none fixed inset-0 z-50" aria-hidden="true" />

      <header className="relative z-10 mx-auto flex w-full max-w-[1480px] shrink-0 items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-10 lg:py-5">
        <BrandMark />
        <div className="flex items-center gap-2">
          <div
            className="inline-flex h-10 items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] pl-3 pr-3.5 backdrop-blur-md"
            title="High score — saved on this device"
          >
            <Trophy className="h-3.5 w-3.5 text-mango" aria-hidden="true" />
            <span className="hidden text-[10px] font-semibold uppercase tracking-[0.18em] text-cream/45 sm:inline">
              Best
            </span>
            <span
              className="min-w-[1.5ch] text-sm font-bold tabular-nums text-cream"
              aria-label={hydrated ? `High score: ${best}` : "Loading high score"}
            >
              {hydrated ? best : "–"}
            </span>
          </div>
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? "Unmute sound" : "Mute sound"}
            aria-pressed={muted}
            title={muted ? "Unmute (M)" : "Mute (M)"}
            className="glass-button grid h-10 w-10 place-items-center rounded-full text-cream transition-all duration-200 hover:bg-white/[0.09] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cream/70"
          >
            {muted ? (
              <VolumeX className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-[1480px] flex-1 px-3 pb-4 sm:px-6 sm:pb-6 lg:px-10 lg:pb-8">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:gap-4 lg:h-full lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_340px] lg:grid-rows-[minmax(0,1fr)] xl:grid-cols-[minmax(0,1fr)_356px]">
          <section
            ref={stageRef}
            aria-label="Fruit slicing game"
            className="stage-shell relative isolate min-h-[430px] min-w-0 overflow-hidden rounded-[30px] border border-white/[0.09] sm:rounded-[34px] lg:h-full lg:min-h-0"
          >
            <div className="stage-backdrop pointer-events-none absolute inset-0" aria-hidden="true" />
            <div className="stage-pattern pointer-events-none absolute inset-0" aria-hidden="true" />

            <canvas
              ref={canvasRef}
              aria-label="Fruit cutting stage. Swipe across the flying fruit to slice it."
              className="absolute inset-0 z-10 h-full w-full cursor-none select-none"
            >
              Your browser does not support the canvas element.
            </canvas>

            {phase === "idle" && <StartOverlay onStart={startGame} />}

            {phase === "playing" && (
              <KnifeRail knifeId={knifeId} onSelect={handleSelectKnife} />
            )}

            {showHud && (
              <Hud
                score={score}
                combo={combo}
                timeLeft={timeLeft}
                onPause={pauseGame}
                isFullscreen={isFullscreen}
                onToggleFullscreen={toggleFullscreen}
              />
            )}

            {phase === "paused" && (
              <PauseOverlay
                onResume={resumeGame}
                onRestart={startGame}
                onQuit={quitToMenu}
              />
            )}

            {phase === "over" && result && (
              <GameOverOverlay result={result} onPlayAgain={startGame} onMenu={quitToMenu} />
            )}
          </section>

          <aside className="flex min-h-0 min-w-0 flex-col gap-5 rounded-[28px] border border-white/[0.07] bg-white/[0.028] p-4 backdrop-blur-xl sm:rounded-[30px] sm:p-5 lg:overflow-y-auto">
            {phase !== "playing" && (
              <KnifePicker knifeId={knifeId} onSelect={handleSelectKnife} />
            )}

            <p className="text-[11.5px] leading-relaxed text-cream/40 lg:hidden">
              Swipe fruit to slice it. Tap Play to go fullscreen and swap blades from the
              left rail.
            </p>

            <div className="hidden rounded-[24px] border border-white/[0.06] bg-forest-950/35 p-4 lg:block">
              <p className="eyebrow">How to play</p>
              <ul className="mt-3.5 space-y-3">
                {PLAY_HINTS.map(({ icon: Icon, title, text }) => (
                  <li
                    key={title}
                    className="flex items-start gap-2.5 text-[12.5px] leading-snug text-cream/60"
                  >
                    <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg border border-white/[0.07] bg-white/[0.04] text-mango">
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span>
                      <strong className="font-semibold text-cream/90">{title}</strong> {text}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex items-start gap-2 border-t border-white/[0.06] pt-3 text-[10.5px] leading-relaxed text-cream/35">
                <Keyboard className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>1–5 blades · Space start / pause · M mute</span>
              </div>
            </div>

            <p className="mt-auto hidden items-center justify-center gap-1.5 pt-1 text-center text-[10.5px] font-medium text-cream/30 lg:flex">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              No accounts. No cloud. Just fruit.
            </p>
          </aside>
        </div>
      </main>
    </div>
  );
}
