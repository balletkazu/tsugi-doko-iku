import {regionalItems,regionalTopic} from './regional-data.js';
import {homeWaveModels} from './home-wave2.js';
import {trailHomeModels} from './home-wave3.js';
import {eveningHomeModels} from './home-wave4.js';
import {travelFixtureModels} from './travel-fixtures.js';

const commonItems = {plant:'窓辺の鉢植え',books:'積み重ねた本',leaf:'押し葉の標本',shell:'貝殻の標本',wheel:'車輪の置物',ticket:'乗車券の額',wing:'翼の模型',stone:'山石の標本',bowl:'旅の小鉢',lamp:'山小屋のランプ',cup:'陶器のカップ',frame:'小さな写真額',drop:'雨粒の風鈴',snow:'雪の結晶飾り',fern:'シダの鉢',teaset:'藍染めの茶器',lantern:'星あかりの灯籠',brooch:'朝露のブローチ',rug:'夕焼けの織物'};
// Each footprint is measured in tiles. Furniture artwork is drawn above the occupied floor tiles.
const furnishings={
  bed:{name:'窓辺のベッド',art:0,w:2,h:3,pose:'look',line:'ベッドのそばで、ひと休み。'},
  shelf:{name:'木の本棚',art:1,w:2,h:1,pose:'read',line:'旅の本をめくりました。'},
  tea:{name:'お茶のテーブル',art:2,w:2,h:2,pose:'look',line:'お茶のテーブルで、ひと息。'},
  chair:{name:'森色の椅子',art:3,w:1,h:1,pose:'look',line:'椅子のそばで、ひと休み。'},
  plant:{name:'窓辺の鉢植え',art:4,w:1,h:1},fern:{name:'シダの鉢',art:4,w:1,h:1},
  rug:{name:'夕焼けの織物',art:5,w:2,h:2,flat:true},lamp:{name:'山小屋のランプ',art:6,w:1,h:1},
  lantern:{name:'星あかりの灯籠',art:6,w:1,h:1},bench:{name:'庭のベンチ',art:7,w:2,h:1,pose:'look',line:'庭を眺めて、ひと休み。'},
  pond:{name:'睡蓮の小池',art:8,w:2,h:2,outside:true,groundArt:true},greenhouse:{name:'小さな温室',art:9,w:2,h:2,outside:true},
  stream:{name:'石を並べた小川',art:10,w:3,h:1,outside:true,groundArt:true},
  'oak-desk':{name:'オークの旅机',sheet:'home-crafts',art:0,w:2,h:1,scale:1.65,pose:'read',line:'旅先のことを手帖で振り返りました。'},
  'rocking-chair':{name:'木のロッキングチェア',sheet:'home-crafts',art:1,w:1,h:1,scale:1.11,pose:'look',line:'椅子のそばで、少しひと休み。'},
  'potted-hydrangea':{name:'あじさいの鉢',sheet:'home-crafts',art:2,w:1,h:1,scale:.93,outside:true},
  'cedar-birdbath':{name:'庭の小さな水鉢',sheet:'home-crafts',art:3,w:1,h:1,scale:.8,outside:true},
  'indigo-stool':{name:'藍の座布団の腰掛け',sheet:'house-edition-01',art:0,w:1,h:1,scale:.91,pose:'look',line:'腰を下ろして旅を振り返った。'},
  'souvenir-cabinet':{name:'旅の飾り棚',sheet:'house-edition-01',art:1,w:2,h:1,scale:1.50},
  'stitched-frame':{name:'藍の刺し子の壁飾り',sheet:'house-edition-01',art:2,w:1,h:1,scale:1.11,wall:true},
  'reed-bench':{name:'竹の庭いす',sheet:'house-edition-01',art:3,w:2,h:1,scale:1.24,outside:true,pose:'look',line:'庭の風を感じて、ひと休み。'},
  'lily-basin':{name:'小さな睡蓮の水鉢',sheet:'house-edition-01',art:4,w:1,h:1,scale:.92,outside:true},
  'cedar-lantern':{name:'杉の庭灯り',sheet:'house-edition-01',art:5,w:1,h:1,scale:.9,outside:true},
  ...homeWaveModels,...trailHomeModels,...eveningHomeModels,...travelFixtureModels
};

export const relicIcons = {fish:0,tuna:1,snake:2,rabbit:3};
export const collectionCategories = {regional:'ご当地',objects:'家具・道具',garden:'植物・庭',memory:'思い出'};
const garden = new Set(['plant','fern','bench','pond','greenhouse','stream','lantern','potted-hydrangea','cedar-birdbath','reed-bench','lily-basin','cedar-lantern']);
const objects = new Set([...Object.keys(furnishings), 'books','teaset','cup','frame']);
const olderWearables = new Set(Object.keys(commonItems).filter(id=>id!=='plant'&&id!=='books'));
const entries = Object.entries({...commonItems,...Object.fromEntries(Object.entries(furnishings).map(([id,model])=>[id,model.name]))})
  .map(([id,name])=>[id,{id,name,category:garden.has(id)||furnishings[id]?.outside?'garden':objects.has(id)?'objects':'memory',
    wear:olderWearables.has(id),placement:{name,w:1,h:1,wall:id==='frame'||id==='ticket',...furnishings[id]}}]);
for(const [id,item] of Object.entries(regionalItems)){
  entries.push([id,{id,...item,topic:regionalTopic(id),category:'regional',wear:!!item.wear,
    placement:{name:item.name,art:item.art,sheet:item.sheet,icon:item.icon,wall:!!item.wall,scale:item.wall?.93:.72,w:1,h:1}}]);
}
export const collection = new Map(entries);
if(collection.size!==entries.length)throw new Error('Duplicate collection ID');
export const collectionItem = id=>collection.get(id);
export const itemNames = Object.fromEntries(entries.map(([id,item])=>[id,item.name]));
const normalize = text=>text.normalize('NFKC').toLocaleLowerCase('ja-JP').trim();
const terms = new Map(entries.map(([id,item])=>[id,normalize([item.name,item.place,item.subject,...(item.aliases??[])].filter(Boolean).join(' '))]));
const allItems=[...collection.values()].filter(item=>!item.variantOf);
const shelves = new Map(Object.keys(collectionCategories).map(category=>[category,allItems.filter(item=>item.category===category)]));
const prefShelves=new Map(),topicShelves=new Map();
function indexItem(index,key,item){
  if(!index.has(key))index.set(key,[]);
  index.get(key).push(item);
}
for(const item of shelves.get('regional')){
  for(const pref of [item.pref].flat()){
    indexItem(prefShelves,pref,item);
    indexItem(prefShelves,pref+'/'+item.topic,item);
  }
  indexItem(topicShelves,item.topic,item);
}
export function searchCollection(category,query='',topic='',pref=''){
  const keywords=normalize(query).split(/\s+/u).filter(Boolean);
  const shelf=category==='regional'&&pref?prefShelves.get(topic?pref+'/'+topic:pref):
    category==='regional'&&topic?topicShelves.get(topic):category?shelves.get(category):allItems;
  if(!shelf)return [];
  return keywords.length?shelf.filter(item=>keywords.every(word=>terms.get(item.id).includes(word))):shelf;
}
export function countOwnedRegional(ids){
  const kinds=new Set();
  for(const id of ids){
    const item=collection.get(id);
    if(item?.category==='regional')kinds.add(item.variantOf??id);
  }
  return kinds.size;
}
