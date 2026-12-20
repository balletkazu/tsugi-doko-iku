import { escapeHtml as e, mapsSearch } from './core.js';
import { importPhoto } from './storage.js';
import {collectionItem} from './item-catalog.js';
import { external, icon, link, page } from './ui.js';
import {memoriesForTrip,memoryUrl,savedSearchUrl,tripActivityUrl,tripUrl} from './toyama-trip.js';
import {journeyLines,savedJourneyMarkup} from './saved-journey.js';
import {dateInJapan} from './travel-life.js';
import {linkedJourneys} from './day-trip.js';
import {activities} from './world-data.js';
import {resolvePlanReference} from './plan-reference.js';
import {plannedStops,selectedStopInputs,selectedStopReferences,stopList} from './planned-stops.js';

export const recordGroup = type => type === 'trip' ? 'trips' : 'journals';
const recordHome = type => type === 'trip' ? '#plan' : '#plan?view=journal';
const homeLabel = type => type === 'trip' ? '旅のしおりへ' : '自分の旅日記へ';
const missing = type => page('記録が見つかりません','この端末に保存した記録を開けます。',link(recordHome(type),homeLabel(type),'arrow'),{narrow:true});
const back = type => `<p class="no-print">${link(recordHome(type),homeLabel(type),'back','text-link')}</p>`;
const moods = ['指定なし','うれしい','穏やか','わくわく','驚き','しみじみ','疲れた'];
const photoUrls = new Set();
const allowedMime = 'image/jpeg,image/png,image/webp,image/avif';

function photoFields(entry) {
  return `<div class="flow"><label class="photo-input">写真を追加<input name="photos" type="file" accept="${allowedMime}" multiple><small>スマートフォン・デジタルカメラの写真を最大3枚。JPEG・PNG・WebP・AVIF、1枚20MBまで。</small></label>${entry?.photos?.length ? `<div class="photo-list" data-photos="${entry.id}"></div><label class="check-row"><input type="checkbox" name="clear-photos">保存済みの写真を取り除く</label>` : ''}</div>`;
}

