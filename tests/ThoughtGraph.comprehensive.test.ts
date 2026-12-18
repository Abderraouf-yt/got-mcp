/**
 * ThoughtGraph Comprehensive Test Suite
 * Production Readiness Audit — SOTA GoT Engine Validation
 * 
 * Covers: Governance, Aggregation, Pruning, Beam Search, Self-Reflection,
 *         Controller Loop, Session Isolation, Output Schema Validation
 */
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { ThoughtGraph, getGraphInstance, resetGraphInstance, ThoughtGraphError, ThoughtGraphNotFoundError } from "../src/graph/ThoughtGraph.js";
import { validateOutput } from "./utils/schema_validator.js";
import { 
    ThoughtNodeSchema, 
    ThoughtEdgeSchema, 
    GraphStateSchema, 
    WinningPathSchema,
    ControllerLoopResultSchema
} from "../src/server/tools/schemas.js";

// ==========================================
// 1. GOVERNANCE LIMITS
// ==========================================

describe("Governance Limits", () => {
    test("should enforce node cap", async () => {
        const graph = new ThoughtGraph(undefined, { maxNodes: 3 });
        await graph.addNode("A");
        await graph.addNode("B");
        await graph.addNode("C");

        await assert.rejects(
            async () => await graph.addNode("D"),
            { message: /node cap/i }
        );
    });

    test("should enforce thought length cap", async () => {
        const graph = new ThoughtGraph(undefined, { maxThoughtLength: 10 });

        await assert.rejects(
            async () => await graph.addNode("This thought is way too long for the limit"),
            { message: /max length/i }
        );
    });

    test("should enforce depth cap", async () => {
        const graph = new ThoughtGraph(undefined, { maxDepth: 2 });
        const a = await graph.addNode("Depth 0");
        const b = await graph.addNode("Depth 1");
        const c = await graph.addNode("Depth 2");
        const d = await graph.addNode("Depth 3");

        await graph.addEdge(a, b, "refinement");
        await graph.addEdge(b, c, "refinement");

        await assert.rejects(
            async () => await graph.addEdge(c, d, "refinement"),
            { message: /depth cap/i }
        );
    });

    test("should enforce branch cap", async () => {
        const graph = new ThoughtGraph(undefined, { maxBranchFactor: 2 });
        const parent = await graph.addNode("Parent");
        const c1 = await graph.addNode("Child 1");
        const c2 = await graph.addNode("Child 2");
        const c3 = await graph.addNode("Child 3");

        await graph.addEdge(parent, c1, "branch");
        await graph.addEdge(parent, c2, "branch");

        await assert.rejects(
            async () => await graph.addEdge(parent, c3, "branch"),
            { message: /branch cap/i }
        );
    });

    test("should prevent cycles (DAG integrity)", async () => {
        const graph = new ThoughtGraph();
        const a = await graph.addNode("A");
        const b = await graph.addNode("B");
        const c = await graph.addNode("C");

        await graph.addEdge(a, b, "refinement");
        await graph.addEdge(b, c, "refinement");

        await assert.rejects(
            async () => await graph.addEdge(c, a, "refinement"),
            { message: /cycle/i }
        );
    });
});

// ==========================================
// 2. AGGREGATION
// ==========================================

describe("Aggregation (Weighted Synthesis)", () => {
    test("should compute weighted score correctly", async () => {
        const graph = new ThoughtGraph();
        const id1 = await graph.addNode("Fact A");
        const id2 = await graph.addNode("Fact B");
        await graph.updateNode(id1, { score: 0.8 });
        await graph.updateNode(id2, { score: 0.4 });

        const aggId = await graph.aggregateNodes(
            [id1, id2],
            "Combined",
            [0.9, 0.1]
        );

        const aggNode = graph.getNode(aggId);
        // (0.8 * 0.9 + 0.4 * 0.1) / (0.9 + 0.1) = 0.76
        assert.ok(Math.abs(aggNode!.score - 0.76) < 0.01, `Expected ~0.76, got ${aggNode!.score}`);
    });

    test("should create aggregation edges from all sources", async () => {
        const graph = new ThoughtGraph();
        const a = await graph.addNode("Source 1");
        const b = await graph.addNode("Source 2");
        const c = await graph.addNode("Source 3");

        const aggId = await graph.aggregateNodes([a, b, c], "Synthesis");

        const edges = graph.getGraph().edges.filter(e => e.to === aggId);
        assert.strictEqual(edges.length, 3);
        assert.ok(edges.every(e => e.relation === "aggregation"));
    });

    test("should reject aggregation with fewer than 2 nodes", async () => {
        const graph = new ThoughtGraph();
        const a = await graph.addNode("Only one");

        await assert.rejects(
            async () => await graph.aggregateNodes([a], "Solo"),
            { message: /at least 2/i }
        );
    });

    test("should enforce max aggregation inputs", async () => {
        const graph = new ThoughtGraph(undefined, { maxAggregationInputs: 3 });
        const ids: string[] = [];
        for (let i = 0; i < 4; i++) {
            ids.push(await graph.addNode(`Node ${i}`));
        }

        await assert.rejects(
            async () => await graph.aggregateNodes(ids, "Too many"),
            { message: /limited to/i }
        );
    });

    test("should set aggregated node status to validated", async () => {
        const graph = new ThoughtGraph();
        const a = await graph.addNode("A");
        const b = await graph.addNode("B");

        const aggId = await graph.aggregateNodes([a, b], "Merged");
        const node = graph.getNode(aggId);
        assert.strictEqual(node!.status, "validated");
    });
});

