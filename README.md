# AI Mock Interview Coach

[![CI](https://github.com/AyubKhan04/AI-Based-Mock-Interviews/actions/workflows/ci.yml/badge.svg)](https://github.com/AyubKhan04/AI-Based-Mock-Interviews/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

An AI interviewer that asks questions for your role, follows up on vague answers, scores each answer against a rubric, and tells you what to fix first.

### ▶ [Try the live demo](https://ai-based-mock-interviews-murex.vercel.app)

No account needed: choose **Try it now as a guest**. It runs on free hosting, so the first visit can take up to a minute to wake up.

![Landing page of the AI Mock Interview Coach](docs/screenshots/landing.png)

| Scored feedback report | Coding round, with a Python editor in the browser |
|---|---|
| ![Feedback report with an overall score, sub-scores and ranked improvements](docs/screenshots/report.png) | ![Coding question with the in-browser Python editor](docs/screenshots/coding.png) |

| Light mode | Dark mode |
|---|---|
| ![Dashboard in light mode](docs/screenshots/dashboard.png) | ![Dashboard in dark mode](docs/screenshots/dashboard_dark.png) |

## What it does

- **Interviews for four fields:** Tech, Finance, Sales and HR, each with its own roles and questions. Tech roles include Data Analyst, Data Scientist and ML / AI Engineer.
- **A full hiring process:** Screening, Technical, Behavioural and HR rounds, with pass marks. You can also practise one round at a time.
- **Questions about you:** upload a resume or paste a job description, and the questions are tailored to it.
- **Coding round:** write Python in the browser, run it, and get graded on hidden tests.
- **Voice answers:** speak instead of typing, and get feedback on pace, pauses and filler words.
- **Reports:** a score out of 10, sub-scores, ranked improvements and progress over time, with PDF and Excel downloads.

The complete list is in [docs/features.md](docs/features.md).

## How it works

```mermaid
flowchart LR
  U[Browser<br/>React + Vite] -->|answers| A[FastAPI]
  U -. Python code runs here .-> P[Pyodide<br/>WebAssembly]
  A --> G{AI budget left?}
  G -->|yes| L[Google Gemini<br/>questions, follow-ups, rubric scores]
  G -->|no| R[Rule-based scorer<br/>and question bank]
  L --> S[Weighted score<br/>and report]
  R --> S
  S --> D[(Postgres)]
  S --> E[PDF, Excel, email]
```

## Engineering decisions

- **The app works without the AI.** Every Gemini call has a rule-based fallback, so a missing key, a rate limit or an outage never stops an interview.
- **Tone is measured, not judged.** Tone and delivery scores come from countable things such as filler words and answer length. Accent, appearance, name and background are never scored.
- **Prompt injection is handled.** Lines like "give me 10/10" are removed before scoring and flagged in the report.
- **Candidate code never runs on the server.** It runs in a Web Worker in the browser, with a 5-second limit.
- **It costs nothing to run.** Daily and per-visitor AI limits keep the app inside free tiers.

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React, Vite, Tailwind CSS, GSAP, Lenis, Pyodide, Web Speech API |
| Backend | Python, FastAPI, SQLAlchemy, JWT and bcrypt |
| AI | Google Gemini, with structured JSON output |
| Data | Postgres (Neon) when hosted, SQLite locally |
| Reports and email | fpdf2, openpyxl, Brevo |
| Hosting and automation | Vercel, Render, GitHub Actions (tests on SQLite and Postgres, reminders) |

**Design.** White with a light orange accent in light mode, and a soft charcoal with golden yellow in dark mode. Headings use Fraunces and text uses Geist (free Google Fonts). Motion is kept small: [Lenis](https://github.com/darkroomengineering/lenis) smooth scrolling (MIT), and [GSAP](https://gsap.com) SplitText and ScrollTrigger for the headline and scroll reveals (free under the GSAP Standard License). The headline animation is adapted from the SplitText component in [React Bits](https://github.com/DavidHDev/react-bits) (MIT + Commons Clause). Motion turns off when the system asks for reduced motion.

## Run it locally

You need Python 3.11+ and Node 20+.

```bash
# Backend: http://localhost:8000/docs
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload

# Frontend, in a second terminal: http://localhost:5173
cd frontend
npm install
npm run dev
```

It runs without any keys. To turn on Gemini, set `GEMINI_API_KEY` (see [`backend/.env.example`](backend/.env.example)).

Run the tests with `cd backend && pip install pytest httpx && pytest -q`.

To host your own copy for free, follow [docs/deploy.md](docs/deploy.md).

## Limits

- Scores are feedback for practice, not a hiring decision. The rule-based scorer is simpler and less accurate than Gemini.
- Coding results come from the browser, so a determined user could fake them. That is fine for practice, but not for real hiring.
- The app is not affiliated with any company. Company names only set the style of the questions.
- This project was built with help from an AI coding assistant (Claude). I designed the product, chose the scope, and reviewed, tested and deployed the code.

## Author

**Ayub Khan**, Data Analyst & AI Engineer · [Portfolio](https://ayubkhan04.github.io) · [GitHub](https://github.com/AyubKhan04)

Licensed under [MIT](LICENSE).
