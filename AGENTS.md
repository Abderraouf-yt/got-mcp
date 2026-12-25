# AGENTS.md — Thought Graph (got-mcp)

DOX root for this repository. Read this file first, then walk to the nearest child `AGENTS.md` for any path you touch.

## DOX framework

- DOX is a highly performant AGENTS.md hierarchy installed here
- Agent must follow DOX instructions across any edits

### Core Contract

- AGENTS.md files are binding work contracts for their subtrees
- Work products, source materials, instructions, records, assets, and durable docs must stay understandable from the nearest applicable AGENTS.md plus every parent AGENTS.md above it

### Read Before Editing

1. Read the root AGENTS.md
2. Identify every file or folder you expect to touch
3. Walk from the repository root to each target path
4. Read every AGENTS.md found along each route
5. If a parent AGENTS.md lists a child AGENTS.md whose scope contains the path, read that child and continue from there
6. Use the nearest AGENTS.md as the local contract and parent docs for repo-wide rules
7. If docs conflict, the closer doc controls local work details, but no child doc may weaken DOX

Do not rely on memory. Re-read the applicable DOX chain in the current session before editing.

### Update After Editing

Every meaningful change requires a DOX pass before the task is done.

Update the closest owning AGENTS.md when a change affects:

- purpose, scope, ownership, or responsibilities
- durable structure, contracts, workflows, or operating rules
- required inputs, outputs, permissions, constraints, side effects, or artifacts
- user preferences about behavior, communication, process, organization, or quality
- AGENTS.md creation, deletion, move, rename, or index contents

Update parent docs when parent-level structure, ownership, workflow, or child index changes. Update child docs when parent changes alter local rules. Remove stale or contradictory text immediately. Small edits that do not change behavior or contracts may leave docs unchanged, but the DOX pass still must happen.

### Hierarchy

- Root AGENTS.md is the DOX rail: project-wide instructions, global preferences, durable workflow rules, and the top-level Child DOX Index
- Child AGENTS.md files own domain-specific instructions and their own Child DOX Index
- Each parent explains what its direct children cover and what stays owned by the parent
- The closer a doc is to the work, the more specific and practical it must be

### Child Doc Shape

- Create a child AGENTS.md when a folder becomes a durable boundary with its own purpose, rules, responsibilities, workflow, materials, or quality standards
- Work Guidance must reflect the current standards of the project or user instructions; if there are no specific standards or instructions yet, leave it empty
- Verification must reflect an existing check; if no verification framework exists yet, leave it empty and update it when one exists

Default section order:
- Purpose
- Ownership
- Local Contracts
- Work Guidance
- Verification
- Child DOX Index

### Style

- Keep docs concise, current, and operational
- Document stable contracts, not diary entries
- Put broad rules in parent docs and concrete details in child docs
- Prefer direct bullets with explicit names
- Do not duplicate rules across many files unless each scope needs a local version
- Delete stale notes instead of explaining history
- Trim obvious statements, repeated rules, misplaced detail, and warnings for risks that no longer exist

### Closeout

1. Re-check changed paths against the DOX chain
2. Update nearest owning docs and any affected parents or children
3. Refresh every affected Child DOX Index
4. Remove stale or contradictory text
5. Run existing verification when relevant
6. Report any docs intentionally left unchanged and why

## Project

**got-mcp** (`@abderraouf-yt/got-mcp`) — Graph of Thoughts MCP server: a bounded, inspectable reasoning DAG for AI agents, served over MCP Stdio with an Express HTTP/SSE bridge for the visualizer.
Stack: TypeScript (ESM, strict), Node >= 20, `@modelcontextprotocol/sdk`, Express 5, Zod 4, proper-lockfile. 9 MCP tools.
Run: `npm ci && npm run build && npm start` (stdio MCP + HTTP bridge, port `THOUGHT_GRAPH_HTTP_PORT`, default 3001). Test: `npm test`.
Companion app: `visualizer/` (React/Vite graph viewer), its own npm package.

