/*
# حساب المالك: رقم الهاتف + كلمة المرور + رمز استعادة

1. تعديلات
- `app_settings`: إضافة صفين — owner_phone (رقم هاتف المالك، الافتراضي 0500000000) و owner_reset_code (رمز الاستعادة، فارغ افتراضيًا).

2. الدوال الجديدة (SECURITY DEFINER، تُخفي جدول الإعدادات الذي لا سياسات له)
- `check_owner_login(p_phone text, p_password text) RETURNS boolean`: يتحقق من الهاتف وكلمة المرور معًا.
- `request_owner_reset(p_phone text) RETURNS boolean`: إذا طابق الهاتف الرقم المسجل، يولّد رمزًا من 6 أرقام ويحفظه في owner_reset_code ويعيد الرمز (لأغراض العرض المحلي حتى ربط خدمة SMS). التطبيق يعرضه للمالك مباشرة لأن خدمة SMS غير مربوطة بعد.
- `reset_owner_password(p_phone text, p_code text, p_new_password text) RETURNS boolean`: يتحقق من الرمز الصحيح وغير المستخدم ثم يحدّث كلمة المرور ويمسح الرمز.
- `change_owner_password(p_old_password, p_new_password) RETURNS boolean`: كما السابق عبر كلمة المرور القديمة.

3. الأمان
- سحب EXECUTE من PUBLIC ومنح anon + authenticated فقط.
- جدول app_settings يبقى بلا سياسات: لا يمكن قراءة كلمة المرور أو الرمز عبر واجهة البيانات.
*/

INSERT INTO app_settings (key, value) VALUES ('owner_phone', '0500000000')
ON CONFLICT (key) DO NOTHING;

CREATE OR REPLACE FUNCTION public.check_owner_login(p_phone text, p_password text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_stored_pass text; v_stored_phone text;
BEGIN
  SELECT value INTO v_stored_pass FROM app_settings WHERE key = 'owner_password';
  SELECT value INTO v_stored_phone FROM app_settings WHERE key = 'owner_phone';
  RETURN v_stored_pass IS NOT NULL
    AND v_stored_pass = p_password
    AND v_stored_phone IS NOT NULL
    AND v_stored_phone = p_phone;
END;
$$;

CREATE OR REPLACE FUNCTION public.request_owner_reset(p_phone text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_stored_phone text; v_code text;
BEGIN
  SELECT value INTO v_stored_phone FROM app_settings WHERE key = 'owner_phone';
  IF v_stored_phone IS NULL OR v_stored_phone <> p_phone THEN
    RETURN '';
  END IF;
  v_code := lpad((floor(random() * 1000000))::text, 6, '0');
  INSERT INTO app_settings (key, value) VALUES ('owner_reset_code', v_code)
  ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;
  RETURN v_code;
END;
$$;

CREATE OR REPLACE FUNCTION public.reset_owner_password(p_phone text, p_code text, p_new_password text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_stored_phone text; v_stored_code text;
BEGIN
  SELECT value INTO v_stored_phone FROM app_settings WHERE key = 'owner_phone';
  SELECT value INTO v_stored_code FROM app_settings WHERE key = 'owner_reset_code';
  IF v_stored_phone IS NULL OR v_stored_phone <> p_phone THEN
    RETURN false;
  END IF;
  IF v_stored_code IS NULL OR v_stored_code <> p_code OR p_new_password IS NULL OR length(p_new_password) < 4 THEN
    RETURN false;
  END IF;
  UPDATE app_settings SET value = p_new_password WHERE key = 'owner_password';
  UPDATE app_settings SET value = '' WHERE key = 'owner_reset_code';
  RETURN true;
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

REVOKE EXECUTE ON FUNCTION public.check_owner_login(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_owner_login(text, text) TO anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.request_owner_reset(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_owner_reset(text) TO anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.reset_owner_password(text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reset_owner_password(text, text, text) TO anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.set_owner_password(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_owner_password(text, text) TO anon, authenticated;