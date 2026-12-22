import { supabase } from '@/lib/supabase';

export interface LatLng {
  lat: number;
  lng: number;
}

export function getBrowserLocation(): Promise<LatLng> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('المتصفح لا يدعم تحديد الموقع'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => reject(new Error(err.code === 1 ? 'رفض العميل إذن الموقع' : 'تعذر تحديد الموقع')),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });
}

export async function getStudioLocation(): Promise<LatLng> {
  const { data, error } = await supabase.rpc('get_studio_location');
  if (error) throw error;
  return { lat: Number(data.lat), lng: Number(data.lng) };
}

export function distanceMeters(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

const NEAR_KEY = 'playfocus_near_notified_at';

export function shouldNotifyNear(): boolean {
  try {
    const last = localStorage.getItem(NEAR_KEY);
    if (last && Date.now() - Number(last) < 30 * 60 * 1000) return false;
    return true;
  } catch {
    return true;
  }
}

export function markNearNotified(): void {
  try {
    localStorage.setItem(NEAR_KEY, String(Date.now()));
  } catch {
    // تجاهل
  }
}

export async function ensureNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  const result = await Notification.requestPermission();
  return result === 'granted';
}

export function showLocalNotification(title: string, body: string): void {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    new Notification(title, { body, icon: '/vite.svg' });
  } catch {
    // تجاهل
  }
}
