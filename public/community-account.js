import {escapeHtml as e} from './core.js';
import {link,page} from './ui.js';
import {accountPhoto} from './account-photo.js';
import {exchangeMarkup,mountAccountExchange} from './account-exchange.js';
import {mountNotebookSync,notebookSyncMarkup} from './account-notebooks.js';

const kinds={journal:'旅行日記',photo:'写真',booklet:'旅のしおり'};
const unavailable='このプレビューではアカウント接続の準備中です。';
const errors={401:'ログイン情報をご確認ください。',403:'この操作を利用できません。',409:'すでに反映された内容があります。一覧を更新してください。',
  413:'添付が大きすぎます。',429:'少し時間をおいて試してください。',503:unavailable};
const button=(key,label,value='',extra='')=>`<button type="button" class="button button-outline" data-community-action="${key}" data-value="${e(value)}" ${extra}>${label}</button>`;
const uuid=/^[a-f0-9-]{36}$/i;
const time=new Intl.DateTimeFormat('ja-JP',{dateStyle:'medium',timeZone:'Asia/Tokyo'});

export function accountScreen(){
  return page('旅仲間の広場','',`<div class="flow" data-community-account><p role="status" data-community-loading>利用できる状態を確認しています。</p></div>
    <div class="actions">${link('#home','みんなの旅へ','back','text-link')}${link('#companions','招待リンクのおとも旅','send','text-link')}${link('#photos','この端末の投稿下書き','edit','text-link')}</div>`,{narrow:true});
}

const signIn=`<form class="surface flow" data-community-form="login">
  <h2>招待アカウントでログイン</h2>
  <label>メールアドレス<input name="email" type="email" autocomplete="username" maxlength="254" required></label>
  <label>パスワード<input name="password" type="password" autocomplete="current-password" maxlength="256" required></label>
  <button class="button" type="submit">ログイン</button><p class="muted">この端末の栞、日記、現在地はログインしても送信されません。</p>
</form>`;
const profileForm=`<form class="surface flow" data-community-form="profile"><h2>旅の表示名を決める</h2>
  <label>表示名<input name="name" maxlength="60" required></label><p class="muted">投稿や友達の一覧に表示します。</p>
  <button class="button" type="submit">表示名を保存</button></form>`;
const composer=source=>`<details class="surface" ${source?'open':''}><summary>投稿の下書きを作る</summary><form class="flow" data-community-form="draft">
  ${source?'<p class="notice">この端末の記録からタイトルと本文を写しています。共有する内容を編集できます。</p>':''}
  <label><span id="account-kind-label">種類</span><select name="kind" aria-labelledby="account-kind-label">${Object.entries(kinds).map(([key,label])=>`<option value="${key}" ${key===source?.kind?'selected':''}>${label}</option>`).join('')}</select></label>
  <label>タイトル<input name="title" maxlength="100" value="${e(source?.title)}" required></label>
  <label><span id="account-body-label">本文</span><textarea name="body" aria-labelledby="account-body-label" maxlength="4000" rows="4">${e(source?.body)}</textarea></label>
  <label>写真を添える<input name="photo" type="file" accept="image/jpeg,image/png,image/webp,image/avif"></label>
  ${source?.photo?'<label class="check-row"><input type="checkbox" name="source-photo">この端末の記録の最初の写真を使う</label>':''}
  <label>写真の説明<input name="alt" maxlength="160"></label>
  <label class="check-row"><input type="checkbox" name="permission">添付写真を共有する権利があり、写っている人の公開に配慮しました。</label>
  <p class="muted">写真は1枚。端末で縮小し、元の撮影情報を除去します。保存した下書きはログインした本人だけが閲覧できます。</p>
  <button class="button" type="submit">非公開の下書きを保存</button></form></details>`;
const friendOptions=friends=>`<option value="" disabled selected>選択してください</option><option value="public">一般公開</option>${friends.map(friend=>`<option value="${e(friend.id)}">${e(friend.name)}さんだけ</option>`).join('')}`;

