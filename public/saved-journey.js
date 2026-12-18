import {escapeHtml as e} from './core.js';
import {transitArea,transitDestination} from './transit-regions.js';

export const transitNames={bus:'バス',tram:'路面電車',rail:'鉄道',place:'周辺地点'};
export const routeTitles=['徒歩のみ','路面電車','バス','路面電車とバス'];
export const timeAt=seconds=>{
  const h=Math.floor(seconds/3600),m=Math.floor(seconds/60)%60;
  return (h>=24?'翌日 ':'')+String(h%24).padStart(2,'0')+':'+String(m).padStart(2,'0');
};
export const minutes=seconds=>Math.ceil(seconds/60)+'分';
export const isoDate=short=>short.slice(0,4)+'-'+short.slice(4,6)+'-'+short.slice(6);

export function journeyVersion(pilot){
  const {schedule,walkDate,geometry}=pilot;
  return JSON.stringify([schedule.pointHash,schedule.verified,schedule.feeds.map(feed=>feed.sha256??feed.version),walkDate,geometry.builtOn]);
}

export function makeJourney(pilot,request,route,destinationId){
  const {schedule}=pilot;
  const area=pilot.area??transitArea('toyama');
  const place=area.destinations.find(item=>item.id===destinationId);
  const destination=place?.stop===request.to?place:null;
  const point=id=>schedule.points.find(([key])=>key===id)?.[1];
  const description=route.legs.map(leg=>{
    const [,from]=schedule.points[leg.from];
    const [,to]=schedule.points[leg.to];
    if(leg.mode==='walk')return {from,to,mode:'walk',duration:leg.end-leg.start};
    const [,line,mode]=schedule.routes[leg.route];
    return {from,to,line,mode,start:leg.start,end:leg.end};
  });
  return {area:area.id,region:area.pref,destination:destination?.id??'',place:destination?.name??point(request.to),
    fromLabel:point(request.from),toLabel:point(request.to),request:{...request},
    start:route.start,end:route.end,walk:route.walk,rides:route.rides,mask:route.mask,fare:route.fare,
    description,legs:route.legs,version:journeyVersion(pilot),verified:schedule.verified,
    validUntil:isoDate(schedule.end)};
}

export function sameJourney(a,b){
  if(!a||a.region!==b.region||a.destination!==b.destination||a.version!==b.version)return false;
  const settings=({request})=>[request.from,request.to,request.date,request.time,request.limit,request.mixed].join('|');
  if(settings(a)!==settings(b))return false;
  return JSON.stringify(a.legs)===JSON.stringify(b.legs);
}
export function journeyLines(value){
  if(!value)return [];
  const {date,limit}=value.request;
  return [
    date+'（日本時間） '+value.fromLabel+' → '+value.toLabel,
    timeAt(value.start)+'以降 · '+timeAt(value.end)+'着 · 徒歩 約'+minutes(value.walk)+' / 上限'+limit+'分',
    ...value.description.map(leg=>leg.mode==='walk'?
      '徒歩 約'+minutes(leg.duration)+' '+leg.from+' → '+leg.to:
      transitNames[leg.mode]+' '+leg.line+' '+timeAt(leg.start)+'発 '+leg.from+' → '+timeAt(leg.end)+'着 '+leg.to),
    ...(value.rides?[Number.isFinite(value.fare)?'収録運賃 '+value.fare+'円（割引等は未反映）':'全区間の運賃は未収録']:[]),
    '保存時の時刻表から作成。運休・遅延等は未反映。徒歩は概算。'
  ];
}
export function savedJourneyMarkup(value){
  const place=transitDestination(value.destination);
  const [route,summary,...steps]=journeyLines(value);
  return `<section class="saved-journey flow" aria-label="保存した経路">
    <h2>保存した経路</h2><p>${e(route)}</p><strong>${e(summary)}</strong>
    ${place?.nearby?`<p class="muted">${e(place.name)}の周辺までの案内です。最後の区間は収録対象外です。${place.arrivalNote?' '+e(place.arrivalNote):''} ${place.source?`<a href="${e(place.source)}" target="_blank" rel="noopener noreferrer">施設の公式案内</a>`:''}</p>`:''}
    <details><summary>乗り降りと徒歩を見る</summary><ul class="route-steps">${steps.slice(0,-1).map(line=>`<li>${e(line)}</li>`).join('')}</ul></details>
    <details class="no-print" data-saved-journey-map><summary>保存した経路を地図で見る</summary><div data-saved-map-content></div></details>
    <p class="muted">保存時の時刻表による案内です。運休・遅延等は反映しません。徒歩は概算です。<br>データ確認日 ${e(value.verified)} · 収録期限 ${e(value.validUntil)}</p>
  </section>`;
}
