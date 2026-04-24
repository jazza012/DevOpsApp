# DevOps Studio

A full-stack DevOps management web application built with **Next.js**, **Prisma**, and **NextAuth.js**. Features a premium dark glassmorphism UI and an AI-powered **Log Debugging Agent** that analyses application and infrastructure logs using a multi-step agentic loop — with an optional **OpenAI GPT-4o fallback** for unknown issues.

---

## Features

### 🔐 Authentication
- Email and password login with secure session management (NextAuth.js)
- User registration with bcrypt password hashing
- Forgot password and token-based password reset flow

### 🤖 DevOps Log Debugging Agent
- Paste any application or infrastructure log and click **Analyse Logs**
- Multi-step agentic loop with **4 LLM calls** per analysis, full conversation history maintained
- **3 custom tools** executed in sequence:
  | Tool | Purpose |
  |---|---|
  | `parseLogs` | Extracts timestamps, errors, stack traces, service names, status codes, error patterns |
  | `searchKnownIssues` | Keyword-matches parsed data against a 12-record local knowledge base |
  | `summariseFixes` | Synthesises matches into a structured diagnosis with confidence rating |
- Visible **Reasoning Chain** — every LLM thought step shown as an animated card
- Visible **Tool Calls & Results** — every tool input and output displayed as JSON
- Structured **Final Diagnosis** card with Primary Issue, Possible Causes, Recommended Actions, and Confidence badge

### 🌐 OpenAI GPT-4o Fallback
- Automatically triggered when the local agent returns **zero matches** or a **Low confidence** result
- Prompts the user: *"Should I check OpenAI for an answer?"* (Yes / No)
- On **Yes**: securely calls GPT-4o server-side (API key never exposed to browser)
- Displays **4 structured Thinking Steps** from the model, followed by a formatted final answer
- Rendered in a distinct **"Response from OpenAI"** section

### 🎨 UI / Design
- Premium dark mode glassmorphism aesthetic (Vanilla CSS — no Tailwind)
- Fully responsive two-column agent layout
- Animated step-by-step rendering as the agent runs
- 5 pre-built sample logs available from a dropdown for instant testing

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, TypeScript) |
| Database | SQLite via Prisma ORM |
| Authentication | NextAuth.js v4 (Credentials Provider) |
| AI — Local | Custom mock LLM + deterministic tool loop |
| AI — Cloud | OpenAI GPT-4o (server-side API route) |
| Styling | Vanilla CSS (dark glassmorphism theme) |
| Password hashing | bcryptjs |

---

## Project Structure

```
src/
├── app/
│   ├── page.tsx                        # Homepage
│   ├── login/                          # Login page
│   ├── register/                       # Registration page
│   ├── forgot-password/                # Forgot password page
│   ├── reset-password/                 # Token-based password reset
│   ├── dashboard/                      # Protected dashboard (server component)
│   ├── agent/                          # Log Debugging Agent page
│   └── api/
│       ├── auth/                       # NextAuth + register + password reset routes
│       └── agent/openai-analyse/       # Server-side GPT-4o route
├── lib/
│   ├── auth.ts                         # NextAuth configuration
│   ├── prisma.ts                       # Prisma client singleton
│   └── agent/
│       ├── knowledgeBase.ts            # 12 mock DevOps issue records
│       ├── tools.ts                    # parseLogs, searchKnownIssues, summariseFixes
│       ├── mockLLM.ts                  # Deterministic mock LLM
│       └── agentLoop.ts               # Multi-step agent orchestration loop
├── components/
│   ├── AuthProvider.tsx                # NextAuth session provider
│   └── agent/
│       ├── LogInput.tsx                # Log textarea + sample logs + buttons
│       ├── ReasoningChain.tsx          # LLM thought step cards
│       ├── ToolCallDisplay.tsx         # Tool call input/output cards
│       ├── FinalDiagnosis.tsx          # Final diagnosis card
│       └── OpenAIFallback.tsx          # Yes/No prompt + GPT-4o result section
└── types/
    ├── agent.ts                        # All agent TypeScript types
    └── next-auth.d.ts                  # Session type extensions
prisma/
├── schema.prisma                       # Database schema
└── seed.ts                             # Initial user seed script
scripts/
├── test-agent.ts                       # CLI test for local LLM loop
└── test-openai.ts                      # CLI test for OpenAI API
```

---

## Getting Started

### Prerequisites
- Node.js 18+
- An OpenAI API key (for the GPT-4o fallback feature)

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Create a `.env.local` file in the project root:
```env
# NextAuth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-here"

# OpenAI (required for the GPT-4o fallback feature)
OPENAI_API_KEY="sk-..."
```

> ⚠️ **Never commit `.env.local` to version control.** It is already listed in `.gitignore`.

### 3. Set up the database
```bash
# Generate Prisma client
npx prisma generate

# Create the SQLite database and apply the schema
npx prisma db push
```

### 4. Seed an initial user
Edit `prisma/seed.ts` to set your desired email and password, then run:
```bash
npx tsx prisma/seed.ts
```

### 5. Start the development server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Running Tests

```bash
# Test the local mock LLM agent loop (no API key needed)
npx tsx scripts/test-agent.ts

# Test the OpenAI GPT-4o API call
npx tsx scripts/test-openai.ts
```

---

## Sample Logs

The agent page includes 5 built-in sample logs for instant testing:

1. **Node.js DB Connection Refused** — `ECONNREFUSED` on port 5432
2. **Kubernetes OOM Crash Loop** — `OOMKilled`, `CrashLoopBackOff`
3. **NGINX 502/503 Upstream Timeout** — `ETIMEDOUT`, no healthy upstream
4. **Auth Service JWT 401 Cascade** — expired token, 401/403 errors
5. **DNS ENOTFOUND + TLS Certificate Error** — DNS failure + `CERT_HAS_EXPIRED`

To trigger the **OpenAI fallback**, paste a log containing an error pattern not covered by the local knowledge base (e.g. a Stripe webhook failure or a custom application error).

---

## Security Notes

- `.env.local` is excluded from version control via `.gitignore`
- The OpenAI API key is only used server-side in `/api/agent/openai-analyse` — it is never sent to the browser
- The OpenAI API route requires an authenticated session (`getServerSession`)
- Passwords are stored as bcrypt hashes — plain-text passwords are never persisted

---

## Agentic Loop Pattern

```
User Input
  → LLM Call 1 → Tool: parseLogs()
  → LLM Call 2 → Tool: searchKnownIssues()
  → LLM Call 3 → Tool: summariseFixes()
  → LLM Call 4 → Final Answer
  → [If low confidence] → OpenAI GPT-4o fallback (optional)
```

Every LLM call receives the **complete conversation history** — all previous thoughts, tool inputs, and tool results — mirroring how a real agentic AI system maintains context across steps.
