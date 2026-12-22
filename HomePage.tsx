import { useState } from 'react';
import { Camera, MapPin, Sparkles, Gift, Images, Star, Phone, Clock, Users, Tag, Bell, X } from 'lucide-react';
import { Service, LocationItem, useSimpleData, PageLoader } from '@/components/shared';
import { supabase, type Offer, type AppNotification } from '@/lib/supabase';

export default function HomePage({ onNavigate }: { onNavigate: (k: string) => void }) {
  const services = useSimpleData<Service>(async () => {
    const { data, error } = await supabase
      .from('services')
      .select('*')
      .eq('is_active', true)
      .order('sort_order');
    if (error) throw error;
    return data ?? [];
  });

  const locations = useSimpleData<LocationItem>(async () => {
    const { data, error } = await supabase
      .from('locations')
      .select('*')
      .eq('is_active', true)
      .order('sort_order');
    if (error) throw error;
    return data ?? [];
  });

  const offers = useSimpleData<Offer>(async () => {
    const { data, error } = await supabase
      .from('offers')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data ?? [];
  });

  const notifications = useSimpleData<AppNotification>(async () => {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(1);
    if (error) throw error;
    return data ?? [];
  });

  const latestNotification = notifications.data[0];
  const dismissed = localStorage.getItem('playfocus_dismissed_notification');
  const showNotification = latestNotification && latestNotification.id !== dismissed;

  const quickActions = [
    { key: 'booking', label: 'احجز جلسة', icon: Camera, color: 'from-fuchsia-600 to-pink-600' },
    { key: 'locations', label: 'اللوكيشنات', icon: MapPin, color: 'from-violet-600 to-purple-700' },
    { key: 'loyalty', label: 'مكافآتي', icon: Gift, color: 'from-pink-600 to-rose-600' },
    { key: 'gallery', label: 'المعرض', icon: Images, color: 'from-purple-600 to-indigo-600' },
    { key: 'reviews', label: 'قيّمنا', icon: Star, color: 'from-rose-600 to-fuchsia-600' },
  ];

  return (
    <div className="pb-4">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <img
          src="https://images.pexels.com/photos/30332804/pexels-photo-30332804.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
          alt="استيديو"
          className="h-52 w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0118] via-[#0a0118]/60 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-5 text-center">
          <h2 className="text-2xl font-black text-white drop-shadow">لحظاتك تستاهل احترافية</h2>
          <p className="mt-1 text-sm text-violet-200">صوّر أجمل مناسباتك مع Play Focus</p>
          <button onClick={() => onNavigate('booking')} className="btn-primary mt-3 text-sm">
            <Sparkles size={16} className="ml-1 inline" />
            احجز الآن
          </button>
        </div>
      </section>

      {/* Quick actions */}
      <section className="px-4 py-4">
        <div className="grid grid-cols-5 gap-2">
          {quickActions.map((a) => {
            const Icon = a.icon;
            return (
              <button
                key={a.key}
                onClick={() => onNavigate(a.key)}
                className="flex flex-col items-center gap-1.5 rounded-2xl border border-white/10 bg-white/5 py-3 transition hover:border-fuchsia-500/40 active:scale-95"
              >
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${a.color}`}>
                  <Icon size={16} className="text-white" />
                </span>
                <span className="text-[10px] font-bold text-violet-100">{a.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Announcement */}
      {showNotification && (
        <section className="px-4 pt-4">
          <div className="card flex items-start justify-between gap-3 border-fuchsia-500/40 bg-fuchsia-500/10 p-3">
            <p className="flex items-start gap-2 text-sm text-violet-100">
              <Bell size={16} className="mt-0.5 shrink-0 text-fuchsia-400" />
              <span>
                <span className="font-bold text-white">{latestNotification.title}</span>
                {latestNotification.body && <span className="block text-xs text-violet-200">{latestNotification.body}</span>}
              </span>
            </p>
            <button
              onClick={() => localStorage.setItem('playfocus_dismissed_notification', latestNotification.id)}
              className="shrink-0 text-violet-300 hover:text-white"
            >
              <X size={16} />
            </button>
          </div>
        </section>
      )}

      {/* Offers */}
      {offers.data.length > 0 && (
        <section className="px-4 pt-6">
          <h3 className="mb-3 flex items-center gap-2 text-lg font-black text-white">
            <Tag size={18} className="text-fuchsia-400" />
            عروضنا
          </h3>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {offers.data.map((o) => (
              <div key={o.id} className="card w-56 shrink-0 overflow-hidden">
                {o.image_url && <img src={o.image_url} alt={o.title} className="h-28 w-full object-cover" loading="lazy" />}
                <div className="p-3">
                  <p className="text-sm font-bold text-white">{o.title}</p>
                  {o.description && <p className="mt-1 text-xs leading-relaxed text-violet-200">{o.description}</p>}
                  {o.price != null && (
                    <span className="badge mt-2 inline-flex items-center gap-1 bg-emerald-500/20 text-emerald-300">
                      <Tag size={10} />
                      {o.price} د.ل
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Services */}
      <section className="px-4">
        <h3 className="mb-3 flex items-center gap-2 text-lg font-black text-white">
          <Camera size={18} className="text-fuchsia-400" />
          خدماتنا
        </h3>
        {services.loading ? (
          <PageLoader />
        ) : services.error ? (
          <p className="text-center text-sm text-rose-400">{services.error}</p>
        ) : services.data.length === 0 ? (
          <p className="card p-4 text-center text-sm text-violet-300">لم تُضف خدمات بعد</p>
        ) : (
          <div className="space-y-3">
            {services.data.map((s) => (
              <div key={s.id} className="card flex items-center justify-between p-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-fuchsia-500/20">
                    <Camera size={18} className="text-fuchsia-400" />
                  </span>
                  <div>
                    <p className="font-bold text-white">{s.title}</p>
                    {s.description && <p className="text-xs text-violet-300">{s.description}</p>}
                  </div>
                </div>
                {s.price != null && (
                  <span className="badge bg-fuchsia-500/20 text-fuchsia-300">{s.price} د.ل</span>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Featured locations preview */}
      <section className="px-4 pt-6">
        <h3 className="mb-3 flex items-center gap-2 text-lg font-black text-white">
          <MapPin size={18} className="text-fuchsia-400" />
          لوكيشنات مميزة
        </h3>
        {locations.loading ? (
          <PageLoader />
        ) : locations.data.length === 0 ? (
          <p className="card p-4 text-center text-sm text-violet-300">لم تُضف لوكيشنات بعد</p>
        ) : (
          <div className="flex gap-3 overflow-x-auto pb-2">
            {locations.data.slice(0, 5).map((loc) => (
              <button
                key={loc.id}
                onClick={() => onNavigate('locations')}
                className="card w-44 shrink-0 overflow-hidden text-right transition hover:border-fuchsia-500/40"
              >
                {loc.image_url ? (
                  <img src={loc.image_url} alt={loc.title} className="h-28 w-full object-cover" />
                ) : (
                  <div className="flex h-28 items-center justify-center bg-violet-900/40">
                    <MapPin className="text-violet-400" />
                  </div>
                )}
                <div className="p-2.5">
                  <p className="truncate text-sm font-bold text-white">{loc.title}</p>
                  <div className="mt-1 flex items-center justify-between text-[10px] text-violet-300">
                    <span className="flex items-center gap-1">
                      <Users size={10} />
                      {loc.capacity ?? '-'} أشخاص
                    </span>
                    {loc.price != null && <span className="font-bold text-fuchsia-300">{loc.price} د.ل</span>}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Contact strip */}
      <section className="px-4 pt-6">
        <div className="card space-y-2 p-4 text-sm text-violet-200">
          <p className="flex items-center gap-2">
            <Clock size={15} className="text-fuchsia-400" />
            يوميًا من 10 صباحًا حتى 10 مساءً
          </p>
          <p className="flex items-center gap-2">
            <Phone size={15} className="text-fuchsia-400" />
            للحجز والاستفسار: 0500000000
          </p>
        </div>
      </section>
    </div>
  );
}
