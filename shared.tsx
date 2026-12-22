import { useEffect, useState } from 'react';
import { Camera, Home, Images, Gift, Star, LayoutDashboard, Menu, X } from 'lucide-react';
import type { Review, Service, LocationItem, GalleryItem } from '@/lib/supabase';

export type { Review, Service, LocationItem, GalleryItem };

interface NavItem {
  key: string;
  label: string;
  icon: typeof Camera;
}

const items: NavItem[] = [
  { key: 'home', label: 'الرئيسية', icon: Home },
  { key: 'locations', label: 'اللوكيشنات', icon: Camera },
  { key: 'booking', label: 'احجز جلسة', icon: Camera },
  { key: 'loyalty', label: 'مكافآتي', icon: Gift },
  { key: 'gallery', label: 'المعرض', icon: Images },
  { key: 'reviews', label: 'التقييم', icon: Star },
];

export function BottomNav({ active, onNavigate }: { active: string; onNavigate: (k: string) => void }) {
  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 border-t border-white/10 bg-[#12061f]/95 backdrop-blur-lg">
      <div className="mx-auto flex max-w-lg items-stretch justify-around py-1.5">
        {items.slice(0, 3).map((it) => (
          <NavButton key={it.key} item={it} active={active} onNavigate={onNavigate} />
        ))}
        {items.slice(3).map((it) => (
          <NavButton key={it.key} item={it} active={active} onNavigate={onNavigate} />
        ))}
      </div>
    </nav>
  );
}

function NavButton({ item, active, onNavigate }: { item: NavItem; active: string; onNavigate: (k: string) => void }) {
  const Icon = item.icon;
  const isActive = active === item.key;
  return (
    <button
      onClick={() => onNavigate(item.key)}
      className={`flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition ${
        isActive ? 'text-fuchsia-400' : 'text-violet-300/70 hover:text-violet-200'
      }`}
    >
      <Icon size={20} strokeWidth={isActive ? 2.5 : 2} />
      {item.label}
    </button>
  );
}

export function Header({ onAdmin }: { onAdmin: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0a0118]/90 backdrop-blur-lg">
      <div className="mx-auto flex max-w-lg items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-fuchsia-600 to-violet-600">
            <Camera size={18} className="text-white" />
          </div>
          <div>
            <h1 className="text-lg font-black leading-none text-white">Play Focus</h1>
            <p className="text-[10px] font-bold text-fuchsia-400">استيديو تصوير</p>
          </div>
        </div>
        <button onClick={() => setOpen(!open)} className="rounded-lg p-2 text-violet-200 hover:bg-white/10">
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      {open && (
        <div className="border-t border-white/10 px-4 py-3">
          <button
            onClick={onAdmin}
            className="btn-ghost flex w-full items-center justify-center gap-2 text-sm"
          >
            <LayoutDashboard size={16} />
            لوحة تحكم صاحب الاستيديو
          </button>
        </div>
      )}
    </header>
  );
}

export function PageLoader() {
  return (
    <div className="flex justify-center py-16">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-fuchsia-500/30 border-t-fuchsia-500" />
    </div>
  );
}

export function useSimpleData<T>(fetcher: () => Promise<T[]>, deps: unknown[] = []) {
  const [data, setData] = useState<T[]>([]) as unknown as [T[], (v: T[]) => void];
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetcher();
      setData(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'حدث خطأ غير متوقع');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, loading, error, refetch };
}
