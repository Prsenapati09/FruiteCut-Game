export const KNIFE_IDS = [
  "chef",
  "santoku",
  "cleaver",
  "karambit",
  "katana",
] as const;

export type KnifeId = (typeof KNIFE_IDS)[number];

export type KnifeDef = {
  id: KnifeId;
  name: string;
  tagline: string;
  trail: {
    core: string;
    glow: string;
    hot: string;
    width: number;
  };
  canvas: {
    handle: string;
    handleDark: string;
    guard: string;
    blade: string;
    bladeEdge: string;
  };
  slash: {
    noiseFreq: number;
    noiseQ: number;
    duration: number;
    bodyHz: number;
    ringHz: number;
    ringLevel: number;
    noiseLevel: number;
    ringDecay: number;
  };
};

export const KNIVES: Record<KnifeId, KnifeDef> = {
  chef: {
    id: "chef",
    name: "Chef's Knife",
    tagline: "The everyday all-rounder.",
    trail: { core: "#fff8e6", glow: "#ffb347", hot: "#ffd88a", width: 1 },
    canvas: {
      handle: "#c27a45",
      handleDark: "#7d4522",
      guard: "#d8dcd8",
      blade: "#f5f3ea",
      bladeEdge: "#b9c2c2",
    },
    slash: {
      noiseFreq: 1850,
      noiseQ: 0.9,
      duration: 0.18,
      bodyHz: 190,
      ringHz: 3600,
      ringLevel: 0.055,
      noiseLevel: 0.32,
      ringDecay: 0.07,
    },
  },
  santoku: {
    id: "santoku",
    name: "Santoku",
    tagline: "Clean, precise, effortless.",
    trail: { core: "#ecfffb", glow: "#35dcc8", hot: "#8df7e8", width: 0.96 },
    canvas: {
      handle: "#1d4b44",
      handleDark: "#0c2622",
      guard: "#cfd8d5",
      blade: "#edf3f1",
      bladeEdge: "#9fb8b4",
    },
    slash: {
      noiseFreq: 2700,
      noiseQ: 1.15,
      duration: 0.15,
      bodyHz: 235,
      ringHz: 4700,
      ringLevel: 0.06,
      noiseLevel: 0.28,
      ringDecay: 0.055,
    },
  },
  cleaver: {
    id: "cleaver",
    name: "Cleaver",
    tagline: "Heavy, bold and satisfying.",
    trail: { core: "#fff0e2", glow: "#ff6a3d", hot: "#ffb08f", width: 1.28 },
    canvas: {
      handle: "#6b4632",
      handleDark: "#392217",
      guard: "#b8bfbd",
      blade: "#eef0eb",
      bladeEdge: "#aab4b2",
    },
    slash: {
      noiseFreq: 900,
      noiseQ: 0.7,
      duration: 0.25,
      bodyHz: 105,
      ringHz: 1650,
      ringLevel: 0.03,
      noiseLevel: 0.42,
      ringDecay: 0.06,
    },
  },
  karambit: {
    id: "karambit",
    name: "Karambit",
    tagline: "Quick as a whisper.",
    trail: { core: "#ffeaff", glow: "#e56bff", hot: "#f5b0ff", width: 0.8 },
    canvas: {
      handle: "#5a2f72",
      handleDark: "#2e163d",
      guard: "#d4d3d9",
      blade: "#f0edf4",
      bladeEdge: "#b9b3c3",
    },
    slash: {
      noiseFreq: 3900,
      noiseQ: 1.35,
      duration: 0.12,
      bodyHz: 320,
      ringHz: 5900,
      ringLevel: 0.065,
      noiseLevel: 0.26,
      ringDecay: 0.045,
    },
  },
  katana: {
    id: "katana",
    name: "Katana",
    tagline: "One graceful, ringing arc.",
    trail: { core: "#edf5ff", glow: "#5aa7ff", hot: "#aad2ff", width: 0.88 },
    canvas: {
      handle: "#243a63",
      handleDark: "#101d38",
      guard: "#d5b46a",
      blade: "#f1f4f8",
      bladeEdge: "#aebdd4",
    },
    slash: {
      noiseFreq: 3300,
      noiseQ: 1.6,
      duration: 0.28,
      bodyHz: 265,
      ringHz: 3150,
      ringLevel: 0.075,
      noiseLevel: 0.25,
      ringDecay: 0.16,
    },
  },
};

export const KNIFE_LIST: KnifeDef[] = KNIFE_IDS.map((id) => KNIVES[id]);

export function isKnifeId(value: unknown): value is KnifeId {
  return typeof value === "string" && (KNIFE_IDS as readonly string[]).includes(value);
}