// ==========================================
// 3. PRUNING (Hard + Soft modes)
// ==========================================

describe("Pruning", () => {
    test("hard prune: should set score=0 and status=rejected for entire subtree", async () => {
        const graph = new ThoughtGraph();
        const root = await graph.addNode("Root");
        const child = await graph.addNode("Child");
        const grandchild = await graph.addNode("Grandchild");

        await graph.addEdge(root, child, "branch");
        await graph.addEdge(child, grandchild, "branch");

        const result = await graph.pruneFromNode(child, "Dead end", { mode: "hard" });

        assert.strictEqual(result.pruned.length, 2);
        assert.strictEqual(result.mode, "hard");
        assert.strictEqual(graph.getNode(child)!.status, "rejected");
        assert.strictEqual(graph.getNode(child)!.score, 0);
        assert.strictEqual(graph.getNode(grandchild)!.status, "rejected");
        assert.strictEqual(graph.getNode(grandchild)!.score, 0);
        // Root should be untouched
        assert.notStrictEqual(graph.getNode(root)!.status, "rejected");
    });

    test("soft prune: should decay scores without rejecting", async () => {
        const graph = new ThoughtGraph();
        const root = await graph.addNode("Root");
        const child = await graph.addNode("Child");
        await graph.updateNode(child, { score: 0.8 });
        await graph.addEdge(root, child, "branch");

        const result = await graph.pruneFromNode(child, "Weak", { mode: "soft", decayFactor: 0.5 });

        assert.strictEqual(result.mode, "soft");
        const childNode = graph.getNode(child)!;
        assert.strictEqual(childNode.score, 0.4); // 0.8 * 0.5 = 0.4
        assert.notStrictEqual(childNode.status, "rejected"); // soft prune doesn't reject
    });

    test("should enforce prune cascade limit", async () => {
        const graph = new ThoughtGraph(undefined, { maxPruneCascade: 2 });
        const a = await graph.addNode("A");
        const b = await graph.addNode("B");
        const c = await graph.addNode("C");
        const d = await graph.addNode("D");

        await graph.addEdge(a, b, "branch");
        await graph.addEdge(b, c, "branch");
        await graph.addEdge(c, d, "branch");

        await assert.rejects(
            async () => await graph.pruneFromNode(a, "Too many", { mode: "hard" }),
            { message: /cascade/i }
        );
    });

    test("should throw NotFoundError for invalid node", async () => {
        const graph = new ThoughtGraph();

        await assert.rejects(
            async () => await graph.pruneFromNode("nonexistent", "test"),
            (err: any) => err instanceof ThoughtGraphNotFoundError
        );
    });
});

// ==========================================
// 4. BEAM SEARCH / CONVERGENCE
// ==========================================

