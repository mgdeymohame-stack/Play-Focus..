import { initializeApp, getApps, getApp } from 'firebase/app';
import { getMessaging, getToken, onMessage, isSupported, type Messaging } from 'firebase/messaging';
import { supabase } from '@/lib/supabase';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
};

const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY as string | undefined;

function fbApp() {
  return getApps().length ? getApp() : initializeApp(firebaseConfig);
}

/** هل إعدادات Firebase مكتملة؟ */
export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId && VAPID_KEY
  );
}

/** تسجيل الجهاز للحصول على رمز FCM وحفظه في قاعدة البيانات مع بيانات العميل */
export async function registerDeviceForPush(phone: string): Promise<{ ok: boolean; reason?: string }> {
  try {
    if (!(await isSupported())) return { ok: false, reason: 'المتصفح لا يدعم الإشعارات' };
    if (!isFirebaseConfigured()) return { ok: false, reason: 'إعدادات Firebase غير مكتملة' };
    if (Notification.permission !== 'granted') {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') return { ok: false, reason: 'لم يُمنح إذن الإشعارات' };
    }

    const messaging: Messaging = getMessaging(fbApp());
    const token = await getToken(messaging, {
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: await navigator.serviceWorker.ready,
    });
    if (!token) return { ok: false, reason: 'تعذر توليد رمز الجهاز' };

    // حفظ/تحديث رمز الجهاز في قاعدة البيانات
    const { error } = await supabase
      .from('customer_devices')
      .upsert(
        { phone, fcm_token: token, last_seen_at: new Date().toISOString() },
        { onConflict: 'fcm_token' }
      );
    if (error) return { ok: false, reason: 'تعذر حفظ الجهاز في قاعدة البيانات' };

    // استقبال الإشعارات أثناء فتح التطبيق
    onMessage(messaging, (payload) => {
      if (payload.notification) {
        new Notification(payload.notification.title ?? 'Play Focus', {
          body: payload.notification.body,
        });
      }
    });

    return { ok: true };
  } catch (e) {
    return { ok: false, reason: e instanceof Error ? e.message : 'خطأ غير معروف' };
  }
}

/** إلغاء تسجيل الجهاز */
export async function unregisterDevice(fcmToken: string): Promise<void> {
  await supabase.from('customer_devices').delete().eq('fcm_token', fcmToken);
}

/** تحديث موقع الجهاز في السحابة (تستدعيه الدالة السحابية send-proximity لاحقًا) */
export async function pushLocationToCloud(fcmToken: string, lat: number, lng: number): Promise<void> {
  await supabase.rpc('update_device_location', {
    p_fcm_token: fcmToken,
    p_lat: lat,
    p_lng: lng,
  });
}
