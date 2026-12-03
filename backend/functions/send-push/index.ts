// PAWLO · send-push
// Bir görme bildirimi kaydedilince (notifications tablosuna satır eklenince) veritabanı tetikleyicisi
// bu fonksiyonu çağırır. Fonksiyon, ilan sahibinin cihazlarına anlık bildirim gönderir.
//
// Güvenlik: Çağrı yalnızca bir notification_id taşır. Fonksiyon bildirimi service-role ile veritabanından
// kendisi okur, yalnızca son 10 dakikada oluşmuş ve henüz gönderilmemiş bildirimleri işler, gönderdiğini
// işaretler. Dışarıdan biri çağırsa bile sahte içerik gönderemez ve aynı bildirimi tekrar gönderemez.
// Bildirim metninde konum veya kişi bilgisi yoktur.
//
// Gerekli gizli değerler (Supabase → Edge Functions → Secrets):
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (ör. mailto:destek@...)
//   FCM_SERVICE_ACCOUNT  (isteğe bağlı; Android uygulama bildirimleri için Firebase hizmet hesabı JSON'u)
// Supabase'in kendi sağladıkları: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// Yükleme: verify_jwt = false (tetikleyici anahtar göndermez).

import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';
import { importPKCS8, SignJWT } from 'npm:jose@5';

// Yeni anahtar sisteminde gizli anahtar SUPABASE_SECRET_KEYS içinde gelir; eski sistemde SUPABASE_SERVICE_ROLE_KEY.
function serverKey(): string {
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (legacy) return legacy;
  try {
    const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}');
    return keys.default || Object.values(keys)[0] as string;
  } catch { return ''; }
}
const supabase = createClient(Deno.env.get('SUPABASE_URL')!, serverKey(), {
  auth: { persistSession: false },
});

const vapidPublic = Deno.env.get('VAPID_PUBLIC_KEY');
const vapidPrivate = Deno.env.get('VAPID_PRIVATE_KEY');
if (vapidPublic && vapidPrivate) {
  webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT') || 'mailto:destek@example.com', vapidPublic, vapidPrivate);
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

async function fcmAccessToken(sa: { client_email: string; private_key: string }) {
  const key = await importPKCS8(sa.private_key, 'RS256');
  const now = Math.floor(Date.now() / 1000);
  const assertion = await new SignJWT({ scope: 'https://www.googleapis.com/auth/firebase.messaging' })
    .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
    .setIssuer(sa.client_email)
    .setSubject(sa.client_email)
    .setAudience('https://oauth2.googleapis.com/token')
    .setIssuedAt(now)
    .setExpirationTime(now + 3600)
    .sign(key);
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  });
  if (!r.ok) throw new Error('FCM token alınamadı: ' + r.status);
  return (await r.json()).access_token as string;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  let id: string | undefined;
  try {
    id = (await req.json())?.notification_id;
  } catch { /* boş gövde */ }
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return json({ error: 'notification_id' }, 400);

  // Yalnızca yeni ve henüz gönderilmemiş bildirimi "gönderildi" olarak işaretleyip al (tek sefer).
  const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const { data: rows, error } = await supabase
    .from('notifications')
    .update({ pushed_at: new Date().toISOString() })
    .eq('id', id)
    .is('pushed_at', null)
    .gte('created_at', since)
    .select('recipient_id, sighting_id');
  if (error) return json({ error: 'db' }, 500);
  const n = rows?.[0];
  if (!n) return json({ skipped: true });

  const { data: sighting } = await supabase
    .from('sightings').select('pet_id, lost_pets(pet_name)').eq('id', n.sighting_id).single();
  const petName = (sighting as any)?.lost_pets?.pet_name || 'Dostun';
  const petId = (sighting as any)?.pet_id || '';
  const title = 'Dostunu biri gördü! 🐾';
  const body = `${petName} az önce görüldü. Konumu görmek için dokun.`;

  const { data: subs } = await supabase
    .from('push_subscriptions').select('id, kind, endpoint, p256dh, auth_key').eq('user_id', n.recipient_id);

  let sent = 0;
  const dead: string[] = [];
  let fcmToken: string | null = null;
  let fcmProject: string | null = null;
  const saRaw = Deno.env.get('FCM_SERVICE_ACCOUNT');

  for (const s of subs || []) {
    try {
      if (s.kind === 'web') {
        if (!vapidPublic || !vapidPrivate) continue;
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh!, auth: s.auth_key! } },
          JSON.stringify({ title, body, petId }),
          { TTL: 3600, urgency: 'high' },
        );
        sent++;
      } else if (s.kind === 'fcm' && saRaw) {
        if (!fcmToken) {
          const sa = JSON.parse(saRaw);
          fcmProject = sa.project_id;
          fcmToken = await fcmAccessToken(sa);
        }
        const r = await fetch(`https://fcm.googleapis.com/v1/projects/${fcmProject}/messages:send`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${fcmToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: {
              token: s.endpoint,
              notification: { title, body },
              data: { petId },
              android: { priority: 'HIGH' },
            },
          }),
        });
        if (r.status === 404 || r.status === 400) dead.push(s.id);
        else if (r.ok) sent++;
      }
    } catch (e: any) {
      if (e?.statusCode === 404 || e?.statusCode === 410) dead.push(s.id);
    }
  }
  if (dead.length) await supabase.from('push_subscriptions').delete().in('id', dead);
  return json({ sent, removed: dead.length });
});
