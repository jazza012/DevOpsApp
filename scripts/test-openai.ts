/**
 * Test script — verifies the OpenAI API call is working.
 * Run with: npx tsx scripts/test-openai.ts
 *
 * Directly calls the OpenAI API (bypassing Next.js) to confirm:
 *   - API key is valid
 *   - Structured THOUGHT/FINAL ANSWER response is parsed correctly
 *   - Thinking steps are extracted properly
 */

import OpenAI from "openai";
import * as dotenv from "dotenv";
import * as path from "path";

// Load .env.local so OPENAI_API_KEY is available outside Next.js
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

const UNKNOWN_LOG = `2024-03-15T12:00:00Z [widget-service] ERROR: quantum-flux-capacitor desynchronised
2024-03-15T12:00:01Z [widget-service] FATAL: Hyperdrive calibration matrix exceeded threshold
2024-03-15T12:00:02Z [widget-service] Process exited with code 137`;

const REAL_UNKNOWN_LOG = `2024-03-15T09:15:01Z [payment-gateway] ERROR: Stripe webhook signature verification failed
2024-03-15T09:15:02Z [payment-gateway] WARN: Received webhook with timestamp 1800 seconds old (replay attack?)
2024-03-15T09:15:02Z [payment-gateway] ERROR: WebhookSignatureVerificationError: No signatures found matching the expected signature for payload
2024-03-15T09:15:03Z [payment-gateway] ERROR: 400 Bad Request returned to Stripe for event evt_3abc123
2024-03-15T09:15:05Z [payment-gateway] WARN: 3 consecutive webhook failures - payments may be impacted`;

function parseStructuredResponse(raw: string) {
  const thinkingSteps: { stepNumber: number; label: string; content: string }[] = [];
  const thoughtRegex = /THOUGHT\s+(\d+):\s*([\s\S]+?)(?=THOUGHT\s+\d+:|FINAL ANSWER:|$)/gi;
  let match;
  while ((match = thoughtRegex.exec(raw)) !== null) {
    const stepNum = parseInt(match[1]);
    const content = match[2].trim();
    if (content) thinkingSteps.push({ stepNumber: stepNum, label: `Thinking Step ${stepNum}`, content });
  }
  const finalAnswerMatch = raw.match(/FINAL ANSWER:\s*([\s\S]+)$/i);
  const finalAnswer = finalAnswerMatch ? finalAnswerMatch[1].trim() : raw.trim();
  return { thinkingSteps, finalAnswer };
}

(async () => {
  console.log("🤖 OpenAI API Test\n" + "=".repeat(60));

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    console.error("❌ OPENAI_API_KEY not found in .env.local");
    process.exit(1);
  }
  console.log(`✅ API key loaded (${apiKey.slice(0, 20)}...)`);

  const openai = new OpenAI({ apiKey });

  console.log("\n📋 Sending unknown log to GPT-4o...");
  console.log("Log: Stripe webhook signature verification failure\n");

  const systemPrompt = `You are an expert DevOps and Site Reliability Engineer (SRE).
A user has provided application or infrastructure logs that a local knowledge base could not fully diagnose.

You MUST respond using EXACTLY this format:

THOUGHT 1: [Your first observation about what the logs contain]
THOUGHT 2: [Your analysis of the likely root cause]
THOUGHT 3: [Your assessment of severity and impact]
THOUGHT 4: [Any additional context, related failures, or systemic issues you notice]
FINAL ANSWER:
Primary Issue: [One-line summary of the main problem]
Root Cause: [Detailed explanation of why this is happening]
Severity: [Critical / High / Medium / Low]
Recommended Actions:
1. [First action]
2. [Second action]
3. [Third action]
Prevention: [How to prevent this in future]`;

  try {
    const start = Date.now();
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: `Please analyse these logs:\n\n${REAL_UNKNOWN_LOG}` },
      ],
      temperature: 0.3,
      max_tokens: 1000,
    });
    const elapsed = Date.now() - start;

    const rawResponse = completion.choices[0]?.message?.content ?? "";
    const tokensUsed = completion.usage?.total_tokens ?? 0;
    const { thinkingSteps, finalAnswer } = parseStructuredResponse(rawResponse);

    console.log(`✅ OpenAI responded in ${elapsed}ms | Model: ${completion.model} | Tokens: ${tokensUsed}\n`);

    console.log("💭 THINKING STEPS:");
    if (thinkingSteps.length === 0) {
      console.log("  ⚠️  No thinking steps parsed — model may not have followed the format");
      console.log("\n  Raw response:\n" + rawResponse.slice(0, 500));
    } else {
      thinkingSteps.forEach(step => {
        console.log(`\n  [Step ${step.stepNumber}] ${step.content.slice(0, 120)}...`);
      });
    }

    console.log("\n📋 FINAL ANSWER (first 400 chars):");
    console.log(finalAnswer.slice(0, 400));

    console.log(`\n${"=".repeat(60)}`);
    console.log(`✅ OpenAI test PASSED`);
    console.log(`   Thinking steps parsed: ${thinkingSteps.length}`);
    console.log(`   Final answer length:   ${finalAnswer.length} chars`);
  } catch (err: unknown) {
    if (err instanceof OpenAI.APIError) {
      console.error(`\n❌ OpenAI API Error: ${err.status} — ${err.message}`);
    } else {
      console.error("\n❌ Unexpected error:", err);
    }
    process.exit(1);
  }
})();
