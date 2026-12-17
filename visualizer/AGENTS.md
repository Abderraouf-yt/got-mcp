# visualizer/ — graph viewer

## Purpose

React 19 + TypeScript + Vite app that renders the thought graph as a DAG and streams live updates from the HTTP bridge.

## Ownership

Independent npm package (`visualizer/package.json`): own dependencies (`@xyflow/react`, `dagre`, `swr`, `lucide-react`), own ESLint config, own build output `dist/` (gitignored).

## Local Contracts

- Bridge URL: `import.meta.env.VITE_BRIDGE_URL`, default `http://localhost:3002`. Uses `GET /api/graph/stream` (SSE) and `GET /health` on the bridge (`src/server/http.ts`).
- Falls back to `public/demo-state.json` when the bridge is unreachable.
- The bridge allows CORS origin `http://localhost:5173` — Vite's default dev port.
- Netlify build (`netlify.toml`): base `visualizer`, command `npm run build`, publish `dist`.

## Work Guidance

- Keep graph rendering in `src/App.tsx` and node styling in `src/components/ThoughtNode.tsx`.
- Run the build after edits; the root CI job runs it too.

## Verification

- `cd visualizer && npm ci && npm run build`
- `npm run lint` for ESLint.

## Child DOX Index

(none yet)
