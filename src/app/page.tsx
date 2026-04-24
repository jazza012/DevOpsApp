import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export default async function Home() {
  const session = await getServerSession(authOptions);

  return (
    <main className="main-container">
      <div className="hero-section">
        <div className="hero-content glass-card">
          <h1 className="title">
            <span className="gradient-text">DevOps</span> Studio
          </h1>
          <p className="subtitle">
            A premium, high-performance platform for managing your deployments, pipelines, and infrastructure.
          </p>

          <div className="cta-container">
            {session ? (
              <Link href="/dashboard" className="btn-primary">
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link href="/login" className="btn-primary">
                  Sign In
                </Link>
                <Link href="/register" className="btn-secondary">
                  Create Account
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="features-grid">
          <div className="feature-card glass-panel">
            <h3>🚀 Continuous Integration</h3>
            <p>Automate your builds and tests with intelligent pipelines.</p>
          </div>
          <div className="feature-card glass-panel">
            <h3>🛡️ Security First</h3>
            <p>Built-in secret management and environment isolation.</p>
          </div>
          <div className="feature-card glass-panel">
            <h3>📊 Live Metrics</h3>
            <p>Real-time insights into your deployment health and status.</p>
          </div>
        </div>
      </div>
    </main>
  );
}
