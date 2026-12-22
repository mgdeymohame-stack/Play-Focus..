import { useState } from 'react';
import { Star, MessageSquareHeart, Send } from 'lucide-react';
import { Review, PageLoader, useSimpleData } from '@/components/shared';
import { supabase } from '@/lib/supabase';

export default function ReviewsPage() {
  const { data, loading, error, refetch } = useSimpleData<Review>(async () => {
    const { data, error } = await supabase
      .from('reviews')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(30);
    if (error) throw error;
    return data ?? [];
  });

  const [name, setName] = useState('');
  const [rating, setRating] = useState(5);
  const [suggestion, setSuggestion] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const submit = async () => {
    setFormError(null);
    if (!name.trim()) {
      setFormError('أدخل اسمك');
      return;
    }
    setSubmitting(true);
    try {
      const { error } = await supabase.from('reviews').insert({
        customer_name: name.trim(),
        rating,
        suggestion: suggestion.trim() || null,
      });
      if (error) throw error;
      setDone(true);
      setName('');
      setRating(5);
      setSuggestion('');
      refetch();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'تعذر إرسال التقييم');
    } finally {
      setSubmitting(false);
    }
  };

  const avg = data.length ? (data.reduce((s, r) => s + r.rating, 0) / data.length).toFixed(1) : null;

  return (
    <div className="space-y-4 px-4 pt-4">
      <div className="text-center">
        <h2 className="flex items-center justify-center gap-2 text-xl font-black text-white">
          <Star size={20} className="text-amber-400" />
          قيّم خدمتنا
        </h2>
        {avg && (
          <p className="text-xs text-violet-300">
            متوسط التقييم: <span className="font-black text-amber-400">{avg}</span> من 5 ({data.length} تقييم)
          </p>
        )}
      </div>

      <div className="card space-y-3 p-4">
        <div>
          <label className="label">الاسم</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="اسمك" />
        </div>
        <div>
          <label className="label">تقييمك</label>
          <div className="flex justify-center gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} onClick={() => setRating(n)} className="transition active:scale-90">
                <Star
                  size={32}
                  className={n <= rating ? 'fill-amber-400 text-amber-400' : 'text-white/20'}
                />
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label flex items-center gap-1">
            <MessageSquareHeart size={13} />
            اقتراحك أو ملاحظتك
          </label>
          <textarea
            className="input min-h-20"
            value={suggestion}
            onChange={(e) => setSuggestion(e.target.value)}
            placeholder="شاركنا رأيك لتحسين خدماتنا..."
          />
        </div>
        {formError && <p className="text-center text-sm font-bold text-rose-400">{formError}</p>}
        {done && <p className="text-center text-sm font-bold text-emerald-400">شكرًا لك! تم إرسال تقييمك</p>}
        <button onClick={submit} disabled={submitting} className="btn-primary flex w-full items-center justify-center gap-2">
          <Send size={16} />
          {submitting ? 'جارٍ الإرسال...' : 'إرسال التقييم'}
        </button>
      </div>

      <div>
        <h3 className="mb-2 font-black text-white">آراء العملاء</h3>
        {loading ? (
          <PageLoader />
        ) : error ? (
          <p className="text-center text-sm text-rose-400">{error}</p>
        ) : data.length === 0 ? (
          <p className="card p-4 text-center text-sm text-violet-300">لا توجد تقييمات بعد — كن أول المقيّمين!</p>
        ) : (
          <div className="space-y-3">
            {data.map((r) => (
              <div key={r.id} className="card p-4">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-white">{r.customer_name}</p>
                  <div className="flex gap-0.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        size={13}
                        className={n <= r.rating ? 'fill-amber-400 text-amber-400' : 'text-white/20'}
                      />
                    ))}
                  </div>
                </div>
                {r.suggestion && <p className="mt-1.5 text-sm text-violet-200">{r.suggestion}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
