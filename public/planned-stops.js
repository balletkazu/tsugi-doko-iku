import {discoveryByKey} from './atlas-data.js';
import {escapeHtml as e} from './core.js';
import {transitAreasForPref,transitPilotUrl} from './transit-regions.js';
import {link} from './ui.js';
import {prefectures} from './world-data.js';

const limit=12;
const labels=new Map(prefectures.map(prefecture=>[prefecture.id,prefecture.name]));
export const plannedStopsUrl='#atlas?show=saved';
export const plannedStopsBookletUrl='#trip/new?stops=1';

export function plannedStop(id,pref){
  const spot=discoveryByKey(id);
  if(!spot?.prefs.includes(pref)||!labels.has(pref))return null;
  return {id,pref,spot};
}

export function plannedStops(value){
  if(!Array.isArray(value))return [];
  const seen=new Set(),result=[];
  for(const row of value){
    const stop=plannedStop(row?.id,row?.pref);
    if(!stop||seen.has(stop.id))continue;
    seen.add(stop.id);
    result.push(stop);
    if(result.length===limit)break;
  }
  return result;
}

const stopReferences=stops=>stops.map(({id,pref})=>({id,pref}));

export function changePlannedStop(game,id,pref,keep){
  const stops=plannedStops(game.planStops),present=stops.some(stop=>stop.id===id);
  if(keep===present)return game;
  if(!keep)return {...game,planStops:stopReferences(stops.filter(stop=>stop.id!==id))};
  const stop=plannedStop(id,pref);
  if(!stop)throw new Error('この地点は立ち寄り候補にできません。');
  if(stops.length>=limit)throw new Error('候補は12件までです。使わない候補を外してから追加してください。');
  return {...game,planStops:stopReferences([...stops,stop])};
}

function spotUrl({id,pref}){
  return '#atlas?'+new URLSearchParams({pref,region:'1',spot:id});
}

function transitUrl({pref,spot}){
  for(const area of transitAreasForPref(pref)){
    const destination=area.destinations.find(place=>place.name===spot.name);
    if(destination)return transitPilotUrl(area.id,destination.id);
  }
  return '#route?'+new URLSearchParams({to:spot.name});
}

export function stopList(stops){
  return `<ol class="plan-stop-list">${stops.map(stop=>`<li><strong>${e(stop.spot.name)}</strong>
    <small class="muted">${e(labels.get(stop.pref))}</small><div class="actions no-print">
    ${link(spotUrl(stop),'地図で見る','pin','text-link')}${link(transitUrl(stop),'行き方を調べる','route','text-link')}
    </div></li>`).join('')}</ol>`;
}

export function selectedStopInputs(stops){
  if(!stops.length)return '';
  return `<fieldset class="flow"><legend>しおりに入れる立ち寄り候補</legend>
    <p class="muted">地図で追加した順にしおりへ入ります。それぞれの行き方は保存後に調べられます。</p>
    ${stops.map(stop=>`<label class="check-row"><input type="checkbox" name="plan-stop" value="${e(stop.pref+'|'+stop.id)}" checked><span>${e(stop.spot.name)} <small class="muted">${e(labels.get(stop.pref))}</small></span></label>`).join('')}
  </fieldset>`;
}

export function selectedStopReferences(fields){
  return stopReferences(plannedStops(fields.filter(value=>typeof value==='string').map(value=>{
    const split=value.indexOf('|');
    return {pref:value.slice(0,split),id:value.slice(split+1)};
  })));
}
