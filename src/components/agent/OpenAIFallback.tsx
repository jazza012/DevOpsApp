/**
 * src/components/agent/OpenAIFallback.tsx
 * ========================================
 * Handles the complete OpenAI fallback flow:
 *   1. Shows "Should I check OpenAI?" prompt with Yes/No buttons
 *   2. On Yes: calls POST /api/agent/openai-analyse (server-side route)
 *   3. Displays thinking steps and final answer in a dedicated section
 *
 * Rendered by: src/app/agent/page.tsx
 * API route called: src/app/api/agent/openai-analyse/route.ts
 * Types imported from: src/types/agent.ts
 */
"use client";

import { useState } from "react";
// Importing types from src/types/agent.ts
import {
  OpenAIFallbackStatus,
  OpenAIAnalysisResult,
  OpenAIThinkingStep,
} from "../../types/agent";

interface OpenAIFallbackProps {
  logText: string; // the original raw log text to send to OpenAI
}

/**
 * OpenAIFallback component
 * Manages its own internal state for the full Yes/No → Loading → Result flow.
 * Rendered below FinalDiagnosis when the agent returns a low-confidence result.
 */
export default function OpenAIFallback({ logText }: OpenAIFallbackProps) {
  const [status, setStatus] = useState<OpenAIFallbackStatus>("prompting");
  const [result, setResult] = useState<OpenAIAnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  /**
   * handleYes
   * Called when the user clicks "Yes". Sends the logs to the server-side
   * API route at /api/agent/openai-analyse (src/app/api/agent/openai-analyse/route.ts)
   */
  const handleYes = async () => {
    setStatus("loading");
    setError(null);

    try {
      // POST to the server-side route — API key never touches the browser
      const res = await fetch("/api/agent/openai-analyse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ logText }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error ?? "OpenAI request failed");
      }

      // Response is OpenAIAnalysisResult from src/app/api/agent/openai-analyse/route.ts
      const data: OpenAIAnalysisResult = await res.json();
      setResult(data);
      setStatus("done");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setError(message);
      setStatus("prompting"); // return to prompt so user can retry
    }
  };

  const handleNo = () => {
    setStatus("declined");
  };

  return (
    <section className="openai-fallback-section step-animate-in">
      {/* ----------------------------------------------------------------
          PROMPT STATE — show the Yes/No question
      ---------------------------------------------------------------- */}
      {(status === "prompting" || status === "declined") && (
        <div className="openai-prompt-card glass-panel">
          <div className="openai-prompt-icon">🤔</div>
          <div className="openai-prompt-body">
            <h4>Knowledge base couldn&apos;t find a confident match.</h4>
            {status === "prompting" ? (
              <>
                <p>Should I check OpenAI for an answer?</p>
                <div className="openai-prompt-buttons">
                  <button
                    id="openai-yes-btn"
                    className="btn-primary openai-yes-btn"
                    onClick={handleYes}
                  >
                    ✅ Yes, ask OpenAI
                  </button>
                  <button
                    id="openai-no-btn"
                    className="btn-secondary"
                    onClick={handleNo}
                  >
                    ❌ No thanks
                  </button>
                </div>
                {error && <div className="auth-error" style={{ marginTop: "1rem" }}>{error}</div>}
              </>
            ) : (
              <p className="openai-declined-text">
                You chose not to query OpenAI. You can run a new analysis any time.
              </p>
            )}
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------------
          LOADING STATE — show spinner while waiting for OpenAI
      ---------------------------------------------------------------- */}
      {status === "loading" && (
        <div className="openai-loading-card glass-panel">
          <div className="openai-loading-spinner" />
          <div>
            <div className="openai-loading-title">Consulting OpenAI GPT-4o...</div>
            <div className="openai-loading-subtitle">
              Sending logs and waiting for a structured diagnosis
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------------
          DONE STATE — render thinking steps and final answer
      ---------------------------------------------------------------- */}
      {status === "done" && result && (
        <div className="openai-result-section">
          <h3 className="section-title">
            <span className="section-icon">🤖</span> Response from OpenAI
            <span className="openai-model-badge">{result.model}</span>
            <span className="openai-tokens-badge">{result.tokensUsed} tokens</span>
          </h3>

          {/* Thinking Steps */}
          {result.thinkingSteps.length > 0 && (
            <div className="openai-thinking-section">
              <div className="openai-thinking-label">💭 Thinking Steps</div>
              <div className="openai-thinking-steps">
                {result.thinkingSteps.map((step: OpenAIThinkingStep) => (
                  <div
                    key={step.stepNumber}
                    className="openai-thinking-card glass-panel step-animate-in"
                  >
                    <div className="openai-thinking-badge">{step.stepNumber}</div>
                    <div className="openai-thinking-content">
                      <div className="openai-thinking-step-label">{step.label}</div>
                      <p className="openai-thinking-text">{step.content}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Final Answer from OpenAI */}
          <div className="openai-answer-card glass-card">
            <div className="openai-answer-label">📋 OpenAI Diagnosis</div>
            <pre className="openai-answer-text">{result.finalAnswer}</pre>
          </div>
        </div>
      )}
    </section>
  );
}
