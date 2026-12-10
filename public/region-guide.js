import {escapeHtml as e} from './core.js';
import {link} from './ui.js';
import {editionItemsFor,editionTownsFor,editionNames} from './regional-editions.js';
import {regionalTopics} from './regional-data.js';

export const regionalDiaryUrl=id=>'#activity?'+new URLSearchParams({regional:id});
export const regionalCabinetUrl=id=>'#cabinet?'+new URLSearchParams({item:id});
export const coordinateCredit='https://maps.gsi.go.jp/development/ichiran.html';

export function regionGuide(pref,city,url){
  const name=editionNames[pref];
  if(!name)return '';
  const towns=editionTownsFor(pref);
  const entries=editionItemsFor(pref,city);
  return `<section class="region-guide" aria-labelledby="region-guide-title">
    <header><h3 id="region-guide-title">${e(name)}</h3><span>${towns.length}市町 · ${editionItemsFor(pref).length}の読みもの</span></header>
    <nav class="region-cities" aria-label="市町で絞り込む">
      ${[['','すべて'],...towns.map(town=>[town.id,town.name])].map(([id,title])=>`<a href="${e(url(id))}" ${(city??'')===id?'aria-current="page"':''}>${e(title)}</a>`).join('')}
    </nav>
    <ul class="region-entries">
      ${entries.map(([id,item])=>`<li><a href="${e(regionalCabinetUrl(id))}" class="region-entry">
        <span class="collection-tile regional-edition-01 collection-cell-${item.art}" aria-hidden="true"></span>
        <span><small>${e(item.place)} · ${e(regionalTopics[item.topic])}</small><strong>${e(item.subject)}</strong></span>
      </a></li>`).join('')}
    </ul>
    <p class="muted region-credit">地図の印は市町の代表点です。立ち寄り先の所在地は出典をご確認ください。 <a href="${coordinateCredit}" target="_blank" rel="noreferrer">国土地理院</a></p>
  </section>`;
}

export function regionalRecordLink(id){
  return link(regionalDiaryUrl(id),'訪れた体験を記録する','edit','button button-outline');
}
