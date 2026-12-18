import {discoveryByKey} from './atlas-data.js';
import {editionItems,regionalTowns} from './regional-editions.js';
import {places} from './data.js';

export function planReferenceUrl({kind,id,pref}){
  return '#trip/new?'+new URLSearchParams({reference:kind+':'+id,...(pref?{pref}:{})});
}

export function resolvePlanReference(reference,pref){
  if(typeof reference!=='string'||reference.length>180)return null;
  const split=reference.indexOf(':');
  if(split<1)return null;
  const kind=reference.slice(0,split),id=reference.slice(split+1);
  if(kind==='keepsake'&&Object.hasOwn(editionItems,id)){
    const item=editionItems[id],town=regionalTowns[item.cityId];
    return {reference,pref:item.pref,name:item.subject,area:town.name,source:item.source,sourceName:item.sourceName,
      href:'#atlas?'+new URLSearchParams({pref:item.pref,region:'1',city:item.cityId}),
      story:'#cabinet?'+new URLSearchParams({item:id})};
  }
  if(kind==='spot'){
    const spot=discoveryByKey(id);
    if(!spot)return null;
    const area=spot.prefs.includes(pref)?pref:spot.prefs[0];
    if(!area)return null;
    return {reference,pref:area,name:spot.name,area:spot.area,source:spot.source,sourceName:spot.book,
      href:'#atlas?'+new URLSearchParams({pref:area,region:'1',spot:spot.id}),story:spot.href};
  }
  if(kind==='place'){
    const place=places.find(item=>item.id===id);
    if(place)return {reference,pref:'',name:place.name,area:place.region,source:place.source,sourceName:'掲載情報',href:'#place/'+encodeURIComponent(id)};
  }
  return null;
}