function postCard(post,{owner=false,friends=[]}={}){
  const status=post.published_at?(post.visibility==='restricted'?'選んだ友達に公開中':'公開中'):
    post.requested_visibility?'審査待ち':post.moderation==='hidden'?'掲載見送り・自分だけ':'自分だけ';
  const date=new Date(post.published_at??post.created_at);
  const dateLabel=Number.isFinite(date.getTime())?time.format(date):'';
  const id=e(post.id),author=e(post.author);
  const picture=post.photo?`<div class="flow">${button('photo','写真を表示',post.id,`data-alt="${e(post.alt||'投稿に添えた写真')}"`)}</div>`:'';
  const publication=post.published_at||post.requested_visibility?button('withdraw','自分だけに戻す',post.id):
    `<details><summary>公開範囲を選ぶ</summary><form class="flow" data-community-form="publish" data-id="${id}">
    <label><span id="account-audience-${id}">公開先</span><select name="friend" aria-labelledby="account-audience-${id}" required>${friendOptions(friends)}</select></label>
    <p class="muted">承認後に、選んだ範囲から本文と写真を読めるようになります。</p><button class="button" type="submit">この範囲で掲載を申請</button></form></details>${button('deleteDraft','非公開下書きを削除',post.id)}`;
  return `<article class="surface flow" data-community-post="${id}"><div class="muted">${e(post.name)} · ${e(kinds[post.kind]??'旅の投稿')} · ${e(dateLabel)}${owner?' · '+status:''}</div>
    <h3>${e(post.title)}</h3>${post.body?`<p class="prewrap">${e(post.body)}</p>`:''}${picture}
    ${owner?publication:`<div class="actions">${button('reaction',post.thanked?'ありがとう済み':'ありがとう',post.id,`aria-pressed="${!!post.thanked}"`)}${button('block','この人をブロック',post.author)}</div>
      <details><summary>投稿を通報する</summary><form class="flow" data-community-form="report" data-id="${id}" data-author="${author}">
      <label>理由<textarea name="reason" required maxlength="500" rows="2"></textarea></label><button class="button button-outline" type="submit">運営に通報を送る</button></form></details>`}</article>`;
}

function dashboard(view,source,openSync){
  return `<div class="actions"><strong>${e(view.profile)}</strong>${button('friends','友達とおとも旅へ')}${button('refresh','投稿を更新')}${button('logout','ログアウト')}</div>
    ${notebookSyncMarkup(openSync)}${composer(source)}<section class="flow" aria-labelledby="account-mine"><h2 id="account-mine">自分の投稿</h2>
    ${view.drafts.map(post=>postCard(post,{owner:true,friends:view.friends})).join('')||'<p>下書きや公開中の投稿はありません。</p>'}</section>
    <section class="flow" aria-labelledby="account-feed"><h2 id="account-feed">旅仲間の投稿</h2>
    ${view.feed.map(post=>postCard(post)).join('')||'<p>閲覧できる投稿はまだありません。</p>'}</section>
    ${view.blocks.length?`<details class="surface"><summary>ブロックした相手</summary><div class="flow">${view.blocks.map(id=>`<p>${e(id.slice(0,8))} ${button('unblock','ブロックを解除',id)}</p>`).join('')}</div></details>`:''}${exchangeMarkup}`;
}

