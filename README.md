<p align="center">
  <img src="docs/assets/hero-complex-graph.png" alt="got-mcp — a reasoning DAG visualized in the built-in graph viewer" width="100%" />
</p>

<h1 align="center">got-mcp</h1>

<p align="center">
  <strong>Graph of Thoughts MCP server — a bounded, inspectable reasoning graph for AI agents.</strong>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@abderraouf-yt/got-mcp"><img src="https://img.shields.io/npm/v/@abderraouf-yt/got-mcp?style=flat-square&label=npm" alt="npm version" /></a>
  <a href="https://github.com/Abderraouf-yt/got-mcp"><img src="https://img.shields.io/github/stars/Abderraouf-yt/got-mcp?style=flat-square" alt="GitHub stars" /></a>
  <a href="#"><img src="https://img.shields.io/badge/node-%3E%3D20-00e5ff?style=flat-square" alt="Node.js" /></a>
  <a href="#"><img src="https://img.shields.io/badge/MCP-1.26+-ff00ff?style=flat-square" alt="MCP SDK" /></a>
  <a href="#"><img src="https://img.shields.io/badge/tools-9-00ff88?style=flat-square" alt="Tools" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-yellow?style=flat-square" alt="License" /></a>
  <a href="https://arxiv.org/abs/2308.09687"><img src="https://img.shields.io/badge/GoT-Besta%20et%20al.%202023-ff6b6b?style=flat-square" alt="GoT paper" /></a>
</p>

<p align="center">
  <a href="#quick-start">⚡ Quick start</a> •
  <a href="#the-nine-tools">🛠 Tools</a> •
  <a href="#how-it-thinks">🧬 How it thinks</a> •
  <a href="#governance">🔒 Governance</a> •
  <a href="#visualizer">📊 Visualizer</a>
</p>

---

## What is this?

> **Chain of Thought** reasons in a line. **Tree of Thought** can branch. **Graph of Thoughts** can branch, merge, contradict, prune dead ends, and converge on the winning path.

`got-mcp` is a [Model Context Protocol](https://modelcontextprotocol.io) server that gives an agent a **directed acyclic graph of thoughts** as nine tools: propose a thought, score it, merge thoughts, prune a branch, find the winning path, reflect, or let the controller loop do the whole pass — then read the graph back. Every change is capped by the engine (nodes, depth, branch factor), persisted atomically to disk, and scoped by `sessionId`.

> **v5.0** — the surface is the nine core GoT verbs. The v4 audit / memory / context-store tools (14 tools) live in git history, tagged [`v4-final`](https://github.com/Abderraouf-yt/got-mcp/tree/v4-final).

---

## Quick start

```bash
npm install @abderraouf-yt/got-mcp

# or from source
git clone https://github.com/Abderraouf-yt/got-mcp.git
cd got-mcp && npm install && npm run build && npm start
```

MCP client config:

```json
{
  "mcpServers": {
    "got-mcp": { "command": "npx", "args": ["-y", "@abderraouf-yt/got-mcp"] }
  }
}
```

`npm start` runs the MCP **Stdio** server plus an **HTTP bridge** on `THOUGHT_GRAPH_HTTP_PORT` (default 3001) that feeds the visualizer.

---

## The nine tools

| Tool | What it does |
| :--- | :--- |
| `propose_thought` | Add a thought node, optionally with a parent and a relation |
| `evaluate_thought` | Score a thought 0.0–1.0 with a multi-axis confidence vector |
| `aggregate_thoughts` | Merge 2+ nodes into a weighted synthesis (Σ score×weight / Σ weights) |
| `prune_branch` | Reject a node and all its descendants — hard (score 0) or soft (decay) |
| `find_winning_path` | Greedy or beam search for the best root→leaf path |
| `reflect_and_refine` | Self-critique a thought and optionally branch the refined version |
| `run_controller_loop` | Autonomous pass: seed → evaluate → branch → prune → converge |
| `get_thought_graph` | Read the full DAG state |
| `reset_graph` | Clear the session graph |

Every tool validates its input with Zod, returns `structuredContent` alongside text, and declares `readOnlyHint` / `destructiveHint`. Optional `sessionId` on each call isolates concurrent reasoning paths.

Relation types: `refinement` · `contradiction` · `support` · `branch` · `aggregation` · `reflection`
Node statuses: `active` · `validated` · `rejected` · `branching`

---

## How it thinks

1. **Branch** — `propose_thought` adds alternatives, each linked to a parent with a relation.
2. **Score** — `evaluate_thought` rates factual, logical, relevance and novelty axes (30 / 35 / 25 / 10 %) into one composite score.
3. **Merge** — `aggregate_thoughts` synthesises several nodes into one, keeping provenance.
4. **Prune** — `prune_branch` kills a hallucinated subtree (hard) or decays it (soft).
5. **Converge** — `find_winning_path` walks the best-scoring path; `beamWidth > 1` keeps alternatives.
6. **Self-correct** — `reflect_and_refine` critiques a thought; a weak score auto-branches a refined version.
7. **Automate** — `run_controller_loop` repeats 2–6 until the path score crosses the convergence threshold or the iteration budget runs out.

---

## Governance

Engine-level guards — enforced in `ThoughtGraph`, not in the tool handlers:

| Guard | Default | Purpose |
| :--- | :--- | :--- |
| **Session isolation** | Mandatory | `sessionId` scopes every graph; ids must match `[A-Za-z0-9_-]{1,64}` |
| **Node cap** | 1000 | Prevents memory exhaustion and runaway loops |
| **Depth cap** | 30 | Enforces logical convergence over deep chains |
| **Branch factor cap** | 5 | Limits children per node |
| **Atomic sync** | 500 ms | `proper-lockfile` lock + temp-file rename; cross-process reload |

---

## Visualizer

A React 19 dashboard — React Flow + Dagre layout, live over the HTTP bridge SSE stream.

```bash
cd visualizer && npm install && npm run dev   # http://localhost:5173
```

---

## Development

```bash
npm run build      # tsc → dist/
npm test           # node:test suite via tsx
```

Releases publish via GitHub Actions trusted publishing (OIDC) on `v*` tag push — see `.github/workflows/publish.yml`.

## License

MIT

---

<p align="center">
  <sub>Evolution of sequential thinking — because the best ideas don't come in a straight line.</sub>
</p>
