import {escapeHtml as e} from './core.js';
import {icon,link,page} from './ui.js';
import {homeTime} from './companion-life.js';
import {activities,prefectures} from './world-data.js';
import {journeyModes,validJourneyMode} from './journey-modes.js';
import {collectionItem} from './item-catalog.js';
import {decorationUrl,homeStock} from './home-layout.js';
import {relicArt} from './cabinet.js';
import {collectionSheets} from './collection-art.js';
import {postcardComposerUrl} from './journey-postcard.js';
import {memoryUrl} from './toyama-trip.js';

const japanDate=new Intl.DateTimeFormat('ja-JP',{dateStyle:'medium',timeZone:'Asia/Tokyo'});
const clock=new Intl.DateTimeFormat('ja-JP',{timeStyle:'short',timeZone:'Asia/Tokyo'});
const places=new Map(prefectures.map(pref=>[pref.id,pref.name]));
const seasonalScenes={春:'spring',夏:'trail',秋:'maple',冬:'north'};
const activityScenes={beach:'island',boat:'island',snow:'north',art:'village',meal:'street',cafe:'street',spa:'village'};

export const journeyAlbumUrl=(id,leaf=0)=>'#activity?'+new URLSearchParams({today:'1',daytrip:id,album:'1',...(leaf?{leaf}:{})});

function journeyDate(at){
  return Number.isFinite(at)?japanDate.format(at):'';
}

export function journeyAlbum(game,journey,stepTypes){
  if(!Number.isFinite(journey?.startedAt)||!Number.isFinite(journey.endedAt))return null;
  const memories=(game.entries??[]).filter(entry=>entry.dayTripId===journey.id&&entry.source==='self-confirmed');
  const recorded=new Set(memories.map(entry=>entry.dayTripMarkId).filter(Boolean));
  const leaves=[...memories].reverse().map(entry=>({
    type:'memory',at:entry.date,day:journeyDate(entry.date),order:journeyDate(entry.dayTripOrder)===journeyDate(entry.date)?entry.dayTripOrder:null,
    entry,title:entry.place||places.get(entry.pref)||activities[entry.activity]?.[0]||'旅の思い出'
  }));
  for(const mark of journey.steps??[]){
    if(recorded.has(mark.id)||!Number.isFinite(mark.at)||!Object.hasOwn(stepTypes,mark.kind))continue;
    leaves.push({type:'mark',at:mark.at,day:journeyDate(mark.at),order:mark.at,mark,title:stepTypes[mark.kind].label});
  }
  leaves.sort((a,b)=>a.day.localeCompare(b.day,'ja',{numeric:true})||(a.order??a.at??0)-(b.order??b.at??0));
  const stored=new Set(homeStock(game));
  const finds=[...new Set(memories.flatMap(entry=>entry.reward?.finds??entry.finds??[]))];
  const keepsakes=finds.filter(id=>stored.has(id)).map(collectionItem).filter(item=>item?.placement);
  return {leaves:[{type:'cover',at:journey.startedAt,title:'旅のはじまり'},...leaves,
    {type:'home',at:journey.endedAt,title:'おかえり'}],keepsakes};
}

function illustration(leaf,journey){
  const memory=leaf.type==='memory';
  const moment=homeTime(new Date(Number.isFinite(leaf.at)?leaf.at:journey.startedAt));
  const mode=validJourneyMode(leaf.entry?.dayTripMode);
  const home=leaf.type==='home';
  const scene=home?'inside':activityScenes[leaf.entry?.activity]??(mode==='plane'?'north':mode==='boat'?'island':seasonalScenes[moment.season]);
  const pose=home?'joy':leaf.type==='cover'||['walk','hike'].includes(mode)?'walk':'look';
  const snapshot=leaf.entry?.avatar?`data-entry="${e(leaf.entry.id)}"`:`data-day-actor="${e(journey.id)}"`;
  const actor=`<canvas width="192" height="192" data-person data-pose="${pose}" ${snapshot} aria-hidden="true"></canvas>`;
  return `<div class="journey-album-scene" data-daylight="${memory?'day':moment.period}" data-album-place="${home?'home':'travel'}" ${leaf.entry?.photo?'data-has-photo':''}>
    ${leaf.entry?.photo?`<img class="journey-album-photo" data-memory-photo="${e(leaf.entry.id)}" alt="自分が残した旅の写真">`:
      `<img class="journey-album-landscape" src="./assets/world/${scene}.webp" alt=""><span class="journey-album-caption">${home?'家の絵':moment.season+(memory?'の旅':'の'+moment.label)} · 演出</span>`}
    <div class="journey-album-actor ${mode?'mode-'+mode:''}">${mode?'<span class="journey-album-transit" aria-hidden="true"></span>':''}${actor}</div>
  </div>`;
}

