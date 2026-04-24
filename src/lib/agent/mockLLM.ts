/**
 * src/lib/agent/mockLLM.ts
 * =========================
 * A deterministic mock LLM that simulates an AI model's responses.
 * It inspects the conversation history and decides what to do next.
 *
 * Called by: agentLoop.ts → every iteration of the agent loop
 * Returns: LLMResponse (thought + action + actionInput + finalAnswer)
 *
 * Types imported from: src/types/agent.ts
 *
 * HOW IT WORKS (assignment note):
 * A real LLM (GPT-4, Gemini, etc.) would receive the full history as
 * a prompt and generate this JSON. Our mock replicates that behaviour
 * with deterministic rules, so the assignment works without an API key.
 */

// Importing shared types from src/types/agent.ts
import {
  AgentMessage,
  LLMResponse,
  ParsedLogData,
  IssueMatch,
  FixSummary,
} from "../../types/agent";

/**
 * callMockLLM
 *
 * Simulates an LLM call. Receives the full conversation history and
 * returns the next structured response (thought + action or finalAnswer).
 *
 * Called from: agentLoop.ts → runAgentLoop()
 *
 * @param history - The complete array of all messages so far
 * @param rawLogText - The original raw log text from the user
 * @returns LLMResponse
 */
export function callMockLLM(
  history: AgentMessage[],
  rawLogText: string
): LLMResponse {
  // ------------------------------------------------------------------
  // Step 1: Inspect history to see what has already been done.
  // We look for tool results in past messages to decide what's next.
  // ------------------------------------------------------------------

  // Find if parseLogs has already been called and returned a result
  const parseResult = findToolResult<ParsedLogData>(history, "parseLogs");

  // Find if searchKnownIssues has already been called and returned a result
  const searchResult = findToolResult<IssueMatch[]>(history, "searchKnownIssues");

  // Find if summariseFixes has already been called and returned a result
  const summaryResult = findToolResult<FixSummary>(history, "summariseFixes");

  // ------------------------------------------------------------------
  // Step 2: Decide the next action based on what's missing.
  // This mirrors how a real LLM would chain tool calls.
  // ------------------------------------------------------------------

  // CASE A: Logs have not been parsed yet — start with parseLogs
  if (!parseResult) {
    return {
      thought:
        "The user has provided raw log text. My first step is to parse these logs to extract " +
        "structured data such as error patterns, timestamps, service names, and status codes. " +
        "I will use the parseLogs tool to do this before making any diagnosis.",
      action: "parseLogs",
      actionInput: { logText: rawLogText },
      finalAnswer: null,
    };
  }

  // CASE B: Logs parsed, but no errors found — inform the user directly
  if (
    parseResult.errorPatterns.length === 0 &&
    parseResult.errorMessages.length === 0
  ) {
    return {
      thought:
        "I have parsed the logs and found no recognisable error patterns, error messages, " +
        "or HTTP error status codes. The logs appear to be healthy. I can provide a final answer now.",
      action: null,
      actionInput: null,
      finalAnswer:
        "✅ No issues detected. The provided logs do not contain any recognisable error patterns, " +
        "exceptions, or failure indicators. The system appears to be operating normally. " +
        "If you suspect a problem, try providing more logs from around the time the issue occurred.",
    };
  }

  // CASE C: Logs parsed with errors found, but knowledge base not yet searched
  if (!searchResult) {
    const patternList = parseResult.errorPatterns.join(", ");
    return {
      thought:
        `The log parsing found ${parseResult.errorMessages.length} error messages and the following ` +
        `error patterns: [${patternList}]. ` +
        "Now I need to search the knowledge base to find known issues that match these patterns. " +
        "I will call the searchKnownIssues tool with the parsed log data.",
      action: "searchKnownIssues",
      actionInput: { parsedLogData: parseResult },
      finalAnswer: null,
    };
  }

  // CASE D: Knowledge base searched, but no fixes summarised yet
  if (!summaryResult) {
    const matchCount = searchResult.length;
    const topIssue = matchCount > 0 ? searchResult[0].record.title : "unknown issue";
    return {
      thought:
        `The knowledge base search returned ${matchCount} matching issue(s). ` +
        `The top match is "${topIssue}". ` +
        "I now need to synthesise these matches into a clear, actionable diagnosis. " +
        "I will call the summariseFixes tool with both the issue matches and the parsed log data.",
      action: "summariseFixes",
      actionInput: {
        issueMatches: searchResult,
        parsedLogData: parseResult,
      },
      finalAnswer: null,
    };
  }

  // CASE E: All tools have been called — generate the final answer
  const confidence = summaryResult.confidence;
  const primaryIssue = summaryResult.primaryIssue;
  const actionCount = summaryResult.recommendedActions.length;

  return {
    thought:
      `All three tools have been executed. I have a ${confidence.toLowerCase()} confidence diagnosis: ` +
      `"${primaryIssue}". ` +
      `The summary includes ${actionCount} recommended actions. ` +
      "I now have enough information to provide the final diagnosis to the user.",
    action: null,
    actionInput: null,
    finalAnswer:
      `🔍 **Primary Issue Identified: ${primaryIssue}** (${confidence} Confidence)\n\n` +
      `**Possible Causes:**\n${summaryResult.possibleCauses.map((c) => `• ${c}`).join("\n")}\n\n` +
      `**Recommended Actions:**\n${summaryResult.recommendedActions.map((a) => `${a}`).join("\n")}\n\n` +
      `**Analysis Notes:** ${summaryResult.notes}`,
  };
}

// ------------------------------------------------------------------
// Helper: findToolResult
// Scans the conversation history for the result of a specific tool.
// Called internally within callMockLLM to check history state.
// ------------------------------------------------------------------
function findToolResult<T>(
  history: AgentMessage[],
  toolName: string
): T | null {
  for (const message of history) {
    if (
      message.role === "tool" &&
      message.toolName === toolName &&
      message.toolResult !== undefined
    ) {
      return message.toolResult as T;
    }
  }
  return null;
}
