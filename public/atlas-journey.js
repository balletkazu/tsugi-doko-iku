import {escapeHtml as e} from './core.js';
import {dayTripUrl} from './day-trip.js';
import {journeyModes} from './journey-modes.js';
import {memoryUrl} from './toyama-trip.js';
import {character,travelerAssets} from './traveler-art.js';
import {prefectures} from './world-data.js';

const areas=new Map(prefectures.map(pref=>[pref.id,pref]));
const day=new Intl.DateTimeFormat('ja-JP',{month:'long',day:'numeric',timeZone:'Asia/Tokyo'});
const validMode=kind=>Object.hasOwn(journeyModes,kind)?kind:'';
const newest=(a,b)=>(b.date??0)-(a.date??0);
const toPoint=(id,entry)=>{
  const pref=areas.get(id);
  return {id,name:pref.name,lat:pref.lat,lon:pref.lon,entry:entry?.id??null};
};

export function atlasJourney(game,{pref,ride}={}){
  const all=(game.entries??[]).filter(entry=>entry.source==='self-confirmed'&&areas.has(entry.pref)).sort(newest);
  const trips=game.dayTrips??[];
  const selected=ride?trips.find(trip=>trip.id===ride):trips.find(trip=>trip.endedAt===null&&trip.pref===pref);
  const memories=selected?all.filter(entry=>entry.dayTripId===selected.id):[];
  const last=memories[0]??(!selected?all.find(entry=>entry.pref===pref):null);
  const points=[];
  for(const entry of [...(selected?memories:last?[last]:[])].reverse()){
    const point=toPoint(entry.pref,entry);
    if(points.at(-1)?.id===point.id)points[points.length-1]=point;
    else points.push(point);
  }
  const time=last?.date??selected?.startedAt;
  if(!points.length&&!areas.has(selected?.pref))return null;
  const chosen=validMode(selected?.mobility?.kind);
  return {
    points,planned:points.length?null:toPoint(selected.pref),
    mode:chosen||validMode(last?.activity),modeSource:chosen?'selected':'entry',
    tripId:selected?.id,entry:last?.id,looks:last?.avatar??selected?.avatar,
    date:Number.isFinite(time)?day.format(time):'',active:selected?.endedAt===null
  };
}

export function atlasJourneyCard(journey){
  if(!journey)return '';
  const end=journey.points.at(-1)??journey.planned;
  const start=journey.points[0];
  const route=start?.id&&start.id!==end.id?`${start.name}から${end.name}へ`:end.name;
  const mode=journey.mode?journeyModes[journey.mode]:'';
  const detail=journey.tripId?dayTripUrl(journey.tripId):memoryUrl(journey.entry);
  return `<section class="atlas-journey-card" aria-labelledby="atlas-journey-title">
    <div class="atlas-journey-art${journey.mode?' mode-'+e(journey.mode):''}" aria-hidden="true"></div>
    <div class="atlas-journey-info"><small>${journey.active?'旅の途中':'旅の思い出'}${journey.date?' · '+e(journey.date):''}</small>
      <h2 id="atlas-journey-title">${e(route)}</h2>
      <p>${journey.planned?'手帖で選んだ行き先':journey.points.length>1?'記録した都道府県を代表地点でたどる':'記録した都道府県の代表地点'}</p>
      ${mode?`<p>${journey.modeSource==='selected'?'選んだ移動手段':'絵日記に残した体験'} · ${e(mode)}</p>`:''}
      <div class="atlas-journey-actions">
        <button class="world-btn alt" type="button" data-atlas-replay aria-pressed="false">${journey.points.length>1?'旅をたどる':'地図に旅人を表示'}</button>
        <a class="world-text" href="${e(detail)}">${journey.tripId?'この旅の手帖':'この旅の絵日記'}</a>
      </div>
    </div></section>`;
}

export const atlasMarkers=`<div class="atlas-marker-layer" aria-hidden="true">
  <div class="atlas-live-marker" data-atlas-live hidden><i></i><canvas width="144" height="144"></canvas></div>
  <div class="atlas-replay-marker" data-atlas-replay-marker hidden><i></i><div class="atlas-travel-token"><span></span><canvas width="144" height="144"></canvas></div></div>
</div>`;

const followForMs=180000;
const freshnessMs=25000;
const travelSeconds=1.8;

export function atlasFix(position,now=Date.now()){
  if(!position?.coords)return null;
  const {latitude:lat,longitude:lon,accuracy}=position.coords;
  if(![lat,lon,accuracy,position.timestamp].every(Number.isFinite)||Math.abs(lat)>90||Math.abs(lon)>180||
    accuracy<0||accuracy>15000||position.timestamp<now-freshnessMs||position.timestamp>now+5000)return null;
  return {lat,lon,accuracy};
}

