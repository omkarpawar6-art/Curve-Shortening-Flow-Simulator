# Curve Shortening Flow Simulator

An interactive mathematical simulation of Curve Shortening Flow (CSF) — the geometric flow where each point on a closed plane curve moves inward at a speed proportional to its local curvature. Mathematically rigorous, 60 FPS, and fully interactive.

## Run & Operate

- `pnpm --filter @workspace/csf-simulation run dev` — run the CSF simulation (port from workflow)
- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000, currently unused)
- `pnpm run typecheck` — full typecheck across all packages

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind CSS v4
- Simulation: pure TypeScript canvas — no simulation libraries
- API: Express 5 (pre-configured, not yet used by the frontend)

## Where things live

- `artifacts/csf-simulation/src/App.tsx` — main simulation shell, animation loop
- `artifacts/csf-simulation/src/lib/csf.ts` — core CSF math (curvature, adaptive timestep, resampling)
- `artifacts/csf-simulation/src/lib/presets.ts` — preset curve generators
- `artifacts/csf-simulation/src/lib/charts.ts` — canvas chart rendering
- `artifacts/csf-simulation/src/components/SimCanvas.tsx` — canvas rendering, camera, hover tooltip
- `artifacts/csf-simulation/src/components/Sidebar.tsx` — controls, stats, presets
- `artifacts/csf-simulation/src/components/MathPlots.tsx` — live mathematical plots
- `artifacts/csf-simulation/src/components/Education.tsx` — collapsible theory panel

## Architecture decisions

- **Simulation state in refs, not React state** — the animation loop runs entirely through refs to avoid React re-renders on every frame. Only UI controls use `useState`.
- **Arc-length–scaled curvature vector** — the key fix: κN[i] = (û_fwd − û_bwd) / h_avg. Without dividing by segment length, curvature would be resolution-dependent (wrong for CSF).
- **Adaptive timestep** — dt is clamped to `0.5 * h_min / max|κN|` to prevent numerical blow-up at sharp corners.
- **Periodic resampling** — every 8 steps, the curve is resampled to maintain even point spacing using arc-length parameterization.
- **Time tracked from actualDt** — physical time accumulates from the clamped timestep, not the UI dt, so plots are mathematically accurate.

## Product

Interactive simulation where users can:
- Draw freehand curves and watch them evolve under CSF
- Load 11 preset shapes (circle, ellipse, star, heart, etc.)
- Run demonstration flows (Smooth a Star, Shrink Circle, etc.)
- Visualize curvature via color (blue → red), normals, tangents
- Monitor live statistics and live mathematical plots
- Hover over any point to see curvature, speed, normal, tangent
- Zoom/pan the canvas, drag control points when paused
- Export PNG / CSV, import CSV curves

## User preferences

_Populate as you build._

## Gotchas

- The CSF evolution uses `vectors[i]` (the arc-length–scaled κN vector), not the raw unit tangent difference.
- Never read the generated `lib/api-client-react` files — they are large and unnecessary for this frontend-only project.
- Simulation validity check (`computeStats`) intentionally uses very small thresholds (area ≥ 4 px²) so curves can collapse all the way before stopping.
