/*
# Play Focus — الاستيديو: الجداول الأساسية (single-tenant بدون تسجيل دخول)

1. الجداول الجديدة
- `customers`: العملاء — name (اسم), phone (رقم الهاتف, فريد), sessions_completed (عدد الجلسات المكتملة), free_sessions_available (جلسات مجانية مستحقة), notes, created_at.
- `services`: خدمات الاستيديو — title, description, price (سعر بالدينار), icon, sort_order, is_active.
- `locations`: اللوكيشنات — title, description, price, capacity (عدد الأشخاص), image_url, gallery (jsonb مصفوفة روابط صور), is_indoor (داخلي/خارجي), sort_order, is_active.
- `bookings`: الحجوزات — customer_name, customer_phone, location_id (اختياري), location_type (studio/outdoor), booking_date, booking_time, persons_count, occasion (نوع المناسبة), status (pending/confirmed/completed/cancelled), price (السعر الكلي), deposit_paid (المقدم), amount_paid (المدفوع), payment_method (نقدا/بطاقة/تحويل), notes, created_at.
- `payments`: المدفوعات — booking_id (ربط بالحجز), amount, method, note, created_at.
- `gallery_items`: معرض الصور والأفكار — title, category (لوكيشن/وضعيات/أفكار), image_url, created_at.
- `reviews`: التقييمات والاقتراحات — customer_name, rating (1-5), suggestion, created_at.

2. نظام المكافآت
- بعد إتمام 5 جلسات (sessions_completed) يُمنح العميل جلسة مجانية بـ 5 صور — يُدار من تطبيق عميل التحقق (بعد الحجز) ولوحة المالك.

3. الأمان (RLS, Grants, Policies)
- تفعيل RLS على كل الجداول.
- تطبيق بدون تسجيل دخول: سياسات TO anon, authenticated باستخدام (true) لأن البيانات مقصودة عامة داخل هذا الاستيديو الواحد.
- GRANT CRUD مناسبة لـ anon و authenticated على كل جدول.

4. ملاحظات
- لا يوجد auth: التطبيق single-tenant لاستيديو واحد.
- الفهارس على الأعمدة المتكرر الاستعلام: status, booking_date, customer_phone.
*/

CREATE TABLE IF NOT EXISTS customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text UNIQUE NOT NULL,
  sessions_completed integer NOT NULL DEFAULT 0,
  free_sessions_available integer NOT NULL DEFAULT 0,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  price numeric(10,2),
  icon text DEFAULT 'camera',
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  price numeric(10,2),
  capacity integer,
  image_url text,
  gallery jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_indoor boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name text NOT NULL,
  customer_phone text NOT NULL,
  location_id uuid REFERENCES locations(id) ON DELETE SET NULL,
  location_type text NOT NULL DEFAULT 'studio',
  booking_date date NOT NULL,
  booking_time text NOT NULL,
  persons_count integer NOT NULL DEFAULT 1,
  occasion text NOT NULL DEFAULT 'other',
  status text NOT NULL DEFAULT 'pending',
  price numeric(10,2) NOT NULL DEFAULT 0,
  deposit_paid numeric(10,2) NOT NULL DEFAULT 0,
  amount_paid numeric(10,2) NOT NULL DEFAULT 0,
  payment_method text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid REFERENCES bookings(id) ON DELETE CASCADE,
  amount numeric(10,2) NOT NULL,
  method text NOT NULL DEFAULT 'cash',
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS gallery_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text,
  category text NOT NULL DEFAULT 'poses',
  image_url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name text NOT NULL,
  rating integer NOT NULL DEFAULT 5,
  suggestion text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(booking_date);
CREATE INDEX IF NOT EXISTS idx_bookings_phone ON bookings(customer_phone);

ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE gallery_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON customers TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON services TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON locations TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON bookings TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON payments TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON gallery_items TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON reviews TO anon, authenticated;

DROP POLICY IF EXISTS "public_customers" ON customers;
CREATE POLICY "public_customers" ON customers FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_services" ON services;
CREATE POLICY "public_services" ON services FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_locations" ON locations;
CREATE POLICY "public_locations" ON locations FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_bookings" ON bookings;
CREATE POLICY "public_bookings" ON bookings FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_payments" ON payments;
CREATE POLICY "public_payments" ON payments FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_gallery" ON gallery_items;
CREATE POLICY "public_gallery" ON gallery_items FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_reviews" ON reviews;
CREATE POLICY "public_reviews" ON reviews FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);