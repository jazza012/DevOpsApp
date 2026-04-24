/**
 * src/app/agent/page.tsx
 * =======================
 * The DevOps Log Debugging Agent page.
 * This is the main UI that wires together all agent components.
 *
 * This page calls:
 *   - runAgentLoop()     from src/lib/agent/agentLoop.ts
 *   - LogInput           from src/components/agent/LogInput.tsx
 *   - ReasoningChain     from src/components/agent/ReasoningChain.tsx
 *   - ToolCallDisplay    from src/components/agent/ToolCallDisplay.tsx
 *   - FinalDiagnosis     from src/components/agent/FinalDiagnosis.tsx
 */
"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Importing the agent loop from src/lib/agent/agentLoop.ts
import { runAgentLoop } from "@/lib/agent/agentLoop";

// Importing UI components from src/components/agent/
import LogInput from "@/components/agent/LogInput";
import ReasoningChain from "@/components/agent/ReasoningChain";
import ToolCallDisplay from "@/components/agent/ToolCallDisplay";
import FinalDiagnosis from "@/components/agent/FinalDiagnosis";
// Importing OpenAI fallback component from src/components/agent/OpenAIFallback.tsx
import OpenAIFallback from "@/components/agent/OpenAIFallback";

// Importing the AgentStep type from src/types/agent.ts
import { AgentStep } from "@/types/agent";

export default function AgentPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  // All agent steps accumulated during a run
  const [steps, setSteps] = useState<AgentStep[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Whether to show the "Should I check OpenAI?" prompt after a low-confidence result
  const [shouldOfferOpenAI, setShouldOfferOpenAI] = useState(false);
  // Store original log text so OpenAIFallback can send it to the API route
  const [currentLogText, setCurrentLogText] = useState("");

  /**
   * handleAnalyse
   * Called by LogInput when the user clicks "Analyse Logs".
   * Starts the agent loop (from agentLoop.ts) and streams
   * steps into state one-by-one via the onStep callback.
   */
  const handleAnalyse = async (logText: string) => {
    if (!logText.trim()) return;

    // Reset state for a new run
    setSteps([]);
    setError(null);
    setShouldOfferOpenAI(false);
    setCurrentLogText(logText);
    setIsRunning(true);

    try {
      // runAgentLoop is imported from src/lib/agent/agentLoop.ts
      // Now returns { steps, shouldOfferOpenAI } instead of just steps[]
      const { steps: completedSteps, shouldOfferOpenAI: offerOpenAI } =
        await runAgentLoop(logText, (newStep: AgentStep) => {
          setSteps((prev) => [...prev, newStep]);
        });

      // If the agent couldn't find a confident match, offer the OpenAI fallback
      setShouldOfferOpenAI(offerOpenAI);
      // Ensure full steps are captured (in case state batching missed any)
      setSteps(completedSteps);
    } catch (err) {
      setError("An error occurred while running the agent. Please try again.");
      console.error("Agent error:", err);
    } finally {
      setIsRunning(false);
    }
  };

  /**
   * handleClear
   * Called by LogInput when the user clicks "Clear Session".
   * Resets all agent steps and errors.
   */
  const handleClear = () => {
    setSteps([]);
    setError(null);
    setShouldOfferOpenAI(false);
    setCurrentLogText("");
  };

  const isDone = steps.some((s) => s.type === "finalAnswer");

  if (status === "loading") {
    return (
      <div className="agent-loading">
        <div className="spinner-large" />
        <p>Loading session...</p>
      </div>
    );
  }

  return (
    <div className="agent-page">
      {/* Page header */}
      <header className="agent-header glass-panel">
        <a href="/dashboard" className="agent-back-link">
          ← Dashboard
        </a>
        <div className="agent-header-title">
          <h1>
            🤖 <span className="gradient-text">DevOps Log Debugging Agent</span>
          </h1>
          <p>Multi-step AI analysis powered by reasoning chains and custom tools</p>
        </div>
        <div className="agent-header-user">
          {session?.user?.name ?? session?.user?.email}
        </div>
      </header>

      <main className="agent-main">
        {/* LEFT COLUMN: Log Input */}
        <div className="agent-left-col">
          {/* LogInput is in src/components/agent/LogInput.tsx */}
          <LogInput
            onAnalyse={handleAnalyse}
            onClear={handleClear}
            isRunning={isRunning}
          />

          {/* Progress indicator shown while agent is running */}
          {isRunning && (
            <div className="agent-progress glass-panel">
              <div className="progress-spinner" />
              <div>
                <div className="progress-title">Agent is thinking...</div>
                <div className="progress-subtitle">
                  Step {steps.length} completed
                </div>
              </div>
            </div>
          )}

          {/* Assignment info card */}
          <div className="info-card glass-panel">
            <h4>📚 Assignment: Agentic AI Pattern</h4>
            <div className="info-flow">
              <span className="info-node">User Input</span>
              <span className="info-arrow">→</span>
              <span className="info-node">LLM Call</span>
              <span className="info-arrow">→</span>
              <span className="info-node">Tool Call</span>
              <span className="info-arrow">→</span>
              <span className="info-node">Tool Result</span>
              <span className="info-arrow">→</span>
              <span className="info-node">LLM Call</span>
              <span className="info-arrow">→</span>
              <span className="info-node">Final Answer</span>
            </div>
            <p className="info-note">
              Every LLM call receives the full conversation history. Minimum 4 LLM calls per analysis.
            </p>
          </div>
        </div>

        {/* RIGHT COLUMN: Agent Output */}
        <div className="agent-right-col">
          {error && <div className="auth-error">{error}</div>}

          {steps.length === 0 && !isRunning && (
            <div className="agent-empty glass-panel">
              <div className="agent-empty-icon">🔍</div>
              <h3>Ready to Analyse</h3>
              <p>
                Paste your logs on the left and click{" "}
                <strong>Analyse Logs</strong> to start the agent.
              </p>
              <p>
                Use the <strong>Load a sample log</strong> dropdown to try one
                of 5 pre-built test scenarios.
              </p>
            </div>
          )}

          {/* ReasoningChain is in src/components/agent/ReasoningChain.tsx */}
          <ReasoningChain steps={steps} />

          {/* ToolCallDisplay is in src/components/agent/ToolCallDisplay.tsx */}
          <ToolCallDisplay steps={steps} />

          {/* FinalDiagnosis is in src/components/agent/FinalDiagnosis.tsx */}
          {isDone && <FinalDiagnosis steps={steps} />}

          {/* OpenAIFallback is in src/components/agent/OpenAIFallback.tsx
              Only shown after the agent finishes AND a low-confidence result is detected.
              Rendered BELOW the final diagnosis as a separate section. */}
          {isDone && shouldOfferOpenAI && (
            <OpenAIFallback logText={currentLogText} />
          )}
        </div>
      </main>
    </div>
  );
}
