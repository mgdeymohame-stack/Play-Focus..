/*
# جدول أجهزة العملاء لإشعارات FCM

1. الجداول الجديدة
- `customer_devices`: تسجيل أجهزة العملاء لاستقبال إشعارات Firebase Cloud Messaging.
  - id (uuid PK), phone (هاتف العميل), fcm_token (رمز FCM الفريد للجهاز),
  - last_lat, last_lng (آخر موقع معروف، لدالة القرب),
  - last_seen_at (وقت آخر تحديث موقع), created_at, updated_at.
  - فريد على fcm_token (كل جهاز سجل واحد).

2. الدوال الجديدة
- `update_device_location(p_fcm_token text, p_lat numeric, p_lng numeric) RETURNS void`:
  يحدّث آخر موقع للجهاز (يستدعيه العميل دوريًا أو عند تغيّر الموقع).

3. الأمان
- تفعيل RLS + سياسات عامة (TO anon, authenticated) — التطبيق بدون تسجيل دخول، والبيانات غير حساسة (رمز إشعارات + موقع تقريبي).
- GRANT CRUD + دالة update_device_location لـ anon, authenticated.
- الدالة السحابية ستحتاج صلاحية service_role (تُمنح ضمن نص الدالة السحابية عبر SUPABASE_SERVICE_ROLE_KEY التي تتجاوز RLS لكن تحتاج GRANT على الجدول).

4. ملاحظات
- إحداثيات الاستيديو تُقرأ من app_settings (studio_lat/studio_lng) في الدالة السحابية.
- منح service_role صلاحيات كاملة على customer_devices (الدالة السحابية تقرأ وتحدّث).
*/

CREATE TABLE IF NOT EXISTS customer_devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text NOT NULL,
  fcm_token text UNIQUE NOT NULL,
  last_lat numeric,
  last_lng numeric,
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_customer_devices_phone ON customer_devices(phone);

ALTER TABLE customer_devices ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON customer_devices TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON customer_devices TO service_role;

DROP POLICY IF EXISTS "public_customer_devices" ON customer_devices;
CREATE POLICY "public_customer_devices" ON customer_devices FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.update_device_location(p_fcm_token text, p_lat numeric, p_lng numeric)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE customer_devices
  SET last_lat = p_lat, last_lng = p_lng, last_seen_at = now(), updated_at = now()
  WHERE fcm_token = p_fcm_token;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.update_device_location(text, numeric, numeric) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_device_location(text, numeric, numeric) TO anon, authenticated;