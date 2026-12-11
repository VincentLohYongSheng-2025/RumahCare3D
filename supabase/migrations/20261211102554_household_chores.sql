create schema rumah_private;
revoke all on schema rumah_private from public, anon, authenticated;
grant usage on schema rumah_private to authenticated;

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  created_at timestamptz not null default now()
);
create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create table public.household_members (
  household_id uuid references public.households(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (household_id, user_id)
);
create index household_members_user_idx on public.household_members (user_id, household_id);
create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  template_key text not null check (template_key in ('kitchen', 'bathroom', 'bedroom', 'living_room')),
  display_name text not null,
  unique (household_id, template_key),
  unique (household_id, id)
);
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null,
  room_id uuid not null,
  title text not null,
  assigned_user_id uuid,
  estimated_minutes integer not null check (estimated_minutes > 0),
  interval_days integer check (interval_days between 1 and 3650),
  due_at timestamptz not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (household_id, id),
  foreign key (household_id, room_id) references public.rooms(household_id, id) on delete cascade,
  foreign key (household_id, assigned_user_id)
    references public.household_members(household_id, user_id) on delete set null (assigned_user_id)
);
create index tasks_room_idx on public.tasks (household_id, room_id);
create index tasks_assignee_idx on public.tasks (household_id, assigned_user_id);
create table public.task_completions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null,
  task_id uuid not null,
  completed_by uuid references auth.users(id) on delete set null,
  completed_at timestamptz not null,
  occurrence_at timestamptz not null,
  unique (household_id, task_id, occurrence_at),
  foreign key (household_id, task_id) references public.tasks(household_id, id) on delete cascade
);
create index completions_household_date_idx on public.task_completions (household_id, completed_at desc);
create table rumah_private.invites (
  token uuid primary key default gen_random_uuid(),
  household_id uuid not null unique references public.households(id) on delete cascade,
  expires_at timestamptz not null default (now() + interval '7 days')
);
alter table rumah_private.invites enable row level security;

alter table public.profiles enable row level security;
alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.rooms enable row level security;
alter table public.tasks enable row level security;
alter table public.task_completions enable row level security;

revoke all on public.profiles, public.households, public.household_members, public.rooms,
  public.tasks, public.task_completions from public, anon, authenticated;
grant select on public.profiles, public.households, public.household_members, public.rooms,
  public.tasks, public.task_completions to authenticated;
grant update (display_name) on public.profiles to authenticated;

