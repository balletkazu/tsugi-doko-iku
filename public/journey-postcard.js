import {escapeHtml as e} from './core.js';
import {link} from './ui.js';
import {activities,prefectures} from './world-data.js';

const prefectureNames=new Map(prefectures.map(({id,name})=>[id,name]));
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const monthFormat=new Intl.DateTimeFormat('ja-JP',{year:'numeric',month:'numeric',timeZone:'Asia/Tokyo'});
const scenes={
  trail:{label:'花の小道',line:'また一緒に、景色を探しに行こう。'},
  island:{label:'島の砂浜',line:'旅先の風を、おすそわけ。'},
  maple:{label:'紅葉の谷',line:'思い出を、一枚の便りに。'},
  north:{label:'雪山と白樺林',line:'いつか一緒に歩きたい景色。'},
  spring:{label:'桜並木と鉄道橋',line:'旅の途中で、あなたを思い出しました。'}
};
const storyScenes={train:'spring',shinkansen:'spring',boat:'island',beach:'island',resort:'island',snow:'north',hike:'maple',peak:'maple'};
const journeyScenes={leave:'trail',rest:'island',notice:'maple',reach:'spring'};
const paramsUrl=params=>'#companions?'+new URLSearchParams(params);
export const postcardComposerUrl=(kind,id)=>paramsUrl({compose:kind,source:id});
const inboxUrl=paramsUrl({postcards:'1'});
const receivedUrl=id=>paramsUrl({card:id});
const memoryUrl=id=>'#memories?'+new URLSearchParams({entry:id});
const journeyUrl=id=>'#activity?'+new URLSearchParams({today:'1',daytrip:id});

export function postcardSource(game,kind,id){
  if(kind==='day-trip'){
    const trip=(game.dayTrips??[]).find(item=>item.id===id&&Number.isFinite(item.endedAt));
    if(!trip)return null;
    const scene=journeyScenes[(trip.steps??[]).at(-1)?.kind]??'trail';
    const memory=(game.entries??[]).filter(item=>item.dayTripId===trip.id&&item.source==='self-confirmed'&&prefectureNames.has(item.pref))
      .sort((a,b)=>(b.date??0)-(a.date??0))[0];
    return {scene,pref:memory?.pref??'',month:monthId(memory?.date??trip.startedAt),activity:'',back:journeyUrl(id)};
  }
  if(kind==='memory'){
    const entry=(game.entries??[]).find(item=>item.id===id&&item.source==='self-confirmed');
    if(!entry)return null;
    const activity=Object.hasOwn(activities,entry.activity)?entry.activity:'';
    return {scene:storyScenes[activity]??'trail',pref:prefectureNames.has(entry.pref)?entry.pref:'',
      month:monthId(entry.date),activity,back:memoryUrl(id)};
  }
  return null;
}
function monthId(value){
  const date=new Date(value);
  if(!Number.isFinite(date.getTime())||value===null)return '';
  const parts=Object.fromEntries(monthFormat.formatToParts(date).map(({type,value})=>[type,value]));
  const month=parts.year+'-'+parts.month?.padStart(2,'0');
  return validMonth(month)?month:'';
}
const validMonth=month=>/^20\d\d-(0[1-9]|1[0-2])$/.test(month);
const validCard=({id,scene,pref,month,activity})=>uuid.test(id)&&Object.hasOwn(scenes,scene)&&
  (pref===''||prefectureNames.has(pref))&&(month===''||validMonth(month))&&(activity===''||Object.hasOwn(activities,activity));

export function createPostcard(source,fields,id=crypto.randomUUID()){
  if(!source)throw new Error('もとの旅の記録を確認してください。');
  const card={id,scene:fields.get('scene'),pref:fields.has('pref')?source.pref:'',
    month:fields.has('month')?source.month:'',activity:fields.has('activity')?source.activity:''};
  if(!validCard(card))throw new Error('共有する内容を確認してください。');
  return card;
}
// Fragment v1 transports only checked, enumerated summary fields and an independent random card ID.
export const encodePostcard=({id,scene,pref,month,activity})=>['1',id,scene,pref,month,activity].join('.');
export function decodePostcard(payload){
  if(typeof payload!=='string'||payload.length>100)return null;
  const parts=payload.split('.');
  const [version,id,scene,pref,month,activity]=parts;
  const card={id,scene,pref,month,activity};
  return parts.length===6&&version==='1'&&validCard(card)?card:null;
}
export function postcardShareUrl(card,base){
  const url=new URL(base);
  url.search='';
  url.hash=paramsUrl({postcard:encodePostcard(card)});
  return url.href;
}
const postcards=game=>game.companions?.postcards??[];
const hiddenCards=game=>game.companions?.hiddenPostcards??[];
const saveCompanions=(game,change)=>({...game,companions:{...game.companions,...change}});

