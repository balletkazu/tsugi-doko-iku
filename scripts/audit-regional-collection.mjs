import {readFile} from 'node:fs/promises';
import {parseArgs} from 'node:util';
import {keepsakesFor,regionalItems,regionalTopics} from '../public/regional-data.js';
import {editionItems} from '../public/regional-editions.js';
import {collectionSheets} from '../public/collection-art.js';
import {collectionItem,searchCollection} from '../public/item-catalog.js';
import {furnitureForArea,homeStock} from '../public/home-layout.js';
import {activities} from '../public/world-data.js';

const {values}=parseArgs({options:{sheet:{type:'string',multiple:true,default:[]}}});
const matching=item=>!values.sheet.length||values.sheet.some(prefix=>item.sheet?.startsWith(prefix));
const released=searchCollection('regional').filter(matching);
const issues=[];
const names=new Set(),images=new Map();
const normalized=text=>text.normalize('NFKC').replace(/\s/g,'');
const warning=(id,issue)=>issues.push({id,issue});

async function packedArt(item){
  if(!Object.hasOwn(editionItems,item.id))return true;
  const frames=collectionSheets[item.sheet],box=frames?.[item.art];
  if(!box||box[0]<4||box[1]<4||box[2]>124||box[3]>124)return false;
  if(!images.has(item.sheet)){
    images.set(item.sheet,readFile(new URL(`../public/assets/catalog/${item.sheet}.webp`,import.meta.url))
      .then(bytes=>bytes.toString('ascii',12,16)==='VP8X'&&bytes.readUIntLE(24,3)===511&&bytes.readUIntLE(27,3)===128*Math.ceil(frames.length/4)-1)
      .catch(()=>false));
  }
  return images.get(item.sheet);
}

const inventory=await Promise.all(released.map(async item=>{
  const entry=regionalItems[item.id],prefs=[entry.pref].flat();
  const eligible=entry.themes.some(activity=>Object.hasOwn(activities,activity)&&prefs.some(pref=>entry.aliases.some(place=>
    keepsakesFor({source:'self-confirmed',activity,pref,place}).includes(item.id))));
  if(!eligible)warning(item.id,'No working self-confirmed acquisition');
  if(!await packedArt(item))warning(item.id,'Missing art or incompatible crop on the published sheet');
  if(!Object.hasOwn(regionalTopics,item.topic))warning(item.id,'Missing production topic');
  const label=normalized(item.name);
  if(names.has(label))warning(item.id,'Duplicate catalog name in the checked inventory');
  names.add(label);
  const placeable=homeStock({localFinds:[item.id]}).includes(item.id)&&['room','garden'].some(area=>furnitureForArea(area,item.id));
  if(!placeable)warning(item.id,'No valid arrangement area');
  return {eligible,placeable,wearable:!!collectionItem(item.id).wear,topic:item.topic};
}));

const count=predicate=>inventory.filter(predicate).length;
console.log(JSON.stringify({published:released.length,obtainable:count(item=>item.eligible),placeable:count(item=>item.placeable),
  wearable:count(item=>item.wearable),topics:Object.fromEntries(Object.keys(regionalTopics).map(topic=>[topic,count(item=>item.topic===topic)])),issues},null,2));
if(issues.length||!inventory.length)process.exitCode=1;
