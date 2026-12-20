-- Owner-only copies of user-selected text. These rows never join the social feed.
begin;

-- A revision is never reused, including after deletion and re-creation of a copy.
create sequence travel_private.notebook_copy_revision as integer;
revoke all on sequence travel_private.notebook_copy_revision from public,anon,authenticated;

create table travel_private.notebook_copies (
  owner uuid not null references auth.users on delete cascade,
  item uuid not null,
  kind text not null check (kind in ('trip','journal')),
  revision integer not null check (revision > 0),
  contents jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (owner,kind,item)
);
alter table travel_private.notebook_copies enable row level security;
revoke all on travel_private.notebook_copies from public,anon,authenticated;

create function travel_private.valid_notebook_copy(payload jsonb) returns boolean
language plpgsql immutable set search_path='' as $$
declare key text;
declare limit_chars integer;
declare letter_date text;
begin
  if payload is null or jsonb_typeof(payload)<>'object' or octet_length(payload::text)>30000
     or payload-array['title','date','place','body','transport','mood']<>'{}'::jsonb then return false; end if;
  for key,limit_chars in select * from (values ('title',100),('date',10),('place',120),('body',4000),('transport',2000),('mood',30)) v loop
    if jsonb_typeof(payload->key) is distinct from 'string' or char_length(payload->>key)>limit_chars then return false; end if;
  end loop;
  letter_date:=payload->>'date';
  if letter_date<>'' then
    if letter_date !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then return false; end if;
    perform letter_date::date;
  end if;
  return char_length(btrim(payload->>'title'))>0;
exception when datetime_field_overflow or invalid_datetime_format then return false;
end
$$;

create function public.travel_notebook_copies() returns table(item uuid,kind text,revision integer,contents jsonb,updated_at timestamptz)
language sql stable security definer set search_path='' as $$
  select c.item,c.kind,c.revision,c.contents,c.updated_at from travel_private.notebook_copies c
    where c.owner=auth.uid() order by c.updated_at desc,c.kind,c.item limit 60
$$;

create function public.travel_save_notebook_copy(target uuid,entry_kind text,expected integer,payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();
declare stored travel_private.notebook_copies%rowtype;
begin
  if actor is null or target is null or entry_kind is null or entry_kind not in ('trip','journal')
    or expected is null or expected<0 or not travel_private.valid_notebook_copy(payload)
    or (entry_kind='journal' and payload->>'transport'<>'') or (entry_kind='trip' and payload->>'mood'<>'') then
    return jsonb_build_object('status','invalid');
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(actor::text,10));
  select * into stored from travel_private.notebook_copies where owner=actor and kind=entry_kind and item=target;
  if found then
    if stored.contents=payload then return jsonb_build_object('status','saved','revision',stored.revision); end if;
    if expected<>stored.revision then return jsonb_build_object('status','conflict'); end if;
    update travel_private.notebook_copies set contents=payload,revision=nextval('travel_private.notebook_copy_revision'),updated_at=clock_timestamp()
      where owner=actor and kind=entry_kind and item=target returning * into stored;
  else
    if expected<>0 then return jsonb_build_object('status','conflict'); end if;
    if (select count(*) from travel_private.notebook_copies where owner=actor)>=60 then return jsonb_build_object('status','full'); end if;
    insert into travel_private.notebook_copies(owner,item,kind,revision,contents)
      values(actor,target,entry_kind,nextval('travel_private.notebook_copy_revision'),payload) returning * into stored;
  end if;
  return jsonb_build_object('status','saved','revision',stored.revision);
end
$$;

create function public.travel_delete_notebook_copy(target uuid,entry_kind text,expected integer) returns boolean
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();
begin
  if actor is null then return false; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(actor::text,10));
  delete from travel_private.notebook_copies where owner=actor and item=target and kind=entry_kind and revision=expected;
  return found;
end
$$;

revoke all on function travel_private.valid_notebook_copy(jsonb),public.travel_notebook_copies(),
  public.travel_save_notebook_copy(uuid,text,integer,jsonb),public.travel_delete_notebook_copy(uuid,text,integer) from public,anon,authenticated;
grant execute on function public.travel_notebook_copies(),public.travel_save_notebook_copy(uuid,text,integer,jsonb),
  public.travel_delete_notebook_copy(uuid,text,integer) to authenticated;

commit;
