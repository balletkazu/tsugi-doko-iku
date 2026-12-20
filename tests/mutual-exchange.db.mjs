import assert from 'node:assert/strict';
import {readdir,readFile} from 'node:fs/promises';

const {PGlite}=await import(process.env.PGLITE_MODULE||'@electric-sql/pglite');
const db=new PGlite();
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const [host,guest,other]=[1,2,3].map(id);
const query=async(sql,params)=>(await db.query(sql,params)).rows;
const value=async(sql,...params)=>(await query(sql,params))[0]?.result;
const say=async user=>{
  await db.exec('reset role');
  await query("select set_config('request.jwt.claim.sub',$1,false)",[user]);
  await db.exec(user?'set role authenticated':'set role anon');
};
const request=uuid=>value('select travel_request_friendship($1) result',uuid);
const respond=(token,accepted)=>value('select travel_respond_friendship($1,$2) result',token,accepted);
const ownPortraits=()=>query('select owner,recipient,appearance from travel_companion_portraits');

try{
  await db.exec(`create role anon;create role authenticated;create role service_role;
    create schema auth;create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    grant usage on schema auth to authenticated,anon;`);
  for(const user of [host,guest,other])await query('insert into auth.users values ($1)',[user]);
  const directory=new URL('../database/',import.meta.url);
  for(const file of (await readdir(directory)).filter(file=>/^00[1-6]_.*\.sql$/.test(file)).sort()){
    await db.exec(await readFile(new URL(file,directory),'utf8'));
  }
  for(const user of [host,guest,other]){
    await say(user);
    await query('insert into travel_profiles(id,display_name) values($1,$2)',[user,'旅人']);
  }
  await say(host);
  const token=await request(guest);
  assert.ok(token);
  assert.equal(await request(guest),token);
  assert.equal(await respond(token,true),false);
  await assert.rejects(query('insert into travel_friendships values($1,$2)',[host,guest]));
  await say(other);
  assert.deepEqual(await query('select id from travel_friend_requests'),[]);
  assert.equal(await respond(token,true),false);
  await say(guest);
  assert.equal(await request(host),null);
  assert.equal(await respond(token,true),true);
  assert.equal(await respond(token,true),false);
  assert.deepEqual(await query('select friend from travel_friendships'),[{friend:host}]);

  await say(host);
  const trip=await value(`insert into travel_companion_trips(host,trip_date,area_label,audience)
    values($1,(now() at time zone 'Asia/Tokyo')::date,'山あい','friends') returning id result`,host);
  await db.exec('reset role');
  await query("update travel_companion_trips set moderation='approved' where id=$1",[trip]);
  const look={design:2,hair:12,outfit:4,hat:3};
  const share=(who,appearance=look)=>value('select travel_share_companion_appearance($1,$2,$3) result',trip,who,JSON.stringify(appearance));
  await say(host);
  assert.equal(await share(guest),false);
  await say(guest);
  assert.equal(await value('select travel_join_companion($1) result',trip),true);
  await say(host);
  assert.equal(await share(guest,{...look,location:'unshareable'}),false);
  assert.equal(await share(guest,{...look,hat:3.5}),false);
  assert.equal(await share(guest),true);
  assert.equal(await share(other),false);
  await say(guest);
  assert.deepEqual(await ownPortraits(),[{owner:host,recipient:guest,appearance:look}]);
  assert.equal(await value('select travel_revoke_companion_appearance($1,$2) result',trip,host),false);
  await say(other);
  assert.deepEqual(await ownPortraits(),[]);
  await say(null);
  await assert.rejects(ownPortraits());
  await say(host);
  assert.equal(await value('select travel_revoke_companion_appearance($1,$2) result',trip,guest),true);
  assert.equal(await share(guest),true);
  await say(guest);
  assert.equal(await value('select travel_leave_companion($1) result',trip),true);
  assert.deepEqual(await ownPortraits(),[]);
  assert.equal(await value('select travel_join_companion($1) result',trip),true);
  await say(host);
  assert.equal(await share(guest),true);
  await say(guest);
  await query('insert into travel_blocks values($1,$2)',[guest,host]);
  await query('delete from travel_blocks where actor=$1 and target=$2',[guest,host]);
  assert.deepEqual(await ownPortraits(),[]);
  assert.deepEqual(await query('select friend from travel_friendships'),[]);
  await say(host);
  assert.equal(await share(guest),false);
  assert.deepEqual(await ownPortraits(),[]);
  console.log('PASS reciprocal consent, travel participation, appearance field limits, RLS, revocation, departure and blocking.');
}finally{await db.close();}