export function mountCommunityAccount(root,source,{openSync=false,onImported=()=>{}}={}){
  const lifecycle=new AbortController();
  const urls=new Set();
  const request=async(action,data={})=>{
    let response;
    try{response=await fetch('/api/community',{method:'POST',credentials:'same-origin',cache:'no-store',signal:lifecycle.signal,
      headers:{'Content-Type':'application/json','X-Travel-Action':'1'},body:JSON.stringify({action,data})});}
    catch(error){if(error.name==='AbortError')throw error;throw new Error('接続できません。通信を確認してください。');}
    const body=await response.json().catch(()=>null);
    if(!body||!response.ok){
      const status=!body||body.error==='unavailable'?503:response.status;
      throw Object.assign(new Error(errors[status]??'操作を反映できませんでした。入力や接続を確認してください。'),{status});
    }
    return body.result;
  };
  const release=()=>{for(const url of urls)URL.revokeObjectURL(url);urls.clear();};
  const status=()=>root.querySelector('[data-community-status]');
  const show=text=>{if(root.isConnected)status().textContent=text;};
  const render=markup=>{
    if(lifecycle.signal.aborted)return;
    release();
    root.innerHTML='<p role="status" data-community-status></p>'+markup;
  };
  const signedOut=()=>render(signIn);
  async function load(){
    const session=await request('session');
    if(!session.signedIn)return signedOut();
    const view=await request('timeline');
    render(view.profile?dashboard(view,source,openSync):notebookSyncMarkup(openSync)+profileForm+button('logout','ログアウト'));
    const notebooks=root.querySelector('[data-notebook-sync]');
    if(notebooks)mountNotebookSync(notebooks,request,onImported);
    const exchange=root.querySelector('[data-account-exchange]');
    if(exchange)void mountAccountExchange(exchange,request,friends=>{
      const options=friendOptions(friends.map(friend=>({id:friend.id,name:friend.display_name})));
      for(const select of root.querySelectorAll('[data-community-form="publish"] select')){
        const previous=select.value,keep=previous===''||previous==='public'||friends.some(friend=>friend.id===previous);
        select.innerHTML=options;
        if(keep)select.value=previous;
        else{
          select.selectedIndex=-1;
          show('選んだ公開相手が一覧から外れました。公開先を選び直してください。');
        }
      }
    });
  }
  function failed(error){
    if(lifecycle.signal.aborted)return;
    if(error.status===503){render(`<section class="surface flow"><h2>アカウント接続の準備中</h2><p>投稿を作るときは、この端末に下書きを残せます。</p>${button('refresh','接続を再確認')}</section>`);return;}
    if(!status())render(button('refresh','再試行'));
    show(error.message);
  }
  let busy=false;
  async function work(control,task){
    if(busy)return;
    busy=true;
    control.disabled=true;
    try{await task();}catch(error){failed(error);}finally{control.disabled=false;busy=false;}
  }
  root.addEventListener('click',event=>{
    const control=event.target.closest('[data-community-action]');
    if(!control)return;
    const {communityAction:action,value:id}=control.dataset;
    if(action==='friends'){
      const heading=root.querySelector('#account-exchange-heading');
      if(heading){heading.tabIndex=-1;heading.focus();heading.scrollIntoView({block:'start'});}
      return;
    }
    if(!['refresh','logout'].includes(action)&&!uuid.test(id))return;
    if(action==='deleteDraft'&&!confirm('アカウントの非公開下書きを削除しますか？'))return;
    if(action==='block'&&!confirm('この相手の投稿を非表示にし、友達関係を解除しますか？'))return;
    void work(control,async()=>{
      if(action==='photo'){
        const jpeg=await request('photo',{id});
        if(!jpeg)throw new Error('この写真は現在表示できません。');
        const post=control.closest('[data-community-post]');
        if(!post?.isConnected)return;
        const bytes=Uint8Array.from(atob(jpeg),character=>character.charCodeAt(0));
        const path=URL.createObjectURL(new Blob([bytes],{type:'image/jpeg'}));
        urls.add(path);
        const image=new Image();
        image.src=path;
        image.alt=control.dataset.alt??'投稿に添えた写真';
        image.className='account-post-photo';
        control.replaceWith(image);
        return;
      }
      if(action==='logout'){await request(action);return signedOut();}
      if(action==='reaction'){
        const active=control.getAttribute('aria-pressed')!=='true';
        await request(action,{id,active});
        control.setAttribute('aria-pressed',String(active));
        control.textContent=active?'ありがとう済み':'ありがとう';
        return;
      }
      if(action!=='refresh')await request(action==='unblock'?'block':action,{id,active:action==='block'});
      await load();
    });
  },{signal:lifecycle.signal});
  root.addEventListener('submit',event=>{
    const form=event.target;
    const action=form.dataset.communityForm;
    if(!action)return;
    event.preventDefault();
    const input=new FormData(form);
    void work(event.submitter??form.querySelector('button'),async()=>{
      const text=name=>String(input.get(name)??'');
      if(action==='login'){await request(action,{email:text('email'),password:text('password')});form.reset();await load();return;}
      if(action==='profile'){await request(action,{name:text('name')});await load();return;}
      if(action==='draft'){
        const selection=input.get('photo'),kind=text('kind');
        const file=selection?.size?selection:input.has('source-photo')?source?.photo:null;
        if(kind==='photo'&&!file?.size)throw new Error('写真の投稿には写真を1枚選んでください。');
        if(file?.size&&!input.has('permission'))throw new Error('添付写真の共有について確認してください。');
        const photo=await accountPhoto(file,text('alt'));
        if(!form.dataset.id)form.dataset.id=crypto.randomUUID();
        await request(action,{id:form.dataset.id,kind,title:text('title'),body:text('body'),photo});
        source=null;
        await load();show('非公開の下書きを保存しました。');return;
      }
      if(action==='publish'){
        const audience=text('friend');
        if(audience!=='public'&&!uuid.test(audience))throw new Error('公開先を選び直してください。');
        const result=await request(action,{id:form.dataset.id,friend:audience==='public'?null:audience});
        if(!result)throw new Error('掲載を申請できませんでした。公開範囲と友達の状態を確認してください。');
        await load();show('掲載を申請しました。承認されるまで自分だけに表示します。');return;
      }
      if(action==='report'){await request(action,{id:form.dataset.id,reason:text('reason')});form.reset();show('通報を送りました。');}
    });
  },{signal:lifecycle.signal});
  void load().catch(failed);
  return ()=>{lifecycle.abort();release();};
}
