import { practicalMap, practicalMarkup } from './world-map.js';
import { escapeHtml as e, walkingLimits } from './core.js';
import { link, page } from './ui.js';
import { isScheduleDate, searchRegion } from './transit-router.js';
import {isoDate as iso, journeyVersion, minutes, routeTitles, timeAt as clock, transitNames as modeLabel} from './saved-journey.js';
import {transitArea,transitAreas,transitPilotUrl} from './transit-regions.js';

const loadAreaData={
  toyama:()=>[import('./data/toyama-schedule.js'),import('./data/toyama-walking.js'),import('./data/toyama-geometry.js'),import('./data/toyama-footpaths.js')],
  kushimoto:()=>[import('./data/kushimoto-schedule.js'),import('./data/kushimoto-walking.js'),import('./data/kushimoto-geometry.js')],
  manyosen:()=>[import('./data/manyosen-schedule.js'),import('./data/manyosen-walking.js'),import('./data/manyosen-geometry.js')],
  komatsu:()=>[import('./data/komatsu-schedule.js'),import('./data/komatsu-walking.js'),import('./data/komatsu-geometry.js')],
  koriyama:()=>[import('./data/koriyama-schedule.js'),import('./data/koriyama-walking.js'),import('./data/koriyama-geometry.js')],
  tazawako:()=>[import('./data/tazawako-schedule.js'),import('./data/tazawako-walking.js'),import('./data/tazawako-geometry.js')]
};

export async function loadTransitPilot(id) {
  const area=transitArea(id);
  const [schedule,walking,geometry,footpaths] = await Promise.all(loadAreaData[area.id]());
  if ([walking,geometry].some(module=>module.default.pointHash!==schedule.default.pointHash)) throw new Error('Unmatched transport snapshots');
  return {area,geometry:geometry.default,footpaths:footpaths?.default.pointHash===schedule.default.pointHash?footpaths.default.paths:{},schedule:schedule.default,walking:walking.default.durationSeconds,walkDate:walking.default.builtOn};
}
export const loadToyamaPilot=()=>loadTransitPilot('toyama');

function step(schedule,leg,numbers) {
  const stopLabel=id=>e(schedule.points[id][1])+(numbers.has(id)?` <span class="stop-number">${numbers.get(id)}</span>`:'');
  const from=stopLabel(leg.from),to=stopLabel(leg.to);
  if (leg.mode==='walk') return `<li><strong>徒歩 約${minutes(leg.end-leg.start)}</strong> <span>${from} → ${to}</span></li>`;
  const [,name,mode] = schedule.routes[leg.route];
  return `<li><strong>${modeLabel[mode]} · ${e(name)}</strong> <span>${clock(leg.start)}発 ${from} → ${clock(leg.end)}着 ${to}</span></li>`;
}

export function pilotRoutes(pilot,request) {
  const routes=searchRegion(pilot,request);
  const firstArrival=routes[0]?.end;
  if(request.order==='fare')routes.sort((a,b)=>(a.fare??Infinity)-(b.fare??Infinity)||a.end-b.end);
  if(request.order==='walk')routes.sort((a,b)=>a.walk-b.walk||a.end-b.end);
  return {routes,firstArrival};
}

