-- ============================================================
-- WorkshopOS — Full Database Schema
-- Paste this into Supabase SQL Editor and Run
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- ORGANIZATIONS (each workshop is a tenant)
-- ============================================================
CREATE TABLE organizations (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  slug        TEXT UNIQUE NOT NULL,
  plan        TEXT DEFAULT 'starter' CHECK (plan IN ('starter','pro','enterprise')),
  phone       TEXT,
  email       TEXT,
  address     TEXT,
  city        TEXT,
  logo_url    TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- OUTLETS (locations / branches within an org)
-- ============================================================
CREATE TABLE outlets (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id      UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  address     TEXT,
  city        TEXT DEFAULT 'Penang',
  phone       TEXT,
  work_days   INTEGER DEFAULT 6,
  open_time   TIME DEFAULT '08:00',
  close_time  TIME DEFAULT '18:00',
  is_active   BOOLEAN DEFAULT TRUE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TECHNICIANS
-- ============================================================
CREATE TABLE technicians (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id           UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  outlet_id        UUID REFERENCES outlets(id) ON DELETE SET NULL,
  name             TEXT NOT NULL,
  phone            TEXT,
  ic_number        TEXT,
  specialisations  TEXT[] DEFAULT '{}',
  is_active        BOOLEAN DEFAULT TRUE,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- SERVICE TYPES (catalogue of services offered)
-- ============================================================
CREATE TABLE service_types (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id           UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name             TEXT NOT NULL,
  description      TEXT,
  category         TEXT DEFAULT 'general'
                   CHECK (category IN ('engine','electrical','body','maintenance','transmission','brakes','suspension','tyres','aircon','other','general')),
  estimated_hours  DECIMAL(5,1) DEFAULT 2.0,
  is_active        BOOLEAN DEFAULT TRUE,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- CUSTOMERS
-- ============================================================
CREATE TABLE customers (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id        UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  company_name  TEXT,
  contact_name  TEXT NOT NULL,
  phone         TEXT,
  email         TEXT,
  address       TEXT,
  city          TEXT,
  notes         TEXT,
  lead_status   TEXT DEFAULT 'active'
                CHECK (lead_status IN ('new','active','inactive','lost')),
  source        TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- VEHICLES (lorries belonging to customers)
-- ============================================================
CREATE TABLE vehicles (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id        UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  customer_id   UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  plate_number  TEXT NOT NULL,
  lorry_type    TEXT NOT NULL
                CHECK (lorry_type IN ('rigid','semi_trailer','tipper','tanker','refrigerated','flatbed','curtainsider','low_loader','custom')),
  make          TEXT,
  model         TEXT,
  year          INTEGER,
  engine_no     TEXT,
  chassis_no    TEXT,
  notes         TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- JOBS (bookings / job cards)
-- ============================================================
CREATE TABLE jobs (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id           UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  outlet_id        UUID REFERENCES outlets(id) ON DELETE SET NULL,
  customer_id      UUID REFERENCES customers(id) ON DELETE SET NULL,
  vehicle_id       UUID REFERENCES vehicles(id) ON DELETE SET NULL,
  technician_id    UUID REFERENCES technicians(id) ON DELETE SET NULL,
  service_type_id  UUID REFERENCES service_types(id) ON DELETE SET NULL,
  job_number       TEXT UNIQUE,
  status           TEXT DEFAULT 'pending'
                   CHECK (status IN ('pending','confirmed','in_progress','completed','invoiced','cancelled')),
  priority         TEXT DEFAULT 'normal'
                   CHECK (priority IN ('low','normal','high','urgent')),
  scheduled_start  TIMESTAMPTZ,
  scheduled_end    TIMESTAMPTZ,
  actual_start     TIMESTAMPTZ,
  actual_end       TIMESTAMPTZ,
  description      TEXT,
  internal_notes   TEXT,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-generate job numbers: WOS-000001, WOS-000002 ...
CREATE SEQUENCE job_number_seq START 1;
CREATE OR REPLACE FUNCTION set_job_number()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.job_number IS NULL THEN
    NEW.job_number := 'WOS-' || LPAD(nextval('job_number_seq')::TEXT, 6, '0');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_set_job_number
BEFORE INSERT ON jobs
FOR EACH ROW EXECUTE FUNCTION set_job_number();

-- ============================================================
-- FOLLOW-UPS / CRM REMINDERS
-- ============================================================
CREATE TABLE followups (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id        UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  customer_id   UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  vehicle_id    UUID REFERENCES vehicles(id) ON DELETE SET NULL,
  job_id        UUID REFERENCES jobs(id) ON DELETE SET NULL,
  type          TEXT DEFAULT 'service_reminder'
                CHECK (type IN ('service_reminder','follow_up','custom','welcome','birthday')),
  title         TEXT NOT NULL,
  message       TEXT,
  scheduled_date DATE NOT NULL,
  sent_at       TIMESTAMPTZ,
  status        TEXT DEFAULT 'pending'
                CHECK (status IN ('pending','sent','failed','cancelled')),
  channel       TEXT DEFAULT 'whatsapp'
                CHECK (channel IN ('whatsapp','sms','email')),
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- SEED DATA — Default service types
-- ============================================================
-- Run this after inserting your first organization
-- Replace 'YOUR_ORG_ID' with the actual org UUID

-- INSERT INTO service_types (org_id, name, category, estimated_hours) VALUES
--   ('YOUR_ORG_ID', 'Full Engine Overhaul',        'engine',         72.0),
--   ('YOUR_ORG_ID', 'Engine Tune-Up',               'engine',         4.0),
--   ('YOUR_ORG_ID', 'Transmission Repair',          'transmission',   24.0),
--   ('YOUR_ORG_ID', 'Brake System Service',         'brakes',         5.0),
--   ('YOUR_ORG_ID', 'Electrical Diagnostics',       'electrical',     3.0),
--   ('YOUR_ORG_ID', 'Tyre Change & Alignment',      'tyres',          1.5),
--   ('YOUR_ORG_ID', 'Air Conditioning Service',     'aircon',         3.0),
--   ('YOUR_ORG_ID', 'Suspension & Steering',        'suspension',     6.0),
--   ('YOUR_ORG_ID', 'Preventive Maintenance',       'maintenance',    3.0),
--   ('YOUR_ORG_ID', 'Body Repair & Welding',        'body',           24.0),
--   ('YOUR_ORG_ID', 'Exhaust System Repair',        'engine',         4.0),
--   ('YOUR_ORG_ID', 'Cooling System Service',       'engine',         3.0),
--   ('YOUR_ORG_ID', 'Hydraulic System Repair',      'other',          8.0),
--   ('YOUR_ORG_ID', 'Annual Safety Inspection',     'maintenance',    2.0);

-- ============================================================
-- ROW LEVEL SECURITY (multi-tenancy)
-- ============================================================
ALTER TABLE organizations  ENABLE ROW LEVEL SECURITY;
ALTER TABLE outlets         ENABLE ROW LEVEL SECURITY;
ALTER TABLE technicians     ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_types   ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers       ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicles        ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs            ENABLE ROW LEVEL SECURITY;
ALTER TABLE followups       ENABLE ROW LEVEL SECURITY;

-- For now: allow all authenticated users to read/write their own org data
-- In production, add proper auth claims to restrict per org_id
CREATE POLICY "allow_all_authenticated" ON organizations  FOR ALL USING (true);
CREATE POLICY "allow_all_authenticated" ON outlets         FOR ALL USING (true);
CREATE POLICY "allow_all_authenticated" ON technicians     FOR ALL USING (true);
CREATE POLICY "allow_all_authenticated" ON service_types   FOR ALL USING (true);
CREATE POLICY "allow_all_authenticated" ON customers       FOR ALL USING (true);
CREATE POLICY "allow_all_authenticated" ON vehicles        FOR ALL USING (true);
CREATE POLICY "allow_all_authenticated" ON jobs            FOR ALL USING (true);
CREATE POLICY "allow_all_authenticated" ON followups       FOR ALL USING (true);

-- ============================================================
-- INDEXES for performance
-- ============================================================
CREATE INDEX idx_jobs_org_id         ON jobs(org_id);
CREATE INDEX idx_jobs_status         ON jobs(status);
CREATE INDEX idx_jobs_scheduled      ON jobs(scheduled_start);
CREATE INDEX idx_jobs_technician     ON jobs(technician_id);
CREATE INDEX idx_customers_org_id    ON customers(org_id);
CREATE INDEX idx_vehicles_customer   ON vehicles(customer_id);
CREATE INDEX idx_followups_date      ON followups(scheduled_date);
CREATE INDEX idx_followups_status    ON followups(status);
