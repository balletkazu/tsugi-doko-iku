import {postActions,field} from './community-posts.js';
import {exchangeActions} from './community-exchange.js';
import {syncActions} from './community-sync.js';

const sessionCookie='__Host-tsugi-community';
const maxBody=360000;
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const sessionToken=/^[A-Za-z0-9._~-]{40,3600}$/;
const actions={...postActions,...exchangeActions,...syncActions};
const failure=(status)=>Object.assign(new Error('Community request failed'),{status});
const plainObject=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);

export function communitySettings(env){
  const url=env.TRAVEL_COMMUNITY_URL?.trim(),key=env.TRAVEL_COMMUNITY_PUBLISHABLE_KEY?.trim();
  return env.TRAVEL_COMMUNITY_ENABLED==='1'&&/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url??'')&&
    /^sb_publishable_[A-Za-z0-9_-]{20,100}$/.test(key??'')?{url,key}:null;
}

function writeCookie(res,token,age){
  res.setHeader('Set-Cookie',`${sessionCookie}=${token}; Path=/; Max-Age=${age}; Secure; HttpOnly; SameSite=Strict`);
}
function readToken(req){
  const values=String(req.headers.cookie??'').split(';').map(cookie=>cookie.trim());
  const found=values.find(cookie=>cookie.startsWith(sessionCookie+'='))?.slice(sessionCookie.length+1);
  return sessionToken.test(found??'')?found:null;
}
async function jsonBody(req){
  if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']??''))throw failure(415);
  if(Number(req.headers['content-length'])>maxBody)throw failure(413);
  let source=req.body;
  if(source===undefined){
    const chunks=[];
    let size=0;
    for await(const chunk of req){
      size+=Buffer.byteLength(chunk);
      if(size>maxBody)throw failure(413);
      chunks.push(Buffer.from(chunk));
    }
    source=Buffer.concat(chunks);
  }
  const json=typeof source==='string'||Buffer.isBuffer(source)?source.toString():JSON.stringify(source);
  if(!json||Buffer.byteLength(json)>maxBody)throw failure(413);
  let body;
  try{body=JSON.parse(json);}catch{throw failure(400);}
  if(!plainObject(body)||typeof body.action!=='string'||!plainObject(body.data??{}))throw failure(400);
  return {action:body.action,data:body.data??{}};
}

function remote(settings,fetcher){
  return async(path,{method='GET',body,prefer,token}={})=>{
    const headers={apikey:settings.key,Accept:'application/json'};
    if(body!==undefined)headers['Content-Type']='application/json';
    if(token)headers.Authorization='Bearer '+token;
    if(prefer)headers.Prefer=prefer;
    let result;
    try{
      result=await fetcher(settings.url+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),
        signal:AbortSignal.timeout(10000),redirect:'error',cache:'no-store'});
    }catch{throw failure(502);}
    if(!result.ok)throw failure(result.status);
    if(result.status===204||!(result.headers.get('Content-Type')??'').includes('json'))return null;
    try{return await result.json();}catch{throw failure(502);}
  };
}

export function communityHandler({env=process.env,fetcher=fetch}={}){
  return async(req,res)=>{
    res.setHeader('Cache-Control','private, no-store, max-age=0');
    res.setHeader('Content-Type','application/json; charset=utf-8');
    res.setHeader('X-Content-Type-Options','nosniff');
    const send=(status,data)=>{res.statusCode=status;res.end(JSON.stringify(data));};
    if(req.method!=='POST'){
      res.setHeader('Allow','POST');
      return send(405,{error:'method'});
    }
    const origin=req.headers.origin,site=req.headers['sec-fetch-site'];
    if(typeof origin!=='string'||origin!==`https://${req.headers.host}`||(site&&site!=='same-origin')||req.headers['x-travel-action']!=='1')
      return send(403,{error:'origin'});
    const settings=communitySettings(env);
    if(!settings)return send(503,{error:'unavailable'});
    const sendRemote=remote(settings,fetcher);
    const token=readToken(req);
    let action;
    try{
      const body=await jsonBody(req);
      action=body.action;
      const data=body.data;
      if(action==='session'&&!token)return send(200,{result:{signedIn:false}});
      if(action==='login'){
        const email=field(data.email,254,3),password=data.password;
        if(!email.includes('@')||typeof password!=='string'||password.length<1||password.length>256)throw failure(400);
        const result=await sendRemote('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});
        if(!sessionToken.test(result?.access_token??'')||!uuid.test(result?.user?.id??'')||!Number.isFinite(result.expires_in))throw failure(502);
        writeCookie(res,result.access_token,Math.max(1,Math.min(3600,Math.floor(result.expires_in))));
        return send(200,{result:{signedIn:true}});
      }
      if(action==='logout'){
        writeCookie(res,'',0);
        if(token)await sendRemote('/auth/v1/logout?scope=local',{method:'POST',token}).catch(()=>{});
        return send(200,{result:{signedIn:false}});
      }
      if(action!=='session'&&!Object.hasOwn(actions,action))throw failure(400);
      if(!token)throw failure(401);
      const user=await sendRemote('/auth/v1/user',{token});
      if(!uuid.test(user?.id??''))throw failure(401);
      const actor={id:user.id.toLowerCase()};
      if(action==='session')return send(200,{result:{signedIn:true}});
      const db=(path,options)=>sendRemote('/rest/v1/'+path,{...options,token});
      return send(200,{result:(await actions[action](db,actor,data))??null});
    }catch(error){
      let status=Number(error.status)||500;
      if(action==='login'&&(status===400||status===401||status===422))return send(401,{error:'sign-in'});
      if(status===401){
        writeCookie(res,'',0);
        if(action==='session')return send(200,{result:{signedIn:false}});
      }
      if(![400,401,403,404,409,413,415,422,429,502,503].includes(status))status=502;
      return send(status,{error:status===401?'session':status===429?'rate':status>=500?'connection':'request'});
    }
  };
}
