-- PAWLO · Misafir görme bildirimi + anlık bildirim (push) altyapısı
-- Yalnızca bu değişiklikleri yapar; schema.sql'i yeniden çalıştırmaz. Tekrar çalıştırılırsa hata vermez.
-- Ön koşullar (Supabase panelinde):
--   1) Authentication → Sign In / Providers → "Allow anonymous sign-ins" AÇIK
--   2) Database → Extensions → pg_net AÇIK (aşağıdaki create extension da dener)
--   3) Edge Function "send-push" yüklü (backend/functions/send-push/index.ts)

begin;

-- 1) Kötüye kullanım sınırı: kişi başına saatte en fazla 10 görme bildirimi,
--    misafir (anonim) hesaplar için saatte 5.
create or replace function pawlo_private.limit_sightings() returns trigger
language plpgsql security definer set search_path='' as $$
declare
  recent integer;
  is_guest boolean := coalesce((auth.jwt()->>'is_anonymous')::boolean, false);
begin
  select count(*) into recent from public.sightings
   where reporter_id = new.reporter_id and created_at > now() - interval '1 hour';
  if recent >= (case when is_guest then 5 else 10 end) then
    raise exception 'Çok fazla bildirim gönderdin. Biraz sonra tekrar dene.' using errcode = 'P0001';
  end if;
  return new;
end;$$;
revoke all on function pawlo_private.limit_sightings() from public, anon, authenticated;
drop trigger if exists sighting_rate_limit on public.sightings;
create trigger sighting_rate_limit before insert on public.sightings
  for each row execute function pawlo_private.limit_sightings();

-- Misafir hesaplar kayıp ilanı açamaz (ilan sahibine bildirim gidebilmesi için gerçek hesap gerekir).
drop policy if exists lost_pets_no_guest_insert on public.lost_pets;
create policy lost_pets_no_guest_insert on public.lost_pets as restrictive for insert to authenticated
  with check (coalesce((auth.jwt()->>'is_anonymous')::boolean, false) = false);

-- 2) Anlık bildirim abonelikleri (cihaz başına bir satır)
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('web','fcm')),
  endpoint text not null unique check (length(endpoint) between 10 and 2000),
  p256dh text,
  auth_key text,
  created_at timestamptz not null default now(),
  check (kind = 'fcm' or (p256dh is not null and auth_key is not null))
);
alter table public.push_subscriptions enable row level security;
grant select, insert, update, delete on public.push_subscriptions to authenticated;
drop policy if exists push_own on public.push_subscriptions;
create policy push_own on public.push_subscriptions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Aynı bildirimin iki kez gönderilmesini önlemek için
alter table public.notifications add column if not exists pushed_at timestamptz;

-- 3) Yeni uygulama içi bildirim oluşunca send-push fonksiyonunu çağır
create extension if not exists pg_net;
create or replace function pawlo_private.notify_push() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  perform net.http_post(
    url := 'https://audwschlqoatedhxmdec.supabase.co/functions/v1/send-push',
    body := jsonb_build_object('notification_id', new.id),
    headers := '{"Content-Type":"application/json"}'::jsonb,
    timeout_milliseconds := 5000
  );
  return new;
exception when others then
  return new; -- bildirim gönderilemese bile görme kaydı asla bozulmaz
end;$$;
revoke all on function pawlo_private.notify_push() from public, anon, authenticated;
drop trigger if exists notification_push on public.notifications;
create trigger notification_push after insert on public.notifications
  for each row execute function pawlo_private.notify_push();

commit;

-- Geri alma (gerekirse):
--   drop trigger if exists notification_push on public.notifications;
--   drop function if exists pawlo_private.notify_push();
--   drop table if exists public.push_subscriptions;
--   alter table public.notifications drop column if exists pushed_at;
--   drop policy if exists lost_pets_no_guest_insert on public.lost_pets;
--   drop trigger if exists sighting_rate_limit on public.sightings;
--   drop function if exists pawlo_private.limit_sightings();