export function keepPostcard(game,card){
  if(!card||!validCard(card))throw new Error('絵はがきのリンクを確認してください。');
  if(hiddenCards(game).includes(card.id))throw new Error('この絵はがきは受け取りを止めています。');
  const saved=postcards(game).find(item=>item.id===card.id);
  if(saved){
    if(encodePostcard(card)!==encodePostcard(saved))throw new Error('同じ番号の絵はがきを保存済みです。');
    return game;
  }
  return saveCompanions(game,{postcards:[decodePostcard(encodePostcard(card)),...postcards(game)]});
}
export function hidePostcard(game,id,hidden){
  if(!uuid.test(id))throw new Error('絵はがきの番号を確認してください。');
  const ids=hiddenCards(game);
  if(ids.includes(id)===hidden)return game;
  return saveCompanions(game,{hiddenPostcards:hidden?[id,...ids]:ids.filter(item=>item!==id)});
}
export function removePostcard(game,id){
  return saveCompanions(game,{postcards:postcards(game).filter(item=>item.id!==id)});
}

function panel(title,body){
  return `<section class="exchange-card journey-postcard-panel"><h2>${title}</h2>${body}</section>`;
}
const monthLabel=month=>month.replace(/-(0?)(\d+)$/,'年$2月');
function cardMarkup(card){
  const scene=scenes[card.scene];
  return `<figure class="journey-postcard">
    <img src="./assets/world/${card.scene}.webp" width="900" height="450" alt="${scene.label}の風景イラスト">
    <figcaption><span class="postcard-paper-label">旅の絵はがき</span><strong>${scene.line}</strong>
    ${card.pref||card.month||card.activity?`<ul class="postcard-fields" aria-label="共有された旅の記録">
      ${[prefectureNames.get(card.pref),card.month&&monthLabel(card.month),activities[card.activity]?.[0]].filter(Boolean).map(text=>`<li>${e(text)}</li>`).join('')}
    </ul>`:''}</figcaption></figure>`;
}
const inboxLink=()=>link(inboxUrl,'受け取った便り','back','text-link');
function composer(game,params){
  const source=postcardSource(game,params.get('compose'),params.get('source'));
  if(!source)return panel('もとの旅を確認してください',`<p>終えた旅や、保存した絵日記から絵はがきを作れます。</p>${link('#memories','絵日記をひらく','book','text-link')}`);
  const check=(name,label)=>`<label class="check-row"><input type="checkbox" name="${name}">${label}</label>`;
  return panel('旅の絵はがきを作る',`<form class="flow" data-postcard-compose>
    <div data-postcard-preview aria-label="相手に見える内容">${cardMarkup({scene:source.scene})}</div>
    <label><span id="postcard-scene-label">絵柄</span><select name="scene" aria-labelledby="postcard-scene-label">${Object.entries(scenes).map(([id,scene])=>`<option value="${id}" ${id===source.scene?'selected':''}>${scene.label}</option>`).join('')}</select></label>
    ${source.pref||source.month||source.activity?`<fieldset><legend>相手に渡す旅の記録</legend>
      ${source.pref?check('pref',e(prefectureNames.get(source.pref))):''}
      ${source.month?check('month',e(monthLabel(source.month))):''}
      ${source.activity?check('activity',e(activities[source.activity][0])):''}</fieldset>`:''}
    <p class="muted">選んだ記録と絵柄だけを共有します。転送された場合も、そのリンクを持つ人が開けます。</p>
    <button class="button" type="submit">この内容で共有リンクを作る</button>
    <div class="postcard-ready" hidden><label>絵はがきの共有リンク<input type="url" readonly></label>
      <button class="button button-outline" type="button" data-postcard-copy>リンクをコピー</button></div>
    <p role="status" data-postcard-status></p>
  </form>${link(source.back,'もとの旅の記録へ','back','text-link')}`);
}
function received(game,card){
  if(hiddenCards(game).includes(card.id))return panel('この便りを非表示にしています',`<p>この端末では、この絵はがきのリンクを開いても内容を伏せます。</p>
    <button class="button button-outline" data-postcard-action="unhide" data-id="${e(card.id)}" type="button">この便りを表示する</button> ${inboxLink()}`);
  const saved=postcards(game).some(saved=>encodePostcard(saved)===encodePostcard(card));
  return panel(saved?'手帖に置いた絵はがき':'旅の絵はがきが届きました',`${cardMarkup(card)}
    <p>${saved?'保存先はこの端末です。':'心当たりがある人から届いた便りなら、この端末に保存できます。'}</p>
    <div class="actions">${saved?'':`<button class="button" data-postcard-action="keep" data-card="${e(encodePostcard(card))}" type="button">便りをこの端末に保存</button>`}
    ${inboxLink()}</div>
    <details class="exchange-manage"><summary>この便りの整理</summary>
    <p>非表示はこの端末の絵はがき一枚に適用されます。</p>
    <button class="text-link" data-postcard-action="hide" data-id="${e(card.id)}" type="button">この便りを非表示にする</button>
    ${saved?`<button class="text-link" data-postcard-action="remove" data-id="${e(card.id)}" type="button">この便りを手帖から外す</button>`:''}
    </details>`);
}
export const isPostcardRoute=params=>['compose','postcard','postcards','card'].some(key=>params.has(key));
export function postcardScreen(game,params){
  const routes=['compose','postcard','postcards','card'].filter(key=>params.has(key));
  const missing=()=>panel('この便りを開けませんでした',`<p>リンクを最後まで共有してもらうか、受け取った便りの一覧を確認してください。</p>${inboxLink()}`);
  if(routes.length!==1||params.getAll(routes[0]).length!==1||['invite','reply','ticket'].some(key=>params.has(key)))return missing();
  if(params.has('compose'))return composer(game,params);
  if(params.has('postcard')){
    const card=decodePostcard(params.get('postcard'));
    return card?received(game,card):missing();
  }
  if(params.has('card')){
    const card=postcards(game).find(item=>item.id===params.get('card'));
    return card?received(game,card):missing();
  }
  const hidden=hiddenCards(game),cards=postcards(game).filter(item=>!hidden.includes(item.id));
  const hiddenList=postcards(game).filter(item=>hidden.includes(item.id));
  return panel('受け取った絵はがき',`
    ${cards.length?`<ul class="exchange-tickets postcard-inbox">${cards.map(card=>`<li><a href="${e(receivedUrl(card.id))}">${cardMarkup(card)}</a></li>`).join('')}</ul>`:
    '<p>友達から絵はがきのリンクが届いたら、ここに保存できます。</p>'}
    ${hiddenList.length?`<details class="exchange-manage"><summary>非表示の便り（${hiddenList.length}件）</summary><ul class="postcard-hidden">${hiddenList.map((card,i)=>`<li>${link(receivedUrl(card.id),'非表示の便り '+(i+1),'arrow','text-link')}</li>`).join('')}</ul></details>`:''}
    ${link('#companions','おとも旅へ','back','text-link')}`);
}
export function postcardEntry(){
  return panel('旅の便り',`<p>絵日記や終えた旅の記録から、友達に絵はがきを渡せます。</p><div class="actions">
    ${link(inboxUrl,'受け取った便り','book','button button-outline')}
    ${link('#memories','自分の絵日記','arrow','text-link')}</div>`);
}

