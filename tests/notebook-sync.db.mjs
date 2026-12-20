import assert from 'node:assert/strict';
import {readdir,readFile} from 'node:fs/promises';
import {communityHandler} from '../server/community-api.js';

const {PGlite}=await import(process.env.PGLITE_MODULE??'@electric-sql/pglite');
const db=new PGlite();
const uuid=index=>'00000000-0000-4000-8000-'+String(index).padStart(12,'0');
const [owner,other,record]=[1,2,3].map(uuid);
const contents={title:'雨あがりの立山',date:'2026-12-18',place:'室堂',body:'池に雲が映っていた。',transport:'バス',mood:''};
const tokens=new Map([owner,other].map(id=>['local-notebook-authorization-fixture-'+id,id]));
async function asUser(actor,operation){
  return db.transaction(async tx=>{
    await tx.query("select set_config('request.jwt.claim.sub',$1,true)",[actor]);
    await tx.exec(actor?'set local role authenticated':'set local role anon');
    return operation(tx);
  });
}
const fetcher=async(url,{headers,body})=>{
  const actor=tokens.get(headers.Authorization?.slice(7));
  if(!actor)return Response.json({}, {status:401});
  if(new URL(url).pathname==='/auth/v1/user')return Response.json({id:actor});
  const args=JSON.parse(body);
  const path=new URL(url).pathname;
  return asUser(actor,async tx=>{
    if(path==='/rest/v1/rpc/travel_notebook_copies')return Response.json((await tx.query('select * from travel_notebook_copies()')).rows);
    if(path==='/rest/v1/rpc/travel_save_notebook_copy')return Response.json((await tx.query(
      'select travel_save_notebook_copy($1,$2,$3,$4) as result',[args.target,args.entry_kind,args.expected,args.payload])).rows[0].result);
    if(path==='/rest/v1/rpc/travel_delete_notebook_copy')return Response.json((await tx.query(
      'select travel_delete_notebook_copy($1,$2,$3) as result',[args.target,args.entry_kind,args.expected])).rows[0].result);
    throw new Error('Unexpected path');
  });
};
const handle=communityHandler({env:{TRAVEL_COMMUNITY_ENABLED:'1',TRAVEL_COMMUNITY_URL:'https://notebook-fixture.supabase.co',
  TRAVEL_COMMUNITY_PUBLISHABLE_KEY:'sb_publishable_notebook_fixture_key'},fetcher});
async function call(actor,action,data={},expected=200){
  let body;
  const headers=new Map(),token=[...tokens].find(([,id])=>id===actor)?.[0];
  const response={setHeader:(name,value)=>headers.set(name,value),end:value=>{body=JSON.parse(value);}};
  await handle({method:'POST',headers:{host:'preview.example.com',origin:'https://preview.example.com','content-type':'application/json',
    'x-travel-action':'1',cookie:token?'__Host-tsugi-community='+token:''},body:{action,data}},response);
  assert.equal(response.statusCode,expected,JSON.stringify(body));
  assert.match(headers.get('Cache-Control'),/private, no-store/);
  return body.result;
}
const save=(actor,revision,payload=contents)=>call(actor,'syncSave',{item:record,kind:'trip',revision,contents:payload});
try{
  await db.exec(`create role anon;create role authenticated;create role service_role;
    create schema auth;create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    grant usage on schema auth to authenticated,anon;`);
  for(const actor of [owner,other])await db.query('insert into auth.users values($1)',[actor]);
  const migrations=new URL('../database/',import.meta.url);
  for(const file of (await readdir(migrations)).filter(file=>/^0(?:0[1-9]|10)_.*\.sql$/.test(file)).sort()){
    await db.exec(await readFile(new URL(file,migrations),'utf8'));
  }
  await call(null,'syncList',{},401);
  assert.deepEqual(await call(owner,'syncList'),[]);
  const withPrivateDetails={...contents,photos:['binary'],location:{lat:36,lon:137},journey:{id:'example'}};
  assert.deepEqual(await save(owner,0,withPrivateDetails),{status:'saved',revision:1});
  assert.deepEqual(await save(owner,0),{status:'saved',revision:1});
  const [sameAccount]=await call(owner,'syncList');
  assert.deepEqual(sameAccount.contents,contents);
  assert.deepEqual(await call(other,'syncList'),[]);
  assert.equal(await call(other,'syncRemove',{item:record,kind:'trip',revision:1}),false);
  assert.deepEqual(await save(other,1),{status:'conflict'});
  assert.deepEqual(await save(owner,0,{...contents,body:'別の版'}),{status:'conflict'});
  assert.deepEqual(await save(owner,1,{...contents,body:'短く書き直した。'}),{status:'saved',revision:2});
  assert.equal(await call(owner,'syncRemove',{item:record,kind:'trip',revision:1}),false);
  assert.equal(await call(owner,'syncRemove',{item:record,kind:'trip',revision:2}),true);
  assert.deepEqual(await call(owner,'syncList'),[]);
  assert.deepEqual(await save(owner,0,{...contents,body:'新しい控え。'}),{status:'saved',revision:3});
  assert.deepEqual(await save(owner,2,{...contents,body:'古い端末の差分。'}),{status:'conflict'});
  assert.equal(await call(owner,'syncRemove',{item:record,kind:'trip',revision:2}),false);
  assert.equal((await call(owner,'syncList'))[0].contents.body,'新しい控え。');
  await assert.rejects(asUser(owner,tx=>tx.query('select * from travel_private.notebook_copies')),/permission denied/);
  await assert.rejects(asUser('',tx=>tx.query('select * from travel_notebook_copies()')),/permission denied/);
  const direct=(payload)=>asUser(owner,async tx=>(await tx.query('select travel_save_notebook_copy($1,$2,0,$3) as result',[record,'trip',payload])).rows[0].result);
  assert.deepEqual(await direct(withPrivateDetails),{status:'invalid'});
  assert.deepEqual(await direct({...contents,date:'2026-02-30'}),{status:'invalid'});
  assert.deepEqual(await direct({...contents,title:''}),{status:'invalid'});
  await db.query('delete from auth.users where id=$1',[owner]);
  assert.deepEqual(await call(owner,'syncList'),[]);
  console.log('PASS notebook sync owner isolation, idempotent save, revisions, explicit update/delete and field allowlist.');
}finally{await db.close();}
