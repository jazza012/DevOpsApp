/**
 * src/app/api/agent/openai-analyse/route.ts
 * ==========================================
 * Server-side API route that sends log data to OpenAI GPT-4o.
 * Called by: src/components/agent/OpenAIFallback.tsx → fetchOpenAIAnalysis()
 *
 * The API key (OPENAI_API_KEY) is kept server-side only — never exposed to the browser.
 *
 * Uses the OpenAI npm package (openai) to call GPT-4o with a structured
 * prompt that forces the model to output visible reasoning steps before
 * its final answer, simulating an agentic "thinking" pattern.
 */

import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { getServerSession } from "next-auth";
// Importing auth config from src/lib/auth.ts (protects this route)
import { authOptions } from "@/lib/auth";

// Initialise the OpenAI client using the server-side env variable
// The openai package reads process.env.OPENAI_API_KEY automatically
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface OpenAIThinkingStep {
  stepNumber: number;
  label: string;
  content: string;
}

export interface OpenAIAnalysisResult {
  thinkingSteps: OpenAIThinkingStep[];
  finalAnswer: string;
  model: string;
  tokensUsed: number;
}

/**
 * POST /api/agent/openai-analyse
 * Accepts: { logText: string }
 * Returns: OpenAIAnalysisResult
 */
export async function POST(req: NextRequest) {
  // Protect this route — require a valid session
  // authOptions is imported from src/lib/auth.ts
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  }

  try {
    const { logText } = await req.json();

    if (!logText || typeof logText !== "string") {
      return NextResponse.json({ error: "logText is required" }, { status: 400 });
    }

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: "OPENAI_API_KEY is not configured on the server." },
        { status: 500 }
      );
    }

    // ------------------------------------------------------------------
    // System prompt: instructs GPT-4o to produce structured reasoning steps.
    // The format forces THOUGHT blocks followed by a FINAL ANSWER block.
    // This gives us "thinking steps" to display in the UI.
    // ------------------------------------------------------------------
    const systemPrompt = `You are an expert DevOps and Site Reliability Engineer (SRE).
A user has provided application or infrastructure logs that a local knowledge base could not fully diagnose.

Your task is to analyse the logs and produce a structured diagnosis.

You MUST respond using EXACTLY this format — no deviations:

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
4. [Fourth action if applicable]
Prevention: [How to prevent this in future]

Be specific, actionable, and reference the actual log content in your analysis.`;

    // ------------------------------------------------------------------
    // Call GPT-4o via the openai package
    // We pass the full log text as the user message
    // ------------------------------------------------------------------
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
        {
          role: "user",
          content: `Please analyse these logs:\n\n${logText}`,
        },
      ],
      temperature: 0.3, // lower temperature = more consistent, focused output
      max_tokens: 1500,
    });

    const rawResponse = completion.choices[0]?.message?.content ?? "";
    const tokensUsed = completion.usage?.total_tokens ?? 0;

    // ------------------------------------------------------------------
    // Parse the structured response into thinking steps + final answer
    // ------------------------------------------------------------------
    const { thinkingSteps, finalAnswer } = parseStructuredResponse(rawResponse);

    const result: OpenAIAnalysisResult = {
      thinkingSteps,
      finalAnswer,
      model: completion.model,
      tokensUsed,
    };

    return NextResponse.json(result);
  } catch (error: unknown) {
    console.error("OpenAI API error:", error);

    // Handle OpenAI-specific errors gracefully
    if (error instanceof OpenAI.APIError) {
      return NextResponse.json(
        { error: `OpenAI API error: ${error.message}` },
        { status: error.status ?? 500 }
      );
    }

    return NextResponse.json(
      { error: "An unexpected error occurred while calling OpenAI." },
      { status: 500 }
    );
  }
}

// ------------------------------------------------------------------
// parseStructuredResponse
// Splits the raw GPT-4o text into individual THOUGHT steps and
// a FINAL ANSWER block for structured display in the UI.
// Called internally within this route file.
// ------------------------------------------------------------------
function parseStructuredResponse(raw: string): {
  thinkingSteps: OpenAIThinkingStep[];
  finalAnswer: string;
} {
  const thinkingSteps: OpenAIThinkingStep[] = [];

  // Extract THOUGHT lines (THOUGHT 1: ..., THOUGHT 2: ..., etc.)
  // Note: using [\s\S] instead of . with 's' flag for broader TS target compatibility
  const thoughtRegex = /THOUGHT\s+(\d+):\s*([\s\S]+?)(?=THOUGHT\s+\d+:|FINAL ANSWER:|$)/gi;
  let match;
  while ((match = thoughtRegex.exec(raw)) !== null) {
    const stepNum = parseInt(match[1]);
    const content = match[2].trim();
    if (content) {
      thinkingSteps.push({
        stepNumber: stepNum,
        label: `Thinking Step ${stepNum}`,
        content,
      });
    }
  }

  // Extract FINAL ANSWER block (everything after "FINAL ANSWER:")
  const finalAnswerMatch = raw.match(/FINAL ANSWER:\s*([\s\S]+)$/i);
  const finalAnswer = finalAnswerMatch
    ? finalAnswerMatch[1].trim()
    : raw.trim(); // fallback: use the entire response if format isn't followed

  return { thinkingSteps, finalAnswer };
}
