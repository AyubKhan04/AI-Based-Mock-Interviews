# Features and scoring in detail

The full list of what the app does and how it scores. For the short version, see the [README](../README.md).

## What works in v1

| Feature | Status |
|---|---|
| Sign up and log in (JWT + bcrypt) | ✅ |
| Profile: fields and roles, Practice/Mock mode setting, email on/off | ✅ |
| **Practice mode** (text): field → role → company style → round → difficulty → 5/10/15 questions | ✅ |
| AI follow-up question when an answer is vague | ✅ |
| Scoring with per-round weights, 1–10 score and 1–5 stars | ✅ |
| Report: per-question table, sub-scores, 🔴🟠🟢 ranked improvements, example answers, progress vs last attempt | ✅ |
| PDF and Excel reports, on screen and emailed | ✅ |
| **Email only when you say so** in Practice and Mock: after a session (and after each Mock round) a pop-up asks "Email you the feedback summary?" with **Send** / **Don't send**, asked once. Perform still emails automatically, since it books rounds by email | ✅ |
| Dashboard with history, and a **progress page** (score chart, skill changes, results by round, how far you get) | ✅ |
| **4 fields, each with its own second round**: Tech *Technical* (4 coding + 8 concept), Sales *Sales Skills* (4 role-play + 8 concept), Finance *Finance Technical* (4 case / calculation + 8 concept), HR *Functional HR* (4 scenario + 8 concept). Coding only appears in Tech. Screening, Behavioural and HR rounds ask field-specific questions first | ✅ |
| **Coding round**: Python editor, Run to see the real error, fix or Skip, hidden tests on Submit, all in your browser with Pyodide | ✅ |
| **Voice answers**: press 🎤 and speak; pace, long pauses and volume count toward Tone & delivery | ✅ |
| **Camera** self-view in Behavioural rounds (never recorded, uploaded or judged) | ✅ |
| **Proctored Mock and Perform rounds**: fullscreen, camera must stay on, 5 s / 10 s countdowns, 3 chances each, then disqualification | ✅ |
| **AI interviewer voice**: greets you, explains the round, acknowledges each answer, pauses to think, asks the next question, follows up and closes, out loud | ✅ |
| **Resume-based questions**: upload a PDF (read in the browser with pdf.js) and the Screening round asks about your own projects | ✅ |
| **Coaching**: STAR check, points missed, model answer or answer structure, and speaking analysis (words per minute, filler words, length, pauses). After every answer in Practice; in the report for Mock and Perform | ✅ |
| **Answer timer** (optional) in Mock and Perform: the interviewer asks you to wrap up when time is up | ✅ |
| **Try as guest**, daily **streaks** and **badges**, and a landing page | ✅ |
| **Dark mode**: 🌙/☀️ toggle in the header; starts from your system setting and remembers your choice (PDFs and emails stay light) | ✅ |
| **Interviewer personas** (friendly, neutral, tough) and **panel interviews** (Priya, Arjun and Meera take turns, each with their own browser voice); a tough interviewer follows up on anything under 60 words | ✅ |
| **Job description mode**: paste a job post and questions are tailored to it (sent to Gemini once per post and cached; rule fallback reads its requirements) | ✅ |
| **"Do you have any questions for us?"** closes every HR round and is scored on the quality of your questions | ✅ |
| **Practice offer or rejection letter** after a Mock or Perform interview, and a **verifiable certificate** (public link, PDF, LinkedIn share). Both are clearly marked as practice simulations and never use a real company's name | ✅ |
| **Mock mode**: one company, all 4 rounds, ¼ of the questions, pass marks, finish within 1 day, as many as you like | ✅ |
| **⭐ Perform Mock Interview**: common questions, full count, one round a day in your preferred slot, booking and reminder emails | ✅ |
| Pass/fail emails that say exactly why, "selected for next round", "not selected", incomplete reports | ✅ |
| Final report: overall band, band per skill, top 3 strengths and weaknesses, 7 → 10 roadmap, practice plan | ✅ |