function results(pilot,request,updating) {
  const {schedule} = pilot;
  if (!isScheduleDate(schedule,request.date)) return '<p class="notice">収録期間内の日付を選んでください。</p>';
  if (request.from===request.to) return '<p class="notice">出発地と目的地を別に選んでください。</p>';
  const {routes,firstArrival}=pilotRoutes(pilot,request);
  if (!routes.length) return `<p class="notice">この日時・徒歩${request.limit}分以内で${request.mixed?'路面電車とバスの両方を使う':''}候補は収録データから見つかりませんでした。</p>`;
  const title=route=>routeTitles[route.mask]+(route.end===firstArrival?' · 最速':'');
  const modes=new Set(schedule.routes.map(route=>route[2]));
  return `<div class="route-results" data-journeys="${e(JSON.stringify(routes.map(route=>route.legs)))}">
    <nav class="travel-tabs route-tabs" aria-label="経路の候補">${routes.map((route,i)=>`<button type="button" data-route-index="${i}" aria-controls="route-option-${i}" aria-pressed="${i===0}">${title(route)} <small>${clock(route.end)}着</small></button>`).join('')}</nav>
    <div class="route-map">${practicalMarkup('選んだ経路の乗降・徒歩・乗換地図')}</div>
    <p class="route-key"><span class="line-walk">徒歩（点線）</span>${modes.has('tram')||modes.has('rail')?'<span class="line-tram">電車</span>':''}${modes.has('bus')?'<span class="line-bus">バス</span>':''}</p>
    <p data-route-coverage class="muted"></p>
    ${routes.map((route,i)=>{
      const numbers=new Map(journeyMarkers(pilot,route.legs).map(marker=>[marker.id,marker.number]));
      return `<article class="pilot-result" id="route-option-${i}" data-modes="${route.mask}" data-walking="${route.walk}" ${i?'hidden':''}>
      <h3>${title(route)}</h3>
      <p><strong>${clock(route.start)}以降 · ${clock(route.end)}着</strong> <span class="muted">待ち時間込み 約${minutes(route.end-route.start)} · 徒歩 約${minutes(route.walk)} / 上限${request.limit}分${route.rides>1?` · 乗り換え${route.rides-1}回`:''}</span></p>
      <ol class="route-steps">${route.legs.map(leg=>step(schedule,leg,numbers)).join('')}</ol>
      ${detour(pilot,route,request.limit)}
      ${route.rides?`<p class="muted">${Number.isFinite(route.fare)?`収録運賃の合計 ${route.fare}円 · 割引などは含みません`:'運賃の全区間分は収録されていません'}</p>`:''}
      <button class="button" type="button" data-action="save-journey" data-value="${i}">${updating?'しおりの経路を更新':'この経路をしおりに保存'}</button>
    </article>`;}).join('')}
  </div>`;
}

function detour({schedule,walking},route,limit) {
  const exits=new Set(route.legs.filter(l=>l.mode==='ride').map(l=>l.to));
  const best=new Map();
  schedule.points.forEach((point,index)=>{
    if(point[2]!=='place'||route.legs.at(-1)?.to===index)return;
    for(const stop of exits){
      const out=walking[stop][index],back=walking[index][stop];
      if(!Number.isFinite(out)||!Number.isFinite(back)||out+back>1800||route.walk+out+back>limit*60)continue;
      if(!best.has(index)||out+back<best.get(index).time)best.set(index,{stop,time:out+back});
    }
  });
  if(!best.size)return '';
  return `<details><summary>降車地点からの寄り道</summary><ul>${[...best].map(([i,d])=>`<li>${e(schedule.points[d.stop][1])}から${e(schedule.points[i][1])}まで往復徒歩 約${minutes(d.time)}</li>`).join('')}</ul><p class="muted">歩ける時間内の候補です。滞在時間と乗り継ぐ便は再検索してください。</p></details>`;
}

function stopOptionLabels({points,patterns}) {
  const byName=new Map(),labels=new Map();
  const stopKey=([,name,mode])=>`${mode}/${name}`;
  for(const point of points){
    const key=stopKey(point),group=byName.get(key)??[];
    group.push(point);
    byName.set(key,group);
  }
  const nextStops=new Map(),previousStops=new Map();
  const add=(stops,id,name)=>{
    const names=stops.get(id)??new Set();
    names.add(name);
    stops.set(id,names);
  };
  for(const pattern of patterns){
    for(let call=1;call<pattern.length;call+=4){
      const [id,name]=points[pattern[call]];
      const next=points[pattern[call+4]]?.[1],previous=points[pattern[call-4]]?.[1];
      if(next&&next!==name)add(nextStops,id,next);
      if(previous&&previous!==name)add(previousStops,id,previous);
    }
  }
  for(const group of byName.values()){
    const options=group.map(([id,name,mode])=>{
      const next=[...(nextStops.get(id)??[])],previous=[...(previousStops.get(id)??[])];
      let hint='';
      if(group.length>1){
        if(next.length)hint='次は'+next.slice(0,2).join('／')+(next.length>2?'など':'');
        else if(previous.length)hint='手前は'+previous.slice(0,2).join('／')+(previous.length>2?'など':'');
      }
      return {id,name,mode,hint};
    });
    for(const {id,name,mode,hint} of options){
      const ambiguous=group.length>1&&(!hint||options.filter(option=>option.hint===hint).length>1);
      const parts=[mode==='place'?'':modeLabel[mode],hint,ambiguous?'時刻表ID '+id:''].filter(Boolean);
      labels.set(id,name+(parts.length?'（'+parts.join('・')+'）':''));
    }
  }
  return labels;
}

