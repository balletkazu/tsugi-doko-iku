import {regionalTopic} from './regional-data.js';
import {validJourneyMode} from './journey-modes.js';

function realStampCount(profile){
  const keys=new Set(Object.keys(profile.stamps??{}));
  for(const [key,entries] of Object.entries(profile.visits??{})){
    if(entries.some(entry=>entry.kind==='self'||entry.kind==='gps'))keys.add(key);
  }
  return keys.size;
}
const realEntries=game=>(game.entries??[]).filter(entry=>entry.source==='self-confirmed');
const activity=(...kinds)=>entry=>kinds.includes(entry.activity);
const recorded=predicate=>(_profile,_records,game)=>realEntries(game).some(predicate);
const nameMatches=pattern=>entry=>pattern.test(String(entry.place??'').normalize('NFKC').replace(/\s/g,''));
const island=nameMatches(/伊豆大島|小値賀|犬島|利尻島|礼文島|屋久島|奄美大島|佐渡島|与那国島/u);
const keepsakes=game=>[...new Set(realEntries(game).flatMap(entry=>entry.finds??[]))];
const atelierCount=minimum=>(_profile,_records,game)=>keepsakes(game).filter(id=>regionalTopic(id)==='craft').length>=minimum;
const localFind=(...ids)=>recorded(entry=>(entry.finds??[]).some(id=>ids.includes(id)));
const coastalKeepsakes=['hachiman-boat','ine-boathouse','shimanto-oar-boat','shionomisaki-lighthouse-picture'];
const ravine=nameMatches(/渓谷|峡谷/u);
const placeRecorded=entry=>typeof entry.place==='string'&&!!entry.place.trim();
const twoKindsOfMemory=(_profile,_records,game)=>{
  const topics=new Set(keepsakes(game).map(regionalTopic));
  return topics.has('craft')&&topics.has('nature');
};
function regionalTables(_profile,_records,game){
  const prefectures=new Set();
  for(const entry of realEntries(game)){
    if(entry.activity!=='meal'||!entry.pref||!(entry.finds??[]).some(id=>regionalTopic(id)==='food'))continue;
    prefectures.add(entry.pref);
    if(prefectures.size>=2)return true;
  }
  return false;
}
const virtualOuting=(_profile,_records,game)=>(game.explored??[]).some(id=>/^JP-(?:0[1-9]|[1-3]\d|4[0-7])$/.test(id));
function journeyMemories(predicate){
  return (_profile,_records,game)=>{
    const journeys=new Map((game.dayTrips??[]).filter(journey=>Number.isFinite(journey.endedAt))
      .map(journey=>[journey.id,{journey,entries:[]}]));
    for(const entry of realEntries(game))journeys.get(entry.dayTripId)?.entries.push(entry);
    return Array.from(journeys.values()).some(({journey,entries})=>predicate(entries,journey));
  };
}

