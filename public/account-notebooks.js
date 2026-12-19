import {escapeHtml as e} from './core.js';
import {read,update} from './storage.js';
import {addNotebookCopy,notebookId,notebookText,sameNotebookText} from './notebook-copy.js';

const labels={trip:'しおり',journal:'旅日記'};
const groupNames={trip:'trips',journal:'journals'};
const dateLabel=new Intl.DateTimeFormat('ja-JP',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Tokyo'});
const key=(kind,id)=>kind+':'+id;
const empty=()=>({trips:[],journals:[]});
const button=(action,label,record='')=>`<button class="button button-outline" type="button" data-notebook-action="${action}" data-record="${e(record)}">${label}</button>`;

export function notebookSyncMarkup(open=false){
  return `<details class="surface" data-notebook-sync ${open?'open':''}><summary>しおり・旅日記を別の端末へ</summary>
    <div class="flow"><p>選んだ1件ずつ、同じアカウントから受け取れます。同期用の控えは本人だけが表示・削除できます。</p>
    <p class="muted">保存対象はタイトル、日付、入力した地名、本文、移動のメモ、気持ちです。写真、位置情報、地図の候補、時刻表の経路はこの端末に残ります。</p>
    <div data-notebook-content></div><p role="status" data-notebook-message></p></div></details>`;
}

export function mountNotebookSync(root,request,onImported){
  const content=root.querySelector('[data-notebook-content]'),message=root.querySelector('[data-notebook-message]');
  let locals=new Map(),copies=new Map(),busy=false,hasLoaded=false;
  const show=text=>{message.textContent=text;};
  async function load(){
    const [records,cloud]=await Promise.all([read('records'),request('syncList')]);
    if(!root.isConnected)return;
    locals=new Map();
    for(const [kind,group] of Object.entries(groupNames)){
      for(const record of records?.[group]??[]){
        if(typeof record.id==='string'&&notebookId.test(record.id))locals.set(key(kind,record.id),{...record,kind});
      }
    }
    copies=new Map(cloud.map(copy=>[key(copy.kind,copy.item),copy]));
    content.innerHTML=`<form class="flow" data-notebook-form><label><span id="notebook-local-label">この端末の記録</span>
        <select name="item" aria-labelledby="notebook-local-label" required><option value="">選択してください</option>
        ${[...locals].map(([id,record])=>`<option value="${e(id)}">${labels[record.kind]} · ${e(record.title)}</option>`).join('')}</select></label>
        <button class="button" type="submit" ${locals.size?'':'disabled'}>選んだ記録の控えを保存</button></form>
      <section class="flow"><h3>アカウントに保存した控え ${copies.size}件</h3>
        ${copies.size?`<ul class="item-list">${[...copies].map(([id,copy])=>`<li class="list-item"><div><strong>${e(copy.contents.title)}</strong>
        <p class="muted">${labels[copy.kind]} · ${e(dateLabel.format(new Date(copy.updated_at)))}</p>
        <div class="actions">${button('receive','この端末に取り込む',id)}${button('delete','同期用の控えを削除',id)}</div></div></li>`).join('')}</ul>`:
        '<p>同期用の控えはまだありません。</p>'}${button('refresh','控えの一覧を更新')}</section>`;
    hasLoaded=true;
  }

  async function work(control,operation){
    if(busy)return;
    busy=true;
    if(control)control.disabled=true;
    try{await operation();}
    catch(error){
      if(root.isConnected){
        if(!hasLoaded)content.innerHTML=button('refresh','控えの一覧を再確認');
        show(error.message||'記録を操作できませんでした。');
      }
    }
    finally{if(control)control.disabled=false;busy=false;}
  }

  root.addEventListener('toggle',()=>{
    if(root.open&&!hasLoaded)void work(null,async()=>{show('同期用の控えを確認しています。');await load();show('');});
  });
  if(root.open)void work(null,async()=>{await load();show('');});
  root.addEventListener('submit',event=>{
    if(!event.target.matches('[data-notebook-form]'))return;
    event.preventDefault();
    const id=new FormData(event.target).get('item'),record=locals.get(id);
    if(!record)return;
    void work(event.submitter,async()=>{
      const current=(await read('records'))?.[groupNames[record.kind]]?.find(item=>item.id===record.id);
      if(!current||current.updatedAt!==record.updatedAt)throw new Error('この端末で記録が変わりました。一覧を更新して選び直してください。');
      const contents=notebookText(record.kind,current),copy=copies.get(id);
      if(copy&&sameNotebookText(copy.contents,contents)){show('同じ内容の控えが保存されています。');return;}
      if(!confirm(`「${contents.title}」${copy?'の同期用の控えを更新しますか？':'の文章をこのアカウントに保存しますか？'}`))return;
      const result=await request('syncSave',{item:record.id,kind:record.kind,contents,revision:copy?.revision??0});
      await load();
      show(result.status==='saved'?'控えを保存しました。':result.status==='conflict'?'別の端末で控えが変わりました。内容を確認してから選び直してください。':
        result.status==='full'?'保存できる控えは60件です。':'この記録を控えとして保存できませんでした。');
    });
  });

  root.addEventListener('click',event=>{
    const control=event.target.closest('[data-notebook-action]');
    if(!control)return;
    const {notebookAction:action,record:id}=control.dataset,copy=copies.get(id);
    if(action==='refresh')return void work(control,async()=>{await load();show('控えの一覧を更新しました。');});
    if(!copy)return;
    void work(control,async()=>{
      if(action==='receive'){
        let result;
        const records=await update('records',(records=empty())=>{
          const added=addNotebookCopy(records,copy,{newId:crypto.randomUUID(),now:Date.now()});
          result=added.result;
          return added.records;
        });
        onImported(records);
        await load();
        show(result==='already'?'同じ内容がこの端末にあります。':result==='copy'?'既存の記録を残し、別の記録として取り込みました。':'この端末に取り込みました。');
      }else if(action==='delete'&&confirm(`「${copy.contents.title}」の同期用の控えを削除しますか？ 各端末にある記録は残ります。`)){
        const removed=await request('syncRemove',{item:copy.item,kind:copy.kind,revision:copy.revision});
        await load();
        show(removed?'同期用の控えを削除しました。':'別の端末で控えが変わりました。一覧を更新しました。');
      }
    });
  });
}
