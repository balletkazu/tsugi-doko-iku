-- Apply after 001–005 in staging. Actor identity always comes from Auth.
begin;

create table public.travel_friend_requests (
  id uuid primary key default gen_random_uuid(),
  requester uuid not null references public.travel_profiles on delete cascade,
  recipient uuid not null references public.travel_profiles on delete cascade,
  created_at timestamptz not null default now(),
  check (requester<>recipient)
);
create unique index travel_one_friend_request_per_pair on public.travel_friend_requests
  (least(requester,recipient),greatest(requester,recipient));
create index travel_friend_requests_inbox on public.travel_friend_requests(recipient,created_at);
create index travel_friend_requests_outbox on public.travel_friend_requests(requester,created_at);

-- Previously approved reciprocal edges retain their meaning. New edges are created only
-- by the confirmed recipient. Historical single edges remain private and inactive.
revoke insert,delete on public.travel_friendships from authenticated;
drop policy companion_friendships_owner on public.travel_friendships;
create policy companion_friendships_owner on public.travel_friendships for select to authenticated
  using (actor=auth.uid() and not travel_private.is_blocked(friend));

create table public.travel_companion_portraits (
  trip_id uuid not null references public.travel_companion_trips on delete cascade,
  owner uuid not null references public.travel_profiles on delete cascade,
  recipient uuid not null references public.travel_profiles on delete cascade,
  appearance jsonb not null,
  shared_at timestamptz not null default now(),
  primary key (trip_id,owner,recipient),
  check (owner<>recipient)
);
create index travel_companion_portraits_owner on public.travel_companion_portraits(owner,recipient);
create index travel_companion_portraits_recipient on public.travel_companion_portraits(recipient,owner,trip_id);

-- One lock ordering for friendship, blocking and portrait changes involving a pair.
create function travel_private.lock_exchange_pair(one uuid,other uuid) returns void
language sql set search_path='' as $$
  select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(
    least(one,other)::text || '/' || greatest(one,other)::text,6))
$$;

create function travel_private.are_travel_friends(one uuid,other uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.travel_friendships f where (f.actor,f.friend)=(one,other))
    and exists(select 1 from public.travel_friendships f where (f.actor,f.friend)=(other,one))
    and not exists(select 1 from public.travel_blocks b where (b.actor,b.target) in ((one,other),(other,one)))
$$;

