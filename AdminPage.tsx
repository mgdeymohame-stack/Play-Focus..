import { useState } from 'react';
import {
  CalendarCheck2, Users, Wallet2, LogOut, CheckCircle2, XCircle,
  ChevronDown, CalendarDays, Clock, Users2, PartyPopper, KeyRound,
  Pencil, MapPin, Megaphone, Palette,
} from 'lucide-react';
import { supabase, type Booking, type Customer, type Payment, type Occasion, STATUS_LABELS, PAYMENT_METHODS } from '@/lib/supabase';
import { PageLoader, useSimpleData } from '@/components/shared';
import ContentManager from '@/pages/admin/ContentManager';
import ThemeCustomizer from '@/pages/admin/ThemeCustomizer';
import { OwnerLogin } from '@/pages/admin/OwnerLogin';
import { EditBookingModal, AddPaymentModal, NotificationsAdmin } from '@/pages/admin/BookingOps';

const SESSION_KEY = 'playfocus_owner_session';

type Tab = 'bookings' | 'customers' | 'finance' | 'content' | 'theme' | 'notifications' | 'settings';

const statusStyle: Record<Booking['status'], string> = {
  pending: 'bg-amber-500/20 text-amber-300',
  confirmed: 'bg-emerald-500/20 text-emerald-300',
  completed: 'bg-violet-500/20 text-violet-300',
  cancelled: 'bg-rose-500/20 text-rose-300',
};

export default function AdminPage({ onExit }: { onExit: () => void }) {
  const [unlocked, setUnlocked] = useState(() => sessionStorage.getItem(SESSION_KEY) === '1');

  if (!unlocked) {
    return (
      <OwnerLogin
        onLogin={() => {
          sessionStorage.setItem(SESSION_KEY, '1');
          setUnlocked(true);
        }}
        onExit={onExit}
      />
    );
  }

  return (
    <AdminDashboard
      onExit={() => {
        sessionStorage.removeItem(SESSION_KEY);
        setUnlocked(false);
      }}
    />
  );
}

