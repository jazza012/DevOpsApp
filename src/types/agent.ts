/**
 * src/types/agent.ts
 * ==================
 * Shared TypeScript types used across the entire agent system.
 * These are imported by: tools.ts, mockLLM.ts, agentLoop.ts, and all UI components.
 */

// ------------------------------------------------------------------
// Agent Message History
// Each entry in the conversation history array uses this type.
// ------------------------------------------------------------------
export type AgentMessageRole = "user" | "assistant" | "tool";

export interface AgentMessage {
  role: AgentMessageRole;
  content: string; // human-readable description
  // Optional structured payloads attached to a message
  toolName?: string;        // which tool was called / returned
  toolInput?: unknown;      // the input passed to the tool
  toolResult?: unknown;     // the output returned by the tool
}

// ------------------------------------------------------------------
// LLM Response Shape
// The mock LLM (mockLLM.ts) always returns this structure.
// ------------------------------------------------------------------
export type ToolName = "parseLogs" | "searchKnownIssues" | "summariseFixes";

export interface LLMResponse {
  thought: string;           // LLM's internal reasoning step
  action: ToolName | null;   // which tool to call next (null = done)
  actionInput: unknown;      // structured input for that tool
  finalAnswer: string | null;// populated only when the agent is finished
}

// ------------------------------------------------------------------
// Tool: parseLogs output
// ------------------------------------------------------------------
export interface ParsedLogData {
  timestamps: string[];
  errorMessages: string[];
  warningMessages: string[];
  stackTraces: string[];
  serviceNames: string[];
  statusCodes: number[];
  errorPatterns: string[];   // e.g. ["ECONNREFUSED", "timeout"]
  rawLineCount: number;
}

// ------------------------------------------------------------------
// Knowledge Base Record (knowledgeBase.ts)
// ------------------------------------------------------------------
export interface KnowledgeBaseRecord {
  id: string;
  title: string;
  keywords: string[];         // matched against error patterns
  likelyCause: string;
  recommendedFix: string;
  confidenceHint: number;     // 0–1, higher = stronger match signal
}

// ------------------------------------------------------------------
// Tool: searchKnownIssues output
// ------------------------------------------------------------------
export interface IssueMatch {
  record: KnowledgeBaseRecord;
  matchedKeywords: string[];
  score: number;              // how many keywords matched
}

// ------------------------------------------------------------------
// Tool: summariseFixes output
// ------------------------------------------------------------------
export interface FixSummary {
  primaryIssue: string;
  possibleCauses: string[];
  recommendedActions: string[];
  confidence: "High" | "Medium" | "Low";
  notes: string;
}

// ------------------------------------------------------------------
// UI Step — one visible card in the reasoning chain
// ------------------------------------------------------------------
export type AgentStepType = "thought" | "toolCall" | "toolResult" | "finalAnswer";

export interface AgentStep {
  type: AgentStepType;
  stepNumber: number;
  label: string;             // short display title
  content: unknown;          // the actual data to render
  toolName?: string;         // for toolCall and toolResult steps
}

// ------------------------------------------------------------------
// OpenAI Fallback — state for the "Should I check OpenAI?" feature
// ------------------------------------------------------------------
export type OpenAIFallbackStatus =
  | "idle"          // agent finished, checking if fallback is needed
  | "prompting"     // showing Yes/No prompt to the user
  | "loading"       // waiting for OpenAI API response
  | "done"          // OpenAI response received and displayed
  | "declined";     // user said No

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
