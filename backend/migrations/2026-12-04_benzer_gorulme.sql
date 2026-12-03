-- PAWLO · "Emin değilim" görülmeleri (hiçbir ilana bağlı olmayan bildirimler) + korumalar
-- Yalnızca bu değişikliği yapar; schema.sql'i yeniden çalıştırmaz. Mevcut kayıtlar değişmez.
--
-- Gizlilik ve koruma:
--  • Bağlanmamış görülmenin FOTOĞRAFINI yalnızca bildiren kişi görür (mevcut photos_read_owner).
--  • İlan sahibine bildirim gitmez.
--  • Konum ~100 m'ye yuvarlanır, hassasiyet bilgisi saklanmaz (bildirenin konum güvenliği).
--  • Rozet sayısına eklenmez (rozet avcılığı yok).
--  • Günlük sınır: misafir 3, üye 10 (saatlik genel sınır da geçerli).
--  • 14 gün sonra herkese görünmez olur.
--  • 2 farklı kişi bildirirse ("Bildir") herkese görünmez olur; yönetici inceler.

begin;

-- 1) Tablo: pet_id boş olabilir, tür alanı
alter table public.sightings alter column pet_id drop not null;
alter table public.sightings add column if not exists species text;
do $$
begin
  if not exists (select 1 from pg_constraint where conname='sightings_species_check') then
    alter table public.sightings add constraint sightings_species_check
      check (species is null or species in ('dog','cat','other'));
  end if;
  if not exists (select 1 from pg_constraint where conname='sightings_unlinked_needs_species') then
    alter table public.sightings add constraint sightings_unlinked_needs_species
      check (pet_id is not null or species is not null);
  end if;
end $$;
grant insert(species) on public.sightings to authenticated;
create index if not exists sightings_unlinked_recent on public.sightings(seen_at desc) where pet_id is null;

-- 2) Şikayet: görülme de bildirilebilsin
alter table public.content_reports alter column pet_id drop not null;
alter table public.content_reports add column if not exists sighting_id uuid references public.sightings(id) on delete cascade;
do $$
begin
  if not exists (select 1 from pg_constraint where conname='content_reports_target') then
    alter table public.content_reports add constraint content_reports_target
      check (pet_id is not null or sighting_id is not null);
  end if;
end $$;
create unique index if not exists content_reports_one_per_user on public.content_reports(reporter_id, sighting_id) where sighting_id is not null;

create or replace function pawlo_private.sighting_report_count(sid uuid) returns integer
language sql stable security definer set search_path='' as $$
  select count(distinct reporter_id)::integer from public.content_reports where sighting_id = sid
$$;
revoke all on function pawlo_private.sighting_report_count(uuid) from public;
grant usage on schema pawlo_private to anon, authenticated;
grant execute on function pawlo_private.sighting_report_count(uuid) to anon, authenticated;

-- 3) Okuma ve ekleme kuralları
drop policy if exists sightings_read on public.sightings;
create policy sightings_read on public.sightings for select to anon,authenticated using(
  (pet_id is not null and exists(select 1 from public.lost_pets p where p.id=pet_id))
  or (pet_id is null and seen_at > now() - interval '14 days'
      and (reporter_id = (select auth.uid()) or pawlo_private.sighting_report_count(id) < 2))
);
drop policy if exists sightings_insert on public.sightings;
create policy sightings_insert on public.sightings for insert to authenticated with check(
  reporter_id=(select auth.uid()) and (
    (pet_id is not null and exists(select 1 from public.lost_pets p where p.id=pet_id and p.status='lost' and p.owner_id<>(select auth.uid())))
    or (pet_id is null and species is not null)
  )
);

-- 4) Bağlanmamış bildirim koruması: yuvarlama + günlük sınır
create or replace function pawlo_private.guard_unlinked() returns trigger
language plpgsql security definer set search_path='' as $$
declare
  today integer;
  is_guest boolean := coalesce((auth.jwt()->>'is_anonymous')::boolean, false);
begin
  if new.pet_id is not null then return new; end if;
  select count(*) into today from public.sightings
   where reporter_id = new.reporter_id and pet_id is null and created_at > now() - interval '24 hours';
  if today >= (case when is_guest then 3 else 10 end) then
    raise exception 'Bugünlük “emin değilim” bildirim sınırına ulaştın. Yarın tekrar dene.' using errcode = 'P0001';
  end if;
  new.latitude  := round(new.latitude::numeric, 3)::double precision;
  new.longitude := round(new.longitude::numeric, 3)::double precision;
  new.accuracy  := null;
  return new;
end;$$;
revoke all on function pawlo_private.guard_unlinked() from public, anon, authenticated;
drop trigger if exists sighting_unlinked_guard on public.sightings;
create trigger sighting_unlinked_guard before insert on public.sightings
  for each row execute function pawlo_private.guard_unlinked();

-- 5) Rozet sayımı yalnızca ilana bağlı bildirimleri saysın
create or replace function pawlo_private.record_sighting() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if tg_op='INSERT' then
    if new.pet_id is not null then
      update public.heroes set report_count=report_count+1 where user_id=new.reporter_id;
      insert into public.notifications(recipient_id,sighting_id) select owner_id,new.id from public.lost_pets where id=new.pet_id;
    end if;
    return new;
  end if;
  if old.pet_id is not null then
    update public.heroes set report_count=greatest(0,report_count-1) where user_id=old.reporter_id;
  end if;
  return old;
end;$$;
revoke all on function pawlo_private.record_sighting() from public,anon,authenticated;

commit;

-- Kontrol:
-- select polname from pg_policy where polrelid='public.sightings'::regclass;
-- select tgname from pg_trigger where tgrelid='public.sightings'::regclass and not tgisinternal;
-- Geri alma (bağlanmamış kayıt yoksa):
--   drop trigger if exists sighting_unlinked_guard on public.sightings; drop function if exists pawlo_private.guard_unlinked();
--   delete from public.sightings where pet_id is null;
--   eski record_sighting, sightings_read, sightings_insert tanımlarını schema.sql'den yeniden oluşturun;
--   drop function if exists pawlo_private.sighting_report_count(uuid);
--   alter table public.content_reports drop constraint if exists content_reports_target; drop index if exists content_reports_one_per_user;
--   alter table public.content_reports drop column if exists sighting_id; alter table public.content_reports alter column pet_id set not null;
--   drop index if exists public.sightings_unlinked_recent;
--   alter table public.sightings drop constraint if exists sightings_unlinked_needs_species, drop constraint if exists sightings_species_check, drop column if exists species;
--   alter table public.sightings alter column pet_id set not null;
