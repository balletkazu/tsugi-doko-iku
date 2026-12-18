-- Apply after the existing publication workflow and reciprocal friendships.
begin;

create function public.travel_request_friend_publication(item uuid,with_friend uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare
  actor_id uuid:=auth.uid();
begin
  if actor_id is null or with_friend is null or actor_id=with_friend then return null; end if;
  perform travel_private.lock_exchange_pair(actor_id,with_friend);
  if not travel_private.are_travel_friends(actor_id,with_friend) then return null; end if;
  perform 1 from public.travel_posts where id=item and author=actor_id and visibility='private'
    and published_at is null and review_token is null for update;
  if not found then return null; end if;
  delete from public.travel_post_viewers where post_id=item;
  insert into public.travel_post_viewers(post_id,viewer) values(item,with_friend);
  return public.travel_request_publication(item,'restricted');
end;
$$;

revoke all on function public.travel_request_friend_publication(uuid,uuid) from public,anon,authenticated;
grant execute on function public.travel_request_friend_publication(uuid,uuid) to authenticated;

-- Blocking a pair removes the existing direct grants. Unblocking does not restore them.
create function travel_private.block_removes_post_grants() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  delete from public.travel_post_viewers v using public.travel_posts p
    where v.post_id=p.id and (p.author,v.viewer) in ((new.actor,new.target),(new.target,new.actor));
  return new;
end;
$$;
revoke all on function travel_private.block_removes_post_grants() from public,anon,authenticated;
create trigger travel_block_removes_post_grants after insert on public.travel_blocks
  for each row execute function travel_private.block_removes_post_grants();

commit;
