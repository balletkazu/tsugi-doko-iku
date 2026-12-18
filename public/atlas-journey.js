import {escapeHtml as e} from './core.js';
import {dayTripUrl,plannedJourneySpot} from './day-trip.js';
import {journeyModes,validJourneyMode} from './journey-modes.js';
import {memoryUrl} from './toyama-trip.js';
import {character,travelerAssets} from './traveler-art.js';
import {prefectures} from './world-data.js';
import {discoveryByKey} from './atlas-data.js';
import {journeyMotion,mirrorVehicle,replayHeading} from './journey-motion.js';
import {illustratedCompanion,illustrationMemory} from './companion-illustration.js';

const areas=new Map(prefectures.map(pref=>[pref.id,pref]));
const day=new Intl.DateTimeFormat('ja-JP',{month:'long',day:'numeric',timeZone:'Asia/Tokyo'});
const dateInJapan=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tokyo'});
const newest=(a,b)=>(b.date??0)-(a.date??0)||(b.dayTripOrder??0)-(a.dayTripOrder??0);
const toPoint=(id,entry)=>{
  const pref=areas.get(id);
  const spot=discoveryByKey(entry?.dayTripSpot);
  if(spot?.prefs.length===1&&spot.prefs[0]===id&&spot.name.slice(0,80)===entry.place){
    const [lat,lon]=spot.coords[0];
    return {id,name:spot.name,lat,lon,spot:spot.id,entry:entry.id};
  }
  return {id,name:pref.name,lat:pref.lat,lon:pref.lon,entry:entry?.id??null};
};
const pointSource=journey=>journey.points.some(point=>point.spot)?'記録した見どころ・都道府県の代表地点':'記録した都道府県の代表地点';

export function atlasJourney(game,{pref,ride}={}){
  const all=(game.entries??[]).filter(entry=>entry.source==='self-confirmed'&&areas.has(entry.pref)).sort(newest);
  const trips=game.dayTrips??[];
  const selected=ride?trips.find(trip=>trip.id===ride):trips.find(trip=>trip.endedAt===null&&trip.pref===pref);
  const memories=selected?all.filter(entry=>entry.dayTripId===selected.id):[];
  const last=memories[0]??(!selected?all.find(entry=>entry.pref===pref):null);
  const points=[];
  for(const entry of [...(selected?memories:last?[last]:[])].reverse()){
    const point={...toPoint(entry.pref,entry),arrival:validJourneyMode(entry.dayTripMode)};
    const previous=points.at(-1);
    if(previous?.id===point.id&&(!previous.spot||!point.spot||previous.spot===point.spot)){
      if(previous.spot&&!point.spot)points[points.length-1]={...previous,entry:point.entry};
      else points[points.length-1]={...point,arrival:previous.spot===point.spot?previous.arrival:point.arrival};
    }else points.push(point);
  }
  const segments=points.slice(1).map((to,index)=>({from:points[index],to,mode:to.arrival}));
  const time=last?.date??selected?.startedAt;
  if(!points.length&&!areas.has(selected?.pref))return null;
  const chosen=validJourneyMode(selected?.mobility?.kind);
  const invite=selected?.origin?.kind==='companion'&&(game.companions?.sharedTrips??[]).find(item=>item.id===selected.origin.id);
  const destination=plannedJourneySpot(selected);
  const planned=points.length?null:destination?.prefs.length===1?
    toPoint(selected.pref,{dayTripSpot:destination.id,place:destination.name.slice(0,80)}):toPoint(selected.pref);
  return {
    points,segments,planned,
    mode:segments.length?segments.find(segment=>segment.mode)?.mode??'':last?validJourneyMode(last.dayTripMode)||validJourneyMode(last.activity):chosen,
    modeSource:chosen&&!last?'selected':'entry',
    tripId:selected?.id,entry:last?.id,looks:last?.avatar??selected?.avatar,
    date:Number.isFinite(time)?day.format(time):'',active:selected?.endedAt===null,
    companion:!!illustrationMemory(invite,memories,dateInJapan.format(new Date()))
  };
}