export const milestones=[
  {id:'first-stamp',name:'旅のはじまり',theme:'記録',detail:'スタンプを1個押す',qualifies:profile=>realStampCount(profile)>=1},
  {id:'three-stamps',name:'あちこち旅する人',theme:'記録',detail:'スタンプを3個押す',qualifies:profile=>realStampCount(profile)>=3},
  {id:'first-booklet',name:'小さな旅の支度',theme:'記録',detail:'旅のしおりを1冊保存する',qualifies:(_profile,records)=>(records.trips??[]).length>=1},
  {id:'mountain-path',name:'風を聴く登山者',theme:'自然',detail:'登山か山頂の体験を記録する',qualifies:recorded(activity('hike','peak'))},
  {id:'hot-spring-note',name:'湯けむり探訪',theme:'休息',detail:'温泉の体験を記録する',qualifies:recorded(activity('spa'))},
  {id:'valley-echo',name:'谷の音を拾う人',theme:'自然',detail:'渓谷や峡谷での体験を、地名とともに記録する',hidden:true,qualifies:recorded(ravine)},
  {id:'island-breeze',name:'島風の旅人',theme:'自然',detail:'図鑑の対象となる離島の旅を、地名とともに記録する',hidden:true,qualifies:recorded(island)},
  {id:'window-seat',name:'車窓の観察者',theme:'移動',detail:'電車で旅した体験を記録する',qualifies:recorded(activity('train'))},
  {id:'field-observer',name:'小さな自然の観察者',theme:'自然',detail:'自然観察の体験を記録する',qualifies:recorded(activity('nature'))},
  {id:'makers-story',name:'作り手の話を聴く人',theme:'文化',detail:'地域の工芸に触れた記念品を持ち帰る',hidden:true,qualifies:recorded(entry=>(entry.finds??[]).includes('nara-brush'))},
  {id:'light-on-the-page',name:'光の採集家',theme:'文化',detail:'風景を撮影した体験に、写真を添えて保存する',qualifies:recorded(entry=>entry.activity==='photo'&&!!entry.photo)},
  {id:'first-material','name':'手仕事に出会う旅','theme':'文化','detail':'工芸の記念品をひとつ持ち帰る',qualifies:atelierCount(1)},
  {id:'three-ateliers',name:'素材の旅をつづる人',theme:'文化',detail:'異なる工芸の記念品を3種持ち帰る',hidden:true,qualifies:atelierCount(3)},
  {id:'tales-and-beads',name:'土地の昔話を拾う人',theme:'文化',detail:'出雲の玉作や高野山の伝承に触れた旅を記録する',hidden:true,qualifies:localFind('izumo-bead','koyasan-pine')},
  {id:'geology-trace',name:'地面の記憶を訪ねる人',theme:'自然',detail:'翡翠や湯けむりをきっかけに土地の地質の記録を残す',hidden:true,qualifies:localFind('itoigawa-jade','unzen-steam')},
  {id:'omi-water',name:'湖の暮らしをたどる人',theme:'文化',detail:'ヨシの湖辺や八幡堀での体験を記録する',qualifies:localFind('hachiman-reed','hachiman-boat')},
  {id:'craft-hand',name:'手に伝わる工芸',theme:'文化',detail:'近江上布や越前漆器などの体験を記録する',qualifies:localFind('aisho-linen','sabae-lacquer','kanazawa-gold','nomi-kutani','koka-shigaraki')},
  {id:'water-texture',name:'水辺の手帖',theme:'自然',detail:'三方五湖か千里浜で見た水辺の景色を記録する',hidden:true,qualifies:localFind('wakasa-lakes','hakui-sand')},
  {id:'old-streets',name:'昔の暮らしに耳を澄ます人',theme:'文化',detail:'町家や一乗谷の歴史に触れた体験を記録する',hidden:true,qualifies:localFind('kanazawa-lattice','fukui-ichijodani')},
  {id:'first-travel-memory',name:'手帖の最初の一頁',theme:'記録',detail:'自分の体験を絵日記に残す',qualifies:recorded(()=>true)},
  {id:'wake-watcher',name:'船のあとに続く波',theme:'移動',detail:'船に乗った体験を記録する',qualifies:recorded(activity('boat'))},
  {id:'local-table',name:'土地の味を覚えている',theme:'文化',detail:'土地の名前と一緒に、ご当地の食事を記録する',qualifies:recorded(entry=>entry.activity==='meal'&&placeRecorded(entry))},
  {id:'weather-on-paper',name:'雨や雪の音を聴く人',theme:'自然',detail:'雨か雪の中を散歩した体験を記録する',hidden:true,qualifies:recorded(activity('rain','snow'))},
  {id:'crafted-and-found',name:'手ざわりの違う二つのもの',theme:'文化',detail:'工芸の記念品と自然の記念品を、自分の旅からひとつずつ持ち帰る',hidden:true,qualifies:twoKindsOfMemory},
  {id:'first-storybook-walk',name:'絵地図の小さな散歩',theme:'仮想の旅',detail:'絵地図から仮想の散策に出かける',qualifies:virtualOuting},
  {id:'local-storyteller',name:'ふるさとの語り部',theme:'貢献',detail:'編集部が地域の提案を採用した記念',hidden:true,qualifies:()=>false},
  {id:'companion-memory',name:'旅を分かち合う人',theme:'おとも',detail:'旅を終えたおともから届いた記念',hidden:true,qualifies:()=>false},
  {id:'packed-memories',name:'思い出を持ち帰る旅人',theme:'記録',icon:'home',
    detail:'写真とご当地品の残る旅をひとつ閉じる',hidden:true,
    qualifies:journeyMemories(entries=>entries.some(entry=>!!entry.photo)&&
      entries.some(entry=>(entry.finds??[]).some(id=>regionalTopic(id))))},
  {id:'changing-windows',name:'景色を乗りつぐ旅人',theme:'移動',icon:'route',
    detail:'二つ以上の移動手段を、ひとつの旅の体験に残して帰る',hidden:true,
    qualifies:journeyMemories(entries=>new Set(entries.map(entry=>validJourneyMode(entry.dayTripMode)).filter(Boolean)).size>=2)},
  {id:'stone-and-water',name:'石のかたちを読む人',theme:'自然',icon:'compass',hidden:true,
    detail:'波や川、火山がつくった岩の景色を、旅の記念品で持ち帰る',
    qualifies:localFind('nature-folio-gorge','nature-folio-boulder','nature-folio-arch','nature-folio-redwall')},
  {id:'lives-by-the-water',name:'水辺のいのちの見守り人',theme:'自然',icon:'heart',hidden:true,
    detail:'水辺に暮らす生き物を知った記念品を持ち帰る',
    qualifies:localFind('nature-folio-auk','nature-folio-salamander','nature-folio-goose','nature-folio-horseshoe','nature-folio-porpoise','nature-folio-coral','nature-folio-manta')},
  {id:'festival-colors',name:'祭りの色を拾う人',theme:'文化',icon:'stamp',hidden:true,
    detail:'土地の祭りや芸能を知った記念品を持ち帰る',
    qualifies:localFind('karatsu-festival-fish','sendai-paper-streamers','hirosaki-neputa-fan','suwa-festival-timber','hanamaki-kagura-flute')},
  {id:'regional-tables',name:'土地の食卓をめぐる人',theme:'文化',icon:'book',hidden:true,
    detail:'二つ以上の都道府県で出会った郷土料理の記念品を持ち帰る',qualifies:regionalTables},
  {id:'enamel-light',name:'七宝の光をたどる人',theme:'文化',icon:'stamp',hidden:true,
    detail:'尾張七宝と京七宝の記念品を、自分の旅から持ち帰る',
    qualifies:(_profile,_records,game)=>{
      const found=keepsakes(game);
      return found.includes('owari-enamel-flower-pin')&&found.includes('kyoto-enamel-sail-frame');
    }},
  {id:'life-by-the-water',name:'水辺の暮らしを訪ねる人',theme:'文化',icon:'compass',hidden:true,
    detail:'伊根の舟屋、四万十川の舟、潮岬の灯台、八幡堀の小舟にちなんだ記念品を二つ持ち帰る',
    qualifies:(_profile,_records,game)=>keepsakes(game).filter(id=>coastalKeepsakes.includes(id)).length>=2},
  {id:'booklet-to-memory',name:'しおりから始まった旅',theme:'記録',icon:'book',hidden:true,
    detail:'しおりから出かけ、本人の体験をひとつ残して旅を閉じる',
    qualifies:journeyMemories((entries,journey)=>journey.origin?.kind==='trip'&&entries.length>0)},
  {id:'two-prefecture-album',name:'県境を越えた手帖',theme:'移動',icon:'route',hidden:true,
    detail:'同じ旅で、異なる二つの都道府県での体験を絵日記に残して帰る',
    qualifies:journeyMemories(entries=>new Set(entries.filter(placeRecorded)
      .map(entry=>entry.pref).filter(pref=>/^JP-(?:0[1-9]|[1-3]\d|4[0-7])$/.test(pref))).size>=2)}
];
const byId=new Map(milestones.map(medal=>[medal.id,medal]));
export const medalById=id=>byId.get(id);
export const medalEarned=(medal,profile,records,game)=>!!medal&&(
  (profile.medals??[]).includes(medal.id)||(game.earnedMedals??[]).includes(medal.id)||medal.qualifies(profile,records,game)
);
export function keepEarnedMedals(game,profile,records){
  const unlocked=milestones.filter(medal=>medalEarned(medal,profile,records,game)).map(medal=>medal.id);
  return {...game,earnedMedals:[...new Set([...(game.earnedMedals??[]),...unlocked])]};
}
export const selectedTitle=profile=>(profile.medals??[]).includes(profile.title)?medalById(profile.title)?.name??'':'';