export function mountAtlasJourney(root,{journey,avatar,reduced,paint}){
  const start=root.querySelector('[data-atlas-locate]');
  const status=root.querySelector('[data-atlas-position]');
  const liveMarker=root.querySelector('[data-atlas-live]');
  const replayButton=root.querySelector('[data-atlas-replay]');
  const replay=root.querySelector('[data-atlas-replay-marker]');
  const curtain=root.querySelector('[data-atlas-view-note]');
  const view=root.querySelector('.atlas-map-view');
  const zoomControls=[...root.querySelectorAll('[data-atlas-scale]')];
  const listeners=new AbortController();
  const options={signal:listeners.signal};
  const replayLabel=replayButton?.textContent;
  const points=journey?.points.length?journey.points:journey?.planned?[journey.planned]:[];
  const motion=reduced?'look':['walk','hike'].includes(journey?.mode)?'walk':'look';
  let projection,live=null,replaying=false,replayPoint=null,running=false,closed=false,expires,stale,watch=null,frame=0,generation=0;
  let zoomWasDisabled=[];

  function refresh(){
    projection=paint({live,replayPoints:replaying?points:null});
    move(liveMarker,live);
    move(replay,replayPoint);
    const accuracy=live?(live.accuracy>=1000?`${(live.accuracy/1000).toFixed(1)} km`:`${Math.round(live.accuracy)} m`):'';
    if(live)status.textContent=`測位の精度 約${accuracy}${liveMarker.hidden?'。現在地は表示範囲外です。':'。'}`;
    curtain.hidden=!(replaying||live&&!liveMarker.hidden);
    if(!curtain.hidden){
      curtain.dataset.atlasSource=replaying?'replay':'gps';
      curtain.textContent=replaying?(journey.planned?'行き先の代表地点（演出）':'記録した都道府県の代表地点（演出）'):`現在地（測位） · 約${accuracy}`;
    }
  }

  function move(marker,point){
    const pixel=point&&projection?.project(point.lon,point.lat);
    marker.hidden=!pixel||!projection.visible(...pixel);
    if(marker.hidden)return;
    marker.style.left=`${100*pixel[0]/projection.width}%`;
    marker.style.top=`${100*pixel[1]/projection.height}%`;
  }

  function stop(message,render=true){
    if(!running)return;
    running=false;generation++;
    if(watch!==null)navigator.geolocation.clearWatch(watch);
    watch=null;clearTimeout(expires);clearTimeout(stale);live=null;
    if(render){start.textContent='現在地を表示';start.setAttribute('aria-pressed','false');status.textContent=message;refresh();}
  }

  function toggleLive(){
    if(running){stop('現在地の表示を終了しました。');return;}
    if(!navigator.geolocation){status.textContent='この端末では現在地を利用できません。';return;}
    clearReplay();
    running=true;
    const interval=++generation;
    start.textContent='現在地を終了';start.setAttribute('aria-pressed','true');status.textContent='現在地を確認しています。';
    const fail=error=>{
      if(!running||interval!==generation)return;
      if(error?.code===1){stop('位置情報が許可されていません。');return;}
      if(!live)status.textContent='現在地を確認できません。測位を待っています。';
    };
    const receive=position=>{
      if(!running||interval!==generation)return;
      const next=atlasFix(position);
      if(!next){if(!live)status.textContent='測位の精度を確認しています。';return;}
      live=next;refresh();clearTimeout(stale);
      stale=setTimeout(()=>{live=null;refresh();status.textContent='更新を待っています。';},freshnessMs);
    };
    expires=setTimeout(()=>stop('3分で現在地の表示を終了しました。'),followForMs);
    try{
      const id=navigator.geolocation.watchPosition(receive,fail,{enableHighAccuracy:false,timeout:12000,maximumAge:0});
      if(running)watch=id;
      else navigator.geolocation.clearWatch(id);
    }catch{stop('現在地を利用できませんでした。');}
  }

  function clearReplay(){
    if(!replaying)return;
    cancelAnimationFrame(frame);replaying=false;replayPoint=null;
    replayButton.textContent=replayLabel;replayButton.setAttribute('aria-pressed','false');
    zoomControls.forEach((control,index)=>{control.disabled=zoomWasDisabled[index];});
    refresh();
  }

  function play(){
    if(replaying){clearReplay();return;}
    stop('現在地の表示を終了しました。',false);
    start.textContent='現在地を表示';start.setAttribute('aria-pressed','false');status.textContent='';
    replaying=true;replayPoint=points[0];
    zoomWasDisabled=zoomControls.map(control=>control.disabled);
    for(const control of zoomControls)control.disabled=true;
    replayButton.textContent='旅人の表示を閉じる';replayButton.setAttribute('aria-pressed','true');
    refresh();
    view.scrollIntoView({block:'nearest',behavior:reduced?'instant':'smooth'});
    if(reduced||points.length<2){replayPoint=points.at(-1);move(replay,replayPoint);return;}
    let started;
    const render=now=>{
      started??=now;
      const elapsed=(now-started)/(travelSeconds*1000);
      const index=Math.min(points.length-2,Math.floor(elapsed));
      const from=points[index],to=points[index+1];
      const t=Math.min(1,elapsed-index);
      replayPoint={lat:from.lat+(to.lat-from.lat)*t,lon:from.lon+(to.lon-from.lon)*t};
      move(replay,replayPoint);
      if(motion==='walk')character(replay.querySelector('canvas'),looks,motion,Math.floor(elapsed*10));
      if(elapsed<points.length-1)frame=requestAnimationFrame(render);
      else character(replay.querySelector('canvas'),looks,'look',0);
    };
    frame=requestAnimationFrame(render);
  }

  const looks=journey?.looks??avatar;
  if(journey?.mode)replay.classList.add('mode-'+journey.mode);
  if(reduced)replay.dataset.quiet='';
  for(const [marker,appearance] of [[liveMarker,avatar],[replay,looks]]){
    const picture=marker.querySelector('canvas');
    travelerAssets(appearance).then(()=>{if(!closed)character(picture,appearance,'look',0);});
  }
  start.addEventListener('click',toggleLive,options);
  replayButton?.addEventListener('click',play,options);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){stop('画面を離れたため現在地の表示を終了しました。');clearReplay();}
  },options);

  return {refresh,close(){closed=true;listeners.abort();stop('',false);cancelAnimationFrame(frame);}};
}
