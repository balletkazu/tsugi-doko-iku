import {escapeHtml as e} from './core.js';
import {link,page} from './ui.js';
import {prefectures,regions} from './world-data.js';
import {homeTime} from './companion-life.js';
import {journeyModes,journeyModeOptions,validJourneyMode} from './journey-modes.js';
import {postcardComposerUrl} from './journey-postcard.js';
import {journeyAlbumScreen,journeyAlbumUrl} from './journey-album.js';
import {discoveryByKey} from './atlas-data.js';

export const steps={
  leave:{label:'出発した',pose:'walk',icon:'route',activity:'walk',line:'今日はどんな景色に会えるかな。'},
  rest:{label:'ひと息ついた',pose:'sit',icon:'heart',activity:'resort',line:'旅の途中で、少しひと休み。'},
  notice:{label:'心に残るものを見た',pose:'look',icon:'compass',activity:'tour',line:'心に残った景色を、もう少し眺めよう。'},
  reach:{label:'目的地に着いた',pose:'joy',icon:'pin',activity:'tour',line:'着いたね。ここからの風景も楽しみ。'}
};
const byId=new Map(prefectures.map(({id,name})=>[id,name]));
const localTime=new Intl.DateTimeFormat('ja-JP',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Tokyo'});
const localDate=new Intl.DateTimeFormat('ja-JP',{dateStyle:'medium',timeZone:'Asia/Tokyo'});
export const dayTrips=game=>game.dayTrips??[];
export const dayTrip=(game,id)=>dayTrips(game).find(journey=>journey.id===id);
export const activeDayTrip=game=>dayTrips(game).find(journey=>journey.endedAt===null);
const query=params=>'#activity?'+new URLSearchParams(params);
export const dayTripStart=(origin={})=>query({today:'1',...origin});
export const dayTripUrl=id=>query({today:'1',daytrip:id});
const journalUrl=(id,mark)=>query({daytrip:id,...(mark?{mark}:{})});
const sameOrigin=(first,second)=>first?.kind===second?.kind&&first?.id===second?.id&&
  (first?.kind!=='spot'||first.pref===second.pref);
export function plannedJourneySpot(journey){
  const origin=journey?.origin;
  const id=origin?.kind==='spot'?origin.id:origin?.spot;
  const spot=discoveryByKey(id);
  return spot?.prefs.includes(journey.pref)?spot:null;
}
const mapUrl=journey=>{
  const spot=plannedJourneySpot(journey);
  return '#atlas?'+new URLSearchParams({...(journey.pref?{pref:journey.pref,region:'1'}:{}),...(spot?{spot:spot.id}:{}),ride:journey.id});
};

export function linkedJourneys(journeys,kind,id,{start=true}={}){
  const matching=journeys.filter(journey=>sameOrigin(journey.origin,{kind,id}));
  const active=matching.find(journey=>journey.endedAt===null);
  const ended=matching.filter(journey=>Number.isFinite(journey.endedAt));
  const source=kind==='trip'?{trip:id}:{co:id};
  const action=active?link(dayTripUrl(active.id),'この旅を続ける','route','button'):
    start?link(dayTripStart(source),'旅人と出かける','route','button'):'';
  const albums=ended.length?`<details class="day-trip-previous" ${ended.length===1?'open':''}><summary>この予定のアルバム ${ended.length}冊</summary><ul>${ended.map(journey=>
    `<li>${link(journeyAlbumUrl(journey.id),`${localDate.format(journey.startedAt)} ${localTime.format(journey.startedAt)}の旅のアルバム`,'book','text-link')}</li>`).join('')}</ul></details>`:'';
  return action||albums?`<div class="flow no-print">${action?`<div class="actions">${action}</div>`:''}${albums}</div>`:'';
}

export function startDayTrip(game,{id,pref,origin,avatar,at}){
  const active=activeDayTrip(game);
  if(active){
    if(origin?.kind&&!sameOrigin(origin,active.origin))throw new Error('進行中の旅を閉じてから始めてください。');
    return game;
  }
  if(pref&&!byId.has(pref))throw new Error('都道府県を選び直してください。');
  return {...game,dayTrips:[{id,pref,origin,avatar,startedAt:at,endedAt:null,steps:[]},...dayTrips(game)]};
}
const updateTrip=(game,id,action)=>({...game,dayTrips:dayTrips(game).map(journey=>journey.id===id?action(journey):journey)});
export function recordStep(game,id,kind,note,at,markId){
  if(!Object.hasOwn(steps,kind))throw new Error('旅の節目を選んでください。');
  const journey=dayTrip(game,id);
  if(journey?.endedAt!==null)throw new Error('出かけている旅を開いてください。');
  const previous=journey.steps.at(-1)?.at??journey.startedAt;
  const mark={id:markId,kind,note:String(note??'').trim().slice(0,120),at:Math.max(previous,at)};
  return updateTrip(game,id,item=>({...item,steps:[...item.steps,mark]}));
}
export function setJourneyMobility(game,id,kind,at){
  if(!Object.hasOwn(journeyModes,kind)||!Number.isFinite(at))throw new Error('移動手段を選んでください。');
  const journey=dayTrip(game,id);
  if(journey?.endedAt!==null)throw new Error('出かけている旅を開いてください。');
  if(journey.mobility?.kind===kind)return game;
  const mobility={kind,at:Math.max(journey.startedAt,journey.mobility?.at??0,at)};
  return updateTrip(game,id,item=>({...item,mobility,modes:[...(item.modes??[]),mobility].slice(-64)}));
}
export function arrivalModeSuggestion(journey,mark,date,now){
  if(!journey)return '';
  const when=mark?.at??(journey.endedAt===null?now:null);
  if(!Number.isFinite(when)||!Number.isFinite(date)||localDate.format(when)!==localDate.format(date))return '';
  const history=journey.modes??(journey.mobility?[journey.mobility]:[]);
  return validJourneyMode(history.findLast(mode=>Number.isFinite(mode.at)&&mode.at<=when)?.kind);
}
export function finishDayTrip(game,id,at){
  const journey=dayTrip(game,id);
  if(journey?.endedAt!==null)return game;
  return updateTrip(game,id,item=>({...item,endedAt:Math.max(item.steps.at(-1)?.at??item.startedAt,item.mobility?.at??0,at)}));
}

function originLink(origin){
  if(origin?.kind==='trip')return link('#trip/'+encodeURIComponent(origin.id),'もとのしおり','book','text-link');
  if(origin?.kind==='companion')return link('#companions?'+new URLSearchParams({ticket:origin.id}),'おとも旅の予定','arrow','text-link');
  if(origin?.kind==='spot'){
    const spot=discoveryByKey(origin.id);
    if(spot?.prefs.includes(origin.pref))return link('#atlas?'+new URLSearchParams({pref:origin.pref,region:'1',spot:spot.id}),spot.name,'pin','text-link');
  }
  return '';
}
function previousTrips(game){
  const ended=dayTrips(game).filter(journey=>journey.endedAt!==null);
  if(!ended.length)return '';
  return `<details class="day-trip-previous"><summary>これまでの旅 ${ended.length}件</summary><ul>${ended.map(journey=>`<li>${link(dayTripUrl(journey.id),[localDate.format(journey.startedAt),byId.get(journey.pref)||'旅人とのお出かけ'].join(' · '),'arrow','text-link')}</li>`).join('')}</ul></details>`;
}
function scenery(pose,id='',date=new Date(),mode=''){
  const time=homeTime(date);
  const view={春:'spring',夏:'trail',秋:'maple',冬:'north'}[time.season];
  return `<div class="day-trip-scene${mode?' mode-'+mode:''}" data-daylight="${time.period}" data-journey-motion="manual" data-travel-mode="${mode}">
    <img src="./assets/world/${view}.webp" alt="" width="900" height="450">
    <span class="day-trip-sky">${time.season}の${time.label}</span>
    ${mode?`<span class="day-trip-vehicle" aria-hidden="true"></span><span class="day-trip-mode-caption">${journeyModes[mode]}を選択中</span>`:''}
    <canvas width="112" height="112" data-person data-pose="${pose}" ${id?`data-day-actor="${e(id)}"`:''} aria-hidden="true"></canvas></div>`;
}
const followControls=`<section class="day-trip-follow" data-journey-follow aria-label="旅人と歩く">
  <button type="button" class="button button-outline" aria-describedby="day-trip-privacy">位置情報で旅人と歩く</button>
  <p role="status"></p>
  <p id="day-trip-privacy" class="muted">この画面で最大3分。位置は保存や送信をせず、訪問は自動で記録しません。</p>
</section>`;
function mobilityControls(journey){
  const selected=journey.mobility?.kind;
  return `<details class="journey-mobility"><summary>移動手段${Object.hasOwn(journeyModes,selected)?' · '+journeyModes[selected]:''}</summary>
    <form id="day-trip-mobility" class="flow" data-journey-id="${e(journey.id)}">
      <label>今の移動手段<select name="mode" required>${journeyModeOptions(selected)}</select></label>
      <button type="submit" class="button button-outline">手段を記録</button>
    </form><p class="muted">選んだ手段を、次に体験を残すときの候補にします。</p></details>`;
}
export function dayTripScreen(game,params,origin={}){
  const requested=dayTrip(game,params.get('daytrip')),active=activeDayTrip(game);
  if(!requested&&active&&origin.kind&&!sameOrigin(origin,active.origin)){
    return page('進行中の旅があります','',`<section class="journey-sheet flow">
      <p>別の旅を始める前に、進行中の旅を閉じてください。保存した思い出はアルバムから読み返せます。</p>
      <div class="actions">${link(dayTripUrl(active.id),'進行中の旅へ','route','button')}${originLink(origin)}</div></section>`,{narrow:true});
  }
  const journey=requested??active;
  if(!journey)return page('旅人と出かける','',`${scenery('look')}
    <section class="journey-sheet"><h2>今日の旅</h2><p>出発やひと息、心に残った景色を、旅人と一緒に手帖へ。</p>
    <form id="start-day-trip" class="flow">
      ${origin.kind?`<p class="trip-context">${origin.kind==='spot'?'行き先　':''}${originLink(origin)}${origin.kind==='spot'?'':'とつなぐ'}</p>`:''}
      ${origin.kind==='spot'?`<p>${e(byId.get(origin.pref))}</p><input type="hidden" name="journey-pref" value="${e(origin.pref)}">`:`
        <label><span id="journey-pref-label">行き先の都道府県 <small>任意</small></span><select name="journey-pref" aria-labelledby="journey-pref-label"><option value="">選ばずに始める</option>
        ${regions.map(region=>`<optgroup label="${e(region)}">${prefectures.filter(pref=>pref.region===region).map(pref=>`<option value="${e(pref.id)}" ${origin.pref===pref.id?'selected':''}>${e(pref.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>`}
      <button class="button" type="submit">旅を始める</button>
    </form><p class="muted">自分で残した節目をこの端末に保存できます。訪問を記録するには体験の確認が必要です。</p></section>
    ${previousTrips(game)}${link('#activity','旅を記録へ戻る','back','text-link')}`,{narrow:true});

  const running=journey.endedAt===null;
  const last=steps[journey.steps.at(-1)?.kind];
  const memories=(game.entries??[]).filter(entry=>entry.dayTripId===journey.id);
  const destination=plannedJourneySpot(journey);
  if(!running&&params.get('album')==='1')return journeyAlbumScreen(game,journey,params.get('leaf'),steps,{
    recap:dayTripUrl(journey.id),map:journey.pref||memories.some(entry=>entry.pref)?mapUrl(journey):'',origin:originLink(journey.origin),destination:destination?.name
  });
  const photos=memories.filter(entry=>entry.photo).length;
  const keepsakes=new Set(memories.flatMap(entry=>entry.reward?.finds??[])).size;
  const travelled=[...new Set(memories.map(entry=>validJourneyMode(entry.dayTripMode)).filter(Boolean))];
  const recorded=new Map();
  for(const entry of memories)if(entry.dayTripMarkId&&!recorded.has(entry.dayTripMarkId))recorded.set(entry.dayTripMarkId,entry);
  const memoryLink=entry=>link('#memories?'+new URLSearchParams({entry:entry.id}),entry.place||'絵日記をひらく','arrow','text-link');
  return page(running?'今日の旅':'旅を振り返る','',`${scenery(running?(last?.pose??'look'):'sit',journey.id,
    running?new Date():new Date(journey.endedAt),running?validJourneyMode(journey.mobility?.kind):'')}
    <section class="journey-sheet"><header class="journey-context"><h2>${byId.get(journey.pref)??'旅人とのお出かけ'}</h2>
    <span>${e(localDate.format(journey.startedAt))} · ${localTime.format(journey.startedAt)}に開始</span></header>
    ${destination?`<p class="trip-context">手帖で選んだ行き先　<strong>${e(destination.name)}</strong></p>`:''}
    <p data-journey-line>${running?(last?.line??'支度ができたら、出かけよう。'):'覚えておきたい節目から、絵日記に残せます。'}</p>
    ${running?`<div class="actions journey-primary">${link(mapUrl(journey),'旅人を地図で見る','pin','button')}${link(query({daytrip:journey.id,quick:'photo'}),'写真と体験を残す','edit','button button-outline')}
      ${destination?link(query({daytrip:journey.id,spot:destination.id,pref:journey.pref}),'この行き先での体験を残す','edit','text-link'):''}</div>${mobilityControls(journey)}`:
      `<ul class="journey-totals"><li>絵日記 <strong>${memories.length}</strong></li><li>写真 <strong>${photos}</strong></li><li>ご当地品 <strong>${keepsakes}</strong></li></ul>
       ${travelled.length?`<p class="journey-mode-history">体験に残した移動手段　${travelled.map(kind=>journeyModes[kind]).join('・')}</p>`:''}
       <div class="actions journey-primary">${link(journeyAlbumUrl(journey.id),'旅人とアルバムをめくる','book','button')}${link('#cottage','家に帰る','home','button button-outline')}${memories.length?link('#memories?'+new URLSearchParams({daytrip:journey.id}),'この旅の絵日記','book','text-link'):''}${keepsakes?link('#cabinet','獲得した品を図鑑で見る','book','text-link'):''}${link(postcardComposerUrl('day-trip',journey.id),'旅の絵はがきを作る','arrow','text-link')}</div>`}
    ${running?followControls:''}
    ${running?`<form id="day-trip-mark" class="flow" data-journey-id="${e(journey.id)}">
      <label>短いメモ <small>任意</small><input name="mark-note" placeholder="あとで思い出したいこと" maxlength="120"></label>
      <div class="journey-actions" aria-label="旅の節目">
      ${Object.entries(steps).map(([key,step])=>`<button type="submit" name="step" value="${key}" class="button button-outline">${step.label}</button>`).join('')}</div>
    </form>`:''}
    ${journey.steps.length?`<ol class="journey-steps">${journey.steps.map(mark=>`<li><time datetime="${new Date(mark.at).toISOString()}">${localTime.format(mark.at)}</time>
      <div><strong>${steps[mark.kind].label}</strong>${mark.note?`<p>${e(mark.note)}</p>`:''}${recorded.has(mark.id)?memoryLink(recorded.get(mark.id)):link(journalUrl(journey.id,mark.id),'この節目を絵日記へ',steps[mark.kind].icon,'text-link')}</div></li>`).join('')}</ol>`:''}
    <div class="actions journey-links">${link(journalUrl(journey.id),'旅の体験を絵日記にする','edit','text-link')}
      ${!running&&(journey.pref||memories.some(entry=>entry.pref))?link(mapUrl(journey),'この旅を地図でたどる','pin','text-link'):''}${originLink(journey.origin)}</div>
    ${memories.some(entry=>!entry.dayTripMarkId)?`<ul class="exchange-memories">${memories.filter(entry=>!entry.dayTripMarkId).map(entry=>`<li>${memoryLink(entry)}</li>`).join('')}</ul>`:''}
    ${running?`<button type="button" class="text-link" data-world="finish-day-trip" data-id="${e(journey.id)}">今日の旅を閉じる</button>`:link(active?dayTripUrl(active.id):dayTripStart(),active?'出かけている旅へ戻る':'新しい旅へ','route','text-link')}</section>
    ${previousTrips(game)}${link('#activity','旅を記録へ戻る','back','text-link')}`,{narrow:true});
}