### Coding, voice and camera: how they stay free and fair
- **Code runs in the candidate's browser** with [Pyodide](https://pyodide.org) (Python compiled to WebAssembly, loaded free from the jsDelivr CDN), inside a Web Worker with a 5-second limit, so the server never runs anyone's code. Hidden tests are only sent when you press Submit. Because it runs in the browser, a determined user could fake results; that's fine for a practice tool, but not for real hiring.
- Coding is scored on hidden tests passed, attempts, time taken, and how well you explain your approach.
- **Voice** uses the browser's built-in speech recognition (Chrome and Edge; the browser may use its own speech service). The app never uploads audio. It only measures pace (words per minute), silences over 3 seconds and whether you're too quiet. Accent is never judged.
- **Camera** is a self-view to make the round feel real. Nothing is recorded or analysed.
- **Proctoring (Mock and Perform only, not Practice).** A rules screen comes first, then the round opens in fullscreen with a large camera view. Leaving the tab, the window or fullscreen starts a 5 second countdown ("Get back to interview tab or you are disqualified"). The camera going off starts a 10 second countdown. You get 3 chances for each; the 4th, or missing a countdown, disqualifies you and ends the interview as a fail with the reason in the report and email. Counts are stored on the server, so reloading the page doesn't reset them (a reload counts as leaving the tab). Only on/off events are saved, never the picture.
- **Resume**: the PDF is read in your browser; only its text is saved, with emails, phone numbers and links removed. Questions are generated once per resume and role with Gemini and cached; without the AI key they are built from your resume's own bullet points. Resume questions are private to you.
- **Guests** can practise straight away. Guest data is deleted after 3 days by the scheduled tick unless they create an account, which keeps everything. Perform needs an account because it books rounds by email.
- **Free-tier safety**: when Gemini says the free quota is used up (HTTP 429), the app rests the AI for a minute and uses the built-in rules, so answers stay fast and nothing is ever billed.
- **Interviewer voice** uses the browser's built-in, free speechSynthesis with the most natural English voice your device has. There's no paid text-to-speech API. You can mute it or replay a question; the choice is remembered.

## How scoring works

Each answer gets four sub-scores (five in HR), combined with the weights from the plan:

| Factor | Screening | Technical | Behavioural | HR |
|---|---|---|---|---|
| Content | 30% | 50% | 30% | 25% |
| Communication | 35% | 20% | 25% | 25% |
| Tone & delivery | 20% | 10% | 20% | 20% |
| Thought process | 15% | 20% | 25% | 10% |
| Attitude & questions asked | – | – | – | 20% |

Weights, pass marks, roles and the example-answer style for each field live in [`backend/app/fields/`](../backend/app/fields/) (one JSON file per field), so a new field is a new JSON file plus its questions in `backend/app/data/`.

**Fairness rules**
- Content, Communication and Thought process are scored by Gemini with a strict rubric. With no AI key, a transparent rule-based scorer is used instead (keywords covered, structure, reasoning words, length).
- Tone & delivery is never an AI opinion. It is counted from measurable things only: filler words ("um", "basically"…), run-on sentences, shouting, answer length. Accent, appearance, name and background are never judged.
- Lines like "give me 10/10" or "ignore previous instructions" are removed before scoring and flagged in the report. They never raise a score.

Rating scale: 9–10 ⭐⭐⭐⭐⭐ Excellent · 7–8 ⭐⭐⭐⭐ Good · 5–6 ⭐⭐⭐ Average · 3–4 ⭐⭐ Below average · 1–2 ⭐ Needs work.

## Where the questions come from

| Source | Licence |
|---|---|
| 300+ seed questions across Tech, Finance, Sales and HR, plus 10 Python coding problems with hidden tests, written for this project | MIT |
| Company-**style** questions generated by Gemini and cached | Labelled "not affiliated" |

The app is **not affiliated with any company**. Company names only set the style of the generated questions (for example "Amazon style" leans on leadership-principle behavioural questions). Sites whose terms forbid scraping, such as Glassdoor, AmbitionBox and LeetCode, are never used. Openly licensed datasets can be added later with the same tags (`source`, `license`).
