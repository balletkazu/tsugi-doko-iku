import {escapeHtml as e} from './core.js';
import {link} from './ui.js';
import {prefectures,regions} from './world-data.js';

export const inviteThemes={
  walk:['街や水辺を歩く','walk'],
  nature:['自然を見に行く','nature'],
  craft:['工芸や美術に出会う','art'],
  food:['土地の味を楽しむ','meal'],
  event:['祭りや催しを訪ねる','tour'],
  quiet:['ひと息つきに行く','cafe']
};
const prefectureById=new Map(prefectures.map(pref=>[pref.id,pref.name]));
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const validDate=value=>{
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<'2000-01-01')return false;
  const time=Date.parse(value+'T00:00:00Z');
  return Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===value;
};
const validInvite=({id,date,pref,theme})=>uuid.test(id)&&validDate(date)&&prefectureById.has(pref)&&Object.hasOwn(inviteThemes,theme);

// A fragment keeps the four invitation values out of the app server request.
// Version one has no field for coordinates, names, notes or a return address.
export const encodeInvite=({id,date,pref,theme})=>['1',id,date,pref,theme].join('.');
export function decodeInvite(payload){
  if(typeof payload!=='string'||payload.length>80)return null;
  const [version,id,date,pref,theme,...rest]=payload.split('.');
  const invite={id,date,pref,theme};
  return version==='1'&&!rest.length&&validInvite(invite)?invite:null;
}
export function makeInvite(fields,today,id=crypto.randomUUID()){
  const invite={id,date:fields.get('meet-date'),pref:fields.get('meet-pref'),theme:fields.get('meet-theme')};
  if(!validInvite(invite)||invite.date<today)throw new Error('今日以降の日付、都道府県、旅の目的を選んでください。');
  return invite;
}
export function invitationUrl(invite,base){
  const url=new URL(base);
  url.search='';
  url.hash='companions?'+new URLSearchParams({invite:encodeInvite(invite)});
  return url.href;
}
export const sharedTrips=game=>game.companions?.sharedTrips??[];
export const sharedTrip=(game,id)=>sharedTrips(game).find(trip=>trip.id===id);
export const ticketUrl=id=>'#companions?'+new URLSearchParams({ticket:id});
const activityUrl=id=>'#activity?'+new URLSearchParams({co:id});
const atlasUrl=pref=>'#atlas?'+new URLSearchParams({pref});

export function keepInvite(game,invite,direction){
  if(!invite||!validInvite(invite)||!['sent','received'].includes(direction))throw new Error('旅のリンクを確認してください。');
  const trips=sharedTrips(game);
  const existing=sharedTrip(game,invite.id);
  if(existing){
    if(encodeInvite(existing)!==encodeInvite(invite))throw new Error('同じ番号の別の予定が保存されています。送った相手にリンクを確認してください。');
    return game;
  }
  const {id,date,pref,theme}=invite;
  return {...game,companions:{...game.companions,sharedTrips:[{id,date,pref,theme,direction},...trips]}};
}

