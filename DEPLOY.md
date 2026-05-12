# WorkshopOS — Deployment Guide
### From code to live in 30 minutes.

---

## STEP 1: Install Node.js (if not already installed)
1. Go to https://nodejs.org
2. Download the LTS version and install it
3. Open Terminal and run: `node -v` — should show a version number

---

## STEP 2: Set up the project locally

```bash
# Navigate to this folder
cd workshop-os

# Install all dependencies
npm install

# Copy environment file
cp .env.example .env.local
```

---

## STEP 3: Create a FREE Supabase account

1. Go to **https://supabase.com** → Sign Up (free)
2. Create a new project (name it: `workshop-os`)
3. Choose region: **Southeast Asia (Singapore)**
4. Wait ~2 minutes for the project to spin up

**Get your keys:**
- Go to: Project Settings → API
- Copy `Project URL` → paste into `.env.local` as `NEXT_PUBLIC_SUPABASE_URL`
- Copy `anon public` key → paste into `.env.local` as `NEXT_PUBLIC_SUPABASE_ANON_KEY`

**Run the database schema:**
- Go to: Supabase dashboard → SQL Editor
- Open the file: `supabase/schema.sql`
- Copy the entire contents and paste into the SQL editor
- Click **Run**
- You should see "Success" — all tables are created

**Create your first organization:**
```sql
INSERT INTO organizations (name, slug, city, phone)
VALUES ('Ah Kow Transport Workshop', 'ahkow-workshop', 'Penang', '04-123 4567');
```
- Run this in the SQL Editor
- Copy the returned `id` value

**Create your two outlets:**
```sql
INSERT INTO outlets (org_id, name, address, city, work_days)
VALUES 
  ('PASTE_ORG_ID_HERE', 'Penang Main',   'Lot 12, Jalan Industri, 11900 Penang',               'Penang', 6),
  ('PASTE_ORG_ID_HERE', 'Penang Branch', 'No. 5, Jalan Perindustrian, 14000 Bukit Mertajam',   'Penang', 6);
```

**Seed service types:**
- Replace `YOUR_ORG_ID` in the commented section of `schema.sql` and run it

---

## STEP 4: Run locally to test

```bash
npm run dev
```

Open browser → http://localhost:3000

You should see the WorkshopOS dashboard. ✅

---

## STEP 5: Deploy to Vercel (free)

1. Go to **https://vercel.com** → Sign Up with GitHub
2. Push your code to GitHub first:
```bash
git init
git add .
git commit -m "Initial WorkshopOS build"
# Create a repo on github.com, then:
git remote add origin https://github.com/YOURUSERNAME/workshop-os.git
git push -u origin main
```
3. In Vercel: New Project → Import from GitHub → Select `workshop-os`
4. Add Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL` = your Supabase URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = your Supabase anon key
5. Click **Deploy**
6. Your app is live at: `workshop-os.vercel.app` (or your custom domain)

---

## STEP 6: Connect a custom domain (optional)

- In Vercel: Project → Settings → Domains
- Add: `workshopos.yourdomain.com`
- Follow DNS instructions (5 minutes)

---

## MONTHLY COSTS SUMMARY

| Service     | Cost         |
|-------------|--------------|
| Vercel      | Free (Hobby) |
| Supabase    | Free (up to 500MB) |
| Domain      | ~RM 50/year  |
| **Total**   | **Free to start** |

Upgrade when you exceed free tier limits (typically 100+ active users).

---

## NEXT STEPS AFTER GOING LIVE

1. **Connect Supabase to the UI** — replace mock data with real Supabase queries
2. **Add authentication** — use Supabase Auth for login
3. **Connect WATI** — sign up at wati.io, get API key, wire up the WhatsApp send button
4. **Demo to the Penang client** — show him the live URL

---

*Built with Next.js 14 + Supabase + Tailwind CSS*
*WorkshopOS by Peak with AI — May 2026*
