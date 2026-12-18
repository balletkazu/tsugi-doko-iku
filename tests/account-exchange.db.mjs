import assert from 'node:assert/strict';
import {readdir,readFile} from 'node:fs/promises';
import {communityHandler} from '../server/community-api.js';

const {PGlite}=await import(process.env.PGLITE_MODULE||'@electric-sql/pglite');
const db=new PGlite();
const uuid=index=>'00000000-0000-4000-8000-'+String(index).padStart(12,'0');
const organizer=uuid(1),companion=uuid(2),visitor=uuid(3),trip=uuid(4);
const accounts=new Map([['host@example.com',[organizer,'主催の旅人']],['friend@example.com',[companion,'おともの旅人']],
  ['visitor@example.com',[visitor,'知り合いの旅人']]]);
const tokenFor=id=>'local-authorization-fixture-token-'+id;
const authenticated=new Map([...accounts.values()].map(([id])=>[tokenFor(id),id]));
const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).format(Date.now());

const fetcher=async(url,{headers,body})=>{
  const path=new URL(url).pathname,data=JSON.parse(body??'{}');
  if(path==='/auth/v1/token'){
    const account=accounts.get(data.email);
    return account&&data.password==='local-fixture'?Response.json({access_token:tokenFor(account[0]),user:{id:account[0]},expires_in:3600}):
      Response.json({}, {status:400});
  }
  const actor=authenticated.get(headers.Authorization?.slice(7));
  if(!actor)return Response.json({}, {status:401});
  if(path==='/auth/v1/user')return Response.json({id:actor});
  if(path==='/auth/v1/logout')return new Response(null,{status:204});
  const rpc=path.match(/^\/rest\/v1\/rpc\/(travel_[a-z_]+)$/)?.[1];
  if(!rpc)throw new Error(`Unexpected PostgREST path ${path}`);
  // PostgREST binds named parameters to a transaction with the logged-in role.
  return db.transaction(async transaction=>{
    await transaction.query("select set_config('request.jwt.claim.sub',$1,true)",[actor]);
    await transaction.exec('set local role authenticated');
    const parameters=Object.keys(data).map((key,index)=>`"${key}" => $${index+1}`).join(',');
    const {rows}=await transaction.query(`select public.${rpc}(${parameters}) as result`,Object.values(data));
    return Response.json(rows[0].result);
  });
};
const handler=communityHandler({env:{TRAVEL_COMMUNITY_ENABLED:'1',TRAVEL_COMMUNITY_URL:'https://fixture.supabase.co',
  TRAVEL_COMMUNITY_PUBLISHABLE_KEY:'sb_publishable_local_fixture_key_for_replay'},fetcher});
const call=async(action,data={},cookie,overrides={})=>{
  const headers={'content-type':'application/json',host:'preview.example.com',origin:'https://preview.example.com',
    'sec-fetch-site':'same-origin','x-travel-action':'1',cookie,...overrides};
  const responseHeaders=new Map();
  let response;
  const res={setHeader:(name,value)=>responseHeaders.set(name,value),end:body=>{response=JSON.parse(body);}};
  await handler({method:'POST',headers,body:{action,data}},res);
  assert.match(responseHeaders.get('Cache-Control'),/private, no-store/);
  return {status:res.statusCode,result:response.result,cookie:responseHeaders.get('Set-Cookie')};
};
async function signIn(email){
  const response=await call('login',{email,password:'local-fixture'});
  assert.equal(response.status,200);
  assert.deepEqual(response.result,{signedIn:true});
  assert.match(response.cookie,/\bSecure; HttpOnly; SameSite=Strict$/);
  const cookie=response.cookie.split(';',1)[0];
  return async(action,data)=>{
    const answer=await call(action,data,cookie);
    assert.equal(answer.status,200,action);
    return answer.result;
  };
}
function asUser(actor,command){
  return db.transaction(async transaction=>{
    await transaction.query("select set_config('request.jwt.claim.sub',$1,true)",[actor]);
    await transaction.exec(actor?'set local role authenticated':'set local role anon');
    return command(transaction);
  });
}

