/**
 * src/app/dashboard/page.tsx
 * ===========================
 * The main dashboard page — shown after login.
 * Protected: redirects to /login if no session exists.
 *
 * This is a server component that uses getServerSession from NextAuth
 * (configured in src/lib/auth.ts).
 */

import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import Link from "next/link";
// Importing auth options from src/lib/auth.ts
import { authOptions } from "@/lib/auth";

export default async function Dashboard() {
  // Server-side session check — uses authOptions from src/lib/auth.ts
  const session = await getServerSession(authOptions);
  if (!session) {
    // Not logged in — redirect to the login page
    redirect("/login");
  }

  const userName = session.user?.name ?? session.user?.email ?? "User";

  return (
    <div className="dashboard-container">
      {/* Top navigation bar */}
      <header className="dashboard-header glass-panel">
        <div className="dashboard-brand">
          <span className="gradient-text">DevOps</span> Studio
        </div>
        <div className="dashboard-user">
          <span className="user-greeting">👋 {userName}</span>
          <Link href="/api/auth/signout" className="btn-secondary signout-btn">
            Sign Out
          </Link>
        </div>
      </header>

      {/* Main content */}
      <main className="dashboard-main">
        <div className="dashboard-welcome">
          <h1>Welcome to DevOps Studio</h1>
          <p>Select a tool below to get started.</p>
        </div>

        {/* Feature cards grid */}
        <div className="dashboard-grid">
          {/* Agent card — links to the Log Debugging Agent */}
          <Link href="/agent" className="dashboard-card glass-card">
            <div className="dashboard-card-icon">🤖</div>
            <div className="dashboard-card-body">
              <h3>Log Debugging Agent</h3>
              <p>
                Paste application or DevOps logs and let the AI agent analyse
                them step-by-step, identify root causes, and recommend fixes.
              </p>
            </div>
            <div className="dashboard-card-cta">Launch Agent →</div>
          </Link>

          {/* Placeholder cards for future features */}
          <div className="dashboard-card glass-card dashboard-card-disabled">
            <div className="dashboard-card-icon">🚀</div>
            <div className="dashboard-card-body">
              <h3>Pipeline Manager</h3>
              <p>View and manage your CI/CD pipelines. Coming soon.</p>
            </div>
            <div className="dashboard-card-cta coming-soon">Coming Soon</div>
          </div>

          <div className="dashboard-card glass-card dashboard-card-disabled">
            <div className="dashboard-card-icon">📊</div>
            <div className="dashboard-card-body">
              <h3>Infrastructure Monitor</h3>
              <p>Real-time health metrics for your services. Coming soon.</p>
            </div>
            <div className="dashboard-card-cta coming-soon">Coming Soon</div>
          </div>
        </div>
      </main>
    </div>
  );
}
