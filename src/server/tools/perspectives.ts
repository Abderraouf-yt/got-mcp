import type { Perspective } from "../../types.js";

/**
 * Lens Taxonomy for analytical branching.
 */
const LENS_TAXONOMY: Record<string, string[]> = {
    technical: ["Scalability", "Security", "Performance", "Maintainability"],
    business: ["ROI", "Time-to-Market", "Customer Value", "Competition"],
    compliance: ["Security Controls", "Privacy (GDPR)", "Data Integrity"],
    personal: ["Emotional Impact", "Long-term Growth", "Financial Stability"],
};

/**
 * Keywords to map query to domain.
 */
const DOMAIN_KEYWORDS: Record<string, string> = {
    "aws": "compliance",
    "cloud": "technical",
    "budget": "business",
    "money": "business",
    "security": "compliance",
    "code": "technical",
    "software": "technical",
    "career": "personal",
    "life": "personal",
    "compliance": "compliance",
    "soc2": "compliance",
    "soc 2": "compliance",
    "audit": "compliance",
    "saas": "business",
    "pivot": "business",
    "model": "business",
    "scale": "technical",
    "concurrent": "technical",
};

/**
 * Heuristic Perspective Generator
 */
export function generateHeuristicPerspectives(query: string, count: number): Perspective[] {
    const lowerQuery = query.toLowerCase();
    let domain = "technical"; // default

    // Basic domain detection
    for (const [kw, d] of Object.entries(DOMAIN_KEYWORDS)) {
        if (lowerQuery.includes(kw)) {
            domain = d;
            break;
        }
    }

    const lenses = LENS_TAXONOMY[domain] || LENS_TAXONOMY.technical;
    const perspectives: Perspective[] = [];

    for (let i = 0; i < Math.min(count, lenses.length); i++) {
        perspectives.push({
            lens: lenses[i],
            thought: `${lenses[i]} perspective on: ${query}`,
            weight: 0.5
        });
    }

    // If we need more than taxonomy has, add generic ones
    if (perspectives.length < count) {
        perspectives.push({
            lens: "Risk",
            thought: `Potential risks and downsides of: ${query}`,
            weight: 0.4
        });
    }

    return perspectives.slice(0, count);
}
