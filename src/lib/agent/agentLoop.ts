/**
 * src/lib/agent/agentLoop.ts
 * ===========================
 * The core agent loop. This orchestrates the full Query → LLM → Tool → LLM cycle.
 *
 * It is called by: src/app/agent/page.tsx → handleAnalyse()
 *
 * It calls:
 *   - callMockLLM()   from src/lib/agent/mockLLM.ts
 *   - parseLogs()     from src/lib/agent/tools.ts
 *   - searchKnownIssues() from src/lib/agent/tools.ts
 *   - summariseFixes()    from src/lib/agent/tools.ts
 *
 * The onStep callback fires after each new step so the UI can
 * render results incrementally as they arrive.
 */

// Importing types from src/types/agent.ts
import {
  AgentMessage,
  AgentStep,
  IssueMatch,
  ParsedLogData,
  FixSummary,
} from "../../types/agent";

// Importing the mock LLM from src/lib/agent/mockLLM.ts
import { callMockLLM } from "./mockLLM";

// Importing the three custom tools from src/lib/agent/tools.ts
import { parseLogs, searchKnownIssues, summariseFixes } from "./tools";

// Maximum number of agent iterations to prevent infinite loops
const MAX_STEPS = 8;

/**
 * runAgentLoop
 *
 * Entry point for the agent. Called once by the UI when the user clicks
 * "Analyse Logs". Uses a callback pattern so the UI can update
 * step-by-step rather than waiting for everything to complete.
 *
 * Called from: src/app/agent/page.tsx → handleAnalyse()
 *
 * @param logText   - Raw log text pasted by the user
 * @param onStep    - Callback fired after each new AgentStep is produced
 * @returns         - steps array + shouldOfferOpenAI flag
 */
export async function runAgentLoop(
  logText: string,
  onStep: (step: AgentStep) => void
): Promise<{ steps: AgentStep[]; shouldOfferOpenAI: boolean }> {
  // Initialise the conversation history with the user's log input
  const history: AgentMessage[] = [
    {
      role: "user",
      content: `Please analyse the following logs and diagnose any issues:\n\n${logText}`,
    },
  ];

  const allSteps: AgentStep[] = [];
  let stepNumber = 0;

  // ------------------------------------------------------------------
  // Agent loop: keeps running until finalAnswer or MAX_STEPS reached
  // ------------------------------------------------------------------
  for (let iteration = 0; iteration < MAX_STEPS; iteration++) {
    stepNumber++;

    // STEP 1: Call the mock LLM with the FULL conversation history
    // callMockLLM is imported from src/lib/agent/mockLLM.ts
    const llmResponse = callMockLLM(history, logText);

    // Add a small async delay to make the UI feel like real API calls
    await delay(600);

    // Record the LLM's thought as a visible step
    const thoughtStep: AgentStep = {
      type: "thought",
      stepNumber,
      label: `Step ${stepNumber}: Agent Reasoning`,
      content: llmResponse.thought,
    };
    allSteps.push(thoughtStep);
    onStep(thoughtStep); // ← fires the UI callback immediately

    // Append this assistant thought to the running history
    history.push({
      role: "assistant",
      content: llmResponse.thought,
    });

    // ------------------------------------------------------------------
    // STEP 2: If the LLM returned finalAnswer, we are done
    // ------------------------------------------------------------------
    if (llmResponse.finalAnswer) {
      stepNumber++;
      const finalStep: AgentStep = {
        type: "finalAnswer",
        stepNumber,
        label: "Final Diagnosis",
        content: llmResponse.finalAnswer,
      };
      allSteps.push(finalStep);
      onStep(finalStep);
      break;
    }

    // ------------------------------------------------------------------
    // STEP 3: Execute the tool the LLM chose
    // ------------------------------------------------------------------
    if (!llmResponse.action || !llmResponse.actionInput) {
      // LLM returned neither a final answer nor an action — stop safely
      break;
    }

    stepNumber++;

    // Show the tool call card in the UI
    const toolCallStep: AgentStep = {
      type: "toolCall",
      stepNumber,
      label: `Tool Call: ${llmResponse.action}`,
      content: llmResponse.actionInput,
      toolName: llmResponse.action,
    };
    allSteps.push(toolCallStep);
    onStep(toolCallStep);

    await delay(400);

    // Execute the appropriate tool (all imported from tools.ts)
    // runTool dispatches to the correct function based on llmResponse.action
    const toolResult = runTool(llmResponse.action, llmResponse.actionInput);

    stepNumber++;

    // Show the tool result card in the UI
    const toolResultStep: AgentStep = {
      type: "toolResult",
      stepNumber,
      label: `Result: ${llmResponse.action}`,
      content: toolResult,
      toolName: llmResponse.action,
    };
    allSteps.push(toolResultStep);
    onStep(toolResultStep);

    await delay(400);

    // Append the tool call and result to the history so the next LLM
    // call has the full context of everything that has happened
    history.push({
      role: "tool",
      content: `Tool "${llmResponse.action}" was executed.`,
      toolName: llmResponse.action,
      toolInput: llmResponse.actionInput,
      toolResult: toolResult,
    });
  }

  // ------------------------------------------------------------------
  // After the loop: determine if we should offer the OpenAI fallback.
  // Trigger if: zero knowledge base matches OR low confidence summary.
  // ------------------------------------------------------------------
  let shouldOfferOpenAI = false;

  const summaryResultStep = allSteps.find(
    (s) => s.type === "toolResult" && s.toolName === "summariseFixes"
  );
  const searchResultStep = allSteps.find(
    (s) => s.type === "toolResult" && s.toolName === "searchKnownIssues"
  );

  if (searchResultStep) {
    const matches = searchResultStep.content as IssueMatch[];
    if (matches.length === 0) {
      // No knowledge base matches at all
      shouldOfferOpenAI = true;
    }
  }

  if (summaryResultStep) {
    const summary = summaryResultStep.content as FixSummary;
    if (summary.confidence === "Low") {
      // Matched something but low confidence
      shouldOfferOpenAI = true;
    }
  }

  return { steps: allSteps, shouldOfferOpenAI };
}

// ------------------------------------------------------------------
// Tool Dispatcher
// Routes the LLM's chosen action to the correct tool function.
// All tool functions are imported from src/lib/agent/tools.ts
// ------------------------------------------------------------------
function runTool(action: string, actionInput: unknown): unknown {
  const input = actionInput as Record<string, unknown>;

  switch (action) {
    case "parseLogs":
      // Calls parseLogs() from src/lib/agent/tools.ts
      return parseLogs(input.logText as string);

    case "searchKnownIssues":
      // Calls searchKnownIssues() from src/lib/agent/tools.ts
      return searchKnownIssues(input.parsedLogData as ParsedLogData);

    case "summariseFixes":
      // Calls summariseFixes() from src/lib/agent/tools.ts
      return summariseFixes(
        input.issueMatches as IssueMatch[],
        input.parsedLogData as ParsedLogData
      );

    default:
      return { error: `Unknown tool: ${action}` };
  }
}

// ------------------------------------------------------------------
// Utility: delay
// Creates an artificial pause to simulate real async LLM/API calls
// and give the UI time to render each step incrementally.
// ------------------------------------------------------------------
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