function AdminDashboard({ onExit }: { onExit: () => void }) {
  const [tab, setTab] = useState<Tab>('bookings');

  const bookings = useSimpleData<Booking>(async () => {
    const { data, error } = await supabase
      .from('bookings')
      .select('*')
      .order('booking_date', { ascending: false });
    if (error) throw error;
    return data ?? [];
  });

  const customers = useSimpleData<Customer>(async () => {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data ?? [];
  });

  const payments = useSimpleData<Payment>(async () => {
    const { data, error } = await supabase
      .from('payments')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data ?? [];
  });

  const refreshAll = () => {
    bookings.refetch();
    customers.refetch();
    payments.refetch();
  };

  const updateStatus = async (b: Booking, status: Booking['status']) => {
    await supabase.from('bookings').update({ status }).eq('id', b.id);
    if (status === 'completed') {
      // عند إتمام الجلسة: حدّث عداد المكافآت (كل 5 جلسات = جلسة مجانية بـ 5 صور)
      const { data: cust } = await supabase
        .from('customers')
        .select('*')
        .eq('phone', b.customer_phone)
        .maybeSingle();
      if (cust) {
        const sessions = cust.sessions_completed + 1;
        const freeExtra = Math.floor(sessions / 5) - Math.floor(cust.sessions_completed / 5);
        await supabase
          .from('customers')
          .update({
            sessions_completed: sessions,
            free_sessions_available: cust.free_sessions_available + freeExtra,
          })
          .eq('id', cust.id);
      }
    }
    refreshAll();
  };

  const tabs: { key: Tab; label: string; icon: typeof CalendarCheck2 }[] = [
    { key: 'bookings', label: 'الحجوزات', icon: CalendarCheck2 },
    { key: 'customers', label: 'العملاء', icon: Users },
    { key: 'finance', label: 'المالية', icon: Wallet2 },
    { key: 'content', label: 'المحتوى', icon: MapPin },
    { key: 'theme', label: 'التخصيص', icon: Palette },
    { key: 'notifications', label: 'الإشعارات', icon: Megaphone },
    { key: 'settings', label: 'الإعدادات', icon: KeyRound },
  ];

  return (
    <div className="min-h-screen pb-24">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#0a0118]/95 px-4 py-3 backdrop-blur">
        <h2 className="flex items-center gap-2 font-black text-white">
          <CalendarCheck2 size={18} className="text-fuchsia-400" />
          لوحة التحكم
        </h2>
        <button onClick={onExit} className="btn-ghost flex items-center gap-1 px-3 py-1.5 text-xs">
          <LogOut size={14} />
          خروج
        </button>
      </header>

      <div className="flex gap-1.5 overflow-x-auto border-b border-white/10 px-4 py-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex shrink-0 flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                tab === t.key ? 'bg-fuchsia-600 text-white' : 'text-violet-300 hover:bg-white/5'
              }`}
            >
              <Icon size={15} />
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="p-4">
        {tab === 'bookings' && <BookingsTab bookings={bookings} onUpdateStatus={updateStatus} onRefresh={refreshAll} />}
        {tab === 'customers' && <CustomersTab customers={customers} />}
        {tab === 'finance' && <FinanceTab bookings={bookings} payments={payments} />}
        {tab === 'content' && <ContentManager password="" />}
        {tab === 'theme' && <ThemeCustomizer />}
        {tab === 'notifications' && <NotificationsAdmin />}
        {tab === 'settings' && <SettingsTab onLogout={onExit} />}
      </div>
    </div>
  );
}

function BookingsTab({
  bookings,
  onUpdateStatus,
  onRefresh,
}: {
  bookings: ReturnType<typeof useSimpleData<Booking>>;
  onUpdateStatus: (b: Booking, s: Booking['status']) => void;
  onRefresh: () => void;
}) {
  const [filter, setFilter] = useState<'all' | Booking['status']>('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const [editBooking, setEditBooking] = useState<Booking | null>(null);
  const [addPayment, setAddPayment] = useState<Booking | null>(null);
  const { data: occasions } = useSimpleData<Occasion>(async () => {
    const { data, error } = await supabase.from('occasions').select('*').eq('is_active', true).order('sort_order');
    if (error) throw error;
    return data ?? [];
  });
  const occasionLabel = (key: string) => occasions.find((o) => o.title === key)?.title ?? key;

  if (bookings.loading) return <PageLoader />;
  if (bookings.error) return <p className="text-center text-sm text-rose-400">{bookings.error}</p>;

  const filtered = filter === 'all' ? bookings.data : bookings.data.filter((b) => b.status === filter);

  return (
    <div className="space-y-3">
      <div className="flex gap-2 overflow-x-auto pb-1">
        {([['all', 'الكل'], ...Object.entries(STATUS_LABELS)] as [string, string][]).map(([k, v]) => (
          <button
            key={k}
            onClick={() => setFilter(k as typeof filter)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
              filter === k ? 'bg-fuchsia-600 text-white' : 'border border-white/15 text-violet-300'
            }`}
          >
            {v}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="card p-6 text-center text-sm text-violet-300">لا توجد حجوزات</p>
      ) : (
        filtered.map((b) => (
          <div key={b.id} className="card overflow-hidden">
            <button
              onClick={() => setOpenId(openId === b.id ? null : b.id)}
              className="flex w-full items-center justify-between p-4"
            >
              <div className="text-right">
                <p className="font-bold text-white">{b.customer_name}</p>
                <p dir="ltr" className="text-xs text-violet-300">{b.customer_phone}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`badge ${statusStyle[b.status]}`}>{STATUS_LABELS[b.status]}</span>
                <ChevronDown size={16} className={`text-violet-300 transition ${openId === b.id ? 'rotate-180' : ''}`} />
              </div>
            </button>

            {openId === b.id && (
              <div className="space-y-3 border-t border-white/10 p-4">
                <div className="grid grid-cols-2 gap-2 text-sm text-violet-200">
                  <p className="flex items-center gap-1.5"><CalendarDays size={14} className="text-fuchsia-400" />{b.booking_date}</p>
                  <p className="flex items-center gap-1.5"><Clock size={14} className="text-fuchsia-400" />{b.booking_time}</p>
                  <p className="flex items-center gap-1.5"><Users2 size={14} className="text-fuchsia-400" />{b.persons_count} أشخاص</p>
                  <p className="flex items-center gap-1.5"><PartyPopper size={14} className="text-fuchsia-400" />{occasionLabel(b.occasion)}</p>
                  <p className="col-span-2 flex items-center gap-1.5">
                    {b.location_type === 'studio' ? 'داخل الاستيديو' : 'خارج الاستيديو'}
                  </p>
                </div>

                <div className="rounded-xl bg-white/5 p-3 text-sm">
                  <p className="flex justify-between text-violet-200"><span>السعر الكلي</span><span className="font-black text-white">{b.price} د.ل</span></p>
                  <p className="flex justify-between text-violet-200"><span>المقدم</span><span className="font-black text-emerald-300">{b.deposit_paid} د.ل</span></p>
                  <p className="flex justify-between text-violet-200"><span>المدفوع</span><span className="font-black text-white">{b.amount_paid} د.ل</span></p>
                  <p className="flex justify-between text-violet-200">
                    <span>المتبقي</span>
                    <span className="font-black text-amber-300">{Math.max(Number(b.price) - Number(b.amount_paid), 0)} د.ل</span>
                  </p>
                  {b.payment_method && <p className="mt-1 text-xs text-violet-300">طريقة الدفع: {PAYMENT_METHODS[b.payment_method] ?? b.payment_method}</p>}
                  {b.address && <p className="mt-1 text-xs text-violet-300">العنوان: {b.address}</p>}
                </div>

                {b.notes && <p className="rounded-xl bg-violet-500/10 p-3 text-xs text-violet-200">{b.notes}</p>}

                <div className="flex flex-wrap gap-2">
                  {b.status === 'pending' && (
                    <button onClick={() => onUpdateStatus(b, 'confirmed')} className="btn-primary flex items-center gap-1 text-xs">
                      <CheckCircle2 size={14} /> قبول
                    </button>
                  )}
                  {b.status === 'confirmed' && (
                    <button onClick={() => onUpdateStatus(b, 'completed')} className="btn-primary flex items-center gap-1 text-xs">
                      <CheckCircle2 size={14} /> إتمام الجلسة
                    </button>
                  )}
                  <button onClick={() => setAddPayment(b)} className="btn-ghost flex items-center gap-1 text-xs">
                    <Wallet2 size={14} /> دفعة
                  </button>
                  <button onClick={() => setEditBooking(b)} className="btn-ghost flex items-center gap-1 text-xs">
                    <Pencil size={14} /> تعديل
                  </button>
                  {(b.status === 'pending' || b.status === 'confirmed') && (
                    <button
                      onClick={() => onUpdateStatus(b, 'cancelled')}
                      className="rounded-xl border border-rose-500/40 px-4 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/10"
                    >
                      <XCircle size={14} className="ml-1 inline" /> رفض/إلغاء
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        ))
      )}

      {editBooking && (
        <EditBookingModal
          booking={editBooking}
          onClose={() => setEditBooking(null)}
          onSaved={() => { setEditBooking(null); onRefresh(); }}
        />
      )}
      {addPayment && (
        <AddPaymentModal
          booking={addPayment}
          onClose={() => setAddPayment(null)}
          onSaved={() => { setAddPayment(null); onRefresh(); }}
        />
      )}
    </div>
  );
}

