/*
# جدول تخصيص شكل التطبيق (app_theme)

1. الجداول الجديدة
- `app_theme`: إعدادات الشكل — عمود واحد key موثّق: id='default'، مع أعمدة:
  - bg_color (لون الخلفية), accent_color (لون التمييز/الأزرار), text_color (لون النص),
  - hero_image (رابط صورة الغلاف بالرئيسية), logo_url (شعار التطبيق),
  - app_title (اسم التطبيق المعروض), button_style (rounded/pill/flat),
  - font_family (cairo/tajawal), is_active.
- بيانات أولية: صف افتراضي بألوان التطبيق الحالية (أسود/بنفسجي/فوشيا).

2. الأمان
- تفعيل RLS مع سياسة قراءة عامة (العملاء يحتاجون الثيم لعرض الواجهة) وتحديث مفتوح لأن التطبيق بدون تسجيل دخول — التعديل يتم فقط من لوحة المالك المحمية بكلمة مرور.
- GRANT SELECT, UPDATE على anon, authenticated (لا حاجة لـ INSERT/DELETE: صف واحد فقط).

3. ملاحظات
- التطبيق يقرأ الثيم من هذا الجدول ويطبقه على واجهة العملاء عبر متغيرات CSS.
*/

CREATE TABLE IF NOT EXISTS app_theme (
  id text PRIMARY KEY DEFAULT 'default',
  bg_color text NOT NULL DEFAULT '#0a0118',
  accent_color text NOT NULL DEFAULT '#d946ef',
  text_color text NOT NULL DEFAULT '#f5f3ff',
  hero_image text,
  logo_url text,
  app_title text NOT NULL DEFAULT 'Play Focus',
  button_style text NOT NULL DEFAULT 'rounded',
  font_family text NOT NULL DEFAULT 'Cairo',
  is_active boolean NOT NULL DEFAULT true
);

INSERT INTO app_theme (id) VALUES ('default') ON CONFLICT (id) DO NOTHING;

ALTER TABLE app_theme ENABLE ROW LEVEL SECURITY;

GRANT SELECT, UPDATE ON app_theme TO anon, authenticated;

DROP POLICY IF EXISTS "public_read_theme" ON app_theme;
CREATE POLICY "public_read_theme" ON app_theme FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_update_theme" ON app_theme;
CREATE POLICY "public_update_theme" ON app_theme FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);