export function pilotPage(pilot,request,{destination,previous,origin,area=pilot?.area??transitArea()}={}) {
  const back = link('#plan','旅の計画へ','back','text-link');
  const title=area.name+'で行き方を探す';
  const areas=`<nav class="travel-tabs" aria-label="乗換案内の地域">${Object.values(transitAreas).map(region=>`<a href="${e(transitPilotUrl(region.id))}" ${region===area?'aria-current="page"':''}>${e(region.name)}</a>`).join('')}</nav>`;
  if (!pilot) return page(title,'',`${areas}<p role="status">${pilot===false?'データを読み込めませんでした。ページを再読み込みしてください。':'時刻表を読み込んでいます。'}</p>${back}`,{narrow:true});
  const {schedule} = pilot;
  const defaults=request??previous;
  const target=destination&&schedule.points.find(([id])=>id===destination.stop);
  const targetLabel=target?.[2]==='tram'?target[1]+'停留場':target?.[2]==='bus'?target[1]+'の停留所':target?.[1];
  const hasFares=schedule.routes.some(route=>Number.isFinite(route[3]));
  const today = new Intl.DateTimeFormat('sv-SE',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:schedule.timezone}).format();
  const stopLabels=stopOptionLabels(schedule);
  const select = (name,label,current) => `<label><span id="pilot-${name}-label">${label}</span><select name="${name}" aria-labelledby="pilot-${name}-label">${[...stopLabels].map(([id,text])=>`<option value="${e(id)}" ${current===id?'selected':''}>${e(text)}</option>`).join('')}</select></label>`;
  const highlights=area.guide?`<details class="travel-secondary"><summary>沿線の立ち寄り先を選ぶ</summary><ul class="item-list">${area.destinations.map(place=>`<li class="list-item"><div><strong>${e(place.name)}</strong><p class="muted">${e(place.description)}</p></div>${link(transitPilotUrl(area.id,place.id),'この停留所へ','route','text-link')}</li>`).join('')}</ul><p class="muted">風景や見学先の紹介です。滞在後の便は新しく検索してください。<a href="${e(area.guide)}" target="_blank" rel="noopener noreferrer">公式の時刻表と現地案内</a></p></details>`:'';
  return page(title,area.intro,`<div class="flow">${areas}
    ${target&&(!request||target[0]===request.to)?`<section class="trip-destination"><h2>${e(destination.name)}</h2><p>この旅先への検索は${e(targetLabel)}までです。施設までの最後の区間は収録対象外です。${destination.arrivalNote?' '+e(destination.arrivalNote):''}</p>${destination.source?`<a href="${e(destination.source)}" target="_blank" rel="noopener noreferrer">公式案内</a>`:''}</section>`:''}
    ${!isScheduleDate(schedule,today) ? '<p class="notice">今日の日付は収録対象外です。収録期間の日付を選んで当時の時刻表を確認できます。</p>' : ''}
    <form id="pilot-form" class="surface flow">
      <div class="field-grid">${select('from','出発地',defaults?.from ?? (target?area.destinationStart:area.start))}${select('to','目的地',defaults?.to ?? target?.[0] ?? area.end)}</div>
      <div class="field-grid"><label>日付<input type="date" name="date" required min="${iso(schedule.start)}" max="${iso(schedule.end)}" value="${e(defaults?.date ?? (isScheduleDate(schedule,today)?today:iso(schedule.start)))}"></label>
        <label>出発時刻（日本時間）<input type="time" name="time" required value="${e(defaults?.time ?? '10:00')}"></label></div>
      <fieldset><legend>歩く時間の合計上限</legend><div class="world-actions">${walkingLimits.map(n=>`<button type="button" class="chip" data-walk-minutes="${n}">${n===30?'30分':n/60+'時間'}</button>`).join('')}</div><label>分単位で設定（0〜180分）<input type="number" min="0" max="180" step="1" required name="limit" value="${defaults?.limit??30}"></label></fieldset>
      <details class="travel-secondary"><summary>経路の表示条件</summary><label>表示する候補の順番<select name="order"><option value="arrival">到着が早い順</option><option value="fare" ${defaults?.order==='fare'?'selected':''}>収録された運賃が低い順</option><option value="walk" ${defaults?.order==='walk'?'selected':''}>徒歩が短い順</option></select></label>
      <small>表示候補を比較します。運賃が未収録の候補は運賃順の末尾に表示します。</small>
      ${area.mixed?`<label class="check-row"><input type="checkbox" name="mixed" ${defaults?.mixed?'checked':''}>路面電車とバスの両方を使う</label>`:''}</details>
      <button class="button">経路を検索</button>
    </form>
    ${request ? `<section id="pilot-results" tabindex="-1" class="flow"><h2>検索結果</h2>${results(pilot,request,Boolean(origin))}</section>` : ''}
    ${highlights}
    <p class="notice">出発から6時間以内、乗り換え2回までの時刻表検索です。徒歩の時間は推定です。運休、遅延、通行止め、他社の路線は反映されません。</p>
    ${area.fareNote?`<p class="muted">${e(area.fareNote)} <a href="${e(area.guide)}" target="_blank" rel="noopener noreferrer">運賃と乗車の案内</a></p>`:''}
    <details><summary>時刻表と徒歩データの出典</summary><p class="muted">収録期間 ${iso(schedule.start)}〜${iso(schedule.end)} · 検証日 ${schedule.verified}</p>
      <ul class="muted">${schedule.feeds.map(feed=>`<li><a href="${e(feed.source)}" target="_blank" rel="noopener noreferrer">${e(feed.name)} · ${e(area.publisherLabel??feed.publisher)}</a>（${feed.license==='CC-BY-4.0'?'<a href="https://creativecommons.org/licenses/by/4.0/deed.ja" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>':feed.license==='CC0-1.0'?'<a href="https://creativecommons.org/publicdomain/zero/1.0/deed.ja" target="_blank" rel="noopener noreferrer">CC0 1.0</a>':e(feed.license)}）</li>`).join('')}</ul>
      ${area.guide?`<p class="muted">停留所・時刻${hasFares?'・運賃':''}${pilot.geometry.lines.length?'・路線形状':''}を検索用に加工しました。</p>`:''}
      <p class="muted">徒歩 ${pilot.walkDate}算出 · © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors（ODbL）</a>・<a href="https://routing.openstreetmap.de/about.html" target="_blank" rel="noopener noreferrer">FOSSGIS OSRM</a>。<a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener noreferrer">地図の修正</a></p>
    </details>${back}
  </div>`,{narrow:true});
}

