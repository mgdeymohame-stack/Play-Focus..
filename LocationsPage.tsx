import { useState } from 'react';
import { MapPin, Users, Wallet, Building2, TreePalm, ChevronDown } from 'lucide-react';
import { LocationItem, PageLoader, useSimpleData } from '@/components/shared';
import { supabase } from '@/lib/supabase';

export default function LocationsPage({ onBook }: { onBook: () => void }) {
  const { data: locations, loading, error } = useSimpleData<LocationItem>(async () => {
    const { data, error } = await supabase
      .from('locations')
      .select('*')
      .eq('is_active', true)
      .order('sort_order');
    if (error) throw error;
    return data ?? [];
  });

  const [expanded, setExpanded] = useState<string | null>(null);


  return (
    <div className="space-y-4 px-4 pt-4">
      <div>
        <h2 className="text-xl font-black text-white">اللوكيشنات</h2>
        <p className="text-xs text-violet-300">أماكن تصوير مميزة داخل الاستيديو وخارجه</p>
      </div>

      {loading ? (
        <PageLoader />
      ) : error ? (
        <p className="text-center text-sm text-rose-400">{error}</p>
      ) : locations.length === 0 ? (
        <p className="card p-6 text-center text-sm text-violet-300">لا توجد لوكيشنات متاحة حاليًا</p>
      ) : (
        <div className="space-y-4">
          {locations.map((loc) => (
            <div key={loc.id} className="card overflow-hidden">
              {loc.image_url ? (
                <img src={loc.image_url} alt={loc.title} className="h-44 w-full object-cover" />
              ) : (
                <div className="flex h-44 items-center justify-center bg-violet-900/40">
                  <MapPin className="text-violet-400" size={32} />
                </div>
              )}
              <div className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-black text-white">{loc.title}</h3>
                    <span
                      className={`badge mt-1 inline-flex items-center gap-1 ${
                        loc.is_indoor ? 'bg-violet-500/20 text-violet-300' : 'bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      {loc.is_indoor ? <Building2 size={10} /> : <TreePalm size={10} />}
                      {loc.is_indoor ? 'داخلي' : 'خارجي'}
                    </span>
                  </div>
                  {loc.price != null && (
                    <span className="badge flex items-center gap-1 bg-fuchsia-500/20 text-fuchsia-300">
                      <Wallet size={10} />
                      {loc.price} د.ل
                    </span>
                  )}
                </div>

                {loc.description && <p className="mt-2 text-xs leading-relaxed text-violet-200">{loc.description}</p>}

                <div className="mt-2 flex items-center gap-1 text-xs text-violet-300">
                  <Users size={12} />
                  حتى {loc.capacity ?? '-'} أشخاص
                </div>

                <div className="mt-3 flex gap-2">
                  <button onClick={onBook} className="btn-primary flex-1 text-sm">
                    احجز هذا اللوكيشن
                  </button>
                  {loc.gallery?.length > 0 && (
                    <button
                      onClick={() => setExpanded(expanded === loc.id ? null : loc.id)}
                      className="btn-ghost flex items-center gap-1 text-sm"
                    >
                      الصور
                      <ChevronDown size={14} className={expanded === loc.id ? 'rotate-180 transition' : 'transition'} />
                    </button>
                  )}
                </div>

                {expanded === loc.id && loc.gallery?.length > 0 && (
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {loc.gallery.map((img: string, i: number) => (
                      <img key={i} src={img} alt={`${loc.title} ${i + 1}`} className="h-20 w-full rounded-lg object-cover" />
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
