# AIPath — Free-Tier Cloud Deployment & Operations Guide

This guide covers deploying **AIPath** at **₹0 cost** using:
- **Source Control:** Private GitHub Repository
- **Database & File Storage:** Supabase (Free Tier — PostgreSQL + Storage)
- **Backend API:** Render Web Service (Free Tier — FastAPI/Uvicorn)
- **Frontend SPA:** Cloudflare Pages (Free Tier — React/Vite)

---

## 1. Free-Tier Limits & Operational Expectations

| Service | Free-Tier Limits | Practical Impact |
|---|---|---|
| **Render (Web Service)** | 750 hrs/month, **512 MB RAM**, **15-min inactivity spin-down**, ephemeral local disk | Cold start takes ~30–60s after 15 mins idle. Local disk resets on redeploy/restart (solved by using Supabase DB + Storage). |
| **Supabase (Database + Storage)** | **500 MB** PostgreSQL, **1 GB** Storage, **2 GB/month** egress, pauses after **7 days** inactivity | Sufficient for text/PDF notes, CSV datasets, and user progress. Unpause in 1 click from Supabase Dashboard if inactive for 7 days. |
| **Cloudflare Pages** | Unlimited static bandwidth, **500 builds/month** | Fast global CDN delivery; SPA routing handled via `frontend/public/_redirects`. |
| **Gemini API (Free Tier)** | Subject to Google AI Studio RPM/TPM daily quotas | AI Tutor automatically falls back to the built-in Socratic engine if quota limits are hit. |

---

## 2. Security Notice: Coding Lab & Gemini Keys

