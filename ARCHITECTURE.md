# WorkshopOS — Senior Developer Architecture Spec
**Version:** 2.0 — Strategic Refactor  
**Date:** May 2026  
**Author:** Claude (Peak with AI) — reviewed by Ben Khor  
**Status:** Approved for execution

---

## The Core Decision — Rebuild vs Refactor

**Decision: Strategic Refactor. Not a rebuild.**

The UI is premium and stays. The design system, layout, pages, and components are solid work — rebuilding them is waste. What gets fixed is the structural layer underneath: the schema, the API layer, and the missing business logic.

A senior developer never rebuilds what doesn't need to be rebuilt.

---

## What Was Wrong — Root Cause Analysis

The project was built in the wrong order. Features were built before the foundation was correct. This caused cascading problems:

1. **Schema was incomplete from day one** — invoices, line_items never existed. jobs table had customer_id and vehicle_id columns but they were never populated.
2. **No API layer** — client components call Supabase directly for mutations. This means no single point of control, no atomic operations, no proper error handling.
3. **Drip migrations** — schema changes were added sprint by sprint instead of designed upfront. This is what caused the `awaiting_parts` status constraint issue and the hardcoded outlet UUID issue.
4. **Business logic discovered late** — invoices were identified as missing in Sprint 6. A senior developer maps the full business loop on day one.

---

## The Correct Architecture — 5 Layers

```
┌─────────────────────────────────────────────────┐
│  Layer 5: TypeScript Types                       │
│  Generated from Supabase schema — not hand-written│
├─────────────────────────────────────────────────┤
│  Layer 4: Client Components                      │
│  Forms, modals, interactions                     │
│  → Call API routes. Never call Supabase directly │
├─────────────────────────────────────────────────┤
│  Layer 3: Server Components                      │
│  Dashboard, list pages, detail pages             │
│  → Read via createSupabaseServerClient()         │
├─────────────────────────────────────────────────┤
│  Layer 2: API Route Handlers /app/api/           │
│  All mutations. Single point of control.         │
│  → Atomic operations. Proper error responses.   │
├─────────────────────────────────────────────────┤
│  Layer 1: Database — Supabase (PostgreSQL)       │
│  Complete schema. All FKs. RLS on every table.  │
│  One comprehensive migration. No drip changes.  │
└─────────────────────────────────────────────────┘
```

---

## The Complete Database Schema

### CRM Layer

```sql
-- customers: one record per business/person. Phone is the unique key.
customers (
  id              uuid PK default gen_random_uuid(),
  org_id          uuid NOT NULL → organizations,
  contact_name    text NOT NULL,
  company_name    text,
  phone           text,           -- UNIQUE per org
  email           text,
  address         text,
  city            text,
  lead_status     text DEFAULT 'active', -- active/inactive/new/lost
  source          text,
  notes           text,
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now()
)

-- vehicles: one record per plate number. Belongs to a customer.
vehicles (
  id              uuid PK default gen_random_uuid(),
  org_id          uuid NOT NULL → organizations,
  customer_id     uuid NOT NULL → customers,
  plate_number    text NOT NULL,  -- UNIQUE per org
  lorry_type      text NOT NULL,
  make            text,
  model           text,
  year            int,
  engine_no       text,
  chassis_no      text,
  notes           text,
  created_at      timestamptz DEFAULT now()
)
```

### Operations Layer

