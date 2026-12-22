// send-proximity: يدقق مواقع الأجهزة المسجلة ويرسل إشعار FCM لمن اقترب من الاستيديو (ضمن 100 م)
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

// إرسال FCM عبر HTTP v1 API باستخدام OAuth2 service account
async function getAccessToken(serviceAccount: {
  client_email: string;
  private_key: string;
}): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = btoa(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const claim = btoa(JSON.stringify({
    iss: serviceAccount.client_email,
    scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unsigned = `${header}.${claim}`;

  const key = serviceAccount.private_key.replace(/\\n/g, '\n');
  const keyData = atob(
    key.replace(/-----BEGIN PRIVATE KEY-----/, '')
      .replace(/-----END PRIVATE KEY-----/, '')
      .replace(/\s+/g, '')
  );
  const cryptoKey = await crypto.subtle.importKey(
    'pkcs8',
    keyData,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', cryptoKey, new TextEncoder().encode(unsigned));
  const sigB64 = btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${unsigned}.${sigB64}`,
  });
  if (!res.ok) throw new Error(`فشل OAuth: ${res.status}`);
  const json = await res.json();
  return json.access_token;
}

async function sendFcm(accessToken: string, token: string, title: string, body: string) {
  const res = await fetch('https://fcm.googleapis.com/v1/projects/play-focus/messages:send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message: {
        token,
        notification: { title, body },
        android: { priority: 'high' },
      },
    }),
  });
  return res;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // 1. إحداثيات الاستيديو
    const { data: latVal } = await supabase
      .from('app_settings').select('value').eq('key', 'studio_lat').maybeSingle();
    const { data: lngVal } = await supabase
      .from('app_settings').select('value').eq('key', 'studio_lng').maybeSingle();
    if (!latVal?.value || !lngVal?.value) {
      return new Response(JSON.stringify({ error: 'إحداثيات الاستيديو غير مضبوطة' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const studioLat = parseFloat(latVal.value);
    const studioLng = parseFloat(lngVal.value);

    // 2. جلب الأجهزة النشطة خلال آخر 15 دقيقة
    const { data: devices, error } = await supabase
      .from('customer_devices')
      .select('id, phone, fcm_token, last_lat, last_lng, last_seen_at')
      .gte('last_seen_at', new Date(Date.now() - 15 * 60 * 1000).toISOString())
      .not('last_lat', 'is', null)
      .not('last_lng', 'is', null);
    if (error) throw error;

    // 3. منع التكرار: جعل تخزين الرمز الصالح — الجهاز الذي أُرسل له إشعار خلال 30 دقيقة لا يُزعج
    const { data: sentDevices } = await supabase
      .from('app_settings')
      .select('value')
      .eq('key', 'proximity_sent_log')
      .maybeSingle();
    const sentLog: Record<string, number> = sentDevices?.value ? JSON.parse(sentDevices.value) : {};
    const thirtyMinAgo = Date.now() - 30 * 60 * 1000;

    const sent: string[] = [];
    const failed: string[] = [];
    const newLog: Record<string, number> = { ...sentLog };

    let accessToken: string | null = null;

    for (const dev of devices ?? []) {
      const last = sentLog[dev.phone];
      if (last && Date.now() - last < thirtyMinAgo) continue;

      // المسافة بالبوصلة
      const R = 6371000;
      const dLat = ((Number(dev.last_lat) - studioLat) * Math.PI) / 180;
      const dLng = ((Number(dev.last_lng) - studioLng) * Math.PI) / 180;
      const lat1 = (studioLat * Math.PI) / 180;
      const lat2 = (Number(dev.last_lat) * Math.PI) / 180;
      const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
      const dist = 2 * R * Math.asin(Math.sqrt(h));

      if (dist > 100) continue;

      // تسجيل دخول FCM (مرة واحدة)
      if (!accessToken) {
        const saJson = Deno.env.get('FIREBASE_SERVICE_ACCOUNT');
        if (!saJson) {
          return new Response(JSON.stringify({
            error: 'FIREBASE_SERVICE_ACCOUNT غير مضبوط في أسرار الدوال السحابية',
            hint: 'أضفه من Firebase Console → Project Settings → Service Accounts',
          }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }
        const serviceAccount = JSON.parse(saJson);
        accessToken = await getAccessToken(serviceAccount);
      }

      const res = await sendFcm(
        accessToken,
        dev.fcm_token,
        'أهلًا بك في Play Focus',
        'لقد اقتربت من الاستيديو! جاهزون لجلسة التصوير'
      );
      if (res.ok) {
        sent.push(dev.phone);
        newLog[dev.phone] = Date.now();
      } else {
        failed.push(`${dev.phone}:${res.status}`);
        // إذا الرمز غير صالح (404/410) سجّل الوقت لتجنب إعادة المحاولة الفورية
        if (res.status === 404 || res.status === 410) newLog[dev.phone] = Date.now();
      }
    }

    // 4. حفظ سجل الإرسال
    if (JSON.stringify(newLog) !== JSON.stringify(sentLog)) {
      await supabase
        .from('app_settings')
        .upsert({ key: 'proximity_sent_log', value: JSON.stringify(newLog) });
    }

    return new Response(JSON.stringify({
      checked: devices?.length ?? 0,
      sent: sent.length,
      phones_sent: sent,
      failed,
    }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : 'خطأ غير معروف' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
