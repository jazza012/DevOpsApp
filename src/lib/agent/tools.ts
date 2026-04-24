/**
 * src/lib/agent/tools.ts
 * =======================
 * The three custom tool functions available to the agent.
 * These are called by: agentLoop.ts → runTool()
 *
 * Each tool is a plain TypeScript function — no API calls, fully local.
 * Types are imported from src/types/agent.ts
 * knowledgeBase is imported from src/lib/agent/knowledgeBase.ts
 */

// Importing shared types from src/types/agent.ts
import {
  ParsedLogData,
  IssueMatch,
  FixSummary,
} from "../../types/agent";

// Importing the mock knowledge base from src/lib/agent/knowledgeBase.ts
import { knowledgeBase } from "./knowledgeBase";

// ====================================================================
// TOOL 1: parseLogs
// ====================================================================
/**
 * parseLogs — Tool 1
 *
 * Accepts raw log text pasted by the user and extracts structured data.
 * Called first by the agent to understand what's in the log.
 *
 * Called from: agentLoop.ts → runTool("parseLogs", ...)
 *
 * @param logText - Raw multi-line log string from the user
 * @returns ParsedLogData — structured extraction result
 */
export function parseLogs(logText: string): ParsedLogData {
  const lines = logText.split("\n").filter((l) => l.trim().length > 0);

  // --- Extract timestamps ---
  // Matches ISO 8601 (2024-01-01T12:00:00) and common log date formats
  const timestampRegex =
    /\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})?/g;
  const timestamps: string[] = [];
  for (const line of lines) {
    const matches = line.match(timestampRegex);
    if (matches) timestamps.push(...matches);
  }

  // --- Extract error lines ---
  const errorMessages = lines.filter((l) =>
    /error|exception|fatal|critical|fail/i.test(l)
  );

  // --- Extract warning lines ---
  const warningMessages = lines.filter((l) =>
    /warn(?:ing)?/i.test(l) && !/error/i.test(l)
  );

  // --- Extract stack traces ---
  // Stack traces typically start with "at " followed by a function/file path
  const stackTraces = lines.filter((l) =>
    /^\s+at\s+/.test(l) || /^\s+Error:/.test(l)
  );

  // --- Extract service/app names ---
  // Looks for patterns like [service-name] or service="name" or app=name
  const serviceRegex =
    /\[([a-zA-Z0-9_-]+)\]|service[=:]["']?([a-zA-Z0-9_-]+)|app[=:]["']?([a-zA-Z0-9_-]+)/g;
  const serviceNames: string[] = [];
  for (const line of lines) {
    let match;
    while ((match = serviceRegex.exec(line)) !== null) {
      const name = match[1] || match[2] || match[3];
      if (name && !serviceNames.includes(name)) serviceNames.push(name);
    }
  }

  // --- Extract HTTP status codes ---
  const statusCodeRegex = /\b(4\d{2}|5\d{2})\b/g;
  const statusCodeSet = new Set<number>();
  for (const line of lines) {
    let match;
    while ((match = statusCodeRegex.exec(line)) !== null) {
      statusCodeSet.add(parseInt(match[1]));
    }
  }
  const statusCodes = Array.from(statusCodeSet);

  // --- Detect known error patterns ---
  // These patterns are matched against knowledgeBase keywords in searchKnownIssues()
  const patterns = [
    "ECONNREFUSED",
    "ETIMEDOUT",
    "timeout",
    "unauthorized",
    "401",
    "403",
    "500",
    "503",
    "out of memory",
    "OOMKilled",
    "ENOTFOUND",
    "DNS",
    "certificate",
    "SSL",
    "TLS",
    "CrashLoopBackOff",
    "crash loop",
    "connection pool",
    "pool exhausted",
    "redis",
    "no space left",
    "ENOSPC",
    "heap",
    "unhandledRejection",
    "uncaughtException",
  ];

  const logLower = logText.toLowerCase();
  const errorPatterns = patterns.filter((p) =>
    logLower.includes(p.toLowerCase())
  );

  return {
    timestamps: [...new Set(timestamps)].slice(0, 10), // dedupe, cap at 10
    errorMessages: errorMessages.slice(0, 20),
    warningMessages: warningMessages.slice(0, 10),
    stackTraces: stackTraces.slice(0, 15),
    serviceNames: serviceNames.slice(0, 10),
    statusCodes,
    errorPatterns,
    rawLineCount: lines.length,
  };
}