```sql
-- outlets: workshop locations. slug matches booking form values ('main', 'branch')
outlets (
  id              uuid PK default gen_random_uuid(),
  org_id          uuid NOT NULL → organizations,
  name            text NOT NULL,
  slug            text NOT NULL UNIQUE,   -- ← ADDED in migration
  address         text,
  phone           text,
  is_active       bool DEFAULT true
)

-- jobs: the core operational unit. Every job must link to customer + vehicle.
jobs (
  id                  uuid PK default gen_random_uuid(),
  org_id              uuid NOT NULL → organizations,
  outlet_id           uuid → outlets,
  customer_id         uuid → customers,           -- ← WAS MISSING (populated)
  vehicle_id          uuid → vehicles,            -- ← WAS MISSING (populated)
  technician_id       uuid → technicians,
  booking_request_id  uuid → booking_requests,
  service_type_id     uuid → service_types,
  job_number          text,                       -- auto-generated: JOB-YYYYMM-0001
  status              text CHECK IN (pending, confirmed, in_progress, awaiting_parts, completed, invoiced, cancelled),
  priority            text CHECK IN (normal, urgent),
  description         text,
  internal_notes      text,
  scheduled_start     timestamptz,
  scheduled_end       timestamptz,
  actual_start        timestamptz,               -- ← SET when status → in_progress
  actual_end          timestamptz,               -- ← SET when status → completed
  created_at          timestamptz DEFAULT now(),
  updated_at          timestamptz DEFAULT now()
)

-- booking_requests: inbound from public /book form
booking_requests (
  id                uuid PK default gen_random_uuid(),
  org_id            uuid NOT NULL → organizations,
  contact_name      text NOT NULL,
  company_name      text,
  phone             text NOT NULL,
  email             text,
  plate_number      text NOT NULL,
  lorry_type        text NOT NULL,
  issue_desc        text,
  preferred_date    date,
  outlet_pref       text,                        -- 'main' | 'branch' → outlets.slug
  source            text,
  status            text DEFAULT 'pending',      -- pending/approved/rejected
  rejection_reason  text,
  job_id            uuid → jobs,
  reviewed_at       timestamptz,
  created_at        timestamptz DEFAULT now()
)

-- technicians: staff members who do the work
technicians (
  id              uuid PK default gen_random_uuid(),
  org_id          uuid NOT NULL → organizations,
  outlet_id       uuid → outlets,
  name            text NOT NULL,
  phone           text,
  speciality      text,
  is_active       bool DEFAULT true,
  created_at      timestamptz DEFAULT now()
)

-- followups: scheduled callbacks and check-ins
followups (
  id              uuid PK default gen_random_uuid(),
  org_id          uuid NOT NULL → organizations,
  customer_id     uuid → customers,
  job_id          uuid → jobs,
  title           text NOT NULL,
  notes           text,
  scheduled_date  date,
  status          text DEFAULT 'pending',        -- pending/completed/snoozed
  completed_at    timestamptz,
  created_at      timestamptz DEFAULT now()
)
```

### Financial Layer (New — does not exist yet)

```sql
-- service_types: catalog of services with default pricing
service_types (
  id              uuid PK default gen_random_uuid(),
  org_id          uuid NOT NULL → organizations,
  name            text NOT NULL,
  category        text,                          -- engine/brakes/tyres/electrical/general
  description     text,
  default_price   numeric(10,2),
  is_active       bool DEFAULT true,
  created_at      timestamptz DEFAULT now()
)

-- invoices: one per job (after completion)
invoices (
  id              uuid PK default gen_random_uuid(),
  org_id          uuid NOT NULL → organizations,
  job_id          uuid NOT NULL → jobs,
  customer_id     uuid NOT NULL → customers,
  invoice_number  text NOT NULL UNIQUE,          -- auto-gen: INV-202605-0001
  status          text DEFAULT 'draft',          -- draft/sent/paid/overdue/void
  subtotal        numeric(10,2) DEFAULT 0,
  tax_rate        numeric(5,2) DEFAULT 0,        -- percentage e.g. 0 for non-SST
  tax_amount      numeric(10,2) DEFAULT 0,
  total           numeric(10,2) DEFAULT 0,
  notes           text,
  due_date        date,
  paid_at         timestamptz,
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now()
)

-- invoice_line_items: parts + labour rows on each invoice
invoice_line_items (
  id              uuid PK default gen_random_uuid(),
  invoice_id      uuid NOT NULL → invoices ON DELETE CASCADE,
  description     text NOT NULL,
  quantity        numeric(10,2) DEFAULT 1,
  unit_price      numeric(10,2) DEFAULT 0,
  amount          numeric(10,2) DEFAULT 0,       -- quantity × unit_price
  sort_order      int DEFAULT 0,
  created_at      timestamptz DEFAULT now()
)
```

---

## API Route Handlers — What Gets Built

All mutations go through `/app/api/`. Client components call `fetch('/api/...')`, never Supabase directly.

