import { useState } from 'react';
import { Pencil, Save, Wallet2, Trash2, Plus } from 'lucide-react';
import { supabase, type AppNotification, type Booking, type Payment, STATUS_LABELS, PAYMENT_STATUS_LABELS, PAYMENT_METHODS } from '@/lib/supabase';
import { PageLoader, useSimpleData } from '@/components/shared';

/* تعديل حجز كامل + تسجيل دفعة */
export function EditBookingModal({ booking, onClose, onSaved }: { booking: Booking; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    customer_name: booking.customer_name,
    customer_phone: booking.customer_phone,
    booking_date: booking.booking_date,
    booking_time: booking.booking_time,
    persons_count: String(booking.persons_count),
    occasion: booking.occasion,
    address: booking.address ?? '',
    status: booking.status,
    price: String(booking.price),
    deposit_paid: String(booking.deposit_paid),
    amount_paid: String(booking.amount_paid),
    payment_status: booking.payment_status,
    payment_method: booking.payment_method ?? 'cash',
    notes: booking.notes ?? '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const save = async () => {
    setError(null);
    setSaving(true);
    try {
      const payload = {
        customer_name: form.customer_name.trim(),
        customer_phone: form.customer_phone.trim(),
        booking_date: form.booking_date,
        booking_time: form.booking_time,
        persons_count: parseInt(form.persons_count, 10) || 1,
        occasion: form.occasion,
        address: form.address.trim() || null,
        status: form.status,
        price: parseFloat(form.price) || 0,
        deposit_paid: parseFloat(form.deposit_paid) || 0,
        amount_paid: parseFloat(form.amount_paid) || 0,
        payment_status: form.payment_status,
        payment_method: form.payment_method,
        notes: form.notes.trim() || null,
      };
      const { error } = await supabase.from('bookings').update(payload).eq('id', booking.id);
      if (error) throw error;

      // إذا زاد المدفوع عن السابق: سجّل فرقًا كدفعة
      const diff = (parseFloat(form.amount_paid) || 0) - Number(booking.amount_paid);
      if (diff > 0) {
        await supabase.from('payments').insert({
          booking_id: booking.id,
          amount: diff,
          method: form.payment_method,
          note: 'دفعة مسجلة من لوحة التحكم',
        });
      }
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذر الحفظ');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell title="تعديل الحجز" onClose={onClose}>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="label">الاسم</label>
          <input className="input" value={form.customer_name} onChange={(e) => set('customer_name', e.target.value)} />
        </div>
        <div>
          <label className="label">الهاتف</label>
          <input dir="ltr" className="input" value={form.customer_phone} onChange={(e) => set('customer_phone', e.target.value)} />
        </div>
        <div>
          <label className="label">التاريخ</label>
          <input type="date" className="input" value={form.booking_date} onChange={(e) => set('booking_date', e.target.value)} />
        </div>
        <div>
          <label className="label">الوقت</label>
          <input type="time" className="input" value={form.booking_time} onChange={(e) => set('booking_time', e.target.value)} />
        </div>
        <div>
          <label className="label">عدد الأشخاص</label>
          <input type="number" className="input" min="1" value={form.persons_count} onChange={(e) => set('persons_count', e.target.value)} />
        </div>
        <div>
          <label className="label">المناسبة</label>
          <input className="input" value={form.occasion} onChange={(e) => set('occasion', e.target.value)} />
        </div>
        <div className="col-span-2">
          <label className="label">العنوان (للخارجي)</label>
          <input className="input" value={form.address} onChange={(e) => set('address', e.target.value)} />
        </div>
        <div>
          <label className="label">الحالة</label>
          <select className="input" value={form.status} onChange={(e) => set('status', e.target.value)}>
            {Object.entries(STATUS_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">حالة الدفع</label>
          <select className="input" value={form.payment_status} onChange={(e) => set('payment_status', e.target.value)}>
            {Object.entries(PAYMENT_STATUS_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">السعر الكلي</label>
          <input type="number" className="input" value={form.price} onChange={(e) => set('price', e.target.value)} />
        </div>
        <div>
          <label className="label">المقدم</label>
          <input type="number" className="input" value={form.deposit_paid} onChange={(e) => set('deposit_paid', e.target.value)} />
        </div>
        <div>
          <label className="label">المدفوع الكلي</label>
          <input type="number" className="input" value={form.amount_paid} onChange={(e) => set('amount_paid', e.target.value)} />
        </div>
        <div>
          <label className="label">طريقة الدفع</label>
          <select className="input" value={form.payment_method} onChange={(e) => set('payment_method', e.target.value)}>
            {Object.entries(PAYMENT_METHODS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
        <div className="col-span-2">
          <label className="label">ملاحظات</label>
          <textarea className="input min-h-16" value={form.notes} onChange={(e) => set('notes', e.target.value)} />
        </div>
      </div>
      {error && <p className="text-center text-sm font-bold text-rose-400">{error}</p>}
      <button onClick={save} disabled={saving} className="btn-primary flex w-full items-center justify-center gap-2">
        <Save size={16} />
        {saving ? 'جارٍ الحفظ...' : 'حفظ التعديلات'}
      </button>
    </ModalShell>
  );
}

/* تسجيل دفعة جديدة لحجز */
export function AddPaymentModal({ booking, onClose, onSaved }: { booking: Booking; onClose: () => void; onSaved: () => void }) {
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('cash');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) {
      setError('أدخل مبلغًا صحيحًا');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await supabase.from('payments').insert({ booking_id: booking.id, amount: amt, method, note: note.trim() || 'دفعة' });
      const newPaid = Number(booking.amount_paid) + amt;
      const price = Number(booking.price);
      const paymentStatus = newPaid >= price && price > 0 ? 'paid' : newPaid > 0 ? 'deposit' : 'unpaid';
      await supabase.from('bookings').update({ amount_paid: newPaid, payment_status: paymentStatus }).eq('id', booking.id);
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذر الحفظ');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell title="تسجيل دفعة" onClose={onClose}>
      <p className="rounded-xl bg-white/5 p-3 text-center text-xs text-violet-200">
        المتبقي على العميل: {Math.max(Number(booking.price) - Number(booking.amount_paid), 0)} د.ل
      </p>
      <div>
        <label className="label">المبلغ (د.ل)</label>
        <input type="number" className="input" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </div>
      <div>
        <label className="label">طريقة الدفع</label>
        <select className="input" value={method} onChange={(e) => setMethod(e.target.value)}>
          {Object.entries(PAYMENT_METHODS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">ملاحظة</label>
        <input className="input" value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      {error && <p className="text-center text-sm font-bold text-rose-400">{error}</p>}
      <button onClick={save} disabled={saving} className="btn-primary flex w-full items-center justify-center gap-2">
        <Wallet2 size={16} />
        {saving ? 'جارٍ التسجيل...' : 'تسجيل الدفعة'}
      </button>
    </ModalShell>
  );
}

/* إدارة الإشعارات والعروض للعملاء */
export function NotificationsAdmin() {
  const { data: notifications, loading, refetch } = useSimpleData<AppNotification>(async () => {
    const { data, error } = await supabase.from('notifications').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return data ?? [];
  });

  const [form, setForm] = useState({ title: '', body: '' });
  const [saving, setSaving] = useState(false);

  const send = async () => {
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      await supabase.from('notifications').insert({ title: form.title.trim(), body: form.body.trim() || null });
      setForm({ title: '', body: '' });
      refetch();
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!confirm('حذف هذا الإشعار؟')) return;
    await supabase.from('notifications').delete().eq('id', id);
    refetch();
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-3">
      <div className="card space-y-2 p-4">
        <h3 className="flex items-center gap-2 font-black text-white">
          <Plus size={16} className="text-fuchsia-400" />
          إشعار جديد للعملاء
        </h3>
        <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="عنوان الإشعار" />
        <textarea className="input min-h-16" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder="نص الإشعار (عرض جديد، تنبيه، تذكير...)" />
        <button onClick={send} disabled={saving} className="btn-primary w-full text-sm">
          {saving ? 'جارٍ الإرسال...' : 'نشر الإشعار'}
        </button>
      </div>

      {notifications.map((n) => (
        <div key={n.id} className="card flex items-start justify-between p-3">
          <div>
            <p className="font-bold text-white">{n.title}</p>
            {n.body && <p className="text-xs text-violet-300">{n.body}</p>}
            <p className="text-[10px] text-violet-400">{new Date(n.created_at).toLocaleDateString('ar')}</p>
          </div>
          <button onClick={() => remove(n.id)} className="rounded-lg p-2 text-rose-400 hover:bg-rose-500/10">
            <Trash2 size={15} />
          </button>
        </div>
      ))}
    </div>
  );
}

function ModalShell({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center sm:p-4">
      <div className="max-h-[85vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-t-2xl border border-white/10 bg-[#1c0b2e] p-5 sm:rounded-2xl">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-black text-white">
            <Pencil size={16} className="text-fuchsia-400" />
            {title}
          </h3>
          <button onClick={onClose} className="rounded-lg p-2 text-violet-300 hover:bg-white/10">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}
