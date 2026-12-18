# src/ — server source

## Purpose

TypeScript source of the got-mcp MCP server: graph engine (`graph/`), MCP tool registrations and transports (`server/`), shared types (`types.ts`), entry point (`index.ts`).

## Ownership

- `graph/ThoughtGraph.ts` owns ALL DAG state changes — no other module mutates graph state.
- `server/mcp.ts` builds the McpServer; `server/tools/*.ts` register the tools; `server/http.ts` is the Express HTTP/SSE bridge; `server/logger.ts` is the only logger.
- `types.ts` owns shared interfaces and `SERVER_CONFIG` (name, version, description).

## Local Contracts

- ESM (`NodeNext`): relative imports carry the `.js` extension (`./module.js`).
- Tools register as `server.registerTool("<name>", { description, inputSchema (Zod), annotations }, handler)` — 9 tools: `core.ts` (`propose_thought`, `evaluate_thought`, `reset_graph`), `got.ts` (`get_thought_graph`, `aggregate_thoughts`, `prune_branch`, `find_winning_path`), `orchestration.ts` (`reflect_and_refine`, `run_controller_loop`). `perspectives.ts` is the heuristic seeding helper used by the controller loop's `autoSeed`; `schemas.ts` holds the shared Zod schemas.
- Session isolation: `getGraphInstance(sessionId)` validates `/^[A-Za-z0-9_-]{1,64}$/` and persists each session to `thought-graph-state[-<sessionId>].json` under `THOUGHT_GRAPH_STATE_DIR` (default: `process.cwd()`).
- Persistence: proper-lockfile lock + atomic temp-file rename. The 500 ms `fs.watchFile` watcher reloads external changes and is `unref()`ed so short-lived processes can exit; it skips the reload while a batch is open or a save is in flight (`isBatching` / `isSaving`) so unsaved in-memory nodes are not replaced by older disk state.
- HTTP bridge (`server/http.ts`): `THOUGHT_GRAPH_HTTP_PORT` (default 3001, tries 20 ports), CORS origin `http://localhost:5173`, routes `/sse`, `/messages`, `/api/graph`, `/api/graph/stream`, `/health`.
- Logger writes to stderr only — stdout belongs to the MCP Stdio transport.
- `SERVER_CONFIG.version` (types.ts) must equal `version` in `package.json`.

## Work Guidance

- Enforce governance limits in the engine, not in tool handlers.
- Validate every tool input with Zod; never hardcode credentials.
- Every public MCP tool carries `.describe()` annotations and JSDoc.

## Verification

- `npm run build` — tsc (strict) exits 0.
- `npm test` — the `tests/*.test.ts` suite must pass.

## Child DOX Index

(none yet)