1. **Public Python Execution (`backend/app/api/coding.py`):**
   - Server-side `subprocess` execution is **automatically disabled in production** (`ENVIRONMENT=production` sets `is_code_execution_enabled = False` unless overridden).
   - **Why:** Allowing anonymous/public users to run arbitrary Python on the API host risks container breakout, CPU/memory exhaustion, and unauthorized environment access.
   - **Recommended Production Sandbox Architecture:** Integrate client-side **Pyodide (WebAssembly)** in `CodingLab.tsx` (runs safely inside the user's browser at ₹0 cost) or connect an isolated microVM sandbox (e.g., E2B / Judge0).
2. **Gemini API Key Handling:**
   - Keep `GEMINI_API_KEY` **only** in Render's server-side Environment Variables. Never put `GEMINI_API_KEY` inside `VITE_*` variables.
   - Note: `frontend/src/lib/api.ts` checks `localStorage.getItem('gemini_api_key')` for optional user-supplied BYOK; production deployments should rely on the server-side `GEMINI_API_KEY` env var.

---

## 3. GitHub Preparation Checklist (Before Pushing)

Run these checks locally before creating or pushing to your **Private GitHub Repository**:

- [ ] Verify `.gitignore` excludes `.env`, `.env.*`, `*.db`, `backend/uploads/`, `node_modules/`, `dist/`, `.venv/`, and `scratch/`.
- [ ] Run `git status` and confirm **no** `.env`, `.db`, or uploaded files are staged.
- [ ] Verify `.env.example` and `frontend/.env.example` contain placeholders only.
- [ ] Create a **Private** repository on GitHub (do **not** initialize with README/license if pushing an existing repo).
- [ ] Commit and push only after reviewing `git diff --cached --name-only`.

---

## 4. Stage A — Supabase Setup (PostgreSQL + Storage)

1. Sign in to [Supabase](https://supabase.com) and create a **Free** organization/project.
2. Save your generated **Database Password** in a password manager (never paste it into files or git).
3. **Get the PostgreSQL Connection String:**
   - Open **Project Settings → Database → Connection string** (or **Connect** button at top).
   - **Important for Render Free Tier (IPv4-only):** Choose **Session pooler** (`aws-0-[REGION].pooler.supabase.com:5432`) — do **not** use the Direct Connection host (`db.*.supabase.co`), which is IPv6-only on Supabase's Free plan. Session pooler works seamlessly with SQLAlchemy prepared statements over IPv4.
   - Copy the URI format:
     `postgresql://postgres.[PROJECT_REF]:[YOUR-PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres`
   - *(AIPath automatically normalizes `postgres://` to `postgresql://` and enforces `sslmode=require`.)*
4. **Create the Storage Bucket:**
   - Open **Storage → New bucket**.
   - Name it `aipath-uploads` and keep it **Private** (uncheck *Public bucket*).
   - Open **Project Settings → API** and copy:
     - **Project URL** (`SUPABASE_URL`)
     - **`service_role` secret key** (`SUPABASE_SERVICE_ROLE_KEY`) — backend-only, **never** expose in frontend!
5. **Schema Initialization:**
   - No manual SQL migrations needed for initial launch: FastAPI's `lifespan` hook runs `Base.metadata.create_all(bind=engine)` and `seed_curriculum(db)` automatically on first boot.

---

## 5. Stage B — Render Backend Deployment

1. Log in to [Render](https://render.com) → **New + → Web Service** (or **Blueprint** using `render.yaml`).
2. Connect your **Private GitHub repository**.
3. Configure:
   - **Root Directory:** `backend`
   - **Runtime:** `Python 3`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
   - **Instance Type:** `Free`
   - **Health Check Path:** `/health`
4. Add **Environment Variables** in Render:
   - `ENVIRONMENT` = `production`
   - `DEBUG` = `false`
   - `SECRET_KEY` = *(generate via `python -c "import secrets; print(secrets.token_hex(32))"`) *
   - `DATABASE_URL` = *(your Supabase Transaction/Session Pooler connection string)*
   - `SUPABASE_URL` = *(your Supabase Project URL)*
   - `SUPABASE_SERVICE_ROLE_KEY` = *(your Supabase `service_role` key)*
   - `SUPABASE_STORAGE_BUCKET` = `aipath-uploads`
   - `GEMINI_API_KEY` = *(your Google AI Studio key)*
   - `GEMINI_MODEL` = `gemini-1.5-flash`
   - `ENABLE_SERVER_CODE_EXECUTION` = `false`
   - `ALLOWED_ORIGINS` = `http://localhost:5173` *(update with your Cloudflare Pages URL right after Stage C!)*
5. Deploy and verify `https://<your-render-service>.onrender.com/health` returns `200 OK` with `"database": "connected"` and `"storage": "supabase"`.

---

## 6. Stage C — Cloudflare Pages Frontend Deployment

1. Log in to [Cloudflare Dashboard](https://dash.cloudflare.com) → **Workers & Pages → Create → Pages → Connect to Git**.
2. Select your **Private GitHub repository**.
3. Configure Build Settings:
   - **Framework preset:** `Vite` (or `None`)
   - **Root directory:** `frontend`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Add **Environment Variable** (for both Production & Preview):
   - `VITE_API_URL` = `https://<your-render-service>.onrender.com` *(no trailing slash)*
5. Deploy and copy your live URL (e.g., `https://aipath.pages.dev`).
6. **Connect CORS:** Go back to **Render → Environment**, update `ALLOWED_ORIGINS` to:
   `https://<your-cloudflare-pages-domain>.pages.dev`
   *(comma-separated if adding a custom domain later, e.g., `https://aipath.pages.dev,https://yourdomain.com`)* and save to redeploy.

---

## 7. Production Testing Checklist

Mark each item as **Passed**, **Failed**, **Not tested**, or **Blocked by free-tier limitation** after deploying:

| # | Area | Verification Step | Status |
|---|---|---|---|
| 1 | Website Accessibility | Visit Cloudflare Pages URL over HTTPS; verify page loads | Not tested |
| 2 | SPA Routing | Refresh browser directly on `/experiments` and `/roadmap` | Not tested |
| 3 | Backend Health | Open `/health` on Render; confirm `database: connected`, `storage: supabase` | Not tested |
| 4 | Registration & Login | Register a new student account, log out, log back in | Not tested |
| 5 | Profile Persistence | Update bio/goal on `/profile`; refresh page and confirm persistence in Postgres | Not tested |
| 6 | Dashboard & Learning | Enroll in a course, complete 1 lesson, verify XP updates | Not tested |
| 7 | Experiment Studio | Test client-side DL models, upload CSV, verify Step 1–3 outputs | Not tested |
| 8 | RAG PDF Upload | Upload a PDF in AI Tutor → verify chunk count + file appears in Supabase Storage | Not tested |
| 9 | Gemini / AI Tutor | Ask a question grounded in uploaded PDF; verify response & citations | Not tested |
| 10 | Coding Sandbox Policy | Verify `/code/execute` safely blocks public server `subprocess` execution | Not tested |
| 11 | CORS Check | Inspect browser DevTools Network tab; confirm zero CORS errors | Not tested |
| 12 | Mobile View | Open app on mobile viewport; confirm responsive layout | Not tested |

---

## 8. Troubleshooting Guide

* **502 / Timeout on First Request:** Render Free instances sleep after 15 minutes of inactivity. Wait 30–60 seconds and refresh.
* **CORS Error in Browser Console:** Ensure `ALLOWED_ORIGINS` on Render matches your exact `https://...pages.dev` origin with **no trailing slash** and **no spaces**.
* **PostgreSQL Connection Refused / IPv6 Error on Render:** Use Supabase's **Pooler connection string** (port `6543`, `pooler.supabase.com`) rather than the direct IPv6-only `db.*.supabase.co` host.
* **Supabase Upload Error 404/403:** Confirm bucket `aipath-uploads` exists in Supabase Storage and `SUPABASE_SERVICE_ROLE_KEY` (not `anon` key) is set on Render.
* **Refresh 404 on `/experiments`:** Confirm `frontend/public/_redirects` (`/* /index.html 200`) was included in `frontend/dist/`.