export function atlasJourneyCard(journey){
  if(!journey)return '';
  const end=journey.points.at(-1)??journey.planned;
  const start=journey.points[0];
  const route=journey.segments.length?(start.id===end.id&&start.spot===end.spot?`${end.name}に戻る旅`:`${start.name}から${end.name}へ`):end.name;
  const mode=journey.mode?journeyModes[journey.mode]:'';
  const detail=journey.tripId?dayTripUrl(journey.tripId):memoryUrl(journey.entry);
  return `<section class="atlas-journey-card" aria-labelledby="atlas-journey-title">
    <div class="atlas-journey-art${journey.mode?' mode-'+e(journey.mode):''}" aria-hidden="true"></div>
    <div class="atlas-journey-info"><small>${journey.active?'旅の途中':'旅の思い出'}${journey.date?' · '+e(journey.date):''}</small>
      <h2 id="atlas-journey-title">${e(route)}</h2>
      <p>${journey.planned?(journey.planned.spot?'手帖で選んだ行き先 · 掲載された代表地点':'手帖で選んだ行き先 · 都道府県の代表地点'):journey.points.length>1&&!journey.points.some(point=>point.spot)?'記録した都道府県を代表地点でたどる':pointSource(journey)}</p>
      ${mode&&!journey.segments.length?`<p>${journey.modeSource==='selected'?'選んだ移動手段':'絵日記に残した体験'} · ${e(mode)}</p>`:''}
      <div class="atlas-journey-actions">
        <button class="world-btn alt" type="button" data-atlas-replay aria-pressed="false">${journey.points.length>1?'旅をたどる':'地図に旅人を表示'}</button>
        <a class="world-text" href="${e(detail)}">${journey.tripId?'この旅の手帖':'この旅の絵日記'}</a>
      </div>${journey.companion?'<label class="atlas-companion-option"><input type="checkbox" data-atlas-companion> 創作の旅仲間も表示</label>':''}
    </div>${journey.segments.length?`<details class="atlas-journey-segments" ${journey.segments.length<=3?'open':''}><summary>移動の記録 · ${journey.segments.length}区間</summary>
      <ol>${journey.segments.map(({from,to,mode:kind})=>`<li><span>${e(from.name)} → ${e(to.name)}</span><strong>${e(journeyModes[kind]??'記録なし')}</strong></li>`).join('')}</ol></details>`:''}</section>`;
}

export const atlasMarkers=`<div class="atlas-marker-layer" aria-hidden="true">
  <div class="atlas-live-marker" data-atlas-live hidden><i></i><canvas width="144" height="144"></canvas></div>
  <div class="atlas-replay-marker" data-atlas-replay-marker hidden><i></i><div class="atlas-travel-token"><span></span><canvas width="144" height="144"></canvas></div><canvas class="atlas-companion-marker" width="128" height="128" hidden></canvas></div>
</div>`;