## User Preferences

(none yet)

## Child DOX Index

- `src/AGENTS.md` — core graph engine, MCP tools and HTTP/SSE bridge contracts
- `tests/AGENTS.md` — node:test suite layout, runner and isolation rules
- `visualizer/AGENTS.md` — React/Vite graph viewer (`visualizer/` npm package)

Everything else — `docs/`, `.github/` — stays owned by this root file.

---

## Local contracts — agentic coding standards

### Domain vocabulary

- Relation types: `refinement`, `contradiction`, `support`, `branch`, `aggregation`, `reflection`
- Node statuses: `active`, `validated`, `rejected`, `branching`
- Every tool declares `inputSchema` (Zod), `outputSchema`, `annotations` (`readOnlyHint` / `destructiveHint`) and returns `structuredContent` alongside text.

## 1. Build, Lint, and Test Commands

### Core Commands
```bash
npm run build      # Compile TypeScript → dist/
npm run dev        # Watch mode: recompile on file changes
npm run start      # Run the compiled MCP server
npm run test       # Run ALL tests using tsx
```

### Running a Single Test File
```bash
npx tsx --test tests/ThoughtGraph.test.ts
```

### Running a Single Test
```bash
npx tsx --test tests/ThoughtGraph.test.ts -g "should add nodes"
```

### Running Tests with Verbose Output
```bash
npx tsx --test tests/ThoughtGraph.comprehensive.test.ts --reporter=spec
```

---

## 2. Code Style Guidelines

### TypeScript Configuration
- Target: `ESNext`
- Module: `NodeNext` (ESM)
- `strict: true` is enabled
- Use explicit return types for public methods

### Imports & Exports
- Use ESM syntax: `import { X } from "./module.js"` (note `.js` extension)
- Use `export class` / `export interface` for public APIs
- Group imports: external → internal → types
- Use `import type { Type }` for type-only imports

```typescript
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import { logger } from "./server/logger.js";
import type { ThoughtNode, ThoughtEdge } from "./types.js";
```

### Naming Conventions
- **Classes**: PascalCase (`ThoughtGraph`, `ThoughtGraphError`)
- **Interfaces**: PascalCase (`ThoughtNode`, `GraphState`)
- **Types**: PascalCase (`ThoughtStatus`, `ThoughtRelation`)
- **Constants**: SCREAMING_SNAKE_CASE with `as const`
- **Private fields**: camelCase with optional `_` prefix
- **Files**: kebab-case (`thought-graph.ts`, `context-store.ts`)

### Error Handling
- Create custom error classes extending `Error` for domain errors
- Include descriptive messages with context
- Always use `instanceof` checks or error message matching in tests
- Wrap async operations in try/catch/finally

```typescript
export class ThoughtGraphError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "ThoughtGraphError";
    }
}

export class ThoughtGraphNotFoundError extends ThoughtGraphError {
    constructor(nodeId: string) {
        super(`Node '${nodeId}' not found in the graph`);
        this.name = "ThoughtGraphNotFoundError";
    }
}
```

### JSDoc Comments
- Document all public MCP tools with comprehensive JSDoc
- Include `@param`, `@returns`, `@throws` for methods
- Add module-level `@description` for files

```typescript
/**
 * Add a new thought node to the graph.
 * @param thought - The reasoning content
 * @param id - Optional custom ID (auto-generated if not provided)
 * @returns The ID of the created node
 * @throws {ThoughtGraphError} if node cap is reached
 */
async addNode(thought: string, id?: string): Promise<string>
```

### Governance & Validation
- All input validation uses **Zod** for dynamic schemas
- Governance limits enforced at engine level (`ThoughtGraph.ts`), not tool layer
- DAG integrity: cycle detection mandatory before adding edges
- Session isolation via `sessionId` scoping

---

## 3. Architecture Principles

