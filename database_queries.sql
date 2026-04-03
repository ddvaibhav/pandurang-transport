-- ============================================
-- PANDURANG TRANSPORT APP - DATABASE QUERIES
-- ============================================
-- Last Updated: 2024
-- App: Pandurang Transport (React Native/Expo)
-- Database: Supabase (PostgreSQL)

-- ============================================
-- 1. COMPANIES TABLE
-- ============================================

-- Create companies table
CREATE TABLE IF NOT EXISTS companies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Select all companies
SELECT * FROM companies ORDER BY name;

-- Get company names
SELECT name FROM companies ORDER BY name;

-- Insert company
INSERT INTO companies (name) VALUES ('Company Name');

-- Insert default companies
INSERT INTO companies (name) VALUES
    ('Garware Fulflex Pvt Ltd'),
    ('Kohinoor Ropes Ltd'),
    ('Giiava India Pvt Ltd'),
    ('Desai Foods Pvt Ltd'),
    ('Metro Shoes Ltd'),
    ('Relaxo Footwears Ltd'),
    ('Liberty Shoes Ltd'),
    ('Bata India Ltd'),
    ('Mahindra Logistics'),
    ('Tata Motors'),
    ('Ashok Leyland'),
    ('Other')
ON CONFLICT (name) DO NOTHING;

-- ============================================
-- 2. PAYMENTS TABLE
-- ============================================

-- Create payments table
CREATE TABLE IF NOT EXISTS payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company TEXT,
    billno TEXT,
    amount NUMERIC NOT NULL DEFAULT 0,
    status TEXT DEFAULT 'pending',
    date TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Get all payments
SELECT * FROM payments ORDER BY created_at DESC;

-- Get payments by status
SELECT * FROM payments WHERE status = 'pending' ORDER BY created_at DESC;
SELECT * FROM payments WHERE status = 'received' ORDER BY created_at DESC;

-- Get payments by company
SELECT * FROM payments WHERE company = 'Garware Fulflex Pvt Ltd' ORDER BY created_at DESC;

-- Get payments by date range
SELECT * FROM payments WHERE created_at >= '2024-01-01' AND created_at <= '2024-12-31' ORDER BY created_at DESC;

-- Get total pending amount
SELECT COALESCE(SUM(amount), 0) as total_pending FROM payments WHERE status = 'pending';

-- Get total received amount
SELECT COALESCE(SUM(amount), 0) as total_received FROM payments WHERE status = 'received';

-- Get payment counts
SELECT COUNT(*) as total_count FROM payments;
SELECT COUNT(*) as pending_count FROM payments WHERE status = 'pending';
SELECT COUNT(*) as received_count FROM payments WHERE status = 'received';

-- Get total by status for company
SELECT status, SUM(amount) as total FROM payments WHERE company = 'Garware Fulflex Pvt Ltd' GROUP BY status;

-- Insert payment
INSERT INTO payments (company, billno, amount, status, date, created_at)
VALUES ('Company Name', 'BILL001', 5000, 'pending', 'Mon Jan 15 2024', NOW());

-- ============================================
-- 3. TRIPS TABLE
-- ============================================

