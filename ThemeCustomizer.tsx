import { useEffect, useState } from 'react';
import { Palette, Save, Eye, RotateCcw } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { DEFAULT_THEME, type Theme } from '@/lib/theme';

const FONT_OPTIONS = ['Cairo', 'Tajawal'];
const BG_PRESETS = ['#0a0118', '#12061f', '#000000', '#1a0a2e', '#0d1b1e', '#1e1a0f'];
const ACCENT_PRESETS = ['#d946ef', '#8b5cf6', '#e879f9', '#06b6d4', '#10b981', '#f59e0b'];

export default function ThemeCustomizer() {
  const [draft, setDraft] = useState<Theme>(DEFAULT_THEME);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from('app_theme')
      .select('*')
      .eq('id', 'default')
      .maybeSingle()
      .then(({ data }) => {
        if (data) setDraft({ ...DEFAULT_THEME, ...data });
        setLoading(false);
      });
  }, []);

  const applyPreview = (t: Theme) => {
    setDraft(t);
    const root = document.documentElement;
    root.style.setProperty('--app-bg', t.bg_color);
    root.style.setProperty('--app-accent', t.accent_color);
    root.style.setProperty('--app-text', t.text_color);
    root.style.setProperty('--app-font', `'${t.font_family}', system-ui, sans-serif`);
    document.body.style.background = t.bg_color;
  };

  const set = (patch: Partial<Theme>) => applyPreview({ ...draft, ...patch });

  const save = async () => {
    setSaving(true);
    setMsg(null);
    try {
      const { error } = await supabase
        .from('app_theme')
        .update({
          bg_color: draft.bg_color,
          accent_color: draft.accent_color,
          text_color: draft.text_color,
          hero_image: draft.hero_image || null,
          logo_url: draft.logo_url || null,
          app_title: draft.app_title.trim() || 'Play Focus',
          button_style: draft.button_style,
          font_family: draft.font_family,
        })
        .eq('id', 'default');
      if (error) throw error;
      setMsg('تم حفظ الشكل وتطبيقه على واجهة العملاء');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'تعذر الحفظ');
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    applyPreview(DEFAULT_THEME);
    setMsg(null);
  };

  if (loading) return <p className="text-center text-sm text-violet-300">جارٍ التحميل...</p>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-black text-white">
          <Palette size={18} className="text-fuchsia-400" />
          تخصيص شكل التطبيق
        </h3>
        <button onClick={reset} className="btn-ghost flex items-center gap-1 px-3 py-1.5 text-xs">
          <RotateCcw size={13} />
          استعادة الافتراضي
        </button>
      </div>

      {/* معاينة حية */}
      <div className="overflow-hidden rounded-2xl border-2 border-white/20" style={{ background: draft.bg_color }}>
        <div className="flex items-center gap-2 p-3" style={{ background: draft.bg_color }}>
          {draft.logo_url ? (
            <img src={draft.logo_url} alt="logo" className="h-9 w-9 rounded-xl object-cover" />
          ) : (
            <div className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ background: draft.accent_color }}>
              <span className="text-sm font-black text-white">PF</span>
            </div>
          )}
          <p className="text-lg font-black" style={{ color: draft.text_color }}>{draft.app_title}</p>
        </div>
        {draft.hero_image && (
          <img src={draft.hero_image} alt="hero" className="h-28 w-full object-cover" />
        )}
        <div className="space-y-2 p-4">
          <p className="text-sm" style={{ color: draft.text_color }}>معاينة نص واجهة العملاء</p>
          <button
            className="px-5 py-2.5 font-bold text-white"
            style={{
              background: draft.accent_color,
              borderRadius: draft.button_style === 'pill' ? '9999px' : draft.button_style === 'flat' ? '0' : '0.75rem',
            }}
          >
            زر تجريبي
          </button>
        </div>
      </div>

      <div className="card space-y-3 p-4">
        <div>
          <label className="label">اسم التطبيق المعروض</label>
          <input className="input" value={draft.app_title} onChange={(e) => set({ app_title: e.target.value })} />
        </div>

        <div>
          <label className="label">لون الخلفية</label>
          <div className="flex flex-wrap items-center gap-2">
            {BG_PRESETS.map((c) => (
              <button
                key={c}
                onClick={() => set({ bg_color: c })}
                className={`h-9 w-9 rounded-full border-2 transition ${draft.bg_color === c ? 'border-white scale-110' : 'border-white/30'}`}
                style={{ background: c }}
              />
            ))}
            <input type="color" value={draft.bg_color} onChange={(e) => set({ bg_color: e.target.value })} className="h-9 w-12 cursor-pointer rounded-lg bg-transparent" />
          </div>
        </div>

        <div>
          <label className="label">لون التمييز (الأزرار والأيقونات)</label>
          <div className="flex flex-wrap items-center gap-2">
            {ACCENT_PRESETS.map((c) => (
              <button
                key={c}
                onClick={() => set({ accent_color: c })}
                className={`h-9 w-9 rounded-full border-2 transition ${draft.accent_color === c ? 'border-white scale-110' : 'border-white/30'}`}
                style={{ background: c }}
              />
            ))}
            <input type="color" value={draft.accent_color} onChange={(e) => set({ accent_color: e.target.value })} className="h-9 w-12 cursor-pointer rounded-lg bg-transparent" />
          </div>
        </div>

        <div>
          <label className="label">شكل الأزرار</label>
          <div className="grid grid-cols-3 gap-2">
            {(['rounded', 'pill', 'flat'] as const).map((s) => (
              <button
                key={s}
                onClick={() => set({ button_style: s })}
                className={`py-2 text-xs font-bold transition ${draft.button_style === s ? 'bg-fuchsia-600 text-white' : 'border border-white/15 text-violet-300'}`}
              >
                {s === 'rounded' ? 'دائرية الزوايا' : s === 'pill' ? 'حبّة دواء' : 'مستقيمة'}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="label">الخط</label>
          <select className="input" value={draft.font_family} onChange={(e) => set({ font_family: e.target.value })}>
            {FONT_OPTIONS.map((f) => (
              <option key={f} value={f}>{f === 'Cairo' ? 'القاهرة (Cairo)' : 'تجوال (Tajawal)'}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="label">رابط صورة الغلاف الرئيسية</label>
          <input dir="ltr" className="input" value={draft.hero_image ?? ''} onChange={(e) => set({ hero_image: e.target.value })} placeholder="https://..." />
        </div>

        <div>
          <label className="label">رابط الشعار</label>
          <input dir="ltr" className="input" value={draft.logo_url ?? ''} onChange={(e) => set({ logo_url: e.target.value })} placeholder="https://..." />
        </div>

        {msg && <p className="text-center text-sm font-bold text-emerald-400">{msg}</p>}

        <button onClick={save} disabled={saving} className="btn-primary flex w-full items-center justify-center gap-2">
          <Save size={16} />
          {saving ? 'جارٍ الحفظ...' : 'حفظ وتطبيق على واجهة العملاء'}
        </button>
        <p className="flex items-center justify-center gap-1 text-center text-[11px] text-violet-300">
          <Eye size={12} />
          التغييرات تظهر فورًا في المعاينة أعلاه قبل الحفظ
        </p>
      </div>
    </div>
  );
}
