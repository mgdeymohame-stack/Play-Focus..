import { useState } from 'react';
import { Gift, QrCode, Award, RefreshCw } from 'lucide-react';
import { supabase, type Customer } from '@/lib/supabase';
import { PageLoader } from '@/components/shared';

const QR_API = (data: string) =>
  `https://api.qrserver.com/v1/create-qr-code/?size=220x220&bgcolor=12061F&color=F5F3FF&data=${encodeURIComponent(data)}`;

export default function LoyaltyPage() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lookup = async () => {
    setError(null);
    if (!name.trim() || !phone.trim()) {
      setError('أدخل اسمك ورقم هاتفك');
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .eq('phone', phone.trim())
        .maybeSingle();
      if (error) throw error;
      if (!data) {
        // سجّل عميل جديد بالاسم والهاتف
        const { data: created, error: insertError } = await supabase
          .from('customers')
          .insert({ name: name.trim(), phone: phone.trim() })
          .select()
          .single();
        if (insertError) throw insertError;
        setCustomer(created);
      } else {
        setCustomer(data);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذر تسجيل الدخول');
    } finally {
      setLoading(false);
    }
  };

  if (customer) {
    const sessions = customer.sessions_completed % 5;
    const progress = sessions / 5;
    const hasFree = customer.free_sessions_available > 0;
    return (
      <div className="space-y-4 px-4 pt-4">
        <div className="text-center">
          <h2 className="text-xl font-black text-white">أهلًا {customer.name}</h2>
          <p className="text-xs text-violet-300">برنامج مكافآت Play Focus</p>
        </div>

        {/* بطاقة QR للعميل */}
        <div className="card flex flex-col items-center gap-3 p-5">
          <p className="flex items-center gap-2 text-sm font-bold text-violet-200">
            <QrCode size={16} className="text-fuchsia-400" />
            بطاقتك — امسحها عند الاستيديو
          </p>
          <img
            src={QR_API(`playfocus-customer:${customer.phone}`)}
            alt="QR"
            className="h-52 w-52 rounded-2xl border-4 border-fuchsia-500/40"
          />
          <p dir="ltr" className="text-sm font-bold text-fuchsia-300">{customer.phone}</p>
        </div>

        {/* شريط التقدم */}
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-2 font-bold text-white">
              <Award size={18} className="text-amber-400" />
              جلساتك نحو الجائزة
            </p>
            <span className="badge bg-fuchsia-500/20 text-fuchsia-300">{sessions}/5</span>
          </div>
          <div className="mt-3 flex gap-1.5">
            {[0, 1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className={`h-3 flex-1 rounded-full transition-all duration-500 ${
                  i < sessions ? 'bg-gradient-to-l from-fuchsia-500 to-violet-500' : 'bg-white/10'
                }`}
              />
            ))}
          </div>
          <p className="mt-3 text-center text-xs text-violet-300">
            {hasFree
              ? 'لديك جلسة مجانية مستحقة! استخدمها في حجزك القادم'
              : `أكمل ${5 - sessions} جلسة أخرى لتحصل على جلسة مجانية بـ 5 صور`}
          </p>
          {hasFree && (
            <div className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-emerald-500/15 p-3">
              <Gift size={18} className="text-emerald-400" />
              <span className="text-sm font-black text-emerald-300">
                جائزتك: {customer.free_sessions_available} جلسة مجانية
              </span>
            </div>
          )}
        </div>

        <div className="card p-4 text-center text-sm">
          <p className="text-violet-200">
            إجمالي جلساتك المكتملة: <span className="font-black text-fuchsia-300">{customer.sessions_completed}</span>
          </p>
        </div>

        <button onClick={() => setCustomer(null)} className="btn-ghost mx-auto flex items-center gap-2 text-sm">
          <RefreshCw size={14} />
          تسجيل خروج
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4 px-4 pt-4">
      <div className="text-center pt-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-fuchsia-600 to-violet-600">
          <Gift size={30} className="text-white" />
        </div>
        <h2 className="mt-3 text-xl font-black text-white">برنامج المكافآت</h2>
        <p className="mx-auto mt-1 max-w-xs text-sm text-violet-200">
          سجّل باسمك ورقم هاتفك، وبعد كل 5 جلسات تحصل على جلسة مجانية بـ 5 صور مجانًا
        </p>
      </div>

      <div className="card space-y-3 p-4">
        <div>
          <label className="label">الاسم</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="اسمك الكامل" />
        </div>
        <div>
          <label className="label">رقم الهاتف</label>
          <input className="input" dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="05xxxxxxxx" inputMode="tel" />
        </div>
        {error && <p className="text-center text-sm font-bold text-rose-400">{error}</p>}
        <button onClick={lookup} disabled={loading} className="btn-primary w-full">
          {loading ? <PageLoader /> : 'دخول / تسجيل'}
        </button>
      </div>
    </div>
  );
}
