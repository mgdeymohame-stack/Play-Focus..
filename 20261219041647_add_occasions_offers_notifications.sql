/*
# ترقية Play Focus: مناسبات، عروض، إشعارات، حقول حجز، موقع الاستيديو

1. الجداول الجديدة
- `occasions`: أنواع المناسبات — title (فريد), is_active, sort_order. مزروعة بالقيم الافتراضية.
- `offers`: عروض الاستيديو — title, description, price, image_url, is_active, created_at.
- `notifications`: إشعارات للعملاء — title, body, created_at.

2. الجداول المعدلة
- `bookings`: إضافة عمودي address (عنوان اللوكيشن الخارجي) و payment_status (unpaid/deposit/paid) بقيمة افتراضية 'unpaid'.

3. الدوال الجديدة
- `get_studio_location() RETURNS jsonb`: يعيد إحداثيات الاستيديو (SECURITY DEFINER).
- `set_studio_location(p_password, p_lat, p_lng) RETURNS boolean`: يحدّث الإحداثيات بعد التحقق من كلمة مرور المالك.

4. البيانات الأولية
- مناسبات: زواج، خطوبة، عيد ميلاد، تخرج، عائلي، تصوير أطفال، بورتريه شخصي، تصوير منتجات، أخرى.
- إحداثيات استيديو افتراضية في app_settings (studio_lat, studio_lng).

5. الأمان
- RLS + سياسات عامة (TO anon, authenticated) على الجداول الثلاثة الجديدة + GRANT.
- سحب EXECUTE من PUBLIC على الدالتين ومنحها لـ anon, authenticated.
*/

CREATE TABLE IF NOT EXISTS occasions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text UNIQUE NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0
);

INSERT INTO occasions (title, sort_order) VALUES
  ('زواج', 1), ('خطوبة', 2), ('عيد ميلاد', 3), ('تخرج', 4),
  ('عائلي', 5), ('تصوير أطفال', 6), ('بورتريه شخصي', 7),
  ('تصوير منتجات', 8), ('أخرى', 9)
ON CONFLICT (title) DO NOTHING;

CREATE TABLE IF NOT EXISTS offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  price numeric(10,2),
  image_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  body text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE bookings ADD COLUMN IF NOT EXISTS address text;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'unpaid';

INSERT INTO app_settings (key, value) VALUES
  ('studio_lat', '32.8872'), ('studio_lng', '13.1913')
ON CONFLICT (key) DO NOTHING;

ALTER TABLE occasions ENABLE ROW LEVEL SECURITY;
ALTER TABLE offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON occasions TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON offers TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON notifications TO anon, authenticated;

DROP POLICY IF EXISTS "public_occasions" ON occasions;
CREATE POLICY "public_occasions" ON occasions FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_offers" ON offers;
CREATE POLICY "public_offers" ON offers FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_notifications" ON notifications;
CREATE POLICY "public_notifications" ON notifications FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.get_studio_location()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_lat text; v_lng text;
BEGIN
  SELECT value INTO v_lat FROM app_settings WHERE key = 'studio_lat';
  SELECT value INTO v_lng FROM app_settings WHERE key = 'studio_lng';
  RETURN jsonb_build_object('lat', COALESCE(v_lat::numeric, 0), 'lng', COALESCE(v_lng::numeric, 0));
END;
$$;

CREATE OR REPLACE FUNCTION public.set_studio_location(p_password text, p_lat numeric, p_lng numeric)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT check_owner_password(p_password) THEN
    RETURN false;
  END IF;
  INSERT INTO app_settings (key, value) VALUES ('studio_lat', p_lat::text), ('studio_lng', p_lng::text)
  ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;
  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_studio_location() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_studio_location() TO anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.set_studio_location(text, numeric, numeric) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_studio_location(text, numeric, numeric) TO anon, authenticated;