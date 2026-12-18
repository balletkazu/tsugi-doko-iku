// Optional PostgreSQL/RLS integration. Set PGLITE_MODULE to an installed PGlite entrypoint.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const {PGlite}=await import(process.env.PGLITE_MODULE||'@electric-sql/pglite');
const db=new PGlite();
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const [author,reader,stranger,reporter,post,photo]=[1,2,3,4,5,6].map(id);
const use=async (role,user='')=>{
  await db.exec('reset role');
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[user]);
  await db.exec({authenticated:'set role authenticated',service_role:'set role service_role',anon:'set role anon'}[role]);
};
const rows=async (sql,args=[])=>(await db.query(sql,args)).rows;
const value=async (sql,args=[])=>Object.values((await rows(sql,args))[0])[0];
const request=audience=>value('select travel_request_publication($1,$2)',[post,audience]);
const withdraw=()=>value('select travel_withdraw_publication($1)',[post]);
const review=(token,approved)=>value('select travel_review_publication($1,$2,$3)',[post,token,approved]);
const moderatorHide=()=>value('select travel_moderator_hide_post($1)',[post]);
const postCount=()=>value('select count(*)::int from travel_posts where id=$1',[post]);
const photoCount=()=>value('select count(*)::int from travel_post_photos where id=$1',[photo]);

try{
  await db.exec(`create role anon;create role authenticated;create role service_role;
    create schema auth;create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    grant usage on schema auth to authenticated,anon;
    insert into auth.users values ('${author}'),('${reader}'),('${stranger}'),('${reporter}');`);
  for(const file of ['001_community.sql','002_community_interaction.sql','003_companion_travel.sql','004_regional_proposals.sql','005_post_publication.sql']){
    await db.exec(await readFile(new URL('../database/'+file,import.meta.url),'utf8'));
  }
  for(const user of [author,reader,stranger,reporter]){
    await use('authenticated',user);
    await db.query("insert into travel_profiles(id,display_name) values($1,'旅人')",[user]);
  }

  await use('authenticated',author);
  await db.query("insert into travel_posts(id,author,kind,title,body) values($1,$2,'journal','旅から帰って','private draft')",[post,author]);
  await db.query('insert into travel_post_photos(id,post_id,position,width,height) values($1,$2,1,100,100)',[photo,post]);
  assert.equal(await request('restricted'),null);
  await db.query('insert into travel_post_viewers(post_id,viewer) values($1,$2)',[post,reader]);
  const first=await request('restricted');
  assert.match(first,/^[a-f0-9-]{36}$/);
  assert.equal(await request('public'),null);
  assert.equal((await db.query("update travel_posts set body='different' where id=$1",[post])).affectedRows,0);
  await assert.rejects(db.query("update travel_post_photos set description='different' where id=$1",[photo]));
  await assert.rejects(db.query('insert into travel_post_viewers(post_id,viewer) values($1,$2)',[post,stranger]));
  await assert.rejects(review(first,true));

  for(const viewer of [reader,stranger]){
    await use('authenticated',viewer);
    assert.equal(await postCount(),0);
    assert.equal(await photoCount(),0);
    assert.equal(await request('public'),null);
    assert.equal(await withdraw(),false);
  }

  await use('authenticated',author);
  assert.equal(await withdraw(),true);
  assert.equal((await db.query("update travel_posts set body='updated draft' where id=$1",[post])).affectedRows,1);
  await db.query("update travel_post_photos set description='reviewed draft' where id=$1",[photo]);
  const second=await request('restricted');
  assert.notEqual(first,second);

  await use('service_role');
  assert.equal(await review(first,true),false);
  assert.equal(await review(second,true),true);
  assert.equal(await review(second,true),false);
  await use('anon');
  assert.equal(await postCount(),0);
  assert.equal(await photoCount(),0);
  await assert.rejects(request('public'));
  await use('authenticated',reader);
  assert.equal(await postCount(),1);
  assert.equal(await photoCount(),1);
  await db.query("insert into travel_reports(actor,post_id,reason) values($1,$2,'内容を確認')",[reader,post]);
  await use('authenticated',stranger);
  assert.equal(await postCount(),0);
  assert.equal(await photoCount(),0);
  assert.equal(await value('select count(*)::int from travel_reports'),0);

  await use('authenticated',author);
  await assert.rejects(db.query('insert into travel_post_viewers(post_id,viewer) values($1,$2)',[post,stranger]));
  await db.query('insert into travel_blocks(actor,target) values($1,$2)',[author,reader]);
  await use('authenticated',reader);
  assert.equal(await postCount(),0);
  assert.equal(await photoCount(),0);
  await use('authenticated',author);
  await db.query('delete from travel_blocks where actor=$1 and target=$2',[author,reader]);
  await db.query('delete from travel_post_viewers where post_id=$1 and viewer=$2',[post,reader]);
  await use('authenticated',reader);
  assert.equal(await postCount(),0);
  assert.equal(await photoCount(),0);
  await use('authenticated',author);
  assert.equal(await withdraw(),true);
  const third=await request('public');
  await use('service_role');
  assert.equal(await review(third,false),true);
  await use('anon');
  assert.equal(await postCount(),0);
  await use('authenticated',author);
  const fourth=await request('public');
  await use('service_role');
  assert.equal(await review(fourth,true),true);
  await use('anon');
  assert.equal(await postCount(),1);
  assert.equal(await photoCount(),1);
  await use('authenticated',stranger);
  await db.query('insert into travel_mutes(actor,target) values($1,$2)',[stranger,author]);
  assert.equal(await value('select count(*)::int from travel_feed'),0);
  assert.equal(await postCount(),1);
  await assert.rejects(moderatorHide());
  await use('service_role');
  assert.equal(await moderatorHide(),true);
  await use('anon');
  assert.equal(await postCount(),0);
  assert.equal(await photoCount(),0);
  await use('authenticated',author);
  assert.equal((await db.query('delete from travel_posts where id=$1',[post])).affectedRows,1);
  console.log('PASS publication review tokens, frozen content, anonymous and restricted readers, photos, moderation, report, mute, block and withdrawal.');
}finally{await db.close();}
