import {escapeHtml as e} from './core.js';
import {link} from './ui.js';
import {prefectures,regions} from './world-data.js';
import {isPostcardRoute,mountJourneyPostcards,postcardEntry,postcardScreen} from './journey-postcard.js';
import {companionIllustration,illustrationMemory,mountCompanionIllustration} from './companion-illustration.js';
import {linkedJourneys} from './day-trip.js';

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
  return shareUrl('invite',encodeInvite(invite),base);
}
function shareUrl(key,payload,base){
  const url=new URL(base);
  url.search='';
  url.hash='companions?'+new URLSearchParams({[key]:payload});
  return url.href;
}
export const sharedTrips=game=>game.companions?.sharedTrips??[];
export const sharedTrip=(game,id)=>sharedTrips(game).find(trip=>trip.id===id);
export const ticketUrl=id=>'#companions?'+new URLSearchParams({ticket:id});
const illustrationUrl=id=>'#companions?'+new URLSearchParams({ticket:id,illustrate:'1'});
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

const answerLabels={join:'参加する予定',skip:'今回は見送る'};
function validReply({invite,id,revision,answer}){
  return validInvite(invite)&&uuid.test(id)&&Number.isSafeInteger(revision)&&revision>0&&Object.hasOwn(answerLabels,answer);
}
const replyOf=(invite,decision)=>({invite:{id:invite.id,date:invite.date,pref:invite.pref,theme:invite.theme},...decision});
export const encodeReply=reply=>[encodeInvite(reply.invite),reply.id,reply.revision,reply.answer].join('.');
export function decodeReply(payload){
  if(typeof payload!=='string'||payload.length>140)return null;
  const fields=payload.split('.');
  if(fields.length!==8||!/^[1-9]\d*$/.test(fields[6]))return null;
  const invite=decodeInvite(fields.slice(0,5).join('.'));
  const reply={invite,id:fields[5],revision:Number(fields[6]),answer:fields[7]};
  return invite&&validReply(reply)?reply:null;
}
export const replyUrl=(reply,base)=>shareUrl('reply',encodeReply(reply),base);
function updateInvite(game,id,update){
  const trips=sharedTrips(game);
  const invite=trips.find(trip=>trip.id===id);
  if(!invite)throw new Error('この旅の予定が見つかりません。');
  const next=update(invite);
  return next===invite?game:{...game,companions:{...game.companions,sharedTrips:trips.map(trip=>trip===invite?next:trip)}};
}
export function chooseReply(game,inviteId,answer,replyId=crypto.randomUUID()){
  return updateInvite(game,inviteId,invite=>{
    if(invite.direction!=='received'||invite.archived||!Object.hasOwn(answerLabels,answer))
      throw new Error('返信する旅の予定を確認してください。');
    if(invite.decision?.answer===answer)return invite;
    const decision={id:invite.decision?.id??replyId,revision:(invite.decision?.revision??0)+1,answer};
    if(!validReply(replyOf(invite,decision)))throw new Error('返信内容を確認してください。');
    return {...invite,decision};
  });
}
function replyState(game,reply){
  const invite=sharedTrip(game,reply.invite.id);
  if(invite?.direction!=='sent'||encodeInvite(invite)!==encodeInvite(reply.invite))return 'unknown';
  if(invite.archived)return 'archived';
  const stored=invite.replies?.find(answer=>answer.id===reply.id);
  if(!stored||stored.revision<reply.revision)return 'new';
  if(stored.revision>reply.revision)return 'stale';
  if(stored.revision===reply.revision&&stored.answer!==reply.answer)return 'conflict';
  return 'saved';
}
export function keepReply(game,reply){
  if(!reply?.invite||!validReply(reply))throw new Error('返信リンクを確認してください。');
  const state=replyState(game,reply);
  if(state==='saved'||state==='stale')return game;
  if(state!=='new')throw new Error('この端末で受け取れる返信リンクを確認してください。');
  return updateInvite(game,reply.invite.id,invite=>{
    const {id,revision,answer}=reply;
    const replies=invite.replies??[];
    return {...invite,replies:[{id,revision,answer},...replies.filter(item=>item.id!==id)]};
  });
}
export const archiveInvite=(game,id,archived)=>updateInvite(game,id,invite=>({...invite,archived:archived===true}));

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
    <p>心当たりがある相手からのリンクなら、予定をこの端末の手帖に置けます。返事は、保存した予定から作れます。</p>
    <div class="actions"><button type="button" class="button" data-world="receive-invite" data-invite="${e(encodeInvite(invite))}">手帖に予定を保存</button>${link('#companions','おとも旅へ','back','text-link')}</div>`);
}
function shareField(label,key,payload,action,help){
  return `<div class="exchange-share">
    <label>${label}<input type="url" readonly data-exchange-${key}="${e(payload)}"></label>
    <button type="button" class="button button-outline" data-world="copy-invite">${action}</button>
    <small class="muted">${help}</small>
    <p data-exchange-status role="status" class="exchange-status"></p>
  </div>`;
}
function replyPanel(invite){
  if(invite.direction==='sent'){
    const replies=invite.replies??[];
    return `<div class="exchange-replies"><h3>受け取った返事</h3>
      ${replies.length?`<ul aria-label="受け取った返事">${replies.map(reply=>`<li>${e(answerLabels[reply.answer])}</li>`).join('')}</ul>`:'<p>相手から返信リンクが届いたら、この端末で開いて保存できます。</p>'}</div>`;
  }
  return `<div class="exchange-replies"><h3>旅の誘いに返事をする</h3><div class="actions">
    ${Object.entries(answerLabels).map(([answer,label])=>`<button class="button button-outline" type="button" data-world="choose-companion-reply" data-id="${e(invite.id)}" data-answer="${answer}" aria-pressed="${invite.decision?.answer===answer}">${label}</button>`).join('')}
    </div>${invite.decision?shareField('相手に返すリンク','reply',encodeReply(replyOf(invite,invite.decision)),'返信リンクをコピー','このリンクを相手に渡すと、相手が取り込めます。返事を変更したときは、新しいリンクを渡してください。'):'<p>参加の予定を選び、作成したリンクをいつもの連絡手段で相手に渡します。</p>'}</div>`;
}
function replyPreview(game,reply){
  const state=replyState(game,reply);
  const complete=state==='saved'||state==='stale';
  if(state==='new'||complete)return section(state==='stale'?'新しい返事を保存済みです':complete?'取り込み済みの返事です':'旅の返事が届きました',`${details(reply.invite)}
    ${state==='stale'?'<p>元の予定から、新しい返事を確認できます。</p>':`<div class="exchange-replies"><h3>${e(answerLabels[reply.answer])}</h3><p>心当たりがある相手から届いた場合に取り込んでください。名前や連絡先はリンクに含まれません。</p></div>`}
    <div class="actions">${complete?'':`<button type="button" class="button" data-world="receive-companion-reply" data-reply="${e(encodeReply(reply))}">返事を手帖に保存</button>`}${link(ticketUrl(reply.invite.id),'元の旅の予定へ','back','text-link')}</div>`);
  const why={archived:'この端末で非表示にした予定です。予定を一覧に戻すと、返事を取り込めます。',conflict:'同じ番号で別の返事が取り込まれています。相手に新しいリンクを確認してください。',unknown:'元の招待を作った端末で、届いた返信リンクを開いてください。'};
  return section('この返事は保留しました',`<p>${why[state]}</p>${link('#companions','おとも旅へ','back','text-link')}`);
}
function ticket(invite,game,today){
  const memories=(game.entries??[]).filter(entry=>entry.sharedTripId===invite.id);
  const illustration=illustrationMemory(invite,memories,today);
  const showButton=(archived,label)=>`<button type="button" class="text-link" data-world="archive-companion-invite" data-id="${e(invite.id)}" data-archived="${archived}">${label}</button>`;
  const savedMemories=memories.length?`<ul class="exchange-memories">${memories.map(entry=>`<li>${link('#memories?'+new URLSearchParams({entry:entry.id}),entry.place||'この旅の絵日記','arrow','text-link')}</li>`).join('')}</ul>`:'';
  if(invite.archived)return section('非表示にした旅の予定',`${details(invite)}<p>この端末の予定一覧から外しています。</p>
    ${savedMemories}<div class="actions">${showButton(false,'予定を一覧に戻す')}${link('#companions','予定の一覧へ','back','text-link')}</div>`);
  const share=invite.direction==='sent'?shareField('相手に渡すリンク','url',encodeInvite(invite),'リンクをコピー','リンクを受け取った人と、転送された人が内容を見られます。'):'';
  return section(invite.direction==='sent'?'作った旅のリンク':'手帖に置いた旅の予定',`${details(invite)}
    ${share}<div class="exchange-travel"><canvas width="96" height="96" data-person data-pose="look" aria-hidden="true"></canvas>
    <div><p>${invite.date>today?'行きたい場所を探して、一緒に旅の支度を。':'旅先で自分が出会ったものを、旅人と絵日記へ。'}</p>
    <div class="actions">${link(atlasUrl(invite.pref),'この地域の地図','pin','text-link')}
    ${invite.date<=today?link(activityUrl(invite.id),'自分の体験を記録','edit','text-link'):''}</div>
    ${linkedJourneys(game.dayTrips??[],'companion',invite.id,{start:invite.date<=today})}</div></div>
    ${savedMemories}${illustration?link(illustrationUrl(invite.id),'おとも旅の記念絵を作る','edit','text-link'):''}${replyPanel(invite)}
    <details class="exchange-manage"><summary>この端末の予定の整理</summary><p>絵日記はそのまま残ります。送ったリンクは引き続き相手が開けます。</p>
    ${showButton(true,'予定を非表示にする')}</details>
    ${link('#companions','予定の一覧へ','back','text-link')}`);
}
export function exchangeScreen(game,params,today){
  if(isPostcardRoute(params))return postcardScreen(game,params);
  if(params.has('reply')){
    const payload=params.getAll('reply'),reply=payload.length===1&&!params.has('invite')?decodeReply(payload[0]):null;
    return reply?replyPreview(game,reply):section('返信リンクを確認してください',`<p>相手に、URLを最後まで共有してもらってください。</p>${link('#companions','おとも旅へ','back','text-link')}`);
  }
  if(params.has('invite')){
    const payload=params.getAll('invite'),invite=payload.length===1?decodeInvite(payload[0]):null;
    if(!invite)return section('リンクを確認してください',`<p>リンクを送った人に、URLの最後まで共有されているか確認してください。</p>${link('#companions','おとも旅へ','back','text-link')}`);
    const saved=sharedTrip(game,invite.id);
    return saved&&encodeInvite(saved)===encodeInvite(invite)?ticket(saved,game,today):preview(invite);
  }
  if(params.has('ticket')){
    const invite=sharedTrip(game,params.get('ticket'));
    if(invite&&params.get('illustrate')==='1'){
      const memory=illustrationMemory(invite,game.entries??[],today);
      const back=ticketUrl(invite.id);
      if(memory)return companionIllustration(invite,memory,back);
      return section('記念絵を作るには',`<p>参加する予定があり、自分が体験した記録を手帖に残すと作れます。</p>${link(back,'旅の予定へ戻る','back','text-link')}`);
    }
    if(invite)return ticket(invite,game,today);
  }
  const trips=sharedTrips(game),active=trips.filter(trip=>!trip.archived),archived=trips.filter(trip=>trip.archived);
  const list=entries=>`<ul class="exchange-tickets">${entries.map(invite=>`<li><a href="${e(ticketUrl(invite.id))}"><small>${invite.direction==='sent'?'作ったリンク':'受け取った予定'}</small>${details(invite)}</a></li>`).join('')}</ul>`;
  return section('友達を旅に誘う',`<p>日付、都道府県、旅の目的だけを入れたリンクを作り、いつもの連絡方法で渡せます。</p>
    <form class="flow" id="make-companion-invite">
      <div class="field-grid"><label>出発日（日本時間）<input type="date" name="meet-date" required min="${today}" max="9999-12-31" value="${today}"></label>
      <label><span id="exchange-pref-label">都道府県</span><select name="meet-pref" aria-labelledby="exchange-pref-label" required><option value="">選ぶ</option>${regions.map(region=>`<optgroup label="${e(region)}">${prefectures.filter(pref=>pref.region===region).map(pref=>`<option value="${e(pref.id)}">${e(pref.name)}</option>`).join('')}</optgroup>`).join('')}</select></label></div>
      <label><span id="exchange-theme-label">旅の目的</span><select name="meet-theme" aria-labelledby="exchange-theme-label" required><option value="">選ぶ</option>${Object.keys(inviteThemes).map(key=>`<option value="${key}">${e(themeLabel(key))}</option>`).join('')}</select></label>
      <button type="submit" class="button">旅のリンクを作る</button>
    </form>`)+(trips.length?section('この端末の旅の予定',`${active.length?list(active):'<p>表示中の予定はありません。</p>'}
    ${archived.length?`<details class="exchange-manage"><summary>非表示の予定（${archived.length}件）</summary>${list(archived)}</details>`:''}`):'')+postcardEntry();
}
export function mountExchange(root,base=location.href,options){
  if(options){
    mountJourneyPostcards(root,base,options);
    if(root.querySelector('[data-companion-illustration]')){
      const params=new URLSearchParams(new URL(base).hash.split('?')[1]);
      const invite=sharedTrip(options.game,params.get('ticket'));
      const today=new Intl.DateTimeFormat('sv-SE',{dateStyle:'short',timeZone:'Asia/Tokyo'}).format();
      mountCompanionIllustration(root,illustrationMemory(invite,options.game.entries??[],today));
    }
  }
  for(const input of root.querySelectorAll('[data-exchange-url]')){
    const invite=decodeInvite(input.dataset.exchangeUrl);
    if(invite)input.value=invitationUrl(invite,base);
  }
  for(const input of root.querySelectorAll('[data-exchange-reply]')){
    const reply=decodeReply(input.dataset.exchangeReply);
    if(reply)input.value=replyUrl(reply,base);
  }
}
export async function copyInvite(button){
  const section=button.closest('.exchange-share');
  const input=section.querySelector('input');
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
