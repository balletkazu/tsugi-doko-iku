-- Bounded, private JPEG storage for the first connected community pilot.
begin;

create table travel_private.post_photo_content (
  post_id uuid primary key references public.travel_posts on delete cascade,
  photo_id uuid not null unique references public.travel_post_photos on delete cascade,
  jpeg bytea not null check (octet_length(jpeg) between 1 and 245760)
);
alter table travel_private.post_photo_content enable row level security;
revoke all on travel_private.post_photo_content from public,anon,authenticated;

-- Match the 8-bit baseline JPEGs produced from the decoded pixels by the web client.
-- Only the optional JFIF header without a thumbnail can carry application metadata.
create function travel_private.is_pilot_jpeg(jpeg bytea,width integer,height integer) returns boolean
language plpgsql immutable strict set search_path='' as $$
declare
  size integer := octet_length(jpeg);
  cursor_byte integer := 2;
  marker integer;
  segment_length integer;
  saw_frame boolean := false;
  saw_scan boolean := false;
begin
  if size<30 or size>245760 or width not between 1 and 1600 or height not between 1 and 1600
      or substring(jpeg from 1 for 2)<>decode('ffd8','hex') then
    return false;
  end if;

  while cursor_byte+1<size loop
    if get_byte(jpeg,cursor_byte)<>255 then
      return false;
    end if;
    marker:=get_byte(jpeg,cursor_byte+1);
    cursor_byte:=cursor_byte+2;
    if cursor_byte+1>=size then
      return false;
    end if;
    segment_length:=get_byte(jpeg,cursor_byte)*256+get_byte(jpeg,cursor_byte+1);
    if segment_length<2 or cursor_byte+segment_length>=size then
      return false;
    end if;

    if marker=224 then
      if cursor_byte<>4 or segment_length<>16 or substring(jpeg from cursor_byte+3 for 5)<>decode('4a46494600','hex')
          or get_byte(jpeg,cursor_byte+14)<>0 or get_byte(jpeg,cursor_byte+15)<>0 then
        return false;
      end if;
    elsif marker=192 then
      if saw_frame or segment_length<>17 or get_byte(jpeg,cursor_byte+2)<>8
          or get_byte(jpeg,cursor_byte+3)*256+get_byte(jpeg,cursor_byte+4)<>height
          or get_byte(jpeg,cursor_byte+5)*256+get_byte(jpeg,cursor_byte+6)<>width
          or get_byte(jpeg,cursor_byte+7)<>3 then
        return false;
      end if;
      saw_frame:=true;
    elsif marker=218 then
      if not saw_frame or segment_length<>12 or get_byte(jpeg,cursor_byte+2)<>3 then
        return false;
      end if;
      saw_scan:=true;
    elsif marker not in (196,219,221) then
      return false;
    end if;

    cursor_byte:=cursor_byte+segment_length;
    exit when saw_scan;
  end loop;

  if not saw_scan or cursor_byte+2>=size then
    return false;
  end if;

  -- Reject trailing bytes and additional headers after the scan, including late APP/COM markers.
  while cursor_byte+1<size loop
    if get_byte(jpeg,cursor_byte)<>255 then
      cursor_byte:=cursor_byte+1;
      continue;
    end if;
    marker:=get_byte(jpeg,cursor_byte+1);
    if marker=217 then
      return cursor_byte+2=size;
    end if;
    if marker<>0 and marker not between 208 and 215 then
      return false;
    end if;
    cursor_byte:=cursor_byte+2;
  end loop;
  return false;
end;
$$;

create function public.travel_create_draft(draft_id uuid,post_kind text,post_title text,post_body text,
  photo_base64 text,photo_width integer,photo_height integer,photo_alt text) returns uuid
language plpgsql security definer set search_path='' as $$
declare
  account uuid := auth.uid();
  draft_title text := btrim(post_title);
  draft_body text := coalesce(post_body,'');
  caption text := btrim(coalesce(photo_alt,''));
  contents bytea;
  saved_post uuid;
  saved_photo uuid;
begin
  if account is null or draft_id is null or post_kind is null or post_kind not in ('photo','journal','booklet')
      or draft_title is null or char_length(draft_title) not between 1 and 100
      or char_length(draft_body)>4000 or char_length(caption)>160 then
    raise exception using errcode='22023',message='Invalid draft.';
  end if;

  if photo_base64 is not null then
    if octet_length(photo_base64)>327680 or not (photo_base64 collate "C" ~ '^[A-Za-z0-9+/]+={0,2}$')
        or photo_width is null or photo_height is null then
      raise exception using errcode='22023',message='Invalid JPEG.';
    end if;
    contents:=decode(photo_base64,'base64');
    if not travel_private.is_pilot_jpeg(contents,photo_width,photo_height) then
      raise exception using errcode='22023',message='Invalid JPEG.';
    end if;
  elsif post_kind='photo' or photo_width is not null or photo_height is not null or caption<>'' then
    raise exception using errcode='22023',message='Photo data is missing.';
  end if;

  insert into public.travel_posts(id,author,kind,title,body)
    values(draft_id,account,post_kind,draft_title,draft_body)
    on conflict(id) do nothing returning id into saved_post;

  if saved_post is null then
    select p.id into saved_post from public.travel_posts p
      left join travel_private.post_photo_content c on c.post_id=p.id
      left join public.travel_post_photos f on f.id=c.photo_id
      where p.id=draft_id and p.author=account and p.kind=post_kind
        and p.title=draft_title and p.body=draft_body and c.jpeg is not distinct from contents
        and f.width is not distinct from photo_width and f.height is not distinct from photo_height
        and coalesce(f.description,'')=caption;
    if saved_post is null then
      raise exception using errcode='22023',message='That draft could not be saved.';
    end if;
    return saved_post;
  end if;

  if contents is not null then
    insert into public.travel_post_photos(post_id,position,is_cover,description,width,height)
      values(saved_post,1,true,caption,photo_width,photo_height) returning id into saved_photo;
    insert into travel_private.post_photo_content(post_id,photo_id,jpeg) values(saved_post,saved_photo,contents);
  end if;
  return saved_post;
end;
$$;

create function public.travel_read_post_photo(item uuid) returns text
language sql stable security definer set search_path='' as $$
  select replace(encode(c.jpeg,'base64'),chr(10),'') from travel_private.post_photo_content c
  where c.post_id=item and auth.uid() is not null and travel_private.can_view_post(item)
$$;

revoke all on function travel_private.is_pilot_jpeg(bytea,integer,integer),
  public.travel_create_draft(uuid,text,text,text,text,integer,integer,text),
  public.travel_read_post_photo(uuid) from public,anon,authenticated;
grant execute on function public.travel_create_draft(uuid,text,text,text,text,integer,integer,text),
  public.travel_read_post_photo(uuid) to authenticated;

commit;
