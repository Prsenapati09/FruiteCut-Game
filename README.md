# Fruitcut

A tiny 60-second fruit-slicing arcade built with Next.js, React, TypeScript and Tailwind CSS.

Swipe through flying fruit to slice it in two, chain cuts within half a second for bigger combo points, and chase your personal best. Everything runs in the browser — no accounts, no backend.

## Play

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

- **Play:** pick a blade on the home page (right sidebar on desktop, below the stage on mobile) and press **Play now**. The round opens fullscreen with the blade rail on the left edge.
- **Slice:** swipe (or drag) across fruit on the stage.
- **Combo:** slice again within half a second to grow the chain multiplier.
- **Swap blades mid-round:** tap a knife icon on the left rail, or press `1`–`5` (Chef's Knife, Santoku, Cleaver, Karambit, Katana). Each blade has its own trail and sound.
- **Fullscreen:** click Play to enter fullscreen; use the expand button in the HUD to toggle it during a round. **Main menu** exits fullscreen back to the home picker.
- **Pause / resume:** `Space` or `P` (or the pause button). `Esc` also pauses / resumes.
- **Mute:** `M` or the speaker button.

## Local-only storage

High score and preferences are saved in `localStorage` on this device only:

- `fruitcut.best.v1` — best score
- `fruitcut.knife.v1` — selected blade
- `fruitcut.muted.v1` — sound preference

## Scripts

```bash
npm run dev     # development server
npm run build   # production build
npm run start   # serve the production build
npm run lint    # eslint
```

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS v4
- Canvas 2D game loop, procedural fruit art and Web Audio synthesized sound effects (no image or audio assets)
- Fonts via Fontsource: Fraunces and DM Sans
