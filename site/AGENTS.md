# site/ — marketing site

## Purpose

Vite + React + Tailwind + GSAP single-page landing site for got-mcp.

## Ownership

Independent npm package (`site/package.json`); separate from the server and from `visualizer/`.

## Local Contracts

- Build: `npm run build` (Vite) → `dist/`; `npm run lint` runs ESLint.
- No CI job builds this package — the root CI covers only the server and `visualizer/`.

## Work Guidance

(none yet)

## Verification

- `cd site && npm ci && npm run build`

## Child DOX Index

(none yet)
