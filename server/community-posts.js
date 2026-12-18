const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const kinds = new Set(['photo','journal','booklet']);
const postColumns = 'id,author,kind,title,body,visibility,moderation,requested_visibility,created_at,published_at';
const invalid = () => Object.assign(new Error('Invalid community input'),{status:400});
function identifier(value){
  if(typeof value!=='string'||!uuid.test(value))throw invalid();
  return value.toLowerCase();
}
export function field(value,max,min=0){
  if(typeof value!=='string')throw invalid();
  const text=value.trim();
  if(text.length<min||text.length>max||text.includes('\0'))throw invalid();
  return text;
}
const rpc=(db,name,body)=>db('rpc/'+name,{method:'POST',body});
function checkedPhoto(value){
  if(value==null)return {};
  const {jpeg,width,height,alt}=value;
  if(typeof jpeg!=='string'||jpeg.length>327680||!/^\/9j\/[A-Za-z0-9+/]*={0,2}$/.test(jpeg)||jpeg.length%4||
    !Number.isInteger(width)||!Number.isInteger(height)||Math.min(width,height)<1||Math.max(width,height)>1600)throw invalid();
  return {jpeg,width,height,alt:field(alt??'',160)};
}

async function timeline(db,user){
  const [profile]=await db('travel_profiles?select=display_name&id=eq.'+user.id);
  if(!profile)return {profile:null};
  const [feed,drafts,friends,reactions,blocks]=await Promise.all([
    db(`travel_feed?select=${postColumns}&author=neq.${user.id}&order=published_at.desc,id.desc&limit=20`),
    db(`travel_posts?select=${postColumns}&author=eq.${user.id}&order=created_at.desc,id.desc&limit=20`),
    db('travel_friendships?select=friend&actor=eq.'+user.id+'&limit=100'),
    db('travel_reactions?select=post_id&actor=eq.'+user.id+'&kind=eq.thanks&limit=300'),
    db('travel_blocks?select=target&actor=eq.'+user.id+'&limit=100')
  ]);
  const authors=[...new Set([...feed.map(post=>post.author),...friends.map(row=>row.friend)])];
  const people=authors.length?await db('travel_profiles?select=id,display_name&id=in.('+authors.map(identifier).join(',')+')'):[];
  const names=Object.fromEntries(people.map(person=>[person.id,person.display_name]));
  const postIds=[...feed,...drafts].map(post=>identifier(post.id));
  const photos=postIds.length?await db('travel_post_photos?select=post_id,description&is_cover=eq.true&post_id=in.('+postIds.join(',')+')'):[];
  const captions=new Map(photos.map(photo=>[photo.post_id,photo.description]));
  const thanked=new Set(reactions.map(row=>row.post_id));
  const cards=posts=>posts.map(({review_token,...post})=>({...post,name:names[post.author]??profile.display_name,
    photo:captions.has(post.id),alt:captions.get(post.id),thanked:thanked.has(post.id)}));
  return {profile:profile.display_name,feed:cards(feed.filter(post=>Object.hasOwn(names,post.author))),drafts:cards(drafts),
    friends:friends.filter(row=>Object.hasOwn(names,row.friend)).map(row=>({id:row.friend,name:names[row.friend]})),blocks:blocks.map(row=>row.target)};
}

export const postActions = {
  timeline,
  async profile(db,user,data){
    const display_name=field(data.name,60,1);
    await db('travel_profiles?on_conflict=id',{method:'POST',prefer:'resolution=ignore-duplicates,return=minimal',body:{id:user.id,display_name}});
    return db('travel_profiles?id=eq.'+user.id,{method:'PATCH',prefer:'return=minimal',body:{display_name}});
  },
  draft(db,_user,data){
    if(!kinds.has(data.kind))throw invalid();
    const photo=checkedPhoto(data.photo);
    if(data.kind==='photo'&&!photo.jpeg)throw invalid();
    return rpc(db,'travel_create_draft',{draft_id:identifier(data.id),post_kind:data.kind,post_title:field(data.title,100,1),
      post_body:field(data.body,4000),photo_base64:photo.jpeg??null,photo_width:photo.width??null,
      photo_height:photo.height??null,photo_alt:photo.alt??''});
  },
  photo:(db,_user,data)=>rpc(db,'travel_read_post_photo',{item:identifier(data.id)}),
  publish(db,_user,data){
    const item=identifier(data.id);
    return data.friend===null?rpc(db,'travel_request_publication',{item,audience:'public'}):
      rpc(db,'travel_request_friend_publication',{item,with_friend:identifier(data.friend)});
  },
  withdraw:(db,_user,data)=>rpc(db,'travel_withdraw_publication',{item:identifier(data.id)}),
  deleteDraft:(db,user,data)=>db('travel_posts?id=eq.'+identifier(data.id)+'&author=eq.'+user.id+
    '&visibility=eq.private&review_token=is.null',{method:'DELETE',prefer:'return=minimal'}),
  reaction(db,user,data){
    const post_id=identifier(data.id),actor=user.id,kind='thanks';
    if(typeof data.active!=='boolean')throw invalid();
    return data.active?db('travel_reactions',{method:'POST',prefer:'resolution=ignore-duplicates,return=minimal',body:{post_id,actor,kind}}):
      db(`travel_reactions?post_id=eq.${post_id}&actor=eq.${actor}&kind=eq.thanks`,{method:'DELETE',prefer:'return=minimal'});
  },
  report:(db,user,data)=>db('travel_reports?on_conflict=actor,post_id',{method:'POST',prefer:'resolution=ignore-duplicates,return=minimal',
    body:{post_id:identifier(data.id),actor:user.id,reason:field(data.reason,500,1)}}),
  block(db,user,data){
    const target=identifier(data.id),actor=user.id;
    if(target===actor||typeof data.active!=='boolean')throw invalid();
    return data.active?db('travel_blocks',{method:'POST',prefer:'resolution=ignore-duplicates,return=minimal',body:{actor,target}}):
      db(`travel_blocks?target=eq.${target}&actor=eq.${actor}`,{method:'DELETE',prefer:'return=minimal'});
  }
};