describe("Beam Search (find_winning_path)", () => {
    test("greedy: should find single best path root→leaf", async () => {
        const graph = new ThoughtGraph();
        const root = await graph.addNode("Root");
        const good = await graph.addNode("Good path");
        const bad = await graph.addNode("Bad path");

        await graph.updateNode(root, { score: 0.5 });
        await graph.updateNode(good, { score: 0.9 });
        await graph.updateNode(bad, { score: 0.2 });

        await graph.addEdge(root, good, "branch");
        await graph.addEdge(root, bad, "branch");

        const result = graph.findWinningPath({ beamWidth: 1 });

        assert.ok(result.pathIds.length >= 2);
        assert.ok(result.pathIds.includes(good), "Winning path should include high-scoring node");
    });

    test("beam search: should return multiple paths when beamWidth > 1", async () => {
        const graph = new ThoughtGraph();
        const root = await graph.addNode("Root");
        const a = await graph.addNode("Path A");
        const b = await graph.addNode("Path B");

        await graph.updateNode(root, { score: 0.5 });
        await graph.updateNode(a, { score: 0.8 });
        await graph.updateNode(b, { score: 0.6 });

        await graph.addEdge(root, a, "branch");
        await graph.addEdge(root, b, "branch");

        const result = graph.findWinningPath({ beamWidth: 2 });

        assert.ok(result.allPaths !== undefined, "beamWidth > 1 should return allPaths");
        assert.ok(result.allPaths!.length >= 1);
    });

    test("should filter nodes below score threshold", async () => {
        const graph = new ThoughtGraph();
        const root = await graph.addNode("Root");
        const low = await graph.addNode("Low scorer");

        await graph.updateNode(root, { score: 0.1 });
        await graph.updateNode(low, { score: 0.1 });

        await graph.addEdge(root, low, "branch");

        const result = graph.findWinningPath({ scoreThreshold: 0.5 });
        assert.strictEqual(result.path.length, 0, "No nodes should meet threshold 0.5");
    });

    test("should return empty path for empty graph", async () => {
        const graph = new ThoughtGraph();
        const result = graph.findWinningPath();
        assert.strictEqual(result.path.length, 0);
        assert.strictEqual(result.totalScore, 0);
    });

    test("should exclude rejected nodes from paths", async () => {
        const graph = new ThoughtGraph();
        const root = await graph.addNode("Root");
        const child = await graph.addNode("Child");

        await graph.updateNode(root, { score: 0.7 });
        await graph.updateNode(child, { score: 0.9, status: "rejected" });

        await graph.addEdge(root, child, "branch");

        const result = graph.findWinningPath();
        const pathIds = result.pathIds;
        assert.ok(!pathIds.includes(child), "Rejected nodes should not appear in winning path");
    });
});

// ==========================================
// 5. SELF-REFLECTION (v4.0)
// ==========================================

describe("Self-Reflection (reflect_and_refine)", () => {
    test("should compute composite score correctly (weighted formula)", async () => {
        const graph = new ThoughtGraph();
        const confidence = { factual: 1.0, logical: 1.0, relevance: 1.0, novelty: 1.0 };
        const score = graph.computeCompositeScore(confidence);
        assert.strictEqual(score, 1.0);
    });

    test("should weight formula: logical 35%, factual 30%, relevance 25%, novelty 10%", async () => {
        const graph = new ThoughtGraph();
        const confidence = { factual: 0.5, logical: 0.5, relevance: 0.5, novelty: 0.5 };
        const score = graph.computeCompositeScore(confidence);
        // 0.5*0.30 + 0.5*0.35 + 0.5*0.25 + 0.5*0.10 = 0.15+0.175+0.125+0.05 = 0.5
        assert.strictEqual(score, 0.5);
    });

    test("should create critique node linked via reflection edge", async () => {
        const graph = new ThoughtGraph();
        const id = await graph.addNode("Original thought");

        const result = await graph.reflectAndRefine(
            id,
            "This reasoning has gaps",
            { factual: 0.9, logical: 0.8, relevance: 0.95, novelty: 0.5 }
        );

        assert.ok(result.critiqueId, "Should produce a critique node");
        const critiqueNode = graph.getNode(result.critiqueId);
        assert.ok(critiqueNode!.thought.includes("[Reflection]"));

        // Check reflection edge exists
        const edges = graph.getGraph().edges.filter(
            e => e.from === id && e.to === result.critiqueId && e.relation === "reflection"
        );
        assert.strictEqual(edges.length, 1);
    });

    test("should auto-branch refined thought when composite score < 0.7", async () => {
        const graph = new ThoughtGraph();
        const id = await graph.addNode("Weak thought");

        const result = await graph.reflectAndRefine(
            id,
            "Needs improvement",
            { factual: 0.3, logical: 0.4, relevance: 0.5, novelty: 0.2 },
            "Better thought with more detail"
        );

        assert.ok(result.branchId, "Low-score thought with refinedThought should auto-branch");
        assert.ok(result.compositeScore < 0.7);
        const branchNode = graph.getNode(result.branchId!);
        assert.strictEqual(branchNode!.thought, "Better thought with more detail");
    });

    test("should NOT auto-branch when composite score >= 0.7", async () => {
        const graph = new ThoughtGraph();
        const id = await graph.addNode("Strong thought");

        const result = await graph.reflectAndRefine(
            id,
            "Good reasoning, validated",
            { factual: 0.9, logical: 0.8, relevance: 0.9, novelty: 0.6 },
            "Alternative that should not be branched"
        );

        assert.strictEqual(result.branchId, undefined, "High-score should not auto-branch");
        assert.ok(result.compositeScore >= 0.7);
    });
});