export function mountJourneyPostcards(root,base,{game,save,go,notify}){
  const panel=root.querySelector('.journey-postcard-panel');
  if(!panel)return;
  const form=panel.querySelector('[data-postcard-compose]');
  if(form){
    const params=new URLSearchParams(new URL(base).hash.split('?')[1]);
    const source=postcardSource(game,params.get('compose'),params.get('source'));
    let id=crypto.randomUUID();
    const ready=form.querySelector('.postcard-ready');
    const input=ready.querySelector('input');
    const status=form.querySelector('[data-postcard-status]');
    const preview=form.querySelector('[data-postcard-preview]');
    const read=()=>createPostcard(source,new FormData(form),id);
    form.addEventListener('change',()=>{
      if(input.value)id=crypto.randomUUID();
      input.value='';
      ready.hidden=true;
      status.textContent='';
      preview.innerHTML=cardMarkup(read());
    });
    form.addEventListener('submit',event=>{
      event.preventDefault();
      input.value=postcardShareUrl(read(),base);
      ready.hidden=false;
      status.textContent='リンクができました。コピーして、いつもの連絡手段で渡せます。';
    });
    ready.querySelector('button').addEventListener('click',async()=>{
      if(!input.value)return;
      try{
        await navigator.clipboard.writeText(input.value);
        status.textContent='リンクをコピーしました。';
      }catch{
        input.focus();input.select();
        status.textContent='欄のURLを選び、端末のコピー操作で渡してください。';
      }
    });
  }
  for(const button of panel.querySelectorAll('[data-postcard-action]'))button.addEventListener('click',()=>{
    const {postcardAction,id}=button.dataset;
    const currentHash=location.hash;
    const navigate=url=>{if(location.hash===currentHash)go(url);};
    if(postcardAction==='keep'){
      const card=decodePostcard(button.dataset.card);
      if(card)save(g=>keepPostcard(g,card),()=>{
        navigate(receivedUrl(card.id));
        notify('便りをこの端末に保存しました。');
      });
    }else if(postcardAction==='remove'){
      save(g=>removePostcard(g,id),()=>navigate(inboxUrl));
    }else{
      save(g=>hidePostcard(g,id,postcardAction==='hide'),()=>navigate(currentHash));
    }
  });
}