create function travel_private.clear_exchange_pair(one uuid,other uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare changed boolean;
declare pairs_removed integer;
begin
  delete from public.travel_friend_requests r where (r.requester,r.recipient) in ((one,other),(other,one));
  changed:=found;
  delete from public.travel_friendships f where (f.actor,f.friend) in ((one,other),(other,one));
  get diagnostics pairs_removed=row_count;
  delete from public.travel_companion_portraits p where (p.owner,p.recipient) in ((one,other),(other,one));
  return changed or pairs_removed>0 or found;
end
$$;

create function public.travel_request_friendship(other uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();
declare token uuid;
begin
  if me is null or other is null or me=other then return null; end if;
  perform travel_private.lock_exchange_pair(me,other);
  if travel_private.is_blocked(other) or travel_private.are_travel_friends(me,other) or
    (select count(*) from public.travel_profiles p where p.id in (me,other))<>2 then return null; end if;
  select r.id into token from public.travel_friend_requests r where (r.requester,r.recipient)=(me,other);
  if found then return token; end if;
  if exists(select 1 from public.travel_friend_requests r where (r.requester,r.recipient)=(other,me)) then return null; end if;
  insert into public.travel_friend_requests(requester,recipient) values(me,other) returning id into token;
  return token;
end
$$;

create function public.travel_respond_friendship(request uuid,accept_request boolean) returns boolean
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();
declare other uuid;
begin
  if me is null or accept_request is null then return false; end if;
  select r.requester into other from public.travel_friend_requests r where r.id=request and r.recipient=me;
  if not found then return false; end if;
  perform travel_private.lock_exchange_pair(me,other);
  if travel_private.is_blocked(other) then return false; end if;
  delete from public.travel_friend_requests r where r.id=request and (r.requester,r.recipient)=(other,me);
  if not found then return false; end if;
  if accept_request then
    insert into public.travel_friendships values(me,other),(other,me) on conflict do nothing;
  end if;
  return true;
end
$$;

create function public.travel_remove_friendship(other uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();
begin
  if me is null or other is null or me=other then return false; end if;
  perform travel_private.lock_exchange_pair(me,other);
  return travel_private.clear_exchange_pair(me,other);
end
$$;

create function travel_private.block_ends_exchange() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  perform travel_private.lock_exchange_pair(new.actor,new.target);
  perform travel_private.clear_exchange_pair(new.actor,new.target);
  return new;
end
$$;

create trigger travel_block_ends_exchange before insert on public.travel_blocks
  for each row execute function travel_private.block_ends_exchange();

-- Only choices used to draw the character may enter a portrait. Version 1 uses
-- the same append-only numeric appearances as saved dress-up records.
create function travel_private.valid_exchange_appearance(look jsonb) returns boolean
language sql immutable set search_path='' as $$
  select case when pg_catalog.jsonb_typeof(look)='object' and look->'design'='2'::jsonb
    and pg_catalog.octet_length(look::text)<=600 then not exists(
      select 1 from pg_catalog.jsonb_each(look-'design') part(key,value)
      where key not in ('face','eyes','brows','nose','mouth','ears','beard','hair','hairColor','skin',
        'outfit','bottom','outer','clothColor','pattern','material','layer','body','height','hat','shoes','glasses','bag','accessory')
      or pg_catalog.jsonb_typeof(value)<>'number' or value::text !~ '^(0|[1-9][0-9]{0,2})$'
    ) else false end
$$;

alter table public.travel_companion_portraits add check (travel_private.valid_exchange_appearance(appearance));

create function travel_private.can_exchange_companion_appearance(item uuid,owner_id uuid,recipient_id uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select travel_private.are_travel_friends(owner_id,recipient_id) and exists (
    select 1 from public.travel_companion_trips t
    where t.id=item and t.moderation='approved' and t.status<>'cancelled'
    and (t.host=owner_id or exists(select 1 from public.travel_companion_seats s where (s.trip_id,s.traveler)=(item,owner_id)))
    and (t.host=recipient_id or exists(select 1 from public.travel_companion_seats s where (s.trip_id,s.traveler)=(item,recipient_id)))
    and not exists(select 1 from public.travel_blocks b where (b.actor,b.target) in
      ((t.host,owner_id),(owner_id,t.host),(t.host,recipient_id),(recipient_id,t.host)))
  )
$$;

create function travel_private.can_read_companion_appearance(item uuid,owner_id uuid,recipient_id uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select owner_id=auth.uid() or (recipient_id=auth.uid() and travel_private.can_exchange_companion_appearance(item,owner_id,recipient_id))
$$;

create function public.travel_share_companion_appearance(item uuid,with_traveler uuid,look jsonb) returns boolean
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();
begin
  if me is null or with_traveler is null or me=with_traveler or not travel_private.valid_exchange_appearance(look) then return false; end if;
  perform travel_private.lock_exchange_pair(me,with_traveler);
  perform 1 from public.travel_companion_trips where id=item for share;
  if not travel_private.can_exchange_companion_appearance(item,me,with_traveler) then return false; end if;
  insert into public.travel_companion_portraits(trip_id,owner,recipient,appearance) values(item,me,with_traveler,look)
  on conflict (trip_id,owner,recipient) do update set appearance=excluded.appearance,shared_at=now();
  return true;
end
$$;

create function public.travel_revoke_companion_appearance(item uuid,with_traveler uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();
begin
  if me is null or with_traveler is null or me=with_traveler then return false; end if;
  perform travel_private.lock_exchange_pair(me,with_traveler);
  delete from public.travel_companion_portraits where (trip_id,owner,recipient)=(item,me,with_traveler);
  return found;
end
$$;

create function public.travel_leave_companion(item uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();
begin
  if me is null then return false; end if;
  perform 1 from public.travel_companion_trips t where t.id=item and t.status='open' for update;
  if not found then return false; end if;
  delete from public.travel_companion_seats where (trip_id,traveler)=(item,me);
  if not found then return false; end if;
  delete from public.travel_companion_portraits where trip_id=item and (owner=me or recipient=me);
  return true;
end
$$;

alter table public.travel_friend_requests enable row level security;
alter table public.travel_companion_portraits enable row level security;
revoke all on public.travel_friend_requests,public.travel_companion_portraits from public,anon,authenticated;
grant select on public.travel_friend_requests,public.travel_companion_portraits to authenticated;
create policy own_travel_friend_requests on public.travel_friend_requests for select to authenticated
  using ((requester=auth.uid() or recipient=auth.uid()) and
    not travel_private.is_blocked(case when requester=auth.uid() then recipient else requester end));
create policy shared_companion_appearance on public.travel_companion_portraits for select to authenticated
  using (travel_private.can_read_companion_appearance(trip_id,owner,recipient));

revoke all on function travel_private.lock_exchange_pair(uuid,uuid),travel_private.are_travel_friends(uuid,uuid),
  travel_private.clear_exchange_pair(uuid,uuid),travel_private.block_ends_exchange(),travel_private.valid_exchange_appearance(jsonb),
  travel_private.can_exchange_companion_appearance(uuid,uuid,uuid),travel_private.can_read_companion_appearance(uuid,uuid,uuid),
  public.travel_request_friendship(uuid),public.travel_respond_friendship(uuid,boolean),public.travel_remove_friendship(uuid),
  public.travel_share_companion_appearance(uuid,uuid,jsonb),public.travel_revoke_companion_appearance(uuid,uuid),
  public.travel_leave_companion(uuid) from public,anon,authenticated;
grant execute on function travel_private.can_read_companion_appearance(uuid,uuid,uuid),
  public.travel_request_friendship(uuid),public.travel_respond_friendship(uuid,boolean),public.travel_remove_friendship(uuid),
  public.travel_share_companion_appearance(uuid,uuid,jsonb),public.travel_revoke_companion_appearance(uuid,uuid),
  public.travel_leave_companion(uuid) to authenticated;

commit;
