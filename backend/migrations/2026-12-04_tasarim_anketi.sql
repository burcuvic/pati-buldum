-- PAWLO · Tasarım anketi (açılış ekranı oylaması)
-- Uygulama tablolarından tamamen bağımsızdır. Kişisel veri tutmaz (yalnızca rastgele cihaz kimliği).
-- Oylar okunamaz; sonuçlar yalnızca toplam sayı olarak verilir.

begin;

create table if not exists public.design_poll_votes (
  id uuid primary key default gen_random_uuid(),
  poll text not null check (poll ~ '^[a-z0-9-]{3,40}$'),
  choice smallint not null check (choice between 0 and 10),
  voter text not null check (char_length(voter) between 16 and 64),
  created_at timestamptz not null default now(),
  unique (poll, voter)
);
alter table public.design_poll_votes enable row level security;
revoke all on public.design_poll_votes from anon, authenticated;
grant insert (poll, choice, voter) on public.design_poll_votes to anon, authenticated;

drop policy if exists design_poll_insert on public.design_poll_votes;
create policy design_poll_insert on public.design_poll_votes for insert to anon, authenticated
  with check (poll = 'acilis-2026-12');

create or replace function public.design_poll_results(p text)
returns table(choice smallint, votes bigint)
language sql stable security definer set search_path = '' as $$
  select v.choice, count(*) from public.design_poll_votes v where v.poll = p group by v.choice order by v.choice
$$;
revoke all on function public.design_poll_results(text) from public;
grant execute on function public.design_poll_results(text) to anon, authenticated;

commit;

-- Anketi kapatmak için:  drop policy design_poll_insert on public.design_poll_votes;
-- Tamamen kaldırmak için: drop function public.design_poll_results(text); drop table public.design_poll_votes;