// ====================================================================
// TOOL 2: searchKnownIssues
// ====================================================================
/**
 * searchKnownIssues — Tool 2
 *
 * Takes the structured data from parseLogs() and searches the mock
 * knowledge base (knowledgeBase.ts) for matching issues.
 *
 * Called from: agentLoop.ts → runTool("searchKnownIssues", ...)
 * Uses data produced by: parseLogs() (Tool 1)
 * Reads from: knowledgeBase imported from ./knowledgeBase.ts
 *
 * @param parsedLogData - Output of parseLogs()
 * @returns IssueMatch[] — sorted by match score descending
 */
export function searchKnownIssues(parsedLogData: ParsedLogData): IssueMatch[] {
  const matches: IssueMatch[] = [];

  // Combine all detectable signals into one lowercase string for matching
  const signals = [
    ...parsedLogData.errorPatterns,
    ...parsedLogData.errorMessages,
    ...parsedLogData.statusCodes.map(String),
  ]
    .join(" ")
    .toLowerCase();

  // Loop through every record in the knowledge base (imported from knowledgeBase.ts)
  for (const record of knowledgeBase) {
    const matchedKeywords: string[] = [];

    for (const keyword of record.keywords) {
      if (signals.includes(keyword.toLowerCase())) {
        matchedKeywords.push(keyword);
      }
    }

    if (matchedKeywords.length > 0) {
      matches.push({
        record,
        matchedKeywords,
        // Score = number of keyword hits × confidence hint of the record
        score: matchedKeywords.length * record.confidenceHint,
      });
    }
  }

  // Return matches sorted from most confident to least confident
  return matches.sort((a, b) => b.score - a.score);
}

// ====================================================================
// TOOL 3: summariseFixes
// ====================================================================
/**
 * summariseFixes — Tool 3
 *
 * Synthesises the top issue matches into a human-readable fix summary
 * with a confidence rating.
 *
 * Called from: agentLoop.ts → runTool("summariseFixes", ...)
 * Uses data from: searchKnownIssues() (Tool 2) and parseLogs() (Tool 1)
 *
 * @param issueMatches - Output of searchKnownIssues()
 * @param parsedLogData - Output of parseLogs() (for context in notes)
 * @returns FixSummary — final structured diagnosis
 */
export function summariseFixes(
  issueMatches: IssueMatch[],
  parsedLogData: ParsedLogData
): FixSummary {
  if (issueMatches.length === 0) {
    return {
      primaryIssue: "Unknown Issue",
      possibleCauses: ["No matching patterns found in knowledge base."],
      recommendedActions: [
        "Review the raw logs manually.",
        "Check recent deployments or configuration changes.",
        "Look for error messages not covered by standard patterns.",
      ],
      confidence: "Low",
      notes: `Analysed ${parsedLogData.rawLineCount} log lines. No known error patterns were detected.`,
    };
  }

  // The top match (highest score) is the primary issue
  const topMatch = issueMatches[0];

  // Collect possible causes from top 3 matches
  const possibleCauses = issueMatches
    .slice(0, 3)
    .map((m) => `[${m.record.id}] ${m.record.likelyCause}`);

  // Collect recommended actions from the top match
  const recommendedActions = topMatch.record.recommendedFix
    .split("\n")
    .filter((line) => line.trim().length > 0);

  // Determine confidence based on top match score
  let confidence: FixSummary["confidence"] = "Low";
  if (topMatch.score >= 1.5) confidence = "High";
  else if (topMatch.score >= 0.8) confidence = "Medium";

  // Build additional context notes
  const patternList = parsedLogData.errorPatterns.join(", ") || "none detected";
  const serviceList =
    parsedLogData.serviceNames.join(", ") || "not identified";
  const statusList =
    parsedLogData.statusCodes.join(", ") || "none";

  const notes =
    `Analysed ${parsedLogData.rawLineCount} log lines. ` +
    `Detected patterns: [${patternList}]. ` +
    `Services mentioned: [${serviceList}]. ` +
    `HTTP status codes found: [${statusList}]. ` +
    `${issueMatches.length} knowledge base record(s) matched.`;

  return {
    primaryIssue: topMatch.record.title,
    possibleCauses,
    recommendedActions,
    confidence,
    notes,
  };
}
