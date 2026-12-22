import { useState } from 'react';
import { Plus, Pencil, Trash2, Save, X, MapPin, Images, PartyPopper, Tag, ImageIcon } from 'lucide-react';
import { supabase, type LocationItem, type Occasion, type Offer, type GalleryItem, GALLERY_CATEGORIES } from '@/lib/supabase';
import { PageLoader, useSimpleData } from '@/components/shared';

type Section = 'locations' | 'occasions' | 'offers' | 'gallery';

const emptyLocation = {
  title: '', description: '', price: '', capacity: '',
  image_url: '', gallery: '', is_indoor: 'true', is_active: true,
};

export default function ContentManager({ password }: { password: string }) {
  const [section, setSection] = useState<Section>('locations');

  const tabs: { key: Section; label: string; icon: typeof MapPin }[] = [
    { key: 'locations', label: 'اللوكيشنات', icon: MapPin },
    { key: 'gallery', label: 'المعرض', icon: Images },
    { key: 'occasions', label: 'المناسبات', icon: PartyPopper },
    { key: 'offers', label: 'العروض', icon: Tag },
  ];

  return (
    <div className="space-y-4">
      <div className="flex gap-1.5 overflow-x-auto">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              onClick={() => setSection(t.key)}
              className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                section === t.key ? 'bg-fuchsia-600 text-white' : 'border border-white/15 text-violet-300'
              }`}
            >
              <Icon size={14} />
              {t.label}
            </button>
          );
        })}
      </div>

      {section === 'locations' && <LocationsAdmin />}
      {section === 'occasions' && <OccasionsAdmin />}
      {section === 'offers' && <OffersAdmin />}
      {section === 'gallery' && <GalleryAdmin />}
    </div>
  );
}

/* ============ اللوكيشنات ============ */
function LocationsAdmin() {
  const { data: locations, loading, refetch } = useSimpleData<LocationItem>(async () => {
    const { data, error } = await supabase.from('locations').select('*').order('sort_order');
    if (error) throw error;
    return data ?? [];
  });

  const [editing, setEditing] = useState<Partial<typeof emptyLocation> & { id?: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    if (!editing) return;
    setError(null);
    if (!editing.title?.trim()) {
      setError('أدخل اسم اللوكيشن');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: editing.title,
        description: editing.description || null,
        price: editing.price ? parseFloat(editing.price) : null,
        capacity: editing.capacity ? parseInt(editing.capacity, 10) : null,
        image_url: editing.image_url || null,
        gallery: editing.gallery
          ? (editing.gallery as string).split('\n').map((s) => s.trim()).filter(Boolean)
          : [],
        is_indoor: editing.is_indoor === 'true',
        is_active: editing.is_active !== false,
      };
      if (editing.id) {
        await supabase.from('locations').update(payload).eq('id', editing.id);
      } else {
        await supabase.from('locations').insert(payload);
      }
      setEditing(null);
      refetch();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذر الحفظ');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!confirm('حذف هذا اللوكيشن نهائيًا؟')) return;
    await supabase.from('locations').delete().eq('id', id);
    refetch();
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-3">
      <button onClick={() => setEditing({ ...emptyLocation })} className="btn-primary flex w-full items-center justify-center gap-2 text-sm">
        <Plus size={16} />
        إضافة لوكيشن جديد
      </button>

      {locations.map((loc) => (
        <div key={loc.id} className="card p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {loc.image_url && <img src={loc.image_url} alt="" className="h-12 w-12 rounded-lg object-cover" />}
              <div>
                <p className="font-bold text-white">{loc.title}</p>
                <p className="text-[11px] text-violet-300">
                  {loc.is_indoor ? 'داخلي' : 'خارجي'} · {loc.price ?? 'بدون سعر'} د.ل
                  {!loc.is_active && ' · غير مفعّل'}
                </p>
              </div>
            </div>
            <div className="flex gap-1">
              <button
                onClick={() => setEditing({
                  id: loc.id, title: loc.title, description: loc.description ?? '',
                  price: loc.price?.toString() ?? '', capacity: loc.capacity?.toString() ?? '',
                  image_url: loc.image_url ?? '', gallery: (loc.gallery ?? []).join('\n'),
                  is_indoor: String(loc.is_indoor), is_active: loc.is_active,
                })}
                className="rounded-lg p-2 text-violet-300 hover:bg-white/10"
              >
                <Pencil size={15} />
              </button>
              <button onClick={() => remove(loc.id)} className="rounded-lg p-2 text-rose-400 hover:bg-rose-500/10">
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        </div>
      ))}

      {editing && (
        <EditModal title={editing.id ? 'تعديل اللوكيشن' : 'لوكيشن جديد'} onClose={() => setEditing(null)} onSave={save} saving={saving} error={error}>
          <div className="grid grid-cols-2 gap-2">
            <div className="col-span-2">
              <label className="label">اسم اللوكيشن</label>
              <input className="input" value={editing.title ?? ''} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
            </div>
            <div className="col-span-2">
              <label className="label">الوصف</label>
              <textarea className="input min-h-16" value={editing.description ?? ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} />
            </div>
            <div>
              <label className="label">السعر (د.ل)</label>
              <input type="number" className="input" value={editing.price ?? ''} onChange={(e) => setEditing({ ...editing, price: e.target.value })} />
            </div>
            <div>
              <label className="label">عدد الأشخاص</label>
              <input type="number" className="input" value={editing.capacity ?? ''} onChange={(e) => setEditing({ ...editing, capacity: e.target.value })} />
            </div>
            <div className="col-span-2">
              <label className="label flex items-center gap-1"><ImageIcon size={12} /> رابط الصورة الرئيسية</label>
              <input dir="ltr" className="input" value={editing.image_url ?? ''} onChange={(e) => setEditing({ ...editing, image_url: e.target.value })} placeholder="https://..." />
            </div>
            <div className="col-span-2">
              <label className="label">روابط صور المعرض (رابط في كل سطر)</label>
              <textarea dir="ltr" className="input min-h-20" value={editing.gallery ?? ''} onChange={(e) => setEditing({ ...editing, gallery: e.target.value })} />
            </div>
            <div>
              <label className="label">النوع</label>
              <select className="input" value={String(editing.is_indoor)} onChange={(e) => setEditing({ ...editing, is_indoor: e.target.value })}>
                <option value="true">داخلي</option>
                <option value="false">خارجي</option>
              </select>
            </div>
            <div>
              <label className="label">الحالة</label>
              <select
                className="input"
                value={String(editing.is_active !== false)}
                onChange={(e) => setEditing({ ...editing, is_active: e.target.value === 'true' })}
              >
                <option value="true">مفعّل</option>
                <option value="false">مخفي</option>
              </select>
            </div>
          </div>
        </EditModal>
      )}
    </div>
  );
}

/* ============ المناسبات ============ */
function OccasionsAdmin() {
  const { data: occasions, loading, refetch } = useSimpleData<Occasion>(async () => {
    const { data, error } = await supabase.from('occasions').select('*').order('sort_order');
    if (error) throw error;
    return data ?? [];
  });

  const [newTitle, setNewTitle] = useState('');
  const [error, setError] = useState<string | null>(null);

  const add = async () => {
    if (!newTitle.trim()) return;
    const { error } = await supabase.from('occasions').insert({ title: newTitle.trim() });
    if (error) setError('هذه المناسبة موجودة مسبقًا');
    else {
      setNewTitle('');
      setError(null);
      refetch();
    }
  };

  const toggle = async (o: Occasion) => {
    await supabase.from('occasions').update({ is_active: !o.is_active }).eq('id', o.id);
    refetch();
  };

  const remove = async (id: string) => {
    if (!confirm('حذف هذه المناسبة؟')) return;
    await supabase.from('occasions').delete().eq('id', id);
    refetch();
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-3">
      <div className="card flex gap-2 p-3">
        <input className="input" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="اسم مناسبة جديدة" />
        <button onClick={add} className="btn-primary shrink-0 px-4"><Plus size={16} /></button>
      </div>
      {error && <p className="text-center text-xs font-bold text-rose-400">{error}</p>}
      {occasions.map((o) => (
        <div key={o.id} className="card flex items-center justify-between p-3">
          <p className={`font-bold ${o.is_active ? 'text-white' : 'text-violet-400/50'}`}>{o.title}</p>
          <div className="flex gap-1">
            <button
              onClick={() => toggle(o)}
              className={`rounded-lg px-3 py-1.5 text-[11px] font-bold ${o.is_active ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-violet-300'}`}
            >
              {o.is_active ? 'مفعّلة' : 'معطّلة'}
            </button>
            <button onClick={() => remove(o.id)} className="rounded-lg p-2 text-rose-400 hover:bg-rose-500/10">
              <Trash2 size={15} />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ============ العروض ============ */
function OffersAdmin() {
  const { data: offers, loading, refetch } = useSimpleData<Offer>(async () => {
    const { data, error } = await supabase.from('offers').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return data ?? [];
  });

  const [editing, setEditing] = useState<{ id?: string; title: string; description: string; price: string; image_url: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!editing?.title.trim()) return;
    setSaving(true);
    try {
      const payload = {
        title: editing.title.trim(),
        description: editing.description || null,
        price: editing.price ? parseFloat(editing.price) : null,
        image_url: editing.image_url || null,
      };
      if (editing.id) await supabase.from('offers').update(payload).eq('id', editing.id);
      else await supabase.from('offers').insert(payload);
      setEditing(null);
      refetch();
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!confirm('حذف هذا العرض؟')) return;
    await supabase.from('offers').delete().eq('id', id);
    refetch();
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-3">
      <button onClick={() => setEditing({ title: '', description: '', price: '', image_url: '' })} className="btn-primary flex w-full items-center justify-center gap-2 text-sm">
        <Plus size={16} />
        إضافة عرض جديد
      </button>

      {offers.map((o) => (
        <div key={o.id} className="card flex items-center justify-between p-3">
          <div>
            <p className="font-bold text-white">{o.title}</p>
            <p className="text-[11px] text-violet-300">{o.price ? `${o.price} د.ل` : o.description?.slice(0, 40)}</p>
          </div>
          <div className="flex gap-1">
            <button
              onClick={() => setEditing({ id: o.id, title: o.title, description: o.description ?? '', price: o.price?.toString() ?? '', image_url: o.image_url ?? '' })}
              className="rounded-lg p-2 text-violet-300 hover:bg-white/10"
            >
              <Pencil size={15} />
            </button>
            <button onClick={() => remove(o.id)} className="rounded-lg p-2 text-rose-400 hover:bg-rose-500/10">
              <Trash2 size={15} />
            </button>
          </div>
        </div>
      ))}

      {editing && (
        <EditModal title={editing.id ? 'تعديل العرض' : 'عرض جديد'} onClose={() => setEditing(null)} onSave={save} saving={saving} error={null}>
          <div className="space-y-2">
            <div>
              <label className="label">عنوان العرض</label>
              <input className="input" value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
            </div>
            <div>
              <label className="label">الوصف</label>
              <textarea className="input min-h-16" value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="label">السعر (د.ل)</label>
                <input type="number" className="input" value={editing.price} onChange={(e) => setEditing({ ...editing, price: e.target.value })} />
              </div>
              <div>
                <label className="label">رابط الصورة</label>
                <input dir="ltr" className="input" value={editing.image_url} onChange={(e) => setEditing({ ...editing, image_url: e.target.value })} placeholder="https://..." />
              </div>
            </div>
          </div>
        </EditModal>
      )}
    </div>
  );
}

/* ============ المعرض ============ */
function GalleryAdmin() {
  const { data: items, loading, refetch } = useSimpleData<GalleryItem>(async () => {
    const { data, error } = await supabase.from('gallery_items').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return data ?? [];
  });

  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ title: '', category: 'poses', image_url: '' });
  const [saving, setSaving] = useState(false);

  const add = async () => {
    if (!form.image_url.trim()) return;
    setSaving(true);
    try {
      await supabase.from('gallery_items').insert({
        title: form.title.trim() || null,
        category: form.category,
        image_url: form.image_url.trim(),
      });
      setForm({ title: '', category: 'poses', image_url: '' });
      setShowAdd(false);
      refetch();
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!confirm('حذف هذه الصورة؟')) return;
    await supabase.from('gallery_items').delete().eq('id', id);
    refetch();
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-3">
      <button onClick={() => setShowAdd(!showAdd)} className="btn-primary flex w-full items-center justify-center gap-2 text-sm">
        <Plus size={16} />
        إضافة صورة للمعرض
      </button>

      {showAdd && (
        <div className="card space-y-2 p-4">
          <div>
            <label className="label">العنوان</label>
            <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="اسم الفكرة أو الوضعية" />
          </div>
          <div>
            <label className="label">التصنيف</label>
            <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {Object.entries(GALLERY_CATEGORIES).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">رابط الصورة</label>
            <input dir="ltr" className="input" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} placeholder="https://..." />
          </div>
          <button onClick={add} disabled={saving} className="btn-primary w-full text-sm">
            <Save size={15} className="ml-1 inline" />
            {saving ? 'جارٍ الحفظ...' : 'حفظ'}
          </button>
        </div>
      )}

      <div className="grid grid-cols-3 gap-2">
        {items.map((g) => (
          <div key={g.id} className="relative overflow-hidden rounded-xl border border-white/10">
            <img src={g.image_url} alt={g.title ?? ''} className="h-24 w-full object-cover" />
            <button
              onClick={() => remove(g.id)}
              className="absolute left-1 top-1 rounded-lg bg-black/60 p-1.5 text-rose-300"
            >
              <Trash2 size={13} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============ مودال التحرير المشترك ============ */
function EditModal({
  title, children, onClose, onSave, saving, error,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  onSave: () => void;
  saving: boolean;
  error: string | null;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4">
      <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-white/10 bg-[#1c0b2e] p-5 sm:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-black text-white">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-2 text-violet-300 hover:bg-white/10">
            <X size={18} />
          </button>
        </div>
        <div className="space-y-3">
          {children}
          {error && <p className="text-center text-sm font-bold text-rose-400">{error}</p>}
          <button onClick={onSave} disabled={saving} className="btn-primary flex w-full items-center justify-center gap-2">
            <Save size={16} />
            {saving ? 'جارٍ الحفظ...' : 'حفظ'}
          </button>
        </div>
      </div>
    </div>
  );
}
