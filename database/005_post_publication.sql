-- Apply after 001–004 to an approved staging project. No service is connected here.
begin;

alter table public.travel_posts
  add column review_token uuid,
  add column requested_visibility text check (requested_visibility in ('restricted','public')),
  add constraint travel_posts_review_state check (
    (review_token is null and requested_visibility is null) or
    (review_token is not null and requested_visibility is not null and visibility='private'
      and moderation='pending' and published_at is null));

-- Owners can edit drafts after withdrawal. A review always covers one frozen version of the content.
drop policy travel_post_edit on public.travel_posts;
create policy travel_post_edit on public.travel_posts for update to authenticated
  using (author=auth.uid() and published_at is null and review_token is null)
  with check (author=auth.uid() and published_at is null and review_token is null);

-- Serialize photo edits with review requests so a photo cannot change under a pending review.
-- The trigger also catches writes from clients that started before the review transaction committed.
create function travel_private.guard_post_photo() returns trigger
language plpgsql security definer set search_path='' as $$
declare
  target uuid;
  frozen boolean;
begin
  if tg_op='UPDATE' and new.post_id<>old.post_id then
    raise exception 'Remove the photo before attaching it to another draft.';
  end if;
  target:=case when tg_op='DELETE' then old.post_id else new.post_id end;
  select p.published_at is not null or p.review_token is not null into frozen
    from public.travel_posts p where p.id=target for update;
  if frozen then
    raise exception 'Withdraw the post before changing its photos.';
  end if;
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function travel_private.guard_post_photo() from public,anon,authenticated;
create trigger travel_post_photo_review before insert or update or delete on public.travel_post_photos
  for each row execute function travel_private.guard_post_photo();

-- Freeze new grants at the same review boundary. A viewer may be removed immediately.
create function travel_private.guard_post_viewer() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  perform 1 from public.travel_posts p where p.id=new.post_id
    and p.published_at is null and p.review_token is null for update;
  if not found then
    raise exception 'Withdraw the post before adding viewers.';
  end if;
  return new;
end;
$$;
revoke all on function travel_private.guard_post_viewer() from public,anon,authenticated;
create trigger travel_post_viewer_review before insert on public.travel_post_viewers
  for each row execute function travel_private.guard_post_viewer();

create function public.travel_request_publication(item uuid,audience text) returns uuid
language plpgsql security definer set search_path='' as $$
declare
  token uuid;
begin
  if audience is null or audience not in ('public','restricted') then
    return null;
  end if;
  update public.travel_posts p
    set review_token=gen_random_uuid(),requested_visibility=audience,moderation='pending'
    where p.id=item and p.author=auth.uid() and p.visibility='private'
      and p.published_at is null and p.review_token is null
      and (audience='public' or exists(select 1 from public.travel_post_viewers v where v.post_id=p.id))
    returning p.review_token into token;
  return token;
end;
$$;

create function public.travel_withdraw_publication(item uuid) returns boolean
language sql security definer set search_path='' as $$
  with withdrawn as (
    update public.travel_posts
      set visibility='private',moderation='pending',published_at=null,review_token=null,requested_visibility=null
      where id=item and author=auth.uid() returning id
  )
  select exists(select 1 from withdrawn)
$$;

create function public.travel_review_publication(item uuid,token uuid,approved boolean) returns boolean
language sql security definer set search_path='' as $$
  with reviewed as (
    update public.travel_posts p
      set visibility=case when approved then p.requested_visibility else 'private' end,
          moderation=case when approved then 'approved' else 'hidden' end,
          published_at=case when approved then clock_timestamp() end,
          review_token=null,requested_visibility=null
      where p.id=item and p.review_token=token and p.visibility='private'
        and p.moderation='pending' and p.published_at is null and approved is not null
      returning id
  )
  select exists(select 1 from reviewed)
$$;

create function public.travel_moderator_hide_post(item uuid) returns boolean
language sql security definer set search_path='' as $$
  with hidden as (
    update public.travel_posts
      set visibility='private',moderation='hidden',published_at=null,review_token=null,requested_visibility=null
      where id=item returning id
  )
  select exists(select 1 from hidden)
$$;

revoke all on function public.travel_request_publication(uuid,text),
  public.travel_withdraw_publication(uuid),
  public.travel_review_publication(uuid,uuid,boolean),
  public.travel_moderator_hide_post(uuid) from public,anon,authenticated;
grant execute on function public.travel_request_publication(uuid,text),
  public.travel_withdraw_publication(uuid) to authenticated;
grant execute on function public.travel_review_publication(uuid,uuid,boolean),
  public.travel_moderator_hide_post(uuid) to service_role;

commit;