```
POST   /api/bookings/[id]/approve     → upsert customer + upsert vehicle + create job (atomic)
POST   /api/bookings/[id]/reject      → update booking_request status
POST   /api/jobs                      → create walk-in job (no booking required)
PATCH  /api/jobs/[id]                 → update job fields
PATCH  /api/jobs/[id]/status          → update status + write timestamps
POST   /api/invoices                  → create invoice + line items
PATCH  /api/invoices/[id]             → update invoice
PATCH  /api/invoices/[id]/pay         → mark as paid, set paid_at
POST   /api/followups                 → create follow-up
PATCH  /api/followups/[id]            → update / complete follow-up
GET    /api/customers/search          → search customers by name or phone (for walk-in form)
```

Each route handler:
- Creates a server-side Supabase client with proper cookie handling
- Validates input
- Returns consistent `{ data, error }` shape
- Uses transactions where multiple tables are modified

---

## Execution Plan — 5 Phases, In Order

### Phase 1 — Schema (30 min)
Run one comprehensive migration covering:
- Create `invoices` table
- Create `invoice_line_items` table  
- Create `service_types` table (if not complete)
- Verify `jobs.customer_id` and `jobs.vehicle_id` exist (they do — just unpopulated)
- Verify `outlets.slug` exists (done in previous session)
- Generate TypeScript types from Supabase: `npx supabase gen types typescript`

### Phase 2 — API Layer (2 hours)
Build `/app/api/` folder. Priority order:
1. `POST /api/bookings/[id]/approve` — the most critical. Atomic: upsert customer → upsert vehicle → create job with both IDs.
2. `PATCH /api/jobs/[id]/status` — with timestamp logic
3. `POST /api/jobs` — walk-in creation
4. `POST /api/invoices` — invoice + line items
5. `PATCH /api/invoices/[id]/pay` — mark paid

### Phase 3 — Wire Existing Pages (1.5 hours)
Update existing client components to call API routes:
- `admin/requests/page.tsx` → `handleApprove()` calls `/api/bookings/[id]/approve`
- `admin/requests/page.tsx` → `handleReject()` calls `/api/bookings/[id]/reject`
- `bookings/[id]/page.tsx` → `updateStatus()` calls `/api/jobs/[id]/status`
- Remove all direct Supabase mutation calls from client components
- Server Component reads stay as-is

### Phase 4 — Build Missing Features (3–4 sessions)
On top of the now-correct foundation:
1. **Walk-in job creation** — `bookings/new/page.tsx` with customer search + vehicle search
2. **Technician assignment** — dropdown in `bookings/[id]/page.tsx`
3. **Invoice generation** — `invoices/[id]/page.tsx` with line item editor
4. **Invoice list** — `invoices/page.tsx` with status filters
5. **PDF export** — branded invoice PDF
6. **Follow-ups CRUD** — create, complete, snooze
7. **Services catalog** — CRUD in `services/page.tsx`
8. **Settings** — org info, outlet management in `settings/page.tsx`
9. **Customer detail** — `customers/[id]/page.tsx` with job history + vehicles

### Phase 5 — Ship (1 session)
1. Revenue cards on dashboard (sum from invoices table)
2. Fix "Live · 2 outlets online" hardcode → query from DB
3. Vercel deployment — connect GitHub, set env vars, deploy
4. Test full flow end-to-end: booking → approval → job → invoice → payment

---

## What Does NOT Change

These are solid and stay as-is:
- UI design system (globals.css, Tailwind config, color tokens)
- All component visual design (Sidebar, Header, cards, badges, buttons)
- Server Component reads on dashboard and list pages
- Supabase Auth setup (login page, middleware — both correct)
- Public booking form at /book
- All page routes and navigation structure
- Sonner toast system
- Recharts integration on dashboard

---

## Success Criteria — What 8.5/10 Looks Like

- [ ] Approving a booking creates a customer record, a vehicle record, and a job — all linked
- [ ] Walk-in jobs can be created without a booking request
- [ ] Every completed job can generate an invoice with line items
- [ ] Invoices can be marked as paid
- [ ] Invoice PDF can be downloaded and sent via WhatsApp
- [ ] Dashboard shows real revenue figures (not zeros)
- [ ] Customer page shows full job and vehicle history
- [ ] Services catalog has real pricing data
- [ ] Follow-ups can be created, completed, and snoozed
- [ ] Settings shows real org data that can be edited
- [ ] WorkshopOS is deployed at a live Vercel URL
- [ ] Lean Sheng can access from any device

---

*Spec maintained by Claude in Cowork mode · Peak with AI*  
*Last updated: May 2026*
