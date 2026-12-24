import { isKnifeId, type KnifeId } from "./knives";

const KEYS = {
  best: "fruitcut.best.v1",
  knife: "fruitcut.knife.v1",
  muted: "fruitcut.muted.v1",
} as const;

const STORAGE_EVENT = "fruitcut:storage";

/** In-memory fallback for browsers where localStorage is blocked. */
const memory = new Map<string, string>();

function read(key: string): string | null {
  try {
    const value = window.localStorage.getItem(key);
    if (value !== null) return value;
  } catch {
    // Storage blocked — fall through to the in-memory copy.
  }
  return memory.get(key) ?? null;
}

function write(key: string, value: string) {
  memory.set(key, value);
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Private mode or full storage: the value still lives for this session.
  }
  window.dispatchEvent(new Event(STORAGE_EVENT));
}

/** Subscription used by useSyncExternalStore so the UI reacts to local writes. */
export function subscribeStorage(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(STORAGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(STORAGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function loadBestScore(): number {
  const raw = read(KEYS.best);
  if (!raw) return 0;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function saveBestScore(score: number) {
  write(KEYS.best, String(Math.max(0, Math.floor(score))));
}

export function loadKnife(): KnifeId | null {
  const raw = read(KEYS.knife);
  return isKnifeId(raw) ? raw : null;
}

export function saveKnife(id: KnifeId) {
  write(KEYS.knife, id);
}

export function loadMuted(): boolean {
  return read(KEYS.muted) === "1";
}

export function saveMuted(muted: boolean) {
  write(KEYS.muted, muted ? "1" : "0");
}

/* Stable server snapshots for hydration. */
export const serverBestScore = () => 0;
export const serverKnife = (): KnifeId | null => null;
export const serverMuted = () => false;
export const serverHydrated = () => false;
export const clientHydrated = () => true;
