import { useState } from 'react';
import { Lock, Phone, KeyRound, ArrowRight, Send, ArrowLeft } from 'lucide-react';
import { supabase } from '@/lib/supabase';

type Screen = 'login' | 'forgot' | 'reset';

export function OwnerLogin({ onLogin, onExit }: { onLogin: () => void; onExit: () => void }) {
  const [screen, setScreen] = useState<Screen>('login');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // حالة الاستعادة
  const [resetCode, setResetCode] = useState('');
  const [newPass, setNewPass] = useState('');
  const [resetInfo, setResetInfo] = useState<string | null>(null);

  const login = async () => {
    setError(null);
    if (!phone.trim() || !password.trim()) {
      setError('أدخل رقم الهاتف وكلمة المرور');
      return;
    }
    setBusy(true);
    try {
      const { data, error } = await supabase.rpc('check_owner_login', {
        p_phone: phone.trim(),
        p_password: password,
      });
      if (error) throw error;
      if (data === true) onLogin();
      else setError('رقم الهاتف أو كلمة المرور غير صحيحة');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذر الدخول، حاول مجددًا');
    } finally {
      setBusy(false);
    }
  };

  const requestReset = async () => {
    setError(null);
    if (!phone.trim()) {
      setError('أدخل رقم الهاتف المسجل');
      return;
    }
    setBusy(true);
    try {
      const { data, error } = await supabase.rpc('request_owner_reset', { p_phone: phone.trim() });
      if (error) throw error;
      if (data === '') {
        setError('هذا الرقم غير مسجل كرقم المالك');
      } else {
        setResetInfo(String(data));
        setScreen('reset');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذر إرسال الرمز');
    } finally {
      setBusy(false);
    }
  };

  const doReset = async () => {
    setError(null);
    if (!resetCode.trim() || !newPass.trim()) {
      setError('أدخل رمز التحقق وكلمة المرور الجديدة');
      return;
    }
    setBusy(true);
    try {
      const { data, error } = await supabase.rpc('reset_owner_password', {
        p_phone: phone.trim(),
        p_code: resetCode.trim(),
        p_new_password: newPass,
      });
      if (error) throw error;
      if (data === true) {
        setScreen('login');
        setResetCode('');
        setNewPass('');
        setResetInfo(null);
        setError('تم تغيير كلمة المرور، سجّل دخولك الآن');
      } else {
        setError('الرمز غير صحيح أو كلمة المرور قصيرة جدًا');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذر التغيير');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4">
      <div className="card w-full max-w-xs space-y-3 p-6 text-center">
        <Lock className="mx-auto text-fuchsia-400" size={32} />
        <h2 className="font-black text-white">لوحة صاحب الاستيديو</h2>

        {screen === 'login' && (
          <>
            <input
              dir="ltr"
              className="input text-center"
              value={phone}
              onChange={(e) => { setPhone(e.target.value); setError(null); }}
              placeholder="رقم الهاتف"
              inputMode="tel"
            />
            <input
              type="password"
              className="input text-center"
              dir="ltr"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError(null); }}
              onKeyDown={(e) => e.key === 'Enter' && login()}
              placeholder="كلمة المرور"
            />
            <button onClick={login} disabled={busy} className="btn-primary w-full">
              {busy ? 'جارٍ التحقق...' : 'دخول'}
            </button>
            <button onClick={() => { setScreen('forgot'); setError(null); }} className="text-xs text-violet-300 underline">
              نسيت كلمة المرور؟
            </button>
          </>
        )}

        {screen === 'forgot' && (
          <>
            <p className="text-xs text-violet-200">
              سنولّد رمز تحقق من 6 أرقام ونعطيه لك هنا (خدمة الرسائل النصية غير مربوطة بعد — سيتم ربطها لاحقًا لإرسال الرمز تلقائيًا إلى هاتفك).
            </p>
            <input
              dir="ltr"
              className="input text-center"
              value={phone}
              onChange={(e) => { setPhone(e.target.value); setError(null); }}
              placeholder="رقم الهاتف المسجل"
              inputMode="tel"
            />
            <button onClick={requestReset} disabled={busy} className="btn-primary flex w-full items-center justify-center gap-1">
              <Send size={14} />
              {busy ? 'جارٍ الإرسال...' : 'إرسال رمز التحقق'}
            </button>
            <button onClick={() => { setScreen('login'); setError(null); }} className="btn-ghost flex w-full items-center justify-center gap-1 text-sm">
              <ArrowLeft size={14} />
              رجوع للدخول
            </button>
          </>
        )}

        {screen === 'reset' && (
          <>
            {resetInfo && (
              <p className="rounded-xl bg-amber-500/15 p-3 text-xs font-bold text-amber-300" dir="ltr">
                رمز التحقق: {resetInfo}
              </p>
            )}
            <input
              dir="ltr"
              className="input text-center"
              value={resetCode}
              onChange={(e) => { setResetCode(e.target.value); setError(null); }}
              placeholder="رمز التحقق"
              inputMode="numeric"
            />
            <input
              type="password"
              dir="ltr"
              className="input text-center"
              value={newPass}
              onChange={(e) => { setNewPass(e.target.value); setError(null); }}
              placeholder="كلمة المرور الجديدة"
            />
            <button onClick={doReset} disabled={busy} className="btn-primary w-full">
              {busy ? 'جارٍ التغيير...' : 'تعيين كلمة المرور الجديدة'}
            </button>
            <button onClick={() => { setScreen('login'); setError(null); }} className="btn-ghost flex w-full items-center justify-center gap-1 text-sm">
              <ArrowLeft size={14} />
              رجوع للدخول
            </button>
          </>
        )}

        {error && <p className="text-xs font-bold text-rose-400">{error}</p>}
        <button onClick={onExit} className="btn-ghost flex w-full items-center justify-center gap-1 text-sm">
          <ArrowRight size={14} />
          رجوع للتطبيق
        </button>
      </div>

      <p className="mt-4 flex items-center gap-1 text-[11px] text-violet-400">
        <Phone size={11} />
        الدخول محمي برقم الهاتف وكلمة المرور
      </p>
      <p className="mt-1 flex items-center gap-1 text-[11px] text-violet-400">
        <KeyRound size={11} />
        يمكنك تغيير كلمة المرور من تبويب الإعدادات بعد الدخول
      </p>
    </div>
  );
}