export function journeyAlbumScreen(game,journey,leafNumber,stepTypes,{recap,map}){
  const album=journeyAlbum(game,journey,stepTypes);
  if(!album)return '';
  const number=Number(leafNumber);
  const index=Number.isInteger(number)&&number>=0&&number<album.leaves.length?number:0;
  const leaf=album.leaves[index];
  const memory=leaf.entry;
  const mode=journeyModes[validJourneyMode(memory?.dayTripMode)];
  const note=memory?.note||leaf.mark?.note;
  const destination=places.get(journey.pref);
  const date=journeyDate(leaf.at);
  const dateText=date&&(memory?date:`${date} · ${clock.format(leaf.at)}`);
  const linkTo=i=>journeyAlbumUrl(journey.id,i);
  const souvenirs=leaf.type==='home'&&album.keepsakes.length?`<section class="journey-album-keepsakes" aria-label="この旅の記念品">
    <h3>この旅の記念品</h3><ul>${album.keepsakes.map(item=>`<li><span class="journey-album-keepsake-art">${collectionSheets[item.sheet]?.[item.art]?`<i aria-hidden="true">${icon('stamp')}</i>`:''}${relicArt(item)}</span><div><strong>${e(item.name)}</strong>
      ${link(decorationUrl(game,item.id),'家に飾る','home','text-link')}</div></li>`).join('')}</ul></section>`:'';

  return page('旅のアルバム','',`<article class="journey-album" aria-labelledby="journey-leaf-title">
    ${illustration(leaf,journey)}
    <div class="journey-album-sheet">
      <header><p class="journey-album-kicker">${e(dateText??'')}${memory?' · 本人が記録':leaf.mark?' · 手帖の節目':''}</p><h2 id="journey-leaf-title">${e(leaf.title)}</h2></header>
      ${leaf.type==='cover'?`<p>${destination?`行き先に選んだ場所は${e(destination)}。`:'行き先は、その日の気分で。'} 旅人と、手帖に残した景色を見ていこう。</p>`:''}
      ${leaf.type==='home'?'<p>おかえり。旅の記憶を、家にひとつ持ち帰ろう。</p>':''}
      ${memory?`<p class="journey-album-detail">${e([activities[memory.activity]?.[0],mode&&'移動 '+mode].filter(Boolean).join(' · '))}${memory.photo?' · 自分の写真':''}</p>`:''}
      ${note?`<p class="journey-album-note prewrap">${e(note)}</p>`:''}
      ${souvenirs}
      <nav class="journey-album-turn" aria-label="アルバムをめくる">
        ${index?link(linkTo(index-1),'前のページ','back','button button-outline'):'<span></span>'}
        <span>${index+1} / ${album.leaves.length}</span>
        ${index<album.leaves.length-1?link(linkTo(index+1),'次のページ','arrow','button'):link('#cottage','家に帰る','home','button')}
      </nav>
      <div class="journey-album-links">
        ${memory?link(memoryUrl(memory.id),'この絵日記をひらく','book','text-link'):''}
        ${leaf.type==='cover'&&journey.origin?.kind==='trip'?link('#trip/'+encodeURIComponent(journey.origin.id),'もとのしおり','book','text-link'):''}
        ${map?link(map,'この旅の絵地図','pin','text-link'):''}
        ${leaf.type==='home'?link(postcardComposerUrl('day-trip',journey.id),'絵はがきを作る','send','text-link'):''}
        ${link(recap,'旅の振り返りへ','back','text-link')}
      </div>
      ${album.leaves.length>3?`<details class="journey-album-index"><summary>ページ一覧</summary><ol>${album.leaves.map((item,i)=>
        `<li>${i===index?`<span aria-current="page">${e(item.title)}</span>`:link(linkTo(i),item.title,null,'text-link')}</li>`).join('')}</ol></details>`:''}
    </div>
  </article>`,{narrow:true});
}
