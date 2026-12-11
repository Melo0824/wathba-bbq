begin;

create table if not exists public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  adults integer not null default 2,
  kids integer not null default 0,
  avatar text,
  color text,
  sort integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  section text not null check (section in ('purchase', 'gear', 'self')),
  name text not null,
  sort integer not null default 0
);

create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  section text not null check (section in ('purchase', 'gear', 'self')),
  category_id uuid not null references public.categories on delete cascade,
  name text not null,
  qty text,
  note text,
  family_id uuid references public.families on delete set null,
  done boolean not null default false,
  done_by uuid[] not null default '{}',
  sort integer not null default 0,
  updated_at timestamptz not null default now(),
  check (section <> 'self' or family_id is null)
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families on delete cascade,
  amount numeric(10,2) not null,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.settings (
  key text primary key,
  value jsonb not null
);

create or replace function public.bbq_stamp_item()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := clock_timestamp();
  -- Released items (unclaimed, or their family deleted) are no longer ready.
  if new.family_id is null and new.section <> 'self' then
    new.done := false;
  end if;
  return new;
end;
$$;
drop trigger if exists bbq_stamp_item on public.items;
create trigger bbq_stamp_item before update on public.items
for each row execute function public.bbq_stamp_item();

-- A single UPDATE serializes simultaneous checkmarks on the same item.
create or replace function public.bbq_toggle_self(item_id uuid, target_family uuid)
returns public.items language sql security invoker set search_path = '' as $$
  update public.items
  set done_by = case when target_family = any(done_by)
    then array_remove(done_by, target_family)
    else array_append(done_by, target_family) end
  where id = item_id and section = 'self'
    and exists (select 1 from public.families where id = target_family)
  returning *;
$$;
revoke all on function public.bbq_toggle_self(uuid,uuid) from public;
grant execute on function public.bbq_toggle_self(uuid,uuid) to anon, authenticated;

alter table public.items replica identity full;
alter table public.families replica identity full;
alter table public.categories replica identity full;
alter table public.expenses replica identity full;

do $$
declare
  tbl text;
begin
  if not exists (select from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;

  foreach tbl in array array['families','categories','items','expenses','settings'] loop
    execute format('alter table public.%I enable row level security', tbl);
    execute format('grant select, insert, update, delete on public.%I to anon, authenticated', tbl);
    execute format('drop policy if exists bbq_shared_edit on public.%I', tbl);
    execute format('create policy bbq_shared_edit on public.%I for all to anon, authenticated using (true) with check (true)', tbl);

    if not exists (
      select from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = tbl
    ) then
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    end if;
  end loop;
end;
$$;

commit;
