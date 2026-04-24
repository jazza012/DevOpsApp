/**
 * src/components/agent/LogInput.tsx
 * ===================================
 * The log input panel — textarea, sample log selector, and action buttons.
 * Rendered by: src/app/agent/page.tsx
 */
"use client";

import { useState } from "react";

// Sample test logs — 5 realistic scenarios for testing the agent
// These are used in the "Load Sample Log" dropdown
export const SAMPLE_LOGS = [
  {
    label: "1. Node.js DB Connection Refused",
    value: `2024-03-15T08:23:11.342Z [api-server] ERROR: Database connection failed
Error: connect ECONNREFUSED 127.0.0.1:5432
    at TCPConnectWrap.afterConnect [as oncomplete] (node:net:1246:16)
2024-03-15T08:23:11.400Z [api-server] WARN: Retrying connection attempt 1/3...
2024-03-15T08:23:14.401Z [api-server] ERROR: connect ECONNREFUSED 127.0.0.1:5432
2024-03-15T08:23:17.402Z [api-server] FATAL: All database connection retries exhausted. Shutting down.
Error: connect ECONNREFUSED 127.0.0.1:5432
    at Object.<anonymous> (/app/src/db/pool.js:23:15)
    at Module._compile (node:internal/modules/cjs/loader:1376:14)
2024-03-15T08:23:17.500Z [api-server] Process exited with code 1`,
  },
  {
    label: "2. Kubernetes OOM Crash Loop",
    value: `2024-03-15T09:10:00Z [kubelet] ERROR: OOMKilled: container memory-hog in pod data-processor-7d9f8b exceeded limit
2024-03-15T09:10:00Z [kubelet] WARN: Pod data-processor-7d9f8b restarting (restartCount=4)
2024-03-15T09:10:01Z [data-processor] FATAL: JavaScript heap out of memory
  <--- Last few GCs --->
  [12345:0x7f...] 120000 ms: Mark-Compact 1900.0 (2048.0) -> 1899.5 (2048.0) MB
  <--- JS stacktrace --->
  FATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory
2024-03-15T09:10:01Z [kubelet] ERROR: CrashLoopBackOff detected for pod data-processor-7d9f8b
2024-03-15T09:10:30Z [kubelet] WARN: Backoff restarting failed container data-processor`,
  },
  {
    label: "3. NGINX 502 Upstream Timeout",
    value: `2024-03-15T10:05:33 [nginx] ERROR: 502 Bad Gateway - upstream connect error
2024-03-15T10:05:33 [nginx] upstream timed out (110: Connection timed out) while reading response header from upstream
2024-03-15T10:05:33 [nginx] upstream: "http://backend-service:8080/api/v1/orders"
2024-03-15T10:05:45 [backend-service] WARN: request timeout after 30000ms for GET /api/v1/orders
2024-03-15T10:05:45 [backend-service] ERROR: ETIMEDOUT connecting to inventory-service:9090
2024-03-15T10:05:45 [nginx] 503 Service Unavailable - no healthy upstream
2024-03-15T10:05:50 [nginx] ERROR: 503 upstream temporarily disabled while connecting to upstream`,
  },
  {
    label: "4. Auth Service JWT 401 Cascade",
    value: `2024-03-15T11:30:01Z [api-gateway] ERROR: 401 Unauthorized - invalid token for /api/users/profile
2024-03-15T11:30:01Z [auth-service] WARN: JWT verification failed: TokenExpiredError: jwt expired
    at /app/src/middleware/auth.js:45:15
    at Layer.handle [as handle_request] (/app/node_modules/express/lib/router/layer.js:95:5)
2024-03-15T11:30:02Z [api-gateway] ERROR: 401 Unauthorized - authentication failed
2024-03-15T11:30:02Z [auth-service] ERROR: Authentication failed for user token ending in ...xyz9
2024-03-15T11:30:05Z [api-gateway] WARN: 403 Forbidden - insufficient permissions for /api/admin/users
2024-03-15T11:30:10Z [auth-service] ERROR: 50 unauthorized requests in last 60 seconds - possible token issue`,
  },
  {
    label: "5. DNS ENOTFOUND + TLS Certificate Error",
    value: `2024-03-15T14:22:10Z [payment-service] ERROR: getaddrinfo ENOTFOUND stripe-api.internal.company.com
2024-03-15T14:22:10Z [payment-service] ERROR: DNS lookup failed for stripe-api.internal.company.com
    at GetAddrInfoReqWrap.onlookup [as oncomplete] (node:dns:107:26)
2024-03-15T14:22:15Z [payment-service] WARN: Falling back to direct stripe.com endpoint
2024-03-15T14:22:16Z [payment-service] ERROR: unable to verify the first certificate
Error: CERT_HAS_EXPIRED
    at TLSSocket.onConnectEnd (_tls_wrap.js:1495:19)
2024-03-15T14:22:16Z [payment-service] ERROR: SSL certificate verification failed for stripe.com
2024-03-15T14:22:16Z [payment-service] FATAL: Payment processing unavailable - connectivity failure`,
  },
];

interface LogInputProps {
  onAnalyse: (logText: string) => void;
  onClear: () => void;
  isRunning: boolean;
}

/**
 * LogInput component
 * Renders the log textarea and control buttons.
 * When "Analyse Logs" is clicked, it calls onAnalyse() which is
 * defined in src/app/agent/page.tsx → handleAnalyse()
 */
export default function LogInput({ onAnalyse, onClear, isRunning }: LogInputProps) {
  const [logText, setLogText] = useState("");

  const handleSampleSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selected = SAMPLE_LOGS.find((s) => s.label === e.target.value);
    if (selected) setLogText(selected.value);
  };

  return (
    <div className="log-input-panel glass-card">
      <div className="log-input-header">
        <h2>📋 Paste Your Logs</h2>
        <select
          className="sample-select input-field"
          onChange={handleSampleSelect}
          defaultValue=""
          disabled={isRunning}
        >
          <option value="" disabled>
            Load a sample log...
          </option>
          {SAMPLE_LOGS.map((s) => (
            <option key={s.label} value={s.label}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      <textarea
        id="log-textarea"
        className="log-textarea input-field"
        placeholder="Paste your DevOps or application logs here..."
        value={logText}
        onChange={(e) => setLogText(e.target.value)}
        disabled={isRunning}
        rows={12}
      />

      <div className="log-input-actions">
        <button
          id="analyse-btn"
          className="btn-primary analyse-btn"
          onClick={() => onAnalyse(logText)}
          disabled={isRunning || !logText.trim()}
        >
          {isRunning ? (
            <>
              <span className="spinner" /> Analysing...
            </>
          ) : (
            "🔍 Analyse Logs"
          )}
        </button>
        <button
          id="clear-btn"
          className="btn-secondary"
          onClick={() => {
            setLogText("");
            onClear();
          }}
          disabled={isRunning}
        >
          🗑 Clear Session
        </button>
      </div>
    </div>
  );
}