### Core vs. Transport
- **`ThoughtGraph.ts`**: Core graph logic — ALL state changes MUST pass through here
- **Express bridge / MCP Stdio**: Protocol-agnostic transport layers only — NO core logic

### Persistence
- Cross-process sync uses `proper-lockfile` with exponential backoff
- Atomic writes: write to temp file → rename for total atomicity
- Watch file interval: 500ms for responsiveness

### Security
- Never hardcode credentials in any file
- Validate all user inputs dynamically through Zod
- Ensure safe cross-process syncing with atomic temp writes

---

## 4. Testing Conventions

### Test Framework
- Use Node.js built-in `node:test`
- Use `node:assert/strict` for assertions

### Test Structure
```typescript
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { ThoughtGraph } from "../src/graph/ThoughtGraph.js";

describe("Feature Name", () => {
    test("should do something specific", async () => {
        const graph = new ThoughtGraph();
        const id = await graph.addNode("Test thought");
        
        assert.strictEqual(graph.size, 1);
    });
});
```

### Error Assertion
```typescript
await assert.rejects(
    async () => await graph.addEdge(id3, id1, "refinement"),
    { message: /cycle/i }
);
```

---

## 5. Directory Structure

```
src/
├── graph/
│   ├── ThoughtGraph.ts    # Core DAG engine
│   └── index.ts
├── server/
│   ├── mcp.ts            # MCP protocol handlers
│   ├── http.ts           # Express HTTP bridge
│   ├── logger.ts         # Structured logging
│   └── tools/            # MCP tool implementations (9 tools)
│       ├── core.ts       # propose_thought, evaluate_thought, reset_graph
│       ├── got.ts        # get_thought_graph, aggregate_thoughts, prune_branch, find_winning_path
│       ├── orchestration.ts  # reflect_and_refine, run_controller_loop
│       ├── perspectives.ts   # heuristic seeding helper (controller-loop autoSeed)
│       └── schemas.ts
├── types.ts              # Shared interfaces
└── index.ts              # Entry point
tests/
├── ThoughtGraph.test.ts
├── ThoughtGraph.comprehensive.test.ts
├── persistence_sync.test.ts
└── persistence_resilience.test.ts
```

---

## Release (npm trusted publishing)

- Workflow: `.github/workflows/publish.yml` — runs on `v*` tag push or manual dispatch; publishes with npm OIDC trusted publishing (`id-token: write`), no `NPM_TOKEN`; provenance is automatic.
- npmjs.com trusted publisher: user `Abderraouf-yt`, repo `got-mcp`, workflow `publish.yml`, allowed action `npm publish`.
- OIDC path needs Node >= 22.14 / npm >= 11.5.1 (workflow uses Node 24).
- Release: bump `package.json`, commit, `git tag vX.Y.Z`, push tag. Tag must equal `package.json` version (guard step fails otherwise).
- Durable credential rule: no long-lived npm tokens in this repo; bypass-2FA tokens are stage-only (`E_STAGE_REQUIRED`) and are being retired.

---

## 6. Key Patterns

### Async Lock for Concurrent Operations
```typescript
private operationLock: Promise<void> = Promise.resolve();

async withLock<T>(operation: () => T | Promise<T>): Promise<T> {
    let release: () => void;
    const acquire = new Promise<void>(resolve => { release = resolve; });
    const previous = this.operationLock;
    this.operationLock = acquire;
    await previous;
    try {
        return await operation();
    } finally {
        release!();
    }
}
```

### Weighted Aggregation Formula
```
weightedScore = Σ(node_score × weight) / Σ(weights)
confidence = 1 - stddev(source_scores)
```

### Confidence Vector Weights (2026 pattern)
- factual: 30%
- logical: 35%
- relevance: 25%
- novelty: 10%

---

## 7. References

- GoT Paper: https://arxiv.org/abs/2308.09687 (Besta et al., 2023)
- MCP Spec: https://modelcontextprotocol.io
- Node.js >= 20.0.0 required
- Package: `@abderraouf-yt/got-mcp` (npm)