export function geometryForLeg(pilot,leg) {
  const {schedule,geometry,footpaths}=pilot;
  if(leg.mode==='walk'){
    const key=schedule.points[leg.from][0]+'>'+schedule.points[leg.to][0];
    return footpaths[key]?[{mode:'walk',coords:footpaths[key]}]:
      [leg.from,leg.to].map(stop=>({mode:'point',coords:[geometry.stops[stop]]}));
  }
  const aligned=geometry.alignments[leg.alignment];
  const mode=schedule.routes[leg.route][2];
  if(!aligned)return [leg.from,leg.to].map(stop=>({mode:'point',coords:[geometry.stops[stop]]}));
  const [lineId,offsets]=aligned,line=geometry.lines[lineId],start=offsets[leg.firstCall],end=offsets[leg.lastCall];
  const point=n=>{const i=Math.floor(n),a=line[i],b=line[Math.min(i+1,line.length-1)];return a.map((v,k)=>v+(b[k]-v)*(n-i));};
  return [{mode,coords:[point(start),...line.slice(Math.floor(start)+1,Math.ceil(end)),point(end)]}];
}
export function journeyMarkers(pilot,legs){
  const {geometry,schedule}=pilot;
  const marks=new Map();
  const add=(id,kind)=>{
    const coords=geometry.stops[id], label=schedule.points[id]?.[1];
    if(coords)marks.set(id,{coords,label,kind});
  };
  for(const leg of legs)if(leg.mode==='ride'){add(leg.from,'ride');add(leg.to,'transfer');}
  add(legs[0].from,'start');add(legs.at(-1).to,'end');
  const ordered=[legs[0].from,...legs.flatMap(leg=>[leg.from,leg.to])];
  return [...new Set(ordered)].filter(id=>marks.has(id)).map((id,index)=>({...marks.get(id),id,number:index+1}));
}