try{
  await db.exec(`create role anon;create role authenticated;create role service_role;
    create schema auth;create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    grant usage on schema auth to authenticated,anon;`);
  for(const [id] of accounts.values())await db.query('insert into auth.users values($1)',[id]);
  const directory=new URL('../database/',import.meta.url);
  for(const file of (await readdir(directory)).filter(file=>/^00[1-9]_.*\.sql$/.test(file)).sort()){
    await db.exec(await readFile(new URL(file,directory),'utf8'));
  }
  for(const [actor,name] of accounts.values())await asUser(actor,tx=>tx.query('insert into travel_profiles(id,display_name) values($1,$2)',[actor,name]));

  assert.equal((await call('exchangeState')).status,401);
  assert.equal((await call('login',{email:'host@example.com',password:'local-fixture'},null,{origin:'https://unrelated.example'})).status,403);
  assert.equal((await call('login',{email:'host@example.com',password:'wrong'})).status,401);
  assert.equal((await call('constructor')).status,400);
  assert.deepEqual((await asUser('',tx=>tx.query('select id from travel_profiles'))).rows,[]);
  assert.deepEqual((await asUser(visitor,tx=>tx.query('select id from travel_profiles'))).rows,[{id:visitor}]);
  await assert.rejects(asUser(visitor,tx=>tx.query('select travel_request_friendship($1)',[organizer])),/permission denied/);

  const hostSession=await signIn('host@example.com');
  const guestSession=await signIn('friend@example.com');
  const visitorSession=await signIn('visitor@example.com');
  const code=await hostSession('exchangeFriendCode',{change:'create'});
  assert.equal(await hostSession('exchangeFriendCode',{change:'create'}),code);
  const replacement=await hostSession('exchangeFriendCode',{change:'renew'});
  assert.notEqual(replacement,code);
  assert.equal(await guestSession('exchangeRequest',{code}),null);
  assert.equal(await hostSession('exchangeRequest',{code:replacement}),null);
  assert.equal((await visitorSession('exchangeState')).code,null);
  assert.equal(await hostSession('exchangeTripCreate',{id:trip,date,prefecture:'JP-16'}),null);
  const request=await guestSession('exchangeRequest',{code:replacement});
  assert.equal(await guestSession('exchangeRequest',{code:replacement}),request);
  assert.deepEqual((await hostSession('exchangeState')).requests,
    [{id:request,person:companion,display_name:'おともの旅人',incoming:true}]);
  assert.deepEqual((await guestSession('exchangeState')).requests,
    [{id:request,person:organizer,display_name:'主催の旅人',incoming:false}]);
  assert.deepEqual((await visitorSession('exchangeState')).requests,[]);
  assert.equal(await visitorSession('exchangeRespond',{id:request,accept:true}),false);
  assert.equal(await hostSession('exchangeRespond',{id:request,accept:true}),true);
  assert.deepEqual((await guestSession('exchangeState')).friends,[{id:organizer,display_name:'主催の旅人'}]);
  const journal=uuid(5),post={id:journal,kind:'journal',title:'雨上がりの景色',body:'旅で見た静かな湖'};
  assert.equal(await hostSession('draft',post),journal);
  assert.equal(await hostSession('draft',post),journal);
  const canRead=actor=>asUser(actor,tx=>tx.query('select id from travel_feed where id=$1',[journal]));
  assert.deepEqual((await canRead(companion)).rows,[]);
  assert.equal(await hostSession('publish',{id:journal,friend:visitor}),null);
  const review=await hostSession('publish',{id:journal,friend:companion});
  assert.match(review,/^[a-f0-9-]{36}$/);
  assert.deepEqual((await canRead(companion)).rows,[]);
  await db.transaction(async tx=>{
    await tx.exec('set local role service_role');
    assert.equal((await tx.query('select travel_review_publication($1,$2,true) as approved',[journal,review])).rows[0].approved,true);
  });
  assert.deepEqual((await canRead(companion)).rows,[{id:journal}]);
  assert.deepEqual((await canRead(visitor)).rows,[]);
  assert.equal(await hostSession('exchangeTripCreate',{id:trip,date,prefecture:'JP-16'}),trip);
  assert.equal(await hostSession('exchangeTripCreate',{id:trip,date,prefecture:'JP-16'}),trip);
  assert.equal(await hostSession('exchangeTripCreate',{id:trip,date,prefecture:'JP-17'}),null);
  assert.deepEqual((await guestSession('exchangeState')).trips,
    [{id:trip,trip_date:date,area_label:'富山県',host_name:'主催の旅人',hosted:false,joined:false,guests:[]}]);
  assert.deepEqual((await visitorSession('exchangeState')).trips,[]);
  assert.equal(await visitorSession('exchangeTripJoin',{id:trip}),false);
  assert.equal(await guestSession('exchangeTripJoin',{id:trip}),true);
  assert.equal(await guestSession('exchangeTripJoin',{id:trip}),true);
  assert.equal((await guestSession('exchangeState')).trips[0].joined,true);
  assert.deepEqual((await hostSession('exchangeState')).trips[0].guests,['おともの旅人']);
  assert.equal(await guestSession('exchangeTripLeave',{id:trip}),true);
  assert.deepEqual((await hostSession('exchangeState')).trips[0].guests,[]);
  assert.equal(await guestSession('exchangeTripJoin',{id:trip}),true);
  await asUser(companion,tx=>tx.query('insert into travel_blocks values($1,$2)',[companion,organizer]));
  assert.deepEqual((await guestSession('exchangeState')).trips,[]);
  assert.deepEqual((await hostSession('exchangeState')).trips[0].guests,[]);
  await asUser(companion,tx=>tx.query('delete from travel_blocks where actor=$1 and target=$2',[companion,organizer]));
  assert.deepEqual((await guestSession('exchangeState')).trips,[]);
  assert.deepEqual((await canRead(companion)).rows,[]);
  assert.equal(await hostSession('withdraw',{id:journal}),true);
  const renewedRequest=await guestSession('exchangeRequest',{code:replacement});
  assert.equal(await hostSession('exchangeRespond',{id:renewedRequest,accept:true}),true);
  assert.equal((await guestSession('exchangeState')).trips[0].joined,false);
  assert.equal(await hostSession('exchangeTripCancel',{id:trip}),true);
  assert.deepEqual((await guestSession('exchangeState')).trips,[]);
  assert.equal(await hostSession('exchangeFriendCode',{change:'revoke'}),null);
  assert.equal(await visitorSession('exchangeRequest',{code:replacement}),null);
  console.log('PASS authenticated exchange API, private code rotation, reciprocal consent, friend-only board, private draft, reviewed friend audience, revocation and block.');
}finally{await db.close();}
