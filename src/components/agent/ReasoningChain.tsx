/**
 * src/components/agent/ReasoningChain.tsx
 * =========================================
 * Renders the list of "thought" steps from the agent's reasoning process.
 * Displayed on: src/app/agent/page.tsx
 *
 * Receives: AgentStep[] filtered to type === "thought"
 * Types imported from: src/types/agent.ts
 */
"use client";

// Importing the AgentStep type from src/types/agent.ts
import { AgentStep } from "../../types/agent";

interface ReasoningChainProps {
  steps: AgentStep[]; // only steps of type "thought" are rendered here
}

/**
 * ReasoningChain component
 * Renders each LLM thought as an animated card in sequence.
 * Each thought card shows: step number, brain icon, and thought text.
 */
export default function ReasoningChain({ steps }: ReasoningChainProps) {
  // Filter to only thought steps — tool calls and results are handled
  // by ToolCallDisplay (src/components/agent/ToolCallDisplay.tsx)
  const thoughtSteps = steps.filter((s) => s.type === "thought");

  if (thoughtSteps.length === 0) return null;

  return (
    <section className="reasoning-chain-section">
      <h3 className="section-title">
        <span className="section-icon">🧠</span> Reasoning Chain
      </h3>
      <div className="reasoning-steps">
        {thoughtSteps.map((step) => (
          <div
            key={step.stepNumber}
            className="reasoning-step-card glass-panel step-animate-in"
            style={{ animationDelay: `${step.stepNumber * 0.1}s` }}
          >
            <div className="step-badge">{step.stepNumber}</div>
            <div className="step-content">
              <div className="step-label">Agent Thought</div>
              <p className="step-text">{step.content as string}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