-- This lookup requires the full membership graph. The caller can only see their own
-- profiles or those of housemates, and the helper is outside the Data API schema.
create function rumah_private.can_read_profile(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select target = (select auth.uid()) or exists (
    select 1 from public.household_members mine
    join public.household_members theirs using (household_id)
    where mine.user_id = (select auth.uid()) and theirs.user_id = target
  );
$$;
create policy profile_read on public.profiles for select to authenticated
  using ((select rumah_private.can_read_profile(user_id)));
create policy profile_update on public.profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy membership_read on public.household_members for select to authenticated
  using (user_id = (select auth.uid()));
create policy household_read on public.households for select to authenticated
  using (id in (select household_id from public.household_members));
create policy room_read on public.rooms for select to authenticated
  using (household_id in (select household_id from public.household_members));
create policy task_read on public.tasks for select to authenticated
  using (household_id in (select household_id from public.household_members));
create policy completion_read on public.task_completions for select to authenticated
  using (household_id in (select household_id from public.household_members));

-- Private commands own the writes. The public wrappers are security invoker and
-- authenticated clients have no direct write privileges on household data.
create function rumah_private.create_household(house_name text, member_name text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  house uuid;
  code uuid;
  local_day timestamp := date_trunc('day', now() at time zone 'Asia/Kuala_Lumpur');
begin
  if actor is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  insert into public.profiles(user_id, display_name) values (actor, btrim(member_name))
    on conflict (user_id) do nothing;
  insert into public.households(name, created_by) values (btrim(house_name), actor) returning id into house;
  insert into public.household_members(household_id, user_id, role) values (house, actor, 'owner');
  insert into rumah_private.invites(household_id) values (house) returning token into code;
  insert into public.rooms(household_id, template_key, display_name) values
    (house, 'kitchen', 'Kitchen'), (house, 'bathroom', 'Bathroom'),
    (house, 'bedroom', 'Bedroom'), (house, 'living_room', 'Living room');
  insert into public.tasks(household_id, room_id, title, assigned_user_id, estimated_minutes, interval_days, due_at)
    select house, r.id, s.title, actor, s.minutes, s.days,
      (local_day + s.date_offset * interval '1 day' + interval '12 hours') at time zone 'Asia/Kuala_Lumpur'
    from (values
      ('kitchen', 'Wipe kitchen counters', 10, 2, 0),
      ('bathroom', 'Scrub the shower', 20, 7, -1),
      ('bathroom', 'Replace hand towels', 5, 3, 2),
      ('bedroom', 'Change bed sheets', 15, 7, 3),
      ('living_room', 'Vacuum the rug', 15, 7, 2)
    ) as s(room_key, title, minutes, days, date_offset)
    join public.rooms r on r.household_id = house and r.template_key = s.room_key;
  return jsonb_build_object('id', house, 'code', code);
end;
$$;

create function rumah_private.join_household(invite_code uuid, member_name text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  house uuid;
begin
  if actor is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select i.household_id into house from rumah_private.invites i
    where i.token = invite_code and i.expires_at > now();
  if not found then raise exception 'This invitation is invalid or expired' using errcode = '22023'; end if;
  insert into public.profiles(user_id, display_name) values (actor, btrim(member_name))
    on conflict (user_id) do nothing;
  insert into public.household_members(household_id, user_id, role) values (house, actor, 'member')
    on conflict (household_id, user_id) do nothing;
  return house;
end;
$$;

create function rumah_private.complete_task(target_house uuid, target_task uuid, expected_due timestamptz)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  chore public.tasks%rowtype;
  event_id uuid;
  finished_at timestamptz;
begin
  -- Lock the membership for the lifetime of this command, then serialize writers
  -- per task. The previous due timestamp identifies the occurrence on retries.
  perform 1 from public.household_members
    where user_id = actor and household_id = target_house for key share;
  if not found then raise exception 'Task unavailable' using errcode = '42501'; end if;
  select * into chore from public.tasks
    where household_id = target_house and id = target_task for update;
  if not found then raise exception 'Task unavailable' using errcode = '42501'; end if;
  select id into event_id from public.task_completions
    where household_id = target_house and task_id = target_task and occurrence_at = expected_due;
  if found then return event_id; end if;

  finished_at := clock_timestamp();
  if not chore.active or chore.due_at is distinct from expected_due
    or (chore.due_at at time zone 'Asia/Kuala_Lumpur')::date >
      (finished_at at time zone 'Asia/Kuala_Lumpur')::date then
    raise exception 'This chore is no longer due. Refresh and try again.' using errcode = '22023';
  end if;
  insert into public.task_completions(household_id, task_id, completed_by, completed_at, occurrence_at)
    values (target_house, target_task, actor, finished_at, expected_due) returning id into event_id;
  update public.tasks set
    due_at = coalesce(finished_at + chore.interval_days * interval '24 hours', chore.due_at),
    active = chore.interval_days is not null,
    updated_at = finished_at
    where household_id = target_house and id = target_task;
  return event_id;
end;
$$;

create function public.create_household(house_name text, member_name text)
returns jsonb language sql security invoker set search_path = '' as $$
  select rumah_private.create_household(house_name, member_name);
$$;
create function public.join_household(invite_code uuid, member_name text)
returns uuid language sql security invoker set search_path = '' as $$
  select rumah_private.join_household(invite_code, member_name);
$$;
create function public.complete_task(target_house uuid, target_task uuid, expected_due timestamptz)
returns uuid language sql security invoker set search_path = '' as $$
  select rumah_private.complete_task(target_house, target_task, expected_due);
$$;

revoke execute on all functions in schema rumah_private from public, anon, authenticated;
grant execute on all functions in schema rumah_private to authenticated;
revoke execute on function public.create_household(text,text), public.join_household(uuid,text),
  public.complete_task(uuid,uuid,timestamptz) from public, anon, authenticated;
grant execute on function public.create_household(text,text), public.join_household(uuid,text),
  public.complete_task(uuid,uuid,timestamptz) to authenticated;
