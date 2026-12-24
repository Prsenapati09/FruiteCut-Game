import type { KnifeId } from "./knives";

export type KnifeShape = {
  /** Point on the blade that should sit under the pointer. */
  tip: [number, number];
  blade: string;
  edge: string;
  handle: string;
  guard?: string;
  handleLines?: string[];
  rivets?: Array<[number, number]>;
  dimples?: Array<[number, number, number]>;
  hole?: [number, number, number];
  ring?: { x: number; y: number; r: number };
};

/** Shared vector geometry for the picker cards and the in-game blade sprite. */
export const KNIFE_SHAPES: Record<KnifeId, KnifeShape> = {
  chef: {
    tip: [5, 31],
    blade:
      "M5 31 C17 19.5 38 11 71 11 L72 34.5 C52 37.5 26 37.5 5 31 Z",
    edge: "M8 31.4 C27 36.3 50 36 70 33.6",
    handle:
      "M73 17 C86 16 102 14 113 14 C117.2 14 119.5 16.8 119.5 21 C119.5 26.6 117 31.2 112 31.2 C100 31.2 86 30.2 73 29.2 Z",
    guard: "M71 11.5 L76.5 11.5 L77.5 34 L71.5 34 Z",
    rivets: [
      [83, 22.2],
      [94, 21.6],
      [105, 21.1],
    ],
  },
  santoku: {
    tip: [6, 30],
    blade:
      "M6 30 C22 19 42 13.5 71 13.5 L72 31 C54 36.5 28 36 6 30 Z",
    edge: "M10 30.5 C28 35 50 35 70 31.5",
    handle:
      "M74 18 C88 17 102 15.5 113 15.5 C117.5 15.5 119.5 18.5 119.5 23 C119.5 28 117.2 31.8 112.5 31.8 C100 32 87 31 74 29.2 Z",
    guard: "M71 13.5 L75.5 13.5 L76 32.5 L71.5 32.5 Z",
    dimples: [
      [55, 21.5, 2.8],
      [46, 24, 2.2],
      [63, 24.2, 2.2],
    ],
    rivets: [
      [88, 23.4],
      [97, 22.8],
      [106, 22.5],
    ],
  },
  cleaver: {
    tip: [5, 27],
    blade:
      "M8 11.5 L65 11.5 C68.5 11.5 72 14 72 18 L72 39 C72 41.2 70.5 43 68 43 L10 43 C6.8 43 5 40.5 5 37 L5 17 C5 13.8 6 11.5 8 11.5 Z",
    edge: "M10 40.6 L68 40.6",
    handle:
      "M74 20 C86 19.5 102 19 113 19 C117 19 119.5 21.5 119.5 25 C119.5 29.5 117 33.8 112.5 33.8 C100 33.8 86 33.3 74 32.6 Z",
    guard: "M71 16.5 L76 16.5 L76.5 36.8 L71.5 36.8 Z",
    hole: [59.5, 20.8, 3.1],
    rivets: [
      [85, 26.5],
      [96, 26.4],
      [106.5, 26.4],
    ],
  },
  karambit: {
    tip: [6, 50],
    blade:
      "M6 50 C8 29 25 10 62 12 L63 22 C41 21 27 31 21.5 45 C15.5 44.5 10.5 47 6 50 Z",
    edge: "M61 21 C41 20.4 28 30 22 43.5",
    handle:
      "M61 12.5 C80 11.5 100 18 112 29.5 C115.5 33 114 38.5 109.5 40 C105.5 41.5 101 39.5 98 36.5 C86.5 27 74 25.8 61.5 25.5 Z",
    guard: "M61 11.5 L65.5 12 L65.8 25.8 L61.5 25.5 Z",
    ring: { x: 111, y: 37.8, r: 6.6 },
    handleLines: ["M78 21.6 C86 22.6 93 26 99.5 32"],
  },
  katana: {
    tip: [3, 38],
    blade:
      "M3 38 C24 28 52 15.5 87 9 L88 15.5 C60 21.5 34 31.5 6.5 40.5 C5 39.8 4 39 3 38 Z",
    edge: "M8 38.2 C34 30 60 20.5 86 14.3",
    handle:
      "M87 11.5 L113 8.5 C116.5 8.2 118.5 10.2 118.8 13.2 L119.2 16.5 C119.4 19.5 117.8 21.5 114.5 21.9 L87.5 24.5 Z",
    guard:
      "M84 5.5 C87.5 6.5 88.5 11 88.5 15 C88.5 19 87.5 23.5 84 24.5 C81.5 23.5 81 19 81 15 C81 11 81.5 6.5 84 5.5 Z",
    handleLines: [
      "M93 11.1 L96.5 22.6",
      "M100 10.3 L103.5 21.8",
      "M107 9.5 L110.5 21",
      "M114 8.7 L117 20.2",
    ],
  },
};