export function mountRouteMaps(root,pilot) {
  let close=()=>{};
  const panel=root.querySelector('[data-journeys]');
  if(panel){
    const journeys=JSON.parse(panel.dataset.journeys),tabs=[...panel.querySelectorAll('[data-route-index]')];
    const choose=index=>{
      const chosen=journeys[index],legs=chosen.flatMap(leg=>geometryForLeg(pilot,leg));
      tabs.forEach((tab,i)=>{
        tab.setAttribute('aria-pressed',String(i===index));
        panel.querySelector('#route-option-'+i).hidden=i!==index;
      });
      close();
      close=practicalMap(panel.querySelector('.tile-widget'),(pilot.area??transitArea()).center,{legs,markers:journeyMarkers(pilot,chosen),fit:true});
      panel.querySelector('[data-route-coverage]').textContent=legs.some(l=>l.mode==='point')?
        '形状が未収録の区間は両端の地点のみ。徒歩時間は概算です。':'路線と収録済みの徒歩経路を表示しています。徒歩時間は概算です。';
    };
    tabs.forEach((tab,index)=>{tab.onclick=()=>choose(index);});
    choose(0);
  }
  for(const button of root.querySelectorAll('[data-walk-minutes]'))button.onclick=()=>{button.form.elements.limit.value=button.dataset.walkMinutes;};
  return ()=>close();
}


export function mountSavedRouteMap(root,journey,load) {
  const details=root.querySelector('[data-saved-journey-map]');
  if(!details||!journey)return ()=>{};
  const panel=details.querySelector('[data-saved-map-content]');
  let close=()=>{},generation=0;
  async function toggle(){
    const turn=++generation;
    close();
    if(!details.open)return;
    panel.textContent='地図を開いています。';
    try{
      const pilot=await load(journey.area??'toyama');
      if(turn!==generation)return;
      if(journey.version!==journeyVersion(pilot)){
        panel.textContent='経路データが更新されました。保存時の時刻は上に残っています。現在のデータで検索し直せます。';
        return;
      }
      const legs=journey.legs.flatMap(leg=>geometryForLeg(pilot,leg));
      panel.innerHTML=practicalMarkup('保存した乗降・徒歩・乗換の地図');
      close=practicalMap(panel.querySelector('.tile-widget'),(pilot.area??transitArea()).center,{legs,markers:journeyMarkers(pilot,journey.legs),fit:true});
      const note=document.createElement('p');note.className='muted';
      note.textContent=legs.some(leg=>leg.mode==='point')?'形状が未収録の区間は両端の地点のみ表示します。徒歩は概算です。':'収録時の路線と徒歩経路です。徒歩は概算です。';
      panel.append(note);
    }catch{
      if(turn===generation)panel.textContent='地図を開けませんでした。乗り降りと徒歩は上の一覧でご確認ください。';
    }
  }
  details.addEventListener('toggle',toggle);
  return ()=>{generation++;close();details.removeEventListener('toggle',toggle);};
}