const themeLabel=key=>inviteThemes[key]?.[0]??'旅をする';
const dateLabel=date=>{
  const [year,month,day]=date.split('-');
  return year+'年'+Number(month)+'月'+Number(day)+'日';
};
function details(invite){
  return `<div class="exchange-details"><span><time datetime="${e(invite.date)}">${e(dateLabel(invite.date))}</time> <small>日本時間</small></span>
    <strong>${e(prefectureById.get(invite.pref))}</strong><span>${e(themeLabel(invite.theme))}</span></div>`;
}
function section(title,body){
  return `<section class="exchange-card"><header><h2>${title}</h2></header>${body}</section>`;
}
function preview(invite){
  return section('旅の誘いが届きました',`${details(invite)}
    <p>心当たりがある相手からのリンクなら、予定をこの端末の手帖に置けます。参加の返事は相手と直接やりとりしてください。</p>
    <div class="actions"><button type="button" class="button" data-world="receive-invite" data-invite="${e(encodeInvite(invite))}">手帖に予定を保存</button>${link('#companions','おとも旅へ','back','text-link')}</div>`);
}
function ticket(invite,entries,today){
  const memories=entries.filter(entry=>entry.sharedTripId===invite.id);
  const share=invite.direction==='sent'?`<div class="exchange-share">
    <label>相手に渡すリンク<input type="url" readonly data-exchange-url="${e(encodeInvite(invite))}"></label>
    <button type="button" class="button button-outline" data-world="copy-invite">リンクをコピー</button>
    <small class="muted">リンクを受け取った人と、転送された人が内容を見られます。</small>
    <p data-exchange-status role="status" class="exchange-status"></p>
  </div>`:'';
  return section(invite.direction==='sent'?'作った旅のリンク':'手帖に置いた旅の予定',`${details(invite)}
    ${share}<div class="exchange-travel"><canvas width="96" height="96" data-person data-pose="look" aria-hidden="true"></canvas>
    <div><p>${invite.date>today?'行きたい場所を探して、一緒に旅の支度を。':'旅先で自分が出会ったものを、旅人と絵日記へ。'}</p>
    <div class="actions">${link(atlasUrl(invite.pref),'この地域の地図','pin','text-link')}
    ${invite.date<=today?`${link('#activity?'+new URLSearchParams({today:'1',co:invite.id}),'旅人と出かける','route','text-link')}${link(activityUrl(invite.id),'自分の体験を記録','edit','text-link')}`:''}</div></div></div>
    ${memories.length?`<ul class="exchange-memories">${memories.map(entry=>`<li>${link('#memories?'+new URLSearchParams({entry:entry.id}),entry.place||'この旅の絵日記','arrow','text-link')}</li>`).join('')}</ul>`:''}
    ${link('#companions','予定の一覧へ','back','text-link')}`);
}
export function exchangeScreen(game,params,today){
  if(params.has('invite')){
    const payload=params.getAll('invite'),invite=payload.length===1?decodeInvite(payload[0]):null;
    if(!invite)return section('リンクを確認してください',`<p>リンクを送った人に、URLの最後まで共有されているか確認してください。</p>${link('#companions','おとも旅へ','back','text-link')}`);
    const saved=sharedTrip(game,invite.id);
    return saved&&encodeInvite(saved)===encodeInvite(invite)?ticket(saved,game.entries??[],today):preview(invite);
  }
  if(params.has('ticket')){
    const invite=sharedTrip(game,params.get('ticket'));
    if(invite)return ticket(invite,game.entries??[],today);
  }
  const trips=sharedTrips(game);
  return section('友達を旅に誘う',`<p>日付、都道府県、旅の目的だけを入れたリンクを作り、いつもの連絡方法で渡せます。</p>
    <form class="flow" id="make-companion-invite">
      <div class="field-grid"><label>出発日（日本時間）<input type="date" name="meet-date" required min="${today}" max="9999-12-31" value="${today}"></label>
      <label><span id="exchange-pref-label">都道府県</span><select name="meet-pref" aria-labelledby="exchange-pref-label" required><option value="">選ぶ</option>${regions.map(region=>`<optgroup label="${e(region)}">${prefectures.filter(pref=>pref.region===region).map(pref=>`<option value="${e(pref.id)}">${e(pref.name)}</option>`).join('')}</optgroup>`).join('')}</select></label></div>
      <label><span id="exchange-theme-label">旅の目的</span><select name="meet-theme" aria-labelledby="exchange-theme-label" required><option value="">選ぶ</option>${Object.keys(inviteThemes).map(key=>`<option value="${key}">${e(themeLabel(key))}</option>`).join('')}</select></label>
      <button type="submit" class="button">旅のリンクを作る</button>
    </form>`)+(trips.length?section('この端末の旅の予定',`<ul class="exchange-tickets">${trips.map(invite=>`<li><a href="${e(ticketUrl(invite.id))}"><small>${invite.direction==='sent'?'作ったリンク':'受け取った予定'}</small>${details(invite)}</a></li>`).join('')}</ul>`):'');
}
export function mountExchange(root,base=location.href){
  for(const input of root.querySelectorAll('[data-exchange-url]')){
    const invite=decodeInvite(input.dataset.exchangeUrl);
    if(invite)input.value=invitationUrl(invite,base);
  }
}
export async function copyInvite(button){
  const section=button.closest('.exchange-share');
  const input=section.querySelector('[data-exchange-url]');
  const status=section.querySelector('[data-exchange-status]');
  if(!input.value)return;
  try{
    await navigator.clipboard.writeText(input.value);
    status.textContent='リンクをコピーしました。';
  }catch{
    input.focus();input.select();
    status.textContent='欄のURLを選択し、端末のコピー操作で渡してください。';
  }
}
