import { useEffect, useRef, useState } from 'react';
import { Bell, MapPin, X } from 'lucide-react';
import { getBrowserLocation, getStudioLocation, distanceMeters, shouldNotifyNear, markNearNotified, ensureNotificationPermission, showLocalNotification } from '@/lib/geo';

export function ProximityWatcher() {
  const [prompt, setPrompt] = useState<'permission' | 'near' | null>(null);
  const watchRef = useRef<number | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem('playfocus_geo_optin');
    if (stored !== 'asked' && Notification.permission === 'default') {
      setPrompt('permission');
    }
    if (stored === 'granted') startWatch();
  }, []);

  const startWatch = () => {
    if (watchRef.current !== null) return;
    getStudioLocation()
      .then((studio) => {
        watchRef.current = navigator.geolocation.watchPosition(
          (pos) => {
            const d = distanceMeters(
              { lat: pos.coords.latitude, lng: pos.coords.longitude },
              studio
            );
            if (d <= 100 && shouldNotifyNear()) {
              markNearNotified();
              showLocalNotification('أهلًا بك في Play Focus', 'لقد اقتربت من الاستيديو! جاهزون لجلسة التصوير');
              setPrompt('near');
            }
          },
          () => undefined,
          { enableHighAccuracy: true, maximumAge: 30000 }
        );
      })
      .catch(() => undefined);
  };

  const accept = async () => {
    localStorage.setItem('playfocus_geo_optin', 'asked');
    const granted = await ensureNotificationPermission();
    if (granted || Notification.permission !== 'denied') {
      localStorage.setItem('playfocus_geo_optin', 'granted');
      startWatch();
    }
    setPrompt(null);
  };

  const decline = () => {
    localStorage.setItem('playfocus_geo_optin', 'asked');
    setPrompt(null);
  };

  if (!prompt) return null;

  if (prompt === 'permission') {
    return (
      <div className="fixed bottom-16 inset-x-0 z-50 mx-auto max-w-lg px-4">
        <div className="card space-y-2 border-fuchsia-500/40 bg-[#1c0b2e] p-4 shadow-lg">
          <p className="flex items-center gap-2 font-bold text-white">
            <Bell size={16} className="text-fuchsia-400" />
            إشعارات وتنبيه القرب
          </p>
          <p className="text-xs leading-relaxed text-violet-200">
            نحتاج إذنك لعرض إشعار ترحيبي عند وصولك إلى مسافة 100 متر من الاستيديو حتى لو كان التطبيق مغلقًا (حسب دعم المتصفح).
          </p>
          <div className="flex gap-2">
            <button onClick={accept} className="btn-primary flex-1 text-sm">موافق</button>
            <button onClick={decline} className="btn-ghost flex-1 text-sm">لاحقًا</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed bottom-16 inset-x-0 z-50 mx-auto max-w-lg px-4">
      <div className="card flex items-center justify-between border-emerald-500/40 bg-[#1c0b2e] p-4 shadow-lg">
        <p className="flex items-center gap-2 text-sm font-bold text-emerald-300">
          <MapPin size={16} />
          وصلت قرب الاستيديو — أهلًا بك!
        </p>
        <button onClick={() => setPrompt(null)} className="text-violet-300">
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
