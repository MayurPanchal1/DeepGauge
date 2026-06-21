# AI Code Reliability Testing Platform (DeepGauge-inspired)

A full-stack research platform that generates code using AI models and evaluates its reliability using testing techniques inspired by [DeepGauge](https://arxiv.org/abs/1803.07519): multi-granularity input coverage, behavioral diversity, consistency testing, and confidence calibration.

## Research Goal

Demonstrate that:
- **AI-generated code is unreliable** — pass rates often fall below expectations
- **Traditional pass/fail testing is insufficient** — high pass rates can hide shallow testing
- **DeepGauge-inspired metrics provide deeper insights** — coverage, diversity, consistency, and confidence gaps reveal hidden risks

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React, Material UI, Recharts |
| Backend | Node.js, Express |
| ML Service (optional) | Python, FastAPI, scipy |
| AI Providers | Groq (free), Gemini (free), Ollama (local), Mock (offline) |

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` and add at least one AI provider key (or leave empty for mock mode):

| Variable | Description |
|----------|-------------|
| `GROQ_API_KEY` | Free at [console.groq.com](https://console.groq.com) |
| `GEMINI_API_KEY` | Free at [aistudio.google.com](https://aistudio.google.com) |
| `GEMINI_RPM` | Client-side throttle (default `10` req/min to stay within free-tier limits) |
| `GEMINI_MAX_RETRIES` | Retries on 429 with backoff (default `3`) |
| `OLLAMA_BASE_URL` | Default `http://localhost:11434` (run `ollama pull codellama`) |
| `ML_SERVICE_URL` | Optional: `http://localhost:8000` for advanced analysis |

### 3. Start the platform

```bash
npm run dev
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:4000

### 4. (Optional) Start ML microservice

```bash
cd ml-service
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Or via Docker:

```bash
docker-compose up ml-service
```

## Demo Walkthrough

1. **Home** — Enter a prompt like *"reverse a linked list represented as an array"*
2. Click **Generate Code** — AI produces JavaScript
3. Click **Generate Tests** — Creates normal, edge, boundary, and invalid test cases
4. Click **Run Tests & Analyze** — Executes code in a sandbox, computes metrics
5. **Results** — View pass/fail, mutation testing, fault-localized code highlights
6. **Dashboard** — Charts for coverage, consistency, confidence vs accuracy, and research insights

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/generate-code` | Generate code from prompt |
| `POST` | `/api/generate-tests` | Generate test cases for session |
| `POST` | `/api/run-tests` | Execute tests and compute metrics |
| `GET` | `/api/metrics/:sessionId` | Get dashboard metrics |
| `POST` | `/api/mutate` | Run mutation testing |
| `GET` | `/api/health` | Health check + active AI provider |

## DeepGauge-Inspired Metrics

| Metric | What it measures |
|--------|------------------|
| **Input Coverage** | Diversity of test input buckets (small, large, null, boundary, invalid) |
| **Behavioral Diversity** | Whether outputs vary across inputs (detects trivial/constant behavior) |
| **Consistency Score** | Stability when same input is run multiple times |
| **Confidence Proxy** | AI self-reported confidence vs actual pass rate (reliability gap) |

## Bonus Features

- **Mutation Testing** — Injects faults (+→−, off-by-one, etc.) and checks if tests catch them
- **Fault Localization** — Highlights suspect code lines from failures and surviving mutants

## Project Structure

```
DeepGauge/
├── frontend/          # React + MUI + Recharts
├── backend/           # Express API + sandbox execution
├── ml-service/        # Optional FastAPI analysis
├── package.json       # npm workspaces root
└── docker-compose.yml
```

## Deploy to Vercel

1. Install the [Vercel CLI](https://vercel.com/docs/cli) and log in:
   ```bash
   npm i -g vercel
   vercel login
   ```

2. From the project root, deploy:
   ```bash
   vercel --prod
   ```

3. In the [Vercel dashboard](https://vercel.com/dashboard) → Project → Settings → Environment Variables, add:
   - `OPENROUTER_API_KEY`
   - `OPENROUTER_MODEL` (optional, default `openai/gpt-oss-120b:free`)
   - `AI_PROVIDER=openrouter`

4. Redeploy after adding env vars.

**Note:** The platform generates **JavaScript** by default so the full pipeline (generate → test → analyze) works on Vercel serverless. Set `CODE_LANGUAGE=java` in `.env` for local Java generation (requires JDK for test execution).

## AI Provider Priority

1. Groq (if `GROQ_API_KEY` set)
2. Gemini (if `GEMINI_API_KEY` set)
3. Ollama (if reachable at `OLLAMA_BASE_URL`)
4. Mock (always available — deterministic demo data)

## License

MIT — for research and educational use.
