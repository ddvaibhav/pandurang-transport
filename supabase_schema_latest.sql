-- ========================================================
-- Complete Supabase Database Schema for Pandurang Transport App
-- All columns use lowercase names
-- Run this in Supabase Dashboard → SQL Editor
-- ========================================================

-- Step 1: Enable UUID extension
DO $$ BEGIN
    CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Step 2: Drop existing tables (WARNING: deletes all data!)
DROP TABLE IF EXISTS emis CASCADE;
DROP TABLE IF EXISTS companies CASCADE;
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS trips CASCADE;

-- ========================================================
-- TRIPS TABLE - All Trip Records
-- ========================================================
CREATE TABLE trips (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    billno TEXT NOT NULL,
    "from" TEXT NOT NULL,
    "to" TEXT NOT NULL,
    vehicleno TEXT,
    contno TEXT,
    company TEXT,
    rate NUMERIC DEFAULT 0,
    advance NUMERIC DEFAULT 0,
    othercharges NUMERIC DEFAULT 0,
    holdcharges NUMERIC DEFAULT 0,
    parkingcharges NUMERIC DEFAULT 0,
    emptyservicecharges NUMERIC DEFAULT 0,
    total NUMERIC DEFAULT 0,
    date TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ========================================================
-- EMI TABLE - Vehicle EMI Records
-- ========================================================
CREATE TABLE emis (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    vehicle TEXT NOT NULL,
    finance TEXT,
    emiamount NUMERIC NOT NULL,
    emimonth TEXT,
    status TEXT DEFAULT 'pending',
    date TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ========================================================
-- PAYMENTS TABLE - Payment Records
-- ========================================================
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company TEXT NOT NULL,
    billno TEXT,
    amount NUMERIC NOT NULL,
    status TEXT DEFAULT 'pending',
    date TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ========================================================
-- COMPANIES TABLE - Company Names List
-- ========================================================
CREATE TABLE companies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 4: Enable Row Level Security on all tables
ALTER TABLE trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE emis ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;

-- Step 5: Create policies for full anonymous access
CREATE POLICY "Allow full access to anon on trips" ON trips FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Allow full access to anon on emis" ON emis FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Allow full access to anon on payments" ON payments FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Allow full access to anon on companies" ON companies FOR ALL TO anon USING (true) WITH CHECK (true);

-- Step 6: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_trips_created_at ON trips(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_trips_company ON trips(company);
CREATE INDEX IF NOT EXISTS idx_trips_billno ON trips(billno);

CREATE INDEX IF NOT EXISTS idx_emis_vehicle ON emis(vehicle);
CREATE INDEX IF NOT EXISTS idx_emis_status ON emis(status);
CREATE INDEX IF NOT EXISTS idx_emis_created_at ON emis(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_payments_company ON payments(company);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_created_at ON payments(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_companies_name ON companies(name);

-- Step 7: Grant access to anon user
GRANT ALL ON TABLE trips TO anon, authenticated;
GRANT ALL ON TABLE emis TO anon, authenticated;
GRANT ALL ON TABLE payments TO anon, authenticated;
GRANT ALL ON TABLE companies TO anon, authenticated;

-- Step 8: Verify tables were created
SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';

-- Success message
SELECT 'Database schema created successfully!' AS status;

