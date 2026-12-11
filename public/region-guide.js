import {escapeHtml as e} from './core.js';
import {link} from './ui.js';
import {editionItemsFor,editionTownsFor,editionNames} from './regional-editions.js';
import {regionalTopics} from './regional-data.js';
import {collectionSheetMarkup} from './collection-art.js';

export const regionalDiaryUrl=(id,journeyId)=>'#activity?'+new URLSearchParams({regional:id,...(journeyId?{daytrip:journeyId}:{})});
export const regionalCabinetUrl=(id,journeyId)=>'#cabinet?'+new URLSearchParams({item:id,...(journeyId?{daytrip:journeyId}:{})});
export const coordinateCredit='https://maps.gsi.go.jp/development/ichiran.html';

export function regionGuide(pref,city,url,page,journeyId){
  const name=editionNames[pref];
  if(!name)return '';
  const towns=editionTownsFor(pref);
  const entries=editionItemsFor(pref,city);
  const pageSize=12,last=Math.max(0,Math.ceil(entries.length/pageSize)-1);
  const current=Math.min(last,Math.max(0,Number.parseInt(page,10)||0)),start=current*pageSize;
  const choices=`<nav class="region-cities" aria-label="市町で絞り込む">
    ${[['','すべて'],...towns.map(town=>[town.id,town.name])].map(([id,title])=>`<a href="${e(url(id))}" ${(city??'')===id?'aria-current="page"':''}>${e(title)}</a>`).join('')}
  </nav>`;
  return `<section class="region-guide" aria-labelledby="region-guide-title">
    <header><h3 id="region-guide-title" tabindex="-1">${e(name)}</h3><span>${towns.length}市町 · ${entries.length}の読みもの</span></header>
    ${towns.length>12?`<details class="region-city-menu"><summary>${e(towns.find(town=>town.id===city)?.name??'市町を選ぶ')}</summary>${choices}</details>`:choices}
    <ul class="region-entries">
      ${entries.slice(start,start+pageSize).map(([id,item])=>`<li><a href="${e(regionalCabinetUrl(id,journeyId))}" class="region-entry">
        ${collectionSheetMarkup(item.sheet,item.art)}
        <span><small>${e(item.place)} · ${e(regionalTopics[item.topic])}</small><strong>${e(item.subject)}</strong></span>
      </a></li>`).join('')}
    </ul>
    ${last?`<nav class="catalog-pages" aria-label="地域の手帖のページ">${current?`<a class="world-text" href="${e(url(city,current-1))}">前へ</a>`:''}
      <span>${start+1}–${Math.min(start+pageSize,entries.length)} / ${entries.length} 件</span>
      ${current<last?`<a class="world-text" href="${e(url(city,current+1))}">次へ</a>`:''}</nav>`:''}
    <p class="muted region-credit">地図の印は市町の代表点です。立ち寄り先の所在地は出典をご確認ください。 <a href="${coordinateCredit}" target="_blank" rel="noreferrer">国土地理院</a></p>
  </section>`;
}

export function regionalRecordLink(id,journeyId){
  return link(regionalDiaryUrl(id,journeyId),'訪れた体験を記録する','edit','button button-outline');
}