function CustomersTab({ customers }: { customers: ReturnType<typeof useSimpleData<Customer>> }) {
  if (customers.loading) return <PageLoader />;
  if (customers.error) return <p className="text-center text-sm text-rose-400">{customers.error}</p>;

  return (
    <div className="space-y-3">
      <p className="text-xs text-violet-300">إجمالي العملاء: {customers.data.length}</p>
      {customers.data.map((c) => {
        const sessions = c.sessions_completed % 5;
        return (
          <div key={c.id} className="card p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-bold text-white">{c.name}</p>
                <p dir="ltr" className="flex items-center gap-1 text-xs text-violet-300">{c.phone}</p>
              </div>
              {c.free_sessions_available > 0 && (
                <span className="badge bg-emerald-500/20 text-emerald-300">له {c.free_sessions_available} جلسة مجانية</span>
              )}
            </div>
            <div className="mt-2 flex items-center gap-2">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-fuchsia-500 to-violet-500 transition-all"
                  style={{ width: `${(sessions / 5) * 100}%` }}
                />
              </div>
              <span className="text-[11px] font-bold text-fuchsia-300">{c.sessions_completed} جلسة</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function FinanceTab({
  bookings,
  payments,
}: {
  bookings: ReturnType<typeof useSimpleData<Booking>>;
  payments: ReturnType<typeof useSimpleData<Payment>>;
}) {
  if (bookings.loading || payments.loading) return <PageLoader />;

  const total = bookings.data.reduce((s, b) => s + Number(b.price), 0);
  const paid = bookings.data.reduce((s, b) => s + Number(b.amount_paid), 0);
  const remaining = total - paid;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: 'الإجمالي', value: total, color: 'text-white' },
          { label: 'المدفوع', value: paid, color: 'text-emerald-300' },
          { label: 'المتبقي', value: remaining, color: 'text-amber-300' },
        ].map((s) => (
          <div key={s.label} className="card p-3 text-center">
            <p className="text-[11px] text-violet-300">{s.label}</p>
            <p className={`font-black ${s.color}`}>{s.value} د.ل</p>
          </div>
        ))}
      </div>

      <div>
        <h3 className="mb-2 font-black text-white">سجل الدفعات</h3>
        {payments.data.length === 0 ? (
          <p className="card p-4 text-center text-sm text-violet-300">لا توجد دفعات مسجلة</p>
        ) : (
          <div className="space-y-2">
            {payments.data.map((p) => (
              <div key={p.id} className="card flex items-center justify-between p-3 text-sm">
                <div>
                  <p className="font-bold text-white">{p.amount} د.ل</p>
                  <p className="text-[11px] text-violet-300">
                    {PAYMENT_METHODS[p.method] ?? p.method} · {p.note ?? 'دفعة'}
                  </p>
                </div>
                <span className="text-[11px] text-violet-400">{new Date(p.created_at).toLocaleDateString('ar')}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function SettingsTab({ onLogout }: { onLogout: () => void }) {
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const changePassword = async () => {
    setMsg(null);
    if (!oldPass || !newPass) {
      setMsg({ ok: false, text: 'أدخل كلمة المرور القديمة والجديدة' });
      return;
    }
    if (newPass !== confirmPass) {
      setMsg({ ok: false, text: 'كلمة المرور الجديدة غير متطابقة' });
      return;
    }
    setSaving(true);
    try {
      const { data, error } = await supabase.rpc('set_owner_password', {
        p_old_password: oldPass,
        p_new_password: newPass,
      });
      if (error) throw error;
      if (data === true) {
        setMsg({ ok: true, text: 'تم تغيير كلمة المرور بنجاح' });
        setOldPass('');
        setNewPass('');
        setConfirmPass('');
      } else {
        setMsg({ ok: false, text: 'كلمة المرور القديمة غير صحيحة أو الجديدة قصيرة جدًا' });
      }
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : 'تعذر التغيير' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card space-y-3 p-4">
      <h3 className="flex items-center gap-2 font-black text-white">
        <KeyRound size={18} className="text-fuchsia-400" />
        تغيير كلمة مرور اللوحة
      </h3>
      <p className="text-[11px] text-violet-300">هاتف المالك المسجل لاستعادة كلمة المرور: 0500000000</p>
      <div>
        <label className="label">كلمة المرور القديمة</label>
        <input type="password" className="input" dir="ltr" value={oldPass} onChange={(e) => setOldPass(e.target.value)} />
      </div>
      <div>
        <label className="label">كلمة المرور الجديدة</label>
        <input type="password" className="input" dir="ltr" value={newPass} onChange={(e) => setNewPass(e.target.value)} />
      </div>
      <div>
        <label className="label">تأكيد كلمة المرور الجديدة</label>
        <input type="password" className="input" dir="ltr" value={confirmPass} onChange={(e) => setConfirmPass(e.target.value)} />
      </div>
      {msg && <p className={`text-center text-sm font-bold ${msg.ok ? 'text-emerald-400' : 'text-rose-400'}`}>{msg.text}</p>}
      <button onClick={changePassword} disabled={saving} className="btn-primary w-full">
        {saving ? 'جارٍ الحفظ...' : 'حفظ كلمة المرور الجديدة'}
      </button>
      <div className="border-t border-white/10 pt-3">
        <button onClick={onLogout} className="btn-ghost flex w-full items-center justify-center gap-2 text-sm text-rose-300">
          <LogOut size={15} />
          تسجيل خروج
        </button>
      </div>
    </div>
  );
}