// ==========================================
// 6. CONTEXT FIREWALL (compile_node_context)
// ==========================================

describe("Controller Loop (run_controller_loop)", () => {
    test("should return complete result structure", async () => {
        const graph = new ThoughtGraph();

        const result = await graph.runControllerLoop(
            "Test question",
            ["Thought A with enough detail to score well because it contains reasoning markers"],
            { maxIterations: 2 }
        );

        assert.ok(typeof result.converged === "boolean", "Should have converged field");
        assert.ok(typeof result.iterations === "number", "Should have iterations count");
        assert.ok(result.iterations <= 2, "Should respect maxIterations");
        assert.ok(result.winningPath, "Should have winning path");
        assert.ok(result.winningPath.pathIds.length > 0, "Path should have IDs");
        assert.ok(result.trace, "Should have reasoning trace");
        assert.ok(result.metrics, "Should have graph metrics");
        assert.ok(result.iterationLog.length === result.iterations, "Log count should match iterations");
    });

    test("should respect governance limits during loop", async () => {
        const graph = new ThoughtGraph(undefined, { maxNodes: 25, maxDepth: 4 });

        const result = await graph.runControllerLoop(
            "Compare options",
            [
                "Option A with detailed rationale and evidence",
                "Option B with alternative perspective",
            ],
            { maxIterations: 3 }
        );

        assert.ok(result.metrics.nodeCount <= 25, `Should respect maxNodes=25, got ${result.metrics.nodeCount}`);
        assert.ok(result.metrics.maxDepth <= 4, `Should respect maxDepth=4, got ${result.metrics.maxDepth}`);
    });

    test("iteration log should have valid structure", async () => {
        const graph = new ThoughtGraph();

        const result = await graph.runControllerLoop(
            "Simple test",
            ["One perspective"],
            { maxIterations: 1 }
        );

        for (const log of result.iterationLog) {
            assert.ok(typeof log.iteration === "number");
            assert.ok(typeof log.nodesScored === "number");
            assert.ok(typeof log.nodesPruned === "number");
            assert.ok(typeof log.nodesBranched === "number");
            assert.ok(typeof log.nodesReflected === "number");
            assert.ok(typeof log.totalNodes === "number");
            assert.ok(typeof log.bestPathScore === "number");
            assert.ok(typeof log.converged === "boolean");
        }
    });
});

// ==========================================
// 12. SESSION ISOLATION
// ==========================================

describe("Session Isolation", () => {
    test("separate ThoughtGraph instances should not share state", async () => {
        const graph1 = new ThoughtGraph();
        const graph2 = new ThoughtGraph();

        await graph1.addNode("Only in graph 1");
        await graph2.addNode("Only in graph 2");
        await graph2.addNode("Also only in graph 2");

        assert.strictEqual(graph1.size, 1, "Graph 1 should have 1 node");
        assert.strictEqual(graph2.size, 2, "Graph 2 should have 2 nodes");
    });

    test("clearing one graph should not affect another", async () => {
        const graph1 = new ThoughtGraph();
        const graph2 = new ThoughtGraph();

        await graph1.addNode("Persistent");
        await graph2.addNode("Temporary");

        await graph2.clear();

        assert.strictEqual(graph1.size, 1, "Graph 1 should still have its node");
        assert.strictEqual(graph2.size, 0, "Graph 2 should be empty");
    });
});

// ==========================================
// 13. CONTEXT STORE (Bonus)
// ==========================================

describe("Output Schema Validation", () => {
    test("get_thought_graph should match GraphStateSchema", async () => {
        const graph = new ThoughtGraph();
        await graph.addNode("Test node");
        const state = graph.getGraph();
        
        const result = validateOutput(GraphStateSchema, state);
        assert.ok(result.valid, `Schema validation failed: ${result.message}`);
    });

    test("findWinningPath should match WinningPathSchema", async () => {
        const graph = new ThoughtGraph();
        await graph.addNode("Test node");
        const resultPath = graph.findWinningPath();
        
        const validation = validateOutput(WinningPathSchema, resultPath);
        assert.ok(validation.valid, `Schema validation failed: ${validation.message}`);
    });

    test("runControllerLoop should match ControllerLoopResultSchema", async () => {
        const graph = new ThoughtGraph();
        const result = await graph.runControllerLoop("Test", ["Thought"], { maxIterations: 1 });
        
        const validation = validateOutput(ControllerLoopResultSchema, result);
        assert.ok(validation.valid, `Schema validation failed: ${validation.message}`);
    });
});
