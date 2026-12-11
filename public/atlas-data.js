import {collections,places} from './data.js';
import {prefectures} from './world-data.js';

export const atlasRegions=[
  {id:'hokkaido',name:'北海道',ink:'#aebb93',shade:'#426756',label:[141.61,44.9]},
  {id:'tohoku',name:'東北',ink:'#c4cb93',shade:'#54663b',label:[142.9,40.65]},
  {id:'kanto',name:'関東',ink:'#d6c197',shade:'#775b40',label:[143.12,36.84]},
  {id:'chubu',name:'中部',ink:'#bdd0a6',shade:'#4e6740',label:[136.62,38.32]},
  {id:'kinki',name:'近畿',ink:'#e1bf9d',shade:'#72533e',label:[136.28,32.8]},
  {id:'chugoku',name:'中国',ink:'#e7ca98',shade:'#795d38',label:[132.18,36.63]},
  {id:'shikoku',name:'四国',ink:'#dbc79e',shade:'#785739',label:[133.45,31.86]},
  {id:'kyushu',name:'九州・沖縄',ink:'#d8b89a',shade:'#795341',label:[125.8,30.52]}
];
export const atlasRegionFor=id=>atlasRegions.find(region=>region.id===id);
export const atlasPrefecturesFor=region=>prefectures.filter(pref=>pref.region===region?.name);

export const discoveryKinds={
  parks:'公園・自然',mountains:'山',culture:'文化・遺産',springs:'温泉'
};
const groups={
  'national-park':'parks','quasi-park':'parks','unesco-geopark':'parks',biosphere:'parks',
  'mountain-100':'mountains','world-heritage':'culture',temple:'culture',onsen:'springs'
};
const normalize=text=>String(text??'').normalize('NFKC').trim().toLocaleLowerCase('ja');
const placeById=new Map(places.map(place=>[place.id,place]));
const compare=(a,b)=>a.name.localeCompare(b.name,'ja');
export const atlasDiscoveries=collections.filter(book=>groups[book.id]).flatMap(book=>book.items.map(item=>{
  const place=placeById.get(item.id);
  const area=item.area??place?.region??'';
  const coords=item.coords??(place?[[place.lat,place.lng]]:[]);
  if(!coords.length)return null;
  return {
    id:book.id+':'+item.id,kind:groups[book.id],name:item.name,area,coords,
    prefs:prefectures.filter(pref=>area.includes(pref.name)).map(pref=>pref.id),
    book:book.name,source:item.source??book.source??place?.source,
    href:'#stamps/'+book.id+'?'+new URLSearchParams({item:item.id}),
    terms:normalize([item.name,area,book.name,item.peak??''].join(' '))
  };
}).filter(Boolean)).sort(compare);
const discoveryById=new Map(atlasDiscoveries.map(item=>[item.id,item]));
export const discoveryByKey=key=>discoveryById.get(key);
export function findDiscoveries(prefs,kind='',query=''){
  const selected=new Set(prefs),tokens=normalize(query).split(/\s+/).filter(Boolean);
  return atlasDiscoveries.filter(item=>(!kind||item.kind===kind)&&
    (!selected.size||item.prefs.some(id=>selected.has(id)))&&tokens.every(token=>item.terms.includes(token)));
}
