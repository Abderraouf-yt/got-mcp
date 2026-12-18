import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { ThoughtGraph, getGraphInstance } from "../../graph/index.js";
import { logger } from "../logger.js";
import { generateHeuristicPerspectives } from "./perspectives.js";
import { ControllerLoopResultSchema, ConfidenceVectorSchema } from "./schemas.js";

/**
 * High-signal security keys for recursive traversal.
 * Updated per FR-004.
 */
export function registerOrchestrationTools(server: McpServer, defaultGraph: ThoughtGraph, notifyUpdate: (sessionId?: string) => void) {
    server.registerTool(
        "reflect_and_refine",
        {
            description: "Self-reflection loop: auto-critique a thought, assess confidence on 4 axes (factual, logical, relevance, novelty), and optionally branch a refined version. Implements DeepSeek-R1 self-verification pattern.",
            inputSchema: z.object({
                nodeId: z.string().min(1).describe("Node to reflect on"),
                critique: z.string().min(1).max(5000).describe("Your critique of this thought"),
                confidence: ConfidenceVectorSchema.describe("Multi-dimensional confidence assessment"),
                refinedThought: z.string().max(5000).optional()
                    .describe("If critique reveals a flaw, provide the improved version to auto-branch"),
                authorId: z.string().optional().describe("Which sub-agent explicitly evaluated this thought"),
                agentTarget: z.string().optional().describe("Which specialized agent persona the thought is routed to"),
                executionState: z.enum(["queued", "processing", "done"]).optional().describe("Update swarm fulfillment state"),
                dependencies: z.array(z.string()).optional().describe("Update explicit node dependencies"),
                sessionId: z.string().optional().describe("Session ID for isolated reasoning paths"),
            }),
            annotations: { destructiveHint: true },
            outputSchema: z.object({
                nodeId: z.string().describe("The ID of the original node being reflected upon"),
                critiqueId: z.string().describe("The ID of the newly created critique node"),
                branchId: z.string().nullable().describe("The ID of the refined branch node, if auto-branched"),
                compositeScore: z.number().describe("The computed weighted confidence score"),
                confidence: ConfidenceVectorSchema.describe("The multi-axis confidence breakdown")
            }).describe("Result of self-reflection and refinement")
        },
        async ({ nodeId, critique, confidence, refinedThought, authorId, agentTarget, executionState, dependencies, sessionId }) => {
            try {
                const graph = sessionId ? getGraphInstance(sessionId) : defaultGraph;
                const result = await graph.reflectAndRefine(nodeId, critique, confidence, refinedThought);

                if (authorId || agentTarget || executionState || dependencies) {
                    await graph.updateNode(nodeId, {
                        authorId, agentTarget, executionState, dependencies
                    });
                    if (result.branchId) {
                        await graph.updateNode(result.branchId, {
                            authorId, agentTarget, executionState: "queued", dependencies
                        });
                    }
                }

                notifyUpdate(sessionId);
                const parts = [
                    `Reflection on ${nodeId}: composite score ${result.compositeScore}`,
                    `Critique node: ${result.critiqueId}`,
                ];
                if (result.branchId) {
                    parts.push(`Refined branch: ${result.branchId} (auto-branched because score < 0.7)`);
                }

                return {
                    content: [{ type: "text" as const, text: parts.join("\n") }],
                    structuredContent: {
                        nodeId,
                        critiqueId: result.critiqueId,
                        branchId: result.branchId ?? null,
                        compositeScore: result.compositeScore,
                        confidence,
                    },
                };
            } catch (err) {
                logger.error(`Error in reflect_and_refine: ${err}`);
                return { content: [{ type: "text" as const, text: `Error: ${err instanceof Error ? err.message : String(err)}` }], isError: true };
            }
        }
    );

    server.registerTool(
        "run_controller_loop",
        {
            description: "Autonomous GoT Controller Loop: Seeds a graph with a prompt + initial thoughts, then iteratively evaluates, branches, reflects, prunes, and converges until a winning path emerges or the iteration budget is exhausted. Returns the winning conclusion, full reasoning trace, and per-iteration metrics.",
            inputSchema: z.object({
                prompt: z.string().min(1).max(5000).describe("The reasoning question or problem statement"),
                thoughts: z.array(z.string().min(1).max(5000)).optional().describe("Initial thought branches to explore (1-10)"),
                autoSeed: z.boolean().optional().default(false).describe("If true and 'thoughts' is empty, automatically generate initial perspectives"),
                maxIterations: z.number().int().min(1).max(20).default(5).describe("Maximum reasoning cycles (default: 5)"),
                convergenceThreshold: z.number().min(0).max(1).default(0.85).describe("Stop when best path average score exceeds this (default: 0.85)"),
                autoPruneBelow: z.number().min(0).max(1).default(0.3).describe("Auto soft-prune branches scoring below this (default: 0.3)"),
                beamWidth: z.number().int().min(1).max(10).default(2).describe("Number of top paths to track during convergence (default: 2)"),
                sessionId: z.string().optional().describe("Session ID for isolated reasoning paths"),
            }),
            annotations: { destructiveHint: true },
            outputSchema: ControllerLoopResultSchema
        },
        async ({ prompt, thoughts, autoSeed, maxIterations, convergenceThreshold, autoPruneBelow, beamWidth, sessionId }) => {
            try {
                const graph = sessionId ? getGraphInstance(sessionId) : defaultGraph;
                
                let initialThoughts = thoughts || [];
                if (initialThoughts.length === 0 && autoSeed) {
                    const perspectives = generateHeuristicPerspectives(prompt, 3);
                    initialThoughts = perspectives.map(p => p.thought);
                    logger.info(`Auto-seeding graph with ${initialThoughts.length} perspectives`);
                }

                const result = await graph.runControllerLoop(prompt, initialThoughts, {
                    maxIterations,
                    convergenceThreshold,
                    autoPruneBelow,
                    beamWidth,
                });

                notifyUpdate(sessionId);

                const summary = [
                    `Controller Loop ${result.converged ? "CONVERGED" : "EXHAUSTED"} after ${result.iterations} iterations.`,
                    `Winning path: ${result.winningPath.pathIds.join(" → ")} (score: ${result.winningPath.totalScore})`,
                    `Conclusion: "${result.winningPath.conclusion.substring(0, 200)}"`,
                    `Graph: ${result.metrics.nodeCount} nodes, ${result.metrics.edgeCount} edges`,
                    `Prune ratio: ${Math.round(result.metrics.pruneRatio * 100)}%`,
                ].join("\n");

                return {
                    content: [{ type: "text" as const, text: summary }],
                    structuredContent: result as unknown as Record<string, unknown>,
                };
            } catch (err) {
                logger.error(`Error in run_controller_loop: ${err}`);
                return { content: [{ type: "text" as const, text: `Error: ${err instanceof Error ? err.message : String(err)}` }], isError: true };
            }
        }
    );

}
