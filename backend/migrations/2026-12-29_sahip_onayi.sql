-- PATİZ · İlan sahibinin onayı ("Bu mu?")
-- Görülme bildirimi önce ilan sahibine sorulur. Sahibi "evet" demeden haritada görünmez.
-- Yalnızca bu değişikliği yapar; schema.sql'i yeniden çalıştırmaz. Tekrar çalıştırılırsa hata vermez.
-- Mevcut bildirimler "onaylı" sayılır; ilan sahibi uygulamadan "Aslında değilmiş" diyebilir.

begin;

-- 1) Bildirimin durumu: bekliyor, onaylandı, reddedildi (istemci bu alanı yazamaz)
alter table public.sightings add column if not exists status text;
update public.sightings set status='confirmed' where status is null;
alter table public.sightings alter column status set default 'pending';
alter table public.sightings alter column status set not null;
do $$
begin
  if not exists (select 1 from pg_constraint where conname='sightings_status_check') then
    alter table public.sightings add constraint sightings_status_check check (status in ('pending','confirmed','rejected'));
  end if;
end $$;

-- 2) Onaylanmamış bildirimi yalnızca bildiren kişi ve ilan sahibi görür
drop policy if exists sightings_read on public.sightings;
create policy sightings_read on public.sightings for select to anon,authenticated using(
  reporter_id=(select auth.uid())
  or (pet_id is not null and exists(select 1 from public.lost_pets p where p.id=sightings.pet_id
      and (sightings.status='confirmed' or p.owner_id=(select auth.uid()))))
  or (pet_id is null and seen_at > now() - interval '14 days' and pawlo_private.sighting_report_count(id) < 2)
);

-- 3) Bildirim türü: ilan sahibine "sighting", bildirene "confirmed" veya "rejected"
alter table public.notifications add column if not exists kind text not null default 'sighting';
do $$
begin
  if not exists (select 1 from pg_constraint where conname='notifications_kind_check') then
    alter table public.notifications add constraint notifications_kind_check check (kind in ('sighting','confirmed','rejected'));
  end if;
end $$;
alter table public.notifications drop constraint if exists notifications_sighting_id_key;
create unique index if not exists notifications_sighting_kind on public.notifications(sighting_id,kind);

-- 4) Rozet sayısı bildirim gelince değil, ilan sahibi onaylayınca artar
create or replace function pawlo_private.record_sighting() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if tg_op='INSERT' then
    if new.pet_id is not null then
      insert into public.notifications(recipient_id,sighting_id,kind) select owner_id,new.id,'sighting' from public.lost_pets where id=new.pet_id;
    end if;
    return new;
  end if;
  if old.pet_id is not null and old.status='confirmed' then
    update public.heroes set report_count=greatest(0,report_count-1) where user_id=old.reporter_id;
  end if;
  return old;
end;$$;
revoke all on function pawlo_private.record_sighting() from public,anon,authenticated;

-- 5) Telefon bildirimi şimdilik yalnızca ilan sahibine gider (send-push metni ona göre)
create or replace function pawlo_private.notify_push() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.kind<>'sighting' then return new; end if;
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

-- 6) İlan sahibinin yanıtı. Yalnızca ilanın sahibi çağırabilir; yanıtını sonradan değiştirebilir.
create or replace function public.decide_sighting(p_sighting uuid, p_accept boolean) returns text
language plpgsql security definer set search_path='' as $$
declare
  old_status text; reporter uuid; result text;
begin
  if p_accept is null then raise exception 'Yanıt eksik.' using errcode='P0001'; end if;
  select s.status,s.reporter_id into old_status,reporter
    from public.sightings s join public.lost_pets p on p.id=s.pet_id
   where s.id=p_sighting and p.owner_id=(select auth.uid()) for update of s;
  if not found then raise exception 'Bu bildirimi yalnızca ilanın sahibi yanıtlayabilir.' using errcode='P0001'; end if;
  result := case when p_accept then 'confirmed' else 'rejected' end;
  if old_status=result then return result; end if;
  update public.sightings set status=result where id=p_sighting;
  if result='confirmed' then
    update public.heroes set report_count=report_count+1 where user_id=reporter;
  elsif old_status='confirmed' then
    update public.heroes set report_count=greatest(0,report_count-1) where user_id=reporter;
  end if;
  delete from public.notifications where sighting_id=p_sighting and kind in('confirmed','rejected');
  insert into public.notifications(recipient_id,sighting_id,kind) values(reporter,p_sighting,result);
  return result;
end;$$;
revoke all on function public.decide_sighting(uuid,boolean) from public,anon;
grant execute on function public.decide_sighting(uuid,boolean) to authenticated;

commit;
notify pgrst, 'reload schema';

-- Kontrol: select status,count(*) from public.sightings group by status;
