# Deploy for free (about 20 minutes)

Do the steps in this order, because each one gives you a value the next one needs.

### 1. Database: Neon (free Postgres)
1. Go to [neon.tech](https://neon.tech) → **Sign up** with GitHub → **Create project** (any name, nearest region).
2. On the dashboard, click **Connect**, and copy the connection string (it starts with `postgresql://`). This is your `DATABASE_URL`.

> Why not SQLite on the host? Render's free disk is wiped on every restart, so accounts would disappear.

### 2. AI key: Google Gemini (free)
1. Go to [aistudio.google.com/apikey](https://aistudio.google.com/apikey) → **Create API key**. Do **not** turn on billing, so it can never charge you.
2. Copy the key. This is your `GEMINI_API_KEY`.

### 3. Email: Brevo (free, 300 emails a day)
Render's free plan blocks normal email ports (SMTP), so Gmail App Passwords won't work there. Brevo sends over plain HTTPS instead.
1. Sign up at [brevo.com](https://www.brevo.com) (free plan, no card).
2. **Senders, domains & dedicated IPs** → **Senders** → **Add a sender** → use your Gmail address and click the link in the email they send. This is your `MAIL_FROM`.
3. Top-right menu → **SMTP & API** → **API keys** → **Generate a new API key**. This is your `BREVO_API_KEY`.

(Running locally? Gmail works too: turn on 2-step verification, create an [App Password](https://myaccount.google.com/apppasswords), and set `SMTP_USER`, `SMTP_PASSWORD` and `MAIL_FROM`.)

### 4. Backend: Render (free web service)
1. Go to [render.com](https://render.com) → sign up with GitHub (no card needed for the free plan).
2. **New +** → **Blueprint** → pick this repository. Render reads `render.yaml` and sets up the service.
3. It asks for the secret values. Paste `DATABASE_URL`, `GEMINI_API_KEY`, `BREVO_API_KEY` and `MAIL_FROM`. For `FRONTEND_ORIGINS`, put `http://localhost:5173` for now (you'll update it in step 6). `JWT_SECRET` is generated for you.
4. Click **Apply**. When it's live, open the URL (like `https://mock-interview-api.onrender.com`). You should see `{"ok":true,"ai":true,...}`. Copy this URL.

> The free plan sleeps after 15 minutes of no use, so the first visit can take up to a minute to wake up. The app shows a "waking up" message while it waits.

### 5. Frontend: Vercel (free)
1. Go to [vercel.com](https://vercel.com) → sign up with GitHub (Hobby plan, free).
2. **Add New…** → **Project** → import this repository.
3. Set **Root Directory** to `frontend`. Vercel detects Vite by itself.
4. Open **Environment Variables** and add `VITE_API_URL` = your Render URL from step 4 (no slash at the end).
5. Click **Deploy** and copy your site URL (like `https://ai-mock-interviews.vercel.app`).

(Netlify works the same way: **Add new site** → **Import from Git**, base directory `frontend`, build command `npm run build`, publish directory `frontend/dist`, and the same `VITE_API_URL` variable.)

### 6. Connect the two
On Render → your service → **Environment** → change `FRONTEND_ORIGINS` to your Vercel URL → **Save changes**. Render restarts, and the site is live.

### 7. Turn on reminders (GitHub Actions, free)
Perform Mock Interview sends a reminder an hour before each round, and Mock interviews close after a day. A small scheduled job in `.github/workflows/tick.yml` does this every 30 minutes.
1. On Render → your service → **Environment**, copy the value of `CRON_SECRET` (Render generated it).
2. On GitHub → this repo → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**. Add `API_URL` (your Render URL) and `CRON_SECRET` (the value you copied).
3. **Actions** tab → **Reminders** → **Run workflow** to test it. It should print `{"reminders":0,"expired":0}`.

> Free minutes: public repos have unlimited Actions minutes. A private repo gets 2,000 free minutes a month, and this job uses about 1,500. If you need fewer, change `*/30` to `0 * * * *` (hourly).

### 8. Ready for the public (all still free)
- **Keep warm:** `.github/workflows/keepwarm.yml` pings the backend every 10 minutes, so visitors rarely wait for Render to wake up. It uses the same `API_URL` secret as the reminders. If it does wake from sleep, the site shows a friendly "waking up" screen and retries on its own.
- **Fair use of the free AI:** the server stays under Gemini's free limits (`AI_PER_DAY`, default 200, `AI_PER_MINUTE`, default 8) and gives each visitor at most `AI_PER_VISITOR_DAY` (default 40) AI calls a day. After that, answers are scored by the built-in rules and questions come from the open question bank, so practice never stops. Set these on Render to match your key's limits in Google AI Studio.
- **Email cap:** at most `EMAIL_PER_DAY` (default 250) emails a day, under Brevo's free 300.
- **Abuse protection:** per-visitor limits on sign-ups, log-ins, new sessions, answers, resume uploads and feedback. A visitor who goes over gets a polite "try again in a few minutes". `GET /status` shows today's AI and email use.
- **Feedback:** the Feedback button on every page saves messages in the `feedback` table. Set `FEEDBACK_EMAIL` on Render to also get each one by email.
- **Privacy:** `/privacy` explains in plain words what is saved, and users can delete their account from their profile.
- **Search and sharing:** page titles, a description, Open Graph and Twitter tags with a share image (`frontend/public/og-image.png`), `robots.txt` and `sitemap.xml`. If you move to another domain, update the URLs in `frontend/index.html`, `robots.txt` and `sitemap.xml`.
