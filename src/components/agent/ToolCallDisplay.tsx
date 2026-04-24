/**
 * src/components/agent/ToolCallDisplay.tsx
 * ==========================================
 * Renders tool calls (inputs) and tool results (outputs) side by side.
 * Displayed on: src/app/agent/page.tsx
 *
 * Receives: AgentStep[] filtered to type === "toolCall" | "toolResult"
 * Types imported from: src/types/agent.ts
 */
"use client";

// Importing AgentStep type from src/types/agent.ts
import { AgentStep } from "../../types/agent";

interface ToolCallDisplayProps {
  steps: AgentStep[]; // all steps — this component picks toolCall + toolResult
}

// Icon and colour for each tool, keyed by tool name
const TOOL_META: Record<string, { icon: string; colour: string; description: string }> = {
  parseLogs: {
    icon: "🔬",
    colour: "#6366f1",
    description: "Extracts structured data from raw log text",
  },
  searchKnownIssues: {
    icon: "🔎",
    colour: "#a855f7",
    description: "Searches the knowledge base for matching issues",
  },
  summariseFixes: {
    icon: "📝",
    colour: "#10b981",
    description: "Synthesises top matches into an actionable fix summary",
  },
};

/**
 * ToolCallDisplay component
 * Pairs each toolCall step with its corresponding toolResult step
 * and renders them together in a two-part card (Input → Output).
 */
export default function ToolCallDisplay({ steps }: ToolCallDisplayProps) {
  const toolCallSteps = steps.filter((s) => s.type === "toolCall");

  if (toolCallSteps.length === 0) return null;

  return (
    <section className="tool-calls-section">
      <h3 className="section-title">
        <span className="section-icon">🛠</span> Tool Calls &amp; Results
      </h3>
      <div className="tool-call-list">
        {toolCallSteps.map((callStep) => {
          const toolName = callStep.toolName ?? "unknown";
          const meta = TOOL_META[toolName] ?? { icon: "⚙️", colour: "#94a3b8", description: "" };

          // Find the matching toolResult step for this tool call
          // Results are stored in the same steps array in src/app/agent/page.tsx
          const resultStep = steps.find(
            (s) =>
              s.type === "toolResult" &&
              s.toolName === toolName &&
              s.stepNumber === callStep.stepNumber + 1
          );

          return (
            <div
              key={callStep.stepNumber}
              className="tool-call-card glass-card step-animate-in"
            >
              {/* Tool header */}
              <div className="tool-call-header" style={{ borderLeftColor: meta.colour }}>
                <span className="tool-icon">{meta.icon}</span>
                <div className="tool-info">
                  <span className="tool-name" style={{ color: meta.colour }}>
                    {toolName}()
                  </span>
                  <span className="tool-description">{meta.description}</span>
                </div>
                <span className="tool-step-badge">Step {callStep.stepNumber}</span>
              </div>

              {/* Tool Input */}
              <div className="tool-section">
                <div className="tool-section-label">📥 Input</div>
                <pre className="tool-code">{formatJson(callStep.content)}</pre>
              </div>

              {/* Tool Output */}
              {resultStep && (
                <div className="tool-section tool-output">
                  <div className="tool-section-label">📤 Output</div>
                  <pre className="tool-code tool-result-code">
                    {formatJson(resultStep.content)}
                  </pre>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

/**
 * formatJson — pretty-prints any value as JSON.
 * Used to display tool inputs and outputs in code blocks.
 */
function formatJson(value: unknown): string {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}
