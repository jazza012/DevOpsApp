/**
 * src/lib/agent/knowledgeBase.ts
 * ================================
 * A mock knowledge base of common DevOps and application failures.
 * Imported by: tools.ts → searchKnownIssues()
 *
 * Each record has keywords that are matched against patterns extracted
 * from raw logs by parseLogs() in tools.ts.
 */

import { KnowledgeBaseRecord } from "../../types/agent";
// ↑ Importing the shared type from src/types/agent.ts

export const knowledgeBase: KnowledgeBaseRecord[] = [
  {
    id: "KB001",
    title: "Database Connection Refused",
    keywords: ["ECONNREFUSED", "connection refused", "connect ECONNREFUSED", "db", "postgres", "mysql", "mongodb"],
    likelyCause:
      "The application cannot reach the database. The database server may be down, misconfigured, or the connection string is pointing to the wrong host/port.",
    recommendedFix:
      "1. Verify the database server is running (e.g. `systemctl status postgresql`).\n2. Check DATABASE_URL in your .env file.\n3. Ensure the DB port (5432/3306/27017) is open in the firewall.\n4. Check if the DB container is healthy in Docker/Kubernetes.",
    confidenceHint: 0.95,
  },
  {
    id: "KB002",
    title: "Network Timeout / Request Timeout",
    keywords: ["ETIMEDOUT", "timeout", "request timeout", "socket hang up", "ESOCKETTIMEDOUT", "timed out"],
    likelyCause:
      "A network call (HTTP, DB query, external API) is taking longer than the configured timeout. Often caused by an overloaded downstream service, network congestion, or missing indexes on a database query.",
    recommendedFix:
      "1. Increase timeout settings cautiously (not a permanent fix).\n2. Check the health of downstream services.\n3. Review slow query logs if the timeout is from a DB call.\n4. Add a circuit breaker pattern to prevent cascade failures.",
    confidenceHint: 0.85,
  },
  {
    id: "KB003",
    title: "Out of Memory (OOM) Kill",
    keywords: ["out of memory", "OOMKilled", "heap out of memory", "JavaScript heap", "memory limit", "oom", "killed"],
    likelyCause:
      "A process exceeded its allocated memory limit. In Kubernetes this triggers an OOMKill. Common in Node.js apps with memory leaks or large data processing jobs.",
    recommendedFix:
      "1. Increase memory limits in your Kubernetes manifest or Docker Compose.\n2. Profile the app for memory leaks (Node.js: `--inspect` + Chrome DevTools).\n3. Use streaming/pagination instead of loading large datasets into memory.\n4. Set `NODE_OPTIONS=--max-old-space-size=<MB>` if using Node.js.",
    confidenceHint: 0.92,
  },
  {
    id: "KB004",
    title: "HTTP 500 Internal Server Error Cascade",
    keywords: ["500", "internal server error", "unhandled exception", "unhandledRejection", "uncaughtException"],
    likelyCause:
      "An unhandled exception is crashing request handlers. Often caused by missing null checks, failed DB queries, or a dependent service returning unexpected data.",
    recommendedFix:
      "1. Add global error handling middleware (Express: `app.use((err, req, res, next) => {...})`).\n2. Wrap async route handlers in try/catch.\n3. Check application logs for the actual stack trace.\n4. Review recent code changes — this often follows a deployment.",
    confidenceHint: 0.88,
  },
  {
    id: "KB005",
    title: "HTTP 503 Service Unavailable",
    keywords: ["503", "service unavailable", "upstream connect error", "no healthy upstream", "circuit open"],
    likelyCause:
      "The service or a dependency is not ready to handle requests. Can be caused by a failed health check, all replicas being down, or a load balancer with no healthy backends.",
    recommendedFix:
      "1. Check pod/container status: `kubectl get pods` or `docker ps`.\n2. Review readiness probe configuration in Kubernetes.\n3. Check load balancer health check endpoints.\n4. Scale up replicas if under heavy load.",
    confidenceHint: 0.87,
  },
  {
    id: "KB006",
    title: "DNS Resolution Failure",
    keywords: ["ENOTFOUND", "DNS", "dns failure", "name or service not known", "getaddrinfo", "dns lookup failed"],
    likelyCause:
      "The hostname cannot be resolved to an IP address. Often a misconfigured service name in a microservices environment, a deleted DNS record, or incorrect environment variable.",
    recommendedFix:
      "1. Verify the hostname in your config/environment variables.\n2. In Kubernetes: ensure the Service name matches exactly (case-sensitive).\n3. Test DNS from inside the container: `kubectl exec -it <pod> -- nslookup <hostname>`.\n4. Check CoreDNS pods are healthy in Kubernetes.",
    confidenceHint: 0.9,
  },
  {
    id: "KB007",
    title: "TLS / Certificate Error",
    keywords: ["certificate", "SSL", "TLS", "CERT_HAS_EXPIRED", "self-signed", "certificate verify failed", "ERR_CERT"],
    likelyCause:
      "An SSL/TLS certificate has expired, is self-signed and not trusted, or the hostname doesn't match the certificate's Subject Alternative Names.",
    recommendedFix:
      "1. Check certificate expiry: `openssl s_client -connect <host>:443`.\n2. Renew the certificate (Let's Encrypt: `certbot renew`).\n3. If internal CA: ensure the root CA cert is trusted in the container/OS.\n4. Temporarily set `NODE_TLS_REJECT_UNAUTHORIZED=0` for debugging ONLY — never in production.",
    confidenceHint: 0.89,
  },
  {
    id: "KB008",
    title: "Unauthorised / Authentication Failure",
    keywords: ["401", "unauthorized", "403", "forbidden", "invalid token", "jwt", "authentication failed", "access denied"],
    likelyCause:
      "The request is missing, or presenting an invalid/expired authentication credential (JWT, API key, session cookie). Can also be a misconfigured RBAC rule.",
    recommendedFix:
      "1. Check if the JWT token has expired (decode at jwt.io).\n2. Verify the correct Authorization header format: `Bearer <token>`.\n3. Check the secret/key used to sign tokens matches between services.\n4. Review RBAC/IAM policies if this is a cloud resource.",
    confidenceHint: 0.91,
  },
  {
    id: "KB009",
    title: "Application Crash Loop",
    keywords: ["CrashLoopBackOff", "crash loop", "restarting", "exit code 1", "process exited", "restart policy"],
    likelyCause:
      "A container or process keeps crashing and being restarted. Usually caused by a fatal startup error (bad config, missing env var, failed DB migration) that prevents the app from initialising.",
    recommendedFix:
      "1. Check logs from the previous crash: `kubectl logs <pod> --previous`.\n2. Look for startup errors — missing required environment variables are common.\n3. Ensure DB migrations have run before the app starts.\n4. Add an init container to wait for dependencies before starting the main app.",
    confidenceHint: 0.93,
  },
  {
    id: "KB010",
    title: "Database Connection Pool Exhausted",
    keywords: ["connection pool", "pool exhausted", "too many connections", "max connections", "connection limit", "connection timeout pool"],
    likelyCause:
      "All connections in the pool are in use and new requests are waiting/failing. Often caused by connection leaks (not closing connections), a traffic spike, or a pool that's too small.",
    recommendedFix:
      "1. Increase pool size (Prisma: `connection_limit=<N>` in DATABASE_URL).\n2. Ensure connections are released after use — check for missing `await` before `prisma.$disconnect()`.\n3. Use PgBouncer or a connection pooler in front of PostgreSQL.\n4. Monitor with `SELECT count(*) FROM pg_stat_activity`.",
    confidenceHint: 0.86,
  },
  {
    id: "KB011",
    title: "Redis Connection / Cache Failure",
    keywords: ["redis", "ECONNREFUSED redis", "cache miss", "cache error", "redis connection", "NOAUTH"],
    likelyCause:
      "The application cannot connect to Redis for caching or session storage. Redis may be down, the AUTH password is wrong, or the host is unreachable.",
    recommendedFix:
      "1. Verify Redis is running: `redis-cli ping` should return PONG.\n2. Check REDIS_URL in your environment variables.\n3. If AUTH is required, ensure REDIS_PASSWORD is set.\n4. Check Redis memory usage — it may have hit maxmemory and evicted keys.",
    confidenceHint: 0.84,
  },
  {
    id: "KB012",
    title: "Disk / Storage Full",
    keywords: ["no space left on device", "ENOSPC", "disk full", "storage full", "write failed", "inode"],
    likelyCause:
      "The host or container's filesystem has run out of disk space or inodes. Common causes: log accumulation, large build artifacts, or a PersistentVolume that's too small.",
    recommendedFix:
      "1. Check disk usage: `df -h` and `du -sh /* | sort -rh | head -20`.\n2. Clean up old Docker images: `docker system prune -a`.\n3. Set up log rotation (logrotate) to prevent unbounded log growth.\n4. Increase PersistentVolumeClaim size in Kubernetes.",
    confidenceHint: 0.88,
  },
];
