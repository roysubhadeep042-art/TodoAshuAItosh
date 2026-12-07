# TaskFlow (`TodoAshuAItosh`) • Spatial Task Engine

Natural-language task manager for **শুভদীপ রায় (Subhadeep Roy)** with automatic 10:00 PM nightly rollover, Morning Plan generation, and a React Three Fiber 3D spatial viewing engine.

## Architecture & Modes

The bottom floating glassmorphic `ViewModeSwitcher` provides 4 viewing modes, defaulting to the fast **2D Task Board (`TASKS`)**:

1. **`TASKS` (Default — 1st Tab):** High-speed 2D natural-language task input powered by `chrono-node` + live parsed preview chips, smart priority/deadline sorting, filter tabs, and `pb-28` clearance above the floating switcher.
2. **`ORBIT` (2nd Tab — Spatial Priority Ring):** Live tasks orbit a central chronometer core as obsidian/chrome monoliths grouped into *Rolled / Urgent* (`#FF5500`), *Today* (`#00E5FF`), *Upcoming*, and *Completed* rings.
3. **`ROLLOVER 3D` (3rd Tab — Exploded Nightly Rollover Pipeline):** 3-tier procedural architecture stack (*Tier 1: NLP Parser*, *Tier 2: Live Task & Streak Engine*, *Tier 3: Midnight Auto-Rollover Daemon*) with animated data splines and clickable tier telemetry cards.
4. **`BLUEPRINT` (4th Tab — Tactical Wireframe Inspector):** `#00E5FF` / `#FF5500` schematic wireframe view with constrained `OrbitControls` and live FPS, draw-call, triangle, and DPR telemetry.

## Development

```bash
npm install
npm run dev
```

## Verification & Deployment

```bash
npm run typecheck
npm run lint
npm run build
```

Configured for automatic zero-config static deployment on Vercel (`dist/`).