-- Create trips table (matching actual app structure)
CREATE TABLE IF NOT EXISTS trips (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    billno TEXT,
    from_location TEXT,
    to_location TEXT,
    vehicleno TEXT,
    contno TEXT,
    rate NUMERIC DEFAULT 0,
    advance NUMERIC DEFAULT 0,
    othercharges NUMERIC DEFAULT 0,
    holdcharges NUMERIC DEFAULT 0,
    parkingcharges NUMERIC DEFAULT 0,
    emptyservicecharges NUMERIC DEFAULT 0,
    total NUMERIC DEFAULT 0,
    date TEXT,
    company TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Get all trips
SELECT * FROM trips ORDER BY created_at DESC;

-- Get trips by from location
SELECT * FROM trips WHERE from_location = 'Mumbai' ORDER BY created_at DESC;

-- Get trips by to location
SELECT * FROM trips WHERE to_location = 'Mumbai' ORDER BY created_at DESC;

-- Get trips by location (from or to)
SELECT * FROM trips WHERE from_location = 'Mumbai' OR to_location = 'Mumbai' ORDER BY created_at DESC;

-- Get trips by date range
SELECT * FROM trips WHERE created_at >= '2024-01-01' AND created_at <= '2024-12-31' ORDER BY created_at DESC;

-- Get trips by vehicle number
SELECT * FROM trips WHERE vehicleno = 'MH01AB1234' ORDER BY created_at DESC;

-- Get trips count
SELECT COUNT(*) as total_trips FROM trips;

-- Get total earnings
SELECT COALESCE(SUM(total), 0) as total_earnings FROM trips;

-- Get total rate
SELECT COALESCE(SUM(rate), 0) as total_rate FROM trips;

-- Get total advance
SELECT COALESCE(SUM(advance), 0) as total_advance FROM trips;

-- Insert trip
INSERT INTO trips (billno, from_location, to_location, vehicleno, contno, company, rate, advance, othercharges, holdcharges, parkingcharges, emptyservicecharges, total, date, created_at)
VALUES ('BILL001', 'Mumbai', 'Pune', 'MH01AB1234', 'CONT001', 'Garware Fulflex Pvt Ltd', 10000, 2000, 500, 0, 200, 0, 8700, 'Mon Jan 15 2024', NOW());

-- ============================================
-- 4. EMIS TABLE
-- ============================================

-- Create emis table
CREATE TABLE IF NOT EXISTS emis (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vehicle_no TEXT,
    finance TEXT,
    emiamount NUMERIC DEFAULT 0,
    months TEXT,
    status TEXT DEFAULT 'pending',
    date TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Get all EMIs
SELECT * FROM emis ORDER BY created_at DESC;

-- Get EMIs by status
SELECT * FROM emis WHERE status = 'pending' ORDER BY created_at DESC;
SELECT * FROM emis WHERE status = 'paid' ORDER BY created_at DESC;

-- Get EMIs by vehicle number
SELECT * FROM emis WHERE vehicle_no = 'MH01AB1234' ORDER BY created_at DESC;

-- Get EMIs by finance company
SELECT * FROM emis WHERE finance = 'HDFC Bank' ORDER BY created_at DESC;

-- Get EMIs by month
SELECT * FROM emis WHERE months = 'Jan 2024' ORDER BY created_at DESC;

-- Get total pending EMI
SELECT COALESCE(SUM(emiamount), 0) as total_pending FROM emis WHERE status = 'pending';

-- Get total paid EMI
SELECT COALESCE(SUM(emiamount), 0) as total_paid FROM emis WHERE status = 'paid';

-- Get EMI counts
SELECT COUNT(*) as total_count FROM emis;
SELECT COUNT(*) as pending_count FROM emis WHERE status = 'pending';
SELECT COUNT(*) as paid_count FROM emis WHERE status = 'paid';

-- Insert EMI
INSERT INTO emis (vehicle_no, finance, emiamount, months, status, date, created_at)
VALUES ('MH01AB1234', 'HDFC Bank', 20833, 'Jan 2024', 'pending', 'Mon Jan 15 2024', NOW());

-- ============================================
-- 5. DASHBOARD QUERIES (Home Page)
-- ============================================

-- Get active trips count
SELECT COUNT(*) as active_trips FROM trips;

-- Get EMI pending total
SELECT COALESCE(SUM(emiamount), 0) as emi_pending FROM emis WHERE status = 'pending';

-- ============================================
-- 6. PAYMENT RECORDS PAGE QUERIES
-- ============================================

-- Get payments with company filter
SELECT * FROM payments WHERE (company = 'ALL' OR company = 'Garware Fulflex Pvt Ltd') ORDER BY created_at DESC;

-- Get total by status for company
SELECT status, SUM(amount) as total FROM payments WHERE company = 'Garware Fulflex Pvt Ltd' GROUP BY status;

-- ============================================
-- 7. INDEXES FOR PERFORMANCE
-- ============================================

CREATE INDEX IF NOT EXISTS idx_payments_created_at ON payments(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_company ON payments(company);

CREATE INDEX IF NOT EXISTS idx_trips_created_at ON trips(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_trips_from_location ON trips(from_location);
CREATE INDEX IF NOT EXISTS idx_trips_to_location ON trips(to_location);

CREATE INDEX IF NOT EXISTS idx_emis_created_at ON emis(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_emis_status ON emis(status);
CREATE INDEX IF NOT EXISTS idx_emis_vehicle_no ON emis(vehicle_no);

CREATE INDEX IF NOT EXISTS idx_companies_name ON companies(name);

-- ============================================
-- 8. ROW LEVEL SECUiRITY (RLS)
-- ============================================

ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE emis ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all" ON companies FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON payments FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON trips FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON emis FOR ALL USING (true) WITH CHECK (true);

-- ============================================
-- END OF DATABASE QUERIES
-- ============================================
