import {escapeHtml as e} from './core.js';
import {prefectures,regions} from './world-data.js';
import {dateInJapan} from './travel-life.js';

export const exchangeMarkup=`<section class="surface flow" data-account-exchange aria-labelledby="account-exchange-heading">
  <h2 id="account-exchange-heading">友達とおとも旅</h2>
  <div data-exchange-content><p>友達と旅行の予定を読み込んでいます。</p></div>
  <p data-exchange-status role="status"></p>
</section>`;

const actionButton=(action,label,id='')=>`<button type="button" class="button button-outline" data-exchange="${action}"${id?` data-exchange-id="${e(id)}"`:''}>${label}</button>`;
const displayDate=iso=>e(iso.replaceAll('-','/'));
const prefOptions=regions.map(region=>`<optgroup label="${e(region)}">${prefectures.filter(pref=>pref.region===region)
  .map(pref=>`<option value="${e(pref.id)}">${e(pref.name)}</option>`).join('')}</optgroup>`).join('');

function friendMarkup({friends,requests,code}){
  return `<div class="flow">
    ${code?`<label>自分の友達コード<input data-exchange-code value="${e(code)}" readonly></label>
      <div class="actions">${actionButton('copy','コードをコピー')}${actionButton('renew','作り直す')}${actionButton('revoke','コードを無効にする')}</div>`:
    `<p>会っている人や、別の連絡手段でつながっている人とコードを交換できます。</p>${actionButton('create','自分の友達コードを作る')}`}
    <form class="flow" data-exchange-form="friend"><label>相手の友達コード<input name="code" required maxlength="36" autocomplete="off" spellcheck="false"></label>
      <button class="button">友達申請を送る</button></form>
    ${requests.length?`<ul class="item-list">${requests.map(row=>`<li class="list-item"><span>${e(row.display_name)}<br><small>${row.incoming?'届いた申請':'返事待ち'}</small></span>
      <span class="actions">${row.incoming?actionButton('accept','承認',row.id)+actionButton('decline','断る',row.id):actionButton('remove','申請を取り消す',row.person)}</span></li>`).join('')}</ul>`:''}
    ${friends.length?`<h3>友達</h3><ul class="item-list">${friends.map(row=>`<li class="list-item"><span>${e(row.display_name)}</span>
      ${actionButton('remove','友達から外す',row.id)}</li>`).join('')}</ul>`:''}
  </div>`;
}

function tripsMarkup(trips,friends){
  return `<h3>友達のおとも旅</h3>
    ${trips.length?`<ul class="item-list">${trips.map(trip=>`<li class="list-item"><div>
      <strong>${e(trip.area_label)}の日帰り旅</strong>
      <p>${displayDate(trip.trip_date)} · ${trip.hosted?'自分の募集':e(trip.host_name)}${trip.joined?' · 参加中':''}</p>
      ${trip.hosted&&trip.guests.length?`<p>参加者　${trip.guests.map(e).join('、')}</p>`:''}</div>
      ${trip.hosted?actionButton('trip-cancel','募集を取り消す',trip.id):trip.joined?actionButton('trip-leave','参加を取り消す',trip.id):actionButton('trip-join','参加する',trip.id)}</li>`).join('')}</ul>`:
    `<p>今開いている友達の募集はありません。</p>`}
    ${friends.length?`<form class="flow" data-exchange-form="trip">
      <p>承認し合った友達に日付と都道府県を知らせます。</p>
      <label>日付<input name="date" type="date" min="${dateInJapan()}" required></label>
      <label>行き先の都道府県<select name="prefecture" required><option value="">選ぶ</option>${prefOptions}</select></label>
      <button class="button">友達に募集を出す</button></form>`:''}`;
}

