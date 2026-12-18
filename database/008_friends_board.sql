-- Private, account-to-account exchange. No public directory or anonymous invitation page.
begin;

create table travel_private.friend_codes (
  owner uuid primary key references public.travel_profiles on delete cascade,
  code uuid not null unique default gen_random_uuid()
);
revoke all on travel_private.friend_codes from public,anon,authenticated;

-- Ending a friendship also removes future friends-only participation. A new
-- friendship does not silently RSVP for either person.
create or replace function travel_private.clear_exchange_pair(one uuid,other uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare changed boolean;
begin
  delete from public.travel_friend_requests r where (r.requester,r.recipient) in ((one,other),(other,one));
  changed:=found;
  delete from public.travel_friendships f where (f.actor,f.friend) in ((one,other),(other,one));
  changed:=changed or found;
  delete from public.travel_companion_portraits p where (p.owner,p.recipient) in ((one,other),(other,one));
  changed:=changed or found;
  delete from public.travel_companion_seats s using public.travel_companion_trips t
    where t.id=s.trip_id and (s.traveler,t.host) in ((one,other),(other,one))
      and t.audience='friends' and t.status='open' and t.trip_date>=(now() at time zone 'Asia/Tokyo')::date;
  return changed or found;
end
$$;

create or replace function public.travel_join_companion(item uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();
declare organizer uuid;
begin
  if me is null then return false; end if;
  select t.host into organizer from public.travel_companion_trips t where t.id=item;
  if not found or organizer=me then return false; end if;
  perform travel_private.lock_exchange_pair(me,organizer);
  return travel_private.reserve_companion_seat(item,me,'manual');
end
$$;

create function public.travel_friend_code(change_code text) returns uuid
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();
declare token uuid;
begin
  if me is null or change_code is null or change_code not in ('create','renew','revoke') then return null; end if;
  if change_code='revoke' then
    delete from travel_private.friend_codes c where c.owner=me;
    return null;
  end if;
  insert into travel_private.friend_codes(owner) values(me)
    on conflict(owner) do update set code=case when change_code='renew'
      then excluded.code else friend_codes.code end
    returning code into token;
  return token;
end
$$;

create function public.travel_request_friend_code(invitation uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare other uuid;
begin
  if auth.uid() is null then return null; end if;
  select c.owner into other from travel_private.friend_codes c where c.code=invitation for share;
  if not found then return null; end if;
  return public.travel_request_friendship(other);
end
$$;

create function public.travel_exchange_connections() returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object(
    'code',(select c.code from travel_private.friend_codes c where c.owner=auth.uid()),
    'friends',coalesce((select jsonb_agg(to_jsonb(f)) from (
      select p.id,p.display_name from public.travel_friendships e
      join public.travel_profiles p on p.id=e.friend
      where e.actor=auth.uid() and travel_private.are_travel_friends(e.actor,e.friend)
      order by p.display_name,p.id limit 100
    ) f),'[]'::jsonb),
    'requests',coalesce((select jsonb_agg(to_jsonb(r)) from (
      select q.id,p.id as person,p.display_name,q.recipient=auth.uid() as incoming
      from public.travel_friend_requests q
      join public.travel_profiles p on p.id=case when q.recipient=auth.uid() then q.requester else q.recipient end
      where auth.uid() in (q.requester,q.recipient) and not travel_private.is_blocked(p.id)
      order by q.created_at desc,q.id limit 100
    ) r),'[]'::jsonb))
$$;

-- Reviewed public offers retain the existing moderation workflow. Here the owner
-- explicitly makes a date and prefecture visible only to already-consenting friends.
create function public.travel_create_friend_trip(item uuid,day date,prefecture text) returns uuid
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();
declare today date:=(now() at time zone 'Asia/Tokyo')::date;
declare created uuid;
declare region_names text[]:=array[
  '北海道','青森県','岩手県','宮城県','秋田県','山形県','福島県','茨城県','栃木県','群馬県',
  '埼玉県','千葉県','東京都','神奈川県','新潟県','富山県','石川県','福井県','山梨県','長野県',
  '岐阜県','静岡県','愛知県','三重県','滋賀県','京都府','大阪府','兵庫県','奈良県','和歌山県',
  '鳥取県','島根県','岡山県','広島県','山口県','徳島県','香川県','愛媛県','高知県','福岡県',
  '佐賀県','長崎県','熊本県','大分県','宮崎県','鹿児島県','沖縄県'];
declare region_name text;
begin
  if me is null or item is null or day is null or day<today or day>today+365 or
    prefecture is null or prefecture !~ '^JP-(0[1-9]|[1-3][0-9]|4[0-7])$' then return null; end if;
  region_name:=region_names[substring(prefecture from 4)::int];
  -- Serialize a host's idempotent retries and simultaneous draft submissions.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(me::text,8));
  select t.id into created from public.travel_companion_trips t
    where t.id=item and t.host=me and t.trip_date=day and t.area_label=region_name
      and t.audience='friends' and t.moderation='approved' and t.status='open';
  if found then return created; end if;
  if not exists(select 1 from public.travel_friendships f where f.actor=me
    and travel_private.are_travel_friends(me,f.friend)) then return null; end if;
  if (select count(*) from public.travel_companion_trips t where t.host=me and t.audience='friends'
     and t.moderation='approved' and t.status='open' and t.trip_date>=today)>=10 then return null; end if;
  insert into public.travel_companion_trips(id,host,trip_date,area_label,audience,moderation)
    values(item,me,day,region_name,'friends','approved') on conflict(id) do nothing returning id into created;
  return created;
end
$$;

create function public.travel_exchange_trips() returns jsonb
language sql stable security invoker set search_path='' as $$
  select coalesce(jsonb_agg(to_jsonb(e)),'[]'::jsonb) from (
    select t.id,t.trip_date,t.area_label,p.display_name as host_name,
      t.host=auth.uid() as hosted, exists(select 1 from public.travel_companion_seats s
        where s.trip_id=t.id and s.traveler=auth.uid()) as joined,
      case when t.host=auth.uid() then coalesce((select jsonb_agg(guest.display_name order by guest.display_name,guest.id)
        from public.travel_companion_seats s join public.travel_profiles guest on guest.id=s.traveler
        where s.trip_id=t.id), '[]'::jsonb) else '[]'::jsonb end as guests
    from public.travel_companion_board t join public.travel_profiles p on p.id=t.host
    where t.audience='friends' and t.trip_date>=(now() at time zone 'Asia/Tokyo')::date
    order by t.trip_date,t.id limit 50
  ) e
$$;

-- There is no directory of unused profiles. A display name is available to
-- its owner, an approved friend, or a reader of that person's shared post.
create function travel_private.exchange_profile_visible(other uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select other=auth.uid() or (not travel_private.is_blocked(other) and (
    travel_private.are_travel_friends(auth.uid(),other) or exists(
      select 1 from public.travel_posts p where p.author=other and p.published_at is not null
        and travel_private.can_view_post(p.id)
    )
  ))
$$;
revoke all on function travel_private.exchange_profile_visible(uuid) from public,anon,authenticated;
grant execute on function travel_private.exchange_profile_visible(uuid) to anon,authenticated;
drop policy travel_profiles_read on public.travel_profiles;
create policy travel_profiles_read on public.travel_profiles for select using(travel_private.exchange_profile_visible(id));

-- The old account-ID function remains available to the code-based RPC owner.
revoke execute on function public.travel_request_friendship(uuid) from authenticated;

revoke all on function public.travel_friend_code(text),public.travel_request_friend_code(uuid),
  public.travel_exchange_connections(),public.travel_create_friend_trip(uuid,date,text),
  public.travel_exchange_trips() from public,anon,authenticated;
grant execute on function public.travel_friend_code(text),public.travel_request_friend_code(uuid),
  public.travel_exchange_connections(),public.travel_create_friend_trip(uuid,date,text),
  public.travel_exchange_trips() to authenticated;

commit;
