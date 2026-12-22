import { useMemo, useState } from 'react';
import { CalendarDays, Clock, Users, PartyPopper, MapPin, Wallet, CheckCircle2 } from 'lucide-react';
import { LocationItem, PageLoader, useSimpleData } from '@/components/shared';
import { supabase, PAYMENT_METHODS, type Occasion } from '@/lib/supabase';

export default function BookingPage() {
  const { data: locations } = useSimpleData<LocationItem>(async () => {
    const { data, error } = await supabase.from('locations').select('*').eq('is_active', true).order('sort_order');
    if (error) throw error;
    return data ?? [];
  });

  const { data: occasions } = useSimpleData<Occasion>(async () => {
    const { data, error } = await supabase.from('occasions').select('*').eq('is_active', true).order('sort_order');
    if (error) throw error;
    return data ?? [];
  });

  const [form, setForm] = useState({
    name: '',
    phone: '',
    locationType: 'studio' as 'studio' | 'outdoor',
    locationId: '',
    date: '',
    time: '',
    persons: '1',
    occasion: 'زواج',
    address: '',
    notes: '',
    deposit: '',
    paymentMethod: 'cash',
  });
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const selectedLocation = useMemo(
    () => locations.find((l) => l.id === form.locationId),
    [locations, form.locationId]
  );
  const price = selectedLocation?.price ?? 0;

  const filteredLocations = locations.filter(
    (l) => (form.locationType === 'studio') === l.is_indoor
  );

  const submit = async () => {
    setFormError(null);
    if (!form.name.trim() || !form.phone.trim() || !form.date || !form.time) {
      setFormError('يرجى إكمال الاسم ورقم الهاتف والتاريخ والوقت');
      return;
    }
    setSubmitting(true);
    try {
      const phone = form.phone.trim();
      // سجّل العميل إن لم يكن موجودًا (لنظام المكافآت)
      const { data: existing } = await supabase
        .from('customers')
        .select('id')
        .eq('phone', phone)
        .maybeSingle();
      if (!existing) {
        await supabase.from('customers').insert({ name: form.name.trim(), phone });
      }

      const { data: booking, error } = await supabase
        .from('bookings')
        .insert({
          customer_name: form.name.trim(),
          customer_phone: phone,
          location_id: form.locationId || null,
          location_type: form.locationType,
          booking_date: form.date,
          booking_time: form.time,
          persons_count: parseInt(form.persons, 10) || 1,
          occasion: form.occasion,
          address: form.locationType === 'outdoor' ? form.address : null,
          price,
          deposit_paid: parseFloat(form.deposit) || 0,
          amount_paid: parseFloat(form.deposit) || 0,
          payment_method: form.paymentMethod,
          notes: form.notes.trim() || null,
          status: 'pending',
        })
        .select('id')
        .single();
      if (error) throw error;

      if (parseFloat(form.deposit) > 0) {
        await supabase.from('payments').insert({
          booking_id: booking.id,
          amount: parseFloat(form.deposit),
          method: form.paymentMethod,
          note: 'مقدم حجز',
        });
      }

      setDone(booking.id);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'تعذر إرسال الحجز، حاول مجددًا');
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="flex flex-col items-center px-4 pt-16 text-center">
        <CheckCircle2 size={64} className="text-emerald-400" />
        <h2 className="mt-4 text-xl font-black text-white">تم استلام حجزك!</h2>
        <p className="mt-2 max-w-xs text-sm text-violet-200">
          سيراجع صاحب الاستيديو حجزك ويؤكده قريبًا. يمكنك متابعة حالة الحجز من خلال صاحب الاستيديو.
        </p>
        <button onClick={() => setDone(null)} className="btn-ghost mt-6 text-sm">
          حجز آخر
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4 px-4 pt-4">
      <div>
        <h2 className="text-xl font-black text-white">حجز جلسة تصوير</h2>
        <p className="text-xs text-violet-300">حدّد الموعد والمكان وتفاصيل الجلسة</p>
      </div>

      <div className="card space-y-4 p-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">الاسم</label>
            <input className="input" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="اسمك الكامل" />
          </div>
          <div>
            <label className="label">رقم الهاتف</label>
            <input className="input" dir="ltr" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="05xxxxxxxx" inputMode="tel" />
          </div>
        </div>

        <div>
          <label className="label flex items-center gap-1">
            <MapPin size={13} /> مكان الجلسة
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(['studio', 'outdoor'] as const).map((t) => (
              <button
                key={t}
                onClick={() => {
                  set('locationType', t);
                  set('locationId', '');
                }}
                className={`rounded-xl border px-3 py-2 text-sm font-bold transition ${
                  form.locationType === t
                    ? 'border-fuchsia-500 bg-fuchsia-500/20 text-white'
                    : 'border-white/15 text-violet-300'
                }`}
              >
                {t === 'studio' ? 'داخل الاستيديو' : 'خارج الاستيديو'}
              </button>
            ))}
          </div>
        </div>

        {filteredLocations.length > 0 && (
          <div>
            <label className="label">اختر اللوكيشن (اختياري)</label>
            <select className="input" value={form.locationId} onChange={(e) => set('locationId', e.target.value)}>
              <option value="">بدون لوكيشن محدد</option>
              {filteredLocations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title} {l.price != null ? `- ${l.price} د.ل` : ''}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label flex items-center gap-1">
              <CalendarDays size={13} /> التاريخ
            </label>
            <input type="date" className="input" value={form.date} onChange={(e) => set('date', e.target.value)} />
          </div>
          <div>
            <label className="label flex items-center gap-1">
              <Clock size={13} /> الوقت
            </label>
            <input type="time" className="input" value={form.time} onChange={(e) => set('time', e.target.value)} />
          </div>
        </div>

        {form.locationType === 'outdoor' && (
          <div>
            <label className="label flex items-center gap-1">
              <MapPin size={13} /> عنوان مكان التصوير
            </label>
            <input
              className="input"
              value={form.address}
              onChange={(e) => set('address', e.target.value)}
              placeholder="المدينة، الحي، الشارع..."
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label flex items-center gap-1">
              <Users size={13} /> عدد الأشخاص
            </label>
            <input
              type="number"
              min="1"
              className="input"
              value={form.persons}
              onChange={(e) => set('persons', e.target.value)}
            />
          </div>
          <div>
            <label className="label flex items-center gap-1">
              <PartyPopper size={13} /> نوع المناسبة
            </label>
            <select className="input" value={form.occasion} onChange={(e) => set('occasion', e.target.value)}>
              {occasions.map((o) => (
                <option key={o.id} value={o.title}>
                  {o.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label flex items-center gap-1">
              <Wallet size={13} /> المقدم (د.ل)
            </label>
            <input
              type="number"
              min="0"
              className="input"
              value={form.deposit}
              onChange={(e) => set('deposit', e.target.value)}
              placeholder="0"
            />
          </div>
          <div>
            <label className="label">طريقة الدفع</label>
            <select className="input" value={form.paymentMethod} onChange={(e) => set('paymentMethod', e.target.value)}>
              {Object.entries(PAYMENT_METHODS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="label">ملاحظات إضافية</label>
          <textarea
            className="input min-h-20"
            value={form.notes}
            onChange={(e) => set('notes', e.target.value)}
            placeholder="أفكار أو طلبات خاصة للجلسة..."
          />
        </div>

        {price > 0 && (
          <p className="rounded-xl bg-violet-500/10 p-3 text-center text-sm font-bold text-violet-200">
            سعر جلسة اللوكيشن المختار: {price} د.ل
          </p>
        )}

        {formError && <p className="text-center text-sm font-bold text-rose-400">{formError}</p>}

        <button onClick={submit} disabled={submitting} className="btn-primary w-full">
          {submitting ? 'جارٍ الإرسال...' : 'تأكيد الحجز'}
        </button>
      </div>
    </div>
  );
}
