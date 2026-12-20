// Compile the editorial batches once. A saved keepsake always uses its stable ID.
export const prefectureId=/^JP-(?:0[1-9]|[1-3][0-9]|4[0-7])$/;
const stableId=/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const addUnique=(index,id,value,description)=>{
  if(Object.hasOwn(index,id))throw new Error(`Duplicate ${description}: ${id}`);
  index[id]=value;
};

export function compileEditions(volumes){
  const names={},towns={},items={},art={};
  for(const volume of volumes){
    for(const [pref,name] of Object.entries(volume.names)){
      if(!prefectureId.test(pref)||!name?.trim())throw new Error(`Invalid edition: ${pref}`);
      // The first heading stays visible when a later batch expands that prefecture.
      if(!Object.hasOwn(names,pref))names[pref]=name;
    }
    for(const [id,town] of Object.entries(volume.towns)){
      if(!stableId.test(id)||id!==town.id||!prefectureId.test(town.pref)||!town.name?.trim()
        ||!Number.isFinite(town.lat)||!Number.isFinite(town.lon)||town.lat<20||town.lat>46||town.lon<122||town.lon>154)
        throw new Error(`Invalid municipality: ${id}`);
      addUnique(towns,id,town,'municipality');
    }
    for(const [id,item] of Object.entries(volume.items)){
      if(!stableId.test(id)||!item.name?.trim()||!item.fact?.trim()||!item.story?.trim()||!item.sourceName?.trim()
        ||!Array.isArray(item.aliases)||!item.aliases.length||!Array.isArray(item.themes)||!item.themes.length)
        throw new Error(`Incomplete keepsake: ${id}`);
      const source=new URL(item.source);
      if(source.protocol!=='https:'||source.username||source.password
        ||!/^\d{4}-\d{2}-\d{2}$/.test(item.verified)||!Number.isInteger(item.art)||item.art<0)
        throw new Error(`Invalid keepsake credit or art: ${id}`);
      addUnique(items,id,item,'keepsake');
    }
    for(const [sheet,frames] of Object.entries(volume.art)){
      if(!stableId.test(sheet)||!Array.isArray(frames)||frames.length<1||frames.length>16)throw new Error(`Invalid art sheet: ${sheet}`);
      addUnique(art,sheet,frames,'art sheet');
    }
  }
  const townsByPref=new Map(),itemsByPref=new Map(),itemsByTown=new Map(),slots=new Set();
  const append=(map,key,value)=>{
    if(!map.has(key))map.set(key,[]);
    map.get(key).push(value);
  };
  for(const town of Object.values(towns)){
    if(!Object.hasOwn(names,town.pref))throw new Error(`Missing prefecture heading: ${town.id}`);
    append(townsByPref,town.pref,town);
  }
  for(const [id,item] of Object.entries(items)){
    if(!Object.hasOwn(towns,item.cityId)||towns[item.cityId].pref!==item.pref)
      throw new Error(`Missing municipality for: ${id}`);
    const box=art[item.sheet]?.[item.art],slot=`${item.sheet}/${item.art}`;
    if(box?.length!==4||box.some(v=>!Number.isInteger(v)||v<0||v>128)||box[0]>=box[2]||box[1]>=box[3]||slots.has(slot))
      throw new Error(`Invalid or reused keepsake art: ${id}`);
    slots.add(slot);
    if(item.variantOf){
      const original=Object.hasOwn(items,item.variantOf)&&items[item.variantOf];
      if(!original||original.variantOf||original.cityId!==item.cityId||original.topic!==item.topic)
        throw new Error(`Invalid keepsake variant: ${id}`);
      continue;
    }
    append(itemsByPref,item.pref,[id,item]);
    append(itemsByTown,item.cityId,[id,item]);
  }
  return {names,towns,items,art,
    townsFor:pref=>townsByPref.get(pref)??[],
    itemsFor:(pref,city='')=>city?(towns[city]?.pref===pref?itemsByTown.get(city)??[]:[]):itemsByPref.get(pref)??[]
  };
}