const followForMs=180000;
const freshnessMs=25000;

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
  const modeNote=root.querySelector('[data-atlas-mode-note]');
  const view=root.querySelector('.atlas-map-view');
  const zoomControls=[...root.querySelectorAll('[data-atlas-scale]')];
  const listeners=new AbortController();
  const options={signal:listeners.signal};
  const replayLabel=replayButton?.textContent;
  const points=journey?.points.length?journey.points:journey?.planned?[journey.planned]:[];
  let projection,live=null,replaying=false,replayPoint=null,running=false,closed=false,expires,stale,watch=null,frame=0,generation=0;
  let zoomWasDisabled=[];
  let currentMode='';
  const picture=replay.querySelector('canvas');
  const guest=replay.querySelector('.atlas-companion-marker');
  const withGuest=root.querySelector('[data-atlas-companion]');
  const looks=journey?.looks??avatar;

  function syncCompanion(){
    guest.hidden=!(replaying&&withGuest?.checked);
    if(!guest.hidden)character(guest,illustratedCompanion,'look',0);
  }

  function showMode(kind){
    if(currentMode)replay.classList.remove('mode-'+currentMode);
    currentMode=kind;
    if(kind)replay.classList.add('mode-'+kind);
    modeNote.textContent=journeyModes[kind]??'移動手段の記録なし';
    modeNote.hidden=!replaying;
    if(replaying)character(picture,looks,'look',0);
  }

  function refresh(){
    projection=paint({live,replayPoints:replaying?points:null});
    move(liveMarker,live);
    move(replay,replayPoint);
    const accuracy=live?(live.accuracy>=1000?`${(live.accuracy/1000).toFixed(1)} km`:`${Math.round(live.accuracy)} m`):'';
    if(live)status.textContent=`測位の精度 約${accuracy}${liveMarker.hidden?'。現在地は表示範囲外です。':'。'}`;
    curtain.hidden=!(replaying||live&&!liveMarker.hidden);
    if(!curtain.hidden){
      curtain.dataset.atlasSource=replaying?'replay':'gps';
      curtain.textContent=replaying?`${journey.planned?'行き先の代表地点':pointSource(journey)}（演出）`:`現在地（測位） · 約${accuracy}`;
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
    showMode('');syncCompanion();
    delete replay.dataset.inMotion;
    zoomControls.forEach((control,index)=>{control.disabled=zoomWasDisabled[index];});
    refresh();
  }

  function play(){
    if(replaying){clearReplay();return;}
    stop('現在地の表示を終了しました。',false);
    start.textContent='現在地を表示';start.setAttribute('aria-pressed','false');status.textContent='';
    replaying=true;replayPoint=points[0];
    picture.dataset.direction='south';replay.removeAttribute('data-west');replay.removeAttribute('data-mirror-token');
    syncCompanion();
    zoomWasDisabled=zoomControls.map(control=>control.disabled);
    for(const control of zoomControls)control.disabled=true;
    replayButton.textContent='旅人の表示を閉じる';replayButton.setAttribute('aria-pressed','true');
    const segments=journey.segments;
    showMode(segments.length?segments[0].mode:journey.mode);
    refresh();
    view.scrollIntoView({block:'nearest',behavior:reduced?'instant':'smooth'});
    if(reduced||!segments.length){
      if(segments.length)showMode(segments.at(-1).mode);
      replayPoint=points.at(-1);move(replay,replayPoint);return;
    }
    let started,leg=0,drawnFrame=-1;
    const score=segments.map(segment=>({motion:journeyMotion(segment.mode),heading:replayHeading(segment.from,segment.to)}));
    replay.dataset.inMotion='true';
    const render=now=>{
      started??=now;
      while(leg<segments.length-1&&now-started>=score[leg].motion.seconds*1000){
        started+=score[leg++].motion.seconds*1000;drawnFrame=-1;
      }
      const {from,to,mode}=segments[leg];
      const {motion,heading}=score[leg],elapsed=(now-started)/1000;
      if(drawnFrame===-1){
        picture.dataset.direction=motion.pose==='walk'?heading.facing:heading.west?'southwest':'southeast';
        replay.toggleAttribute('data-west',heading.west);
        replay.toggleAttribute('data-mirror-token',mirrorVehicle(mode,heading));
        showMode(mode);
      }
      const fraction=Math.min(1,elapsed/motion.seconds);
      const t=fraction*fraction*(3-2*fraction);
      replayPoint={lat:from.lat+(to.lat-from.lat)*t,lon:from.lon+(to.lon-from.lon)*t};
      move(replay,replayPoint);
      const moving=leg<segments.length-1||fraction<1;
      const poseFrame=Math.floor(elapsed*(motion.cadence??6));
      if(poseFrame!==drawnFrame&&motion.pose==='walk')character(picture,looks,motion.pose,poseFrame);
      drawnFrame=poseFrame;
      if(!moving){delete replay.dataset.inMotion;character(picture,looks,'look',0);}
      if(moving)frame=requestAnimationFrame(render);
    };
    frame=requestAnimationFrame(render);
  }

  if(reduced)replay.dataset.quiet='';
  for(const [marker,appearance] of [[liveMarker,avatar],[replay,looks]]){
    const picture=marker.querySelector('canvas');
    travelerAssets(appearance).then(()=>{if(!closed)character(picture,appearance,'look',0);});
  }
  start.addEventListener('click',toggleLive,options);
  replayButton?.addEventListener('click',play,options);
  withGuest?.addEventListener('change',syncCompanion,options);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){stop('画面を離れたため現在地の表示を終了しました。');clearReplay();}
  },options);

  return {refresh,close(){closed=true;listeners.abort();stop('',false);cancelAnimationFrame(frame);}};
}
