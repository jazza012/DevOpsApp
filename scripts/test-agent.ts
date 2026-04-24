/**
 * Test script — verifies the local mock LLM agent loop end-to-end.
 * Run with: npx tsx scripts/test-agent.ts
 *
 * Tests:
 *   Test 1: High-confidence known log (ECONNREFUSED) — should NOT offer OpenAI
 *   Test 2: Unknown log — should offer OpenAI fallback
 */

import { runAgentLoop } from "../src/lib/agent/agentLoop";

const KNOWN_LOG = `2024-03-15T08:23:11.342Z [api-server] ERROR: Database connection failed
Error: connect ECONNREFUSED 127.0.0.1:5432
    at TCPConnectWrap.afterConnect [as oncomplete] (node:net:1246:16)
2024-03-15T08:23:11.400Z [api-server] WARN: Retrying connection attempt 1/3...
2024-03-15T08:23:17.402Z [api-server] FATAL: All database connection retries exhausted.
2024-03-15T08:23:17.500Z [api-server] Process exited with code 1`;

const UNKNOWN_LOG = `2024-03-15T12:00:00Z [widget-service] ERROR: quantum-flux-capacitor desynchronised
2024-03-15T12:00:01Z [widget-service] FATAL: Hyperdrive calibration matrix exceeded threshold
2024-03-15T12:00:02Z [widget-service] Process exited with code 137`;

async function runTest(name: string, log: string) {
  console.log(`\n${"=".repeat(60)}`);
  console.log(`TEST: ${name}`);
  console.log("=".repeat(60));

  const { steps, shouldOfferOpenAI } = await runAgentLoop(log, (step) => {
    const icon =
      step.type === "thought" ? "🧠"
      : step.type === "toolCall" ? "🛠 "
      : step.type === "toolResult" ? "📤"
      : "✅";
    console.log(`  ${icon} Step ${step.stepNumber}: ${step.label}`);
  });

  console.log(`\n  Total steps:        ${steps.length}`);
  console.log(`  Thought steps:      ${steps.filter(s => s.type === "thought").length}`);
  console.log(`  Tool calls:         ${steps.filter(s => s.type === "toolCall").map(s => s.toolName).join(", ")}`);
  console.log(`  Final answer:       ${steps.some(s => s.type === "finalAnswer") ? "YES ✅" : "NO ❌"}`);
  console.log(`  Offer OpenAI:       ${shouldOfferOpenAI ? "YES (low confidence / no match)" : "NO (high confidence)"}`);

  const summaryStep = steps.find(s => s.type === "toolResult" && s.toolName === "summariseFixes");
  if (summaryStep) {
    const s = summaryStep.content as { primaryIssue: string; confidence: string };
    console.log(`  Primary Issue:      ${s.primaryIssue}`);
    console.log(`  Confidence:         ${s.confidence}`);
  }
}

(async () => {
  console.log("🚀 DevOps Log Debugging Agent — Local LLM Test\n");

  await runTest("1. Known log (ECONNREFUSED) — expect High confidence, no OpenAI prompt", KNOWN_LOG);
  await runTest("2. Unknown log — expect Low/No confidence, OpenAI prompt shown", UNKNOWN_LOG);

  console.log(`\n${"=".repeat(60)}`);
  console.log("✅ Local LLM tests complete.");
})();
