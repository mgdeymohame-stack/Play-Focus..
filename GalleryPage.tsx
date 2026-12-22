import { useState } from 'react';
import { Images } from 'lucide-react';
import { GalleryItem, PageLoader, useSimpleData } from '@/components/shared';
import { supabase } from '@/lib/supabase';

const CATEGORIES: Record<string, string> = {
  all: 'الكل',
  locations: 'لوكيشنات',
  poses: 'وضعيات',
  ideas: 'أفكار',
};

export default function GalleryPage() {
  const { data: items, loading, error } = useSimpleData<GalleryItem>(async () => {
    const { data, error } = await supabase
      .from('gallery_items')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data ?? [];
  });

  const [cat, setCat] = useState('all');
  const filtered = cat === 'all' ? items : items.filter((i) => i.category === cat);

  return (
    <div className="space-y-4 px-4 pt-4">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-black text-white">
          <Images size={20} className="text-fuchsia-400" />
          المعرض
        </h2>
        <p className="text-xs text-violet-300">لوكيشنات وأفكار ووضعيات تصوير</p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {Object.entries(CATEGORIES).map(([k, v]) => (
          <button
            key={k}
            onClick={() => setCat(k)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
              cat === k ? 'bg-fuchsia-600 text-white' : 'border border-white/15 text-violet-300'
            }`}
          >
            {v}
          </button>
        ))}
      </div>

      {loading ? (
        <PageLoader />
      ) : error ? (
        <p className="text-center text-sm text-rose-400">{error}</p>
      ) : filtered.length === 0 ? (
        <p className="card p-6 text-center text-sm text-violet-300">لا توجد صور في هذا القسم بعد</p>
      ) : (
        <div className="columns-2 gap-3">
          {filtered.map((item) => (
            <div key={item.id} className="mb-3 break-inside-avoid overflow-hidden rounded-2xl border border-white/10">
              <img src={item.image_url} alt={item.title ?? 'صورة'} className="w-full object-cover" loading="lazy" />
              {item.title && (
                <p className="bg-white/5 p-2 text-center text-[11px] font-bold text-violet-200">{item.title}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