const commands={
  create:['exchangeFriendCode','友達コードを作りました。','友達コードを作れませんでした。'],
  renew:['exchangeFriendCode','新しいコードに替えました。','友達コードを作り直せませんでした。'],
  revoke:['exchangeFriendCode','コードを無効にしました。','コードを無効にできませんでした。'],
  accept:['exchangeRespond','友達になりました。','この申請は承認できませんでした。'],
  decline:['exchangeRespond','申請を断りました。','この申請は現在受け付けていません。'],
  remove:['exchangeRemove','友達または申請を取り消しました。','すでに取り消されています。'],
  'trip-cancel':['exchangeTripCancel','募集を取り消しました。','この募集は現在取り消せません。'],
  'trip-join':['exchangeTripJoin','おとも旅に参加しました。','この募集には現在参加できません。'],
  'trip-leave':['exchangeTripLeave','参加を取り消しました。','この参加は現在取り消せません。']
};
const confirmLabel={renew:'前の友達コードを無効にして、新しいコードに替えますか？',
  revoke:'友達コードを無効にしますか？',remove:'この相手との友達関係か、送信した申請を取り消しますか？',
  'trip-cancel':'参加者全員の募集を取り消しますか？'};

export function mountAccountExchange(root,request,onFriendsChanged){
  const content=root.querySelector('[data-exchange-content]');
  const status=root.querySelector('[data-exchange-status]');
  let working=false,tripDraft=null;
  function report(error,fallback){
    status.textContent=error?.status===401?'もう一度ログインしてください。':fallback;
  }
  async function load(){
    const result=await request('exchangeState');
    if(!root.isConnected)return;
    content.innerHTML=`${friendMarkup(result)}${tripsMarkup(result.trips,result.friends)}${actionButton('reload','一覧を更新')}`;
    onFriendsChanged?.(result.friends);
  }
  function focusStatus(){
    status.tabIndex=-1;
    status.focus({preventScroll:true});
  }
  async function act(control,task,message,failure,{nullIsSuccess=false}={}){
    if(working)return;
    working=true;
    control.disabled=true;
    try{
      const result=await task();
      if(!root.isConnected)return;
      if(!result&&!nullIsSuccess){status.textContent=failure;return;}
      status.textContent=message;
      try{await load();}catch{status.textContent=`${message} 一覧を更新できませんでした。`;}
      if(!control.isConnected)focusStatus();
    }catch(error){report(error,failure);}
    finally{working=false;control.disabled=false;}
  }
  root.addEventListener('click',async event=>{
    const button=event.target.closest('[data-exchange]');
    if(!button||!root.contains(button)||working)return;
    const {exchange,exchangeId:id}=button.dataset;
    if(exchange==='copy'){
      const field=root.querySelector('[data-exchange-code]');
      try{await navigator.clipboard.writeText(field.value);status.textContent='友達コードをコピーしました。';}
      catch{field.select();status.textContent='選択した友達コードをコピーできます。';}
      return;
    }
    if(exchange==='reload'){
      void act(button,async()=>true,'一覧を更新しました。','一覧を更新できませんでした。');
      return;
    }
    const definition=commands[exchange];
    if(!definition||confirmLabel[exchange]&&!confirm(confirmLabel[exchange]))return;
    const [action,message,failure]=definition;
    void act(button,()=>request(action,{id,change:exchange,accept:exchange==='accept'}),message,failure,{nullIsSuccess:exchange==='revoke'});
  });
  root.addEventListener('submit',event=>{
    const type=event.target.dataset.exchangeForm;
    if(!type)return;
    event.preventDefault();
    const fields=new FormData(event.target),control=event.submitter??event.target.querySelector('button');
    if(type==='friend'){
      const code=String(fields.get('code')).trim();
      void act(control,()=>request('exchangeRequest',{code}),'友達申請を送りました。','コードを確認してください。承認待ちの申請は一覧に表示されます。');
    }
    if(type==='trip'){
      const date=String(fields.get('date')),prefecture=String(fields.get('prefecture'));
      if(tripDraft?.date!==date||tripDraft?.prefecture!==prefecture)tripDraft={id:crypto.randomUUID(),date,prefecture};
      void act(control,async()=>{
        const result=await request('exchangeTripCreate',tripDraft);
        if(result)tripDraft=null;
        return result;
      },'友達限定の募集を出しました。','募集を出せませんでした。日付や開いている募集を確認してください。');
    }
  });
  return load().catch(error=>{
    if(!root.isConnected)return;
    content.innerHTML=actionButton('reload','一覧を更新');
    report(error,'友達とおとも旅の一覧を読み込めませんでした。');
  });
}
