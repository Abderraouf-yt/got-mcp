import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { ThoughtGraph } from "../../graph/index.js";
import { registerCoreTools } from "./core.js";
import { registerGotTools } from "./got.js";
import { registerOrchestrationTools } from "./orchestration.js";

export function registerAllTools(
    server: McpServer,
    graph: ThoughtGraph,
    notifyUpdate: (sessionId?: string) => void
) {
    registerCoreTools(server, graph, notifyUpdate);
    registerGotTools(server, graph, notifyUpdate);
    registerOrchestrationTools(server, graph, notifyUpdate);
}

export * from "./core.js";
export * from "./got.js";
export * from "./orchestration.js";