function formScreen(type, entry, reference, stops=[]) {
  const trip = type === 'trip';
  const name = trip ? '旅の栞' : '旅の日記';
  const title = entry ? `${name}を編集` : trip ? '旅の栞を作る' : '旅の日記を書く';
  const mood = entry?.mood ?? '指定なし';
  return page(title,trip ? '日付、立ち寄り先、移動のメモをまとめる。' : '思い出す風景や、そのときの気持ちを残す。',`${back(type)}<form id="record-form" data-type="${type}" data-id="${entry?.id ?? ''}" data-reference="${e(reference?.reference)}" data-prefecture="${e(reference?.pref)}" class="surface flow">
    ${reference?`<p class="trip-reference-note">${link(reference.href,reference.name,'pin','text-link')} ${e(reference.area)}</p>`:''}
    ${trip?selectedStopInputs(stops):''}
    <label>タイトル<input name="title" required maxlength="100" value="${e(entry?.title??(reference?reference.name.slice(0,96)+'への旅':''))}" placeholder="${trip ? '例：海辺をめぐる一日' : '例：森で出会った音'}"></label><div class="field-grid"><label>日付<input type="date" name="date" value="${e(entry?.date)}"></label><label>${trip ? '主な目的地' : '訪ねた場所'}<input name="place" maxlength="120" value="${e(entry?.place??reference?.name.slice(0,120))}"></label></div>${trip ? `<label>旅程・立ち寄り先<textarea name="body" maxlength="4000" rows="5">${e(entry?.body)}</textarea></label><label>交通・持ち物のメモ<textarea name="transport" maxlength="2000" rows="3">${e(entry?.transport)}</textarea></label>` : `<label>そのときの気持ち<select name="mood">${moods.map(value=>`<option ${value===mood?'selected':''}>${value}</option>`).join('')}</select></label><label>日記の本文<textarea name="body" maxlength="4000" rows="7">${e(entry?.body)}</textarea></label>`}${photoFields(entry)}<p class="notice">公開範囲：自分だけ。このブラウザーに保存されます。</p><div class="actions"><button class="button" type="submit">${entry ? '変更を保存する' : '保存する'}${icon('arrow')}</button>${link(entry ? `#${type}/${entry.id}` : recordHome(type),'戻る',null,'text-link')}</div><p id="record-error" class="error" role="alert" hidden></p></form>`,{narrow:true,eyebrow:trip ? 'Trip booklet' : 'Travel journal'});
}

function tripMemories(entry,entries){
  const linked=memoriesForTrip(entries,entry.id);
  return `<section class="linked-memories flow">
    <h2>旅の思い出</h2>
    ${linked.map(memory=>`<article class="linked-memory">
      ${memory.photo?`<img data-trip-photo="${e(memory.id)}" alt="この体験に添えた写真" loading="lazy">`:''}
      <div><small>${e(dateInJapan(new Date(memory.date)))} · ${e(activities[memory.activity]?.[0]??'体験')}</small>
      <h3>${link(memoryUrl(memory.id),memory.place||'旅の絵日記',null,'text-link')}</h3>
      ${memory.note?`<p class="prewrap">${e(memory.note)}</p>`:''}</div>
    </article>`).join('')}
    ${link(tripActivityUrl(entry.id),linked.length?'この旅の体験を追加する':'この旅の体験を記録する','edit','button button-outline no-print')}
  </section>`;
}
function itemScreen(type, entry, memories, journeys) {
  const trip = type === 'trip';
  const keepsakes=(entry.keepsakeIds??[]).map(collectionItem).filter(Boolean);
  const souvenirs=keepsakes.length?`<p class="muted record-keepsakes">添えた記念品　${keepsakes.map(item=>e(item.name)).join('・')}</p>`:'';
  const journey=trip?entry.journey:null;
  const reference=trip?resolvePlanReference(entry.placeRef,entry.prefecture):null;
  const stops=trip?plannedStops(entry.plannedStops):[];
  return page(entry.title,trip?'旅の栞':'旅の日記・自分だけ',`${back(type)}<article class="surface flow">
    ${entry.date||entry.place?`<p>${[entry.date,entry.place].filter(Boolean).map(e).join(' · ')}</p>`:''}
    ${trip?linkedJourneys(journeys,'trip',entry.id):''}
    ${entry.mood && entry.mood !== '指定なし'?`<p class="eyebrow">${e(entry.mood)}</p>`:''}
    ${journey?savedJourneyMarkup(journey):''}
    ${stops.length?`<section class="trip-reference-note flow"><h2>立ち寄り候補</h2><p class="muted">予定の候補です。経路は行き方を調べて確認できます。</p>${stopList(stops)}</section>`:''}
    ${reference?`<section class="trip-reference-note"><h2>旅のきっかけ</h2><p>${e(reference.name)} · ${e(reference.area)}</p><div class="actions no-print">${link(reference.href,'地図・場所へ戻る','pin','text-link')}${reference.story?link(reference.story,'地域の読みもの','book','text-link'):''}${reference.source?external(reference.source,reference.sourceName||'出典'):''}</div></section>`:''}
    ${entry.body?`<section class="flow"><h2>${trip?'旅程・立ち寄り先':'日記'}</h2><p class="prewrap">${e(entry.body)}</p></section>`:''}
    ${entry.transport?`<section class="flow"><h2>交通・持ち物のメモ</h2><p class="prewrap">${e(entry.transport)}</p></section>`:''}
    ${entry.photos?.length?`<div class="photo-list" data-photos="${e(entry.id)}"></div>`:''}
    ${souvenirs}
    ${trip?tripMemories(entry,memories):''}
    ${entry.place&&!journey?`<div class="no-print">${external(mapsSearch(entry.place),'地図で見る')}</div>`:''}
    <div class="actions no-print">
      ${link((trip?tripUrl(entry.id):'#journal/'+encodeURIComponent(entry.id))+'/edit','編集する','edit','button button-outline')}
      ${link('#exchange?'+new URLSearchParams({from:type,record:entry.id}),'公開用の下書きを作る','send','text-link')}
      ${journey?link(savedSearchUrl(entry.id),'この条件で検索し直す','route','text-link'):''}
      ${trip?'<button class="button button-outline" type="button" data-action="print">印刷・PDFにする</button><button class="button button-outline" type="button" data-action="share">テキストで共有</button>':''}
      <button class="button button-danger" type="button" data-action="delete-record" data-type="${type}" data-id="${e(entry.id)}">削除</button>
    </div>${trip?'<small class="muted no-print">テキスト共有には写真や絵日記の体験は含みません。</small>':''}
  </article>`,{narrow:true,eyebrow:trip?'Trip booklet':'Travel journal'});
}
export function recordScreen(type, id, edit, data, memories=[],params=new URLSearchParams(),journeys=[],savedStops=[]) {
  if (!id || id === 'new') return formScreen(type,null,type==='trip'?resolvePlanReference(params.get('reference'),params.get('pref')):null,
    type==='trip'&&params.get('stops')==='1'?plannedStops(savedStops):[]);
  const entry = data[recordGroup(type)].find(item=>item.id === id);
  if (!entry) return missing(type);
  return edit === 'edit' ? formScreen(type,entry,resolvePlanReference(entry.placeRef,entry.prefecture),plannedStops(entry.plannedStops)) : itemScreen(type,entry,memories,journeys);
}

function photoUrl(blob){
  const url=URL.createObjectURL(blob);
  photoUrls.add(url);
  return url;
}

export function renderPhotos(view,data,memories=[]){
  for(const gallery of view.querySelectorAll('[data-photos]')){
    const entry=[...data.trips,...data.journals].find(item=>item.id===gallery.dataset.photos);
    for(const [index,blob] of (entry?.photos??[]).entries()){
      const image=new Image();
      image.src=photoUrl(blob);
      image.alt=`旅の記録写真 ${index+1}`;
      gallery.append(image);
    }
  }
  for(const image of view.querySelectorAll('[data-trip-photo]')){
    const blob=memories.find(memory=>memory.id===image.dataset.tripPhoto)?.photo;
    if(blob)image.src=photoUrl(blob);
  }
}

export function revokePhotos() {
  for (const url of photoUrls) URL.revokeObjectURL(url);
  photoUrls.clear();
}

export async function submitRecord(form, current) {
  const fields = new FormData(form);
  const value = name => String(fields.get(name) ?? '').trim();
  const title = value('title');
  if (!title) throw new Error('タイトルを入力してください。');
  const fresh = fields.getAll('photos').filter(file=>file.size > 0);
  const kept = fields.has('clear-photos') ? [] : current?.photos ?? [];
  if (fresh.length + kept.length > 3) throw new Error('写真は合計3枚までです。');
  const photos = [...kept];
  for (const file of fresh) photos.push(await importPhoto(file));
  const place=value('place');
  const trip=form.dataset.type==='trip';
  const reference=trip&&resolvePlanReference(form.dataset.reference,form.dataset.prefecture);
  const stops=trip?selectedStopReferences(fields.getAll('plan-stop')):[];
  return {
    ...(current?.notebookCopyOf?{notebookCopyOf:current.notebookCopyOf}:{}),
    ...(current?.keepsakeIds?{keepsakeIds:current.keepsakeIds}:{}),
    ...(current?.journey?{journey:current.journey}:{}),
    ...(stops.length?{plannedStops:stops}:{}),
    ...(reference&&place===reference.name.slice(0,120)?{placeRef:reference.reference,prefecture:reference.pref}:{}),
    id:current?.id ?? crypto.randomUUID(), title, date:value('date'), place, body:value('body'),
    transport:value('transport'), mood:value('mood'), photos, updatedAt:Date.now()
  };
}

export async function shareTrip(entry) {
  const stops=plannedStops(entry.plannedStops);
  const planned=stops.length?['立ち寄り候補',...stops.map((stop,index)=>`${index+1}. ${stop.spot.name}`)].join('\n'):'';
  const text = [entry.title,entry.date,entry.place,entry.body,entry.transport,planned,journeyLines(entry.journey).join('\n'),!entry.journey && entry.place && mapsSearch(entry.place)].filter(Boolean).join('\n\n');
  if (navigator.share) {
    try {
      await navigator.share({ title:entry.title, text });
      return '共有しました。';
    } catch (error) {
      if (error.name === 'AbortError') return '';
    }
  }
  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text);
      return '栞のテキストをコピーしました。';
    } catch {}
  }
  const url = URL.createObjectURL(new Blob([text], {type:'text/plain;charset=utf-8'}));
  const download = document.createElement('a');
  download.href = url;
  download.download = 'travel-booklet.txt';
  download.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
  return '栞のテキストを書き出しました。';
}
