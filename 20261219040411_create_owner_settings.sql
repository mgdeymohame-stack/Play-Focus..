/*
# جدول إعدادات المالك وكلمة المرور

1. الجداول الجديدة
- `app_settings`: إعدادات عامة — key (نص فريد), value (نص), created_at.
- بيانات أولية: key = 'owner_password'، value = 'PlayFocus2026' (كلمة مرور لوحة صاحب الاستيديو).

2. الدوال الجديدة
- `check_owner_password(p_password text) RETURNS boolean`: تتحقق من كلمة مرور المالك (SECURITY DEFINER).
- `set_owner_password(p_old_password text, p_new_password text) RETURNS boolean`: تغيّر كلمة المرور بعد التحقق من القديمة.

3. الأمان (RLS, Grants)
- تفعيل RLS على app_settings بدون أي سياسات: أي قراءة/كتابة مباشرة من anon محظورة، فكلمة المرور لا تُكشف عبر واجهة البيانات.
- منح EXECUTE للدالتين على anon و authenticated فقط (التطبيق بدون تسجيل دخول يعمل بصلاحية anon).
- سحب EXECUTE من PUBLIC على الدالتين.

4. ملاحظات
- تغيير كلمة المرور يتطلب إدخال كلمة المرور القديمة صحيحة.
*/

CREATE TABLE IF NOT EXISTS app_settings (
  key text PRIMARY KEY,
  value text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO app_settings (key, value)
VALUES ('owner_password', 'PlayFocus2026')
ON CONFLICT (key) DO NOTHING;

ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.check_owner_password(p_password text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_stored text;
BEGIN
  SELECT value INTO v_stored FROM app_settings WHERE key = 'owner_password';
  RETURN v_stored IS NOT NULL AND v_stored = p_password;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_owner_password(p_old_password text, p_new_password text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_stored text;
BEGIN
  SELECT value INTO v_stored FROM app_settings WHERE key = 'owner_password';
  IF v_stored IS NULL OR v_stored <> p_old_password THEN
    RETURN false;
  END IF;
  IF p_new_password IS NULL OR length(p_new_password) < 4 THEN
    RETURN false;
  END IF;
  UPDATE app_settings SET value = p_new_password WHERE key = 'owner_password';
  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.check_owner_password(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_owner_password(text) TO anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.set_owner_password(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_owner_password(text, text) TO anon, authenticated;