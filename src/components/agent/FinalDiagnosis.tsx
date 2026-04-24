/**
 * src/components/agent/FinalDiagnosis.tsx
 * =========================================
 * Renders the final diagnosis card shown after the agent completes.
 * Displayed on: src/app/agent/page.tsx
 *
 * Receives the "finalAnswer" AgentStep and the parsed FixSummary data.
 * Types imported from: src/types/agent.ts
 */
"use client";

// Importing types from src/types/agent.ts
import { AgentStep, FixSummary } from "../../types/agent";

interface FinalDiagnosisProps {
  steps: AgentStep[]; // full steps array — we find the finalAnswer step
}

const CONFIDENCE_COLOURS = {
  High: { bg: "rgba(16, 185, 129, 0.15)", border: "#10b981", text: "#6ee7b7" },
  Medium: { bg: "rgba(245, 158, 11, 0.15)", border: "#f59e0b", text: "#fcd34d" },
  Low: { bg: "rgba(239, 68, 68, 0.15)", border: "#ef4444", text: "#fca5a5" },
};

/**
 * FinalDiagnosis component
 * Shows the final answer from the agent in a prominent card.
 * If a FixSummary was produced by summariseFixes (tools.ts), it is
 * displayed in a structured format. Otherwise the raw text is shown.
 */
export default function FinalDiagnosis({ steps }: FinalDiagnosisProps) {
  // Find the finalAnswer step produced by agentLoop.ts
  const finalStep = steps.find((s) => s.type === "finalAnswer");
  if (!finalStep) return null;

  // Find the summariseFixes tool result (produced by tools.ts → summariseFixes)
  // to render the structured diagnosis alongside the narrative answer
  const summaryStep = steps.find(
    (s) => s.type === "toolResult" && s.toolName === "summariseFixes"
  );
  const summary = summaryStep?.content as FixSummary | undefined;

  const colours = summary
    ? CONFIDENCE_COLOURS[summary.confidence] ?? CONFIDENCE_COLOURS.Low
    : CONFIDENCE_COLOURS.Medium;

  return (
    <section className="final-diagnosis-section step-animate-in">
      <h3 className="section-title">
        <span className="section-icon">✅</span> Final Diagnosis
      </h3>

      <div
        className="diagnosis-card glass-card"
        style={{
          borderColor: colours.border,
          background: colours.bg,
        }}
      >
        {summary ? (
          <>
            {/* Header */}
            <div className="diagnosis-header">
              <h4 className="diagnosis-title">{summary.primaryIssue}</h4>
              <span
                className="confidence-badge"
                style={{ color: colours.text, borderColor: colours.border }}
              >
                {summary.confidence} Confidence
              </span>
            </div>

            {/* Possible Causes */}
            <div className="diagnosis-block">
              <div className="diagnosis-block-label">🔍 Possible Causes</div>
              <ul className="diagnosis-list">
                {summary.possibleCauses.map((cause, i) => (
                  <li key={i}>{cause}</li>
                ))}
              </ul>
            </div>

            {/* Recommended Actions */}
            <div className="diagnosis-block">
              <div className="diagnosis-block-label">🛠 Recommended Actions</div>
              <ol className="diagnosis-list">
                {summary.recommendedActions.map((action, i) => (
                  <li key={i}>{action.replace(/^\d+\.\s*/, "")}</li>
                ))}
              </ol>
            </div>

            {/* Notes */}
            <div className="diagnosis-notes">
              <span className="diagnosis-notes-label">📊 Analysis Notes: </span>
              {summary.notes}
            </div>
          </>
        ) : (
          // Fallback: render the raw final answer text
          <p className="diagnosis-raw">{finalStep.content as string}</p>
        )}
      </div>
    </section>
  );
}
