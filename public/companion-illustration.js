import {escapeHtml as e} from './core.js';
import {link} from './ui.js';
import {character,travelerAssets} from './traveler-art.js';
import {avatarDefaults,prefectures} from './world-data.js';

const themes={
  trail:{name:'野花の小道',alt:'花の咲く丘と海の風景'},
  maple:{name:'紅葉の谷',alt:'色づいた山と谷の風景'},
  island:{name:'島の浜辺',alt:'小さな船が浮かぶ島の風景'},
  north:{name:'雪の日',alt:'雪の積もった山あいの風景'}
};
const sceneFor={walk:'trail',nature:'maple',craft:'maple',food:'trail',event:'island',quiet:'island'};
export const illustratedCompanion={...avatarDefaults,hair:3,skin:9,outfit:16,hat:2,bag:0};

export function illustrationMemory(invite,entries,today){
  if(!invite||invite.archived||invite.date>today)return null;
  const accepted=invite.direction==='sent'?invite.replies?.some(reply=>reply.answer==='join'):
    invite.direction==='received'&&invite.decision?.answer==='join';
  if(!accepted)return null;
  return entries.find(entry=>entry.sharedTripId===invite.id&&entry.source==='self-confirmed')??null;
}

export function companionIllustration(invite,memory,back){
  const pref=prefectures.find(pref=>pref.id===memory?.pref)?.name;
  return `<section class="exchange-card companion-illustration"><header><h2>おとも旅の記念絵</h2></header>
    <p>自分の旅人と創作の旅人を、二人旅のイラストにします。</p>
    <figure data-companion-illustration><canvas width="720" height="530" role="img" aria-label="自分の旅人と創作の旅人を並べた記念絵"></canvas></figure>
    <label>風景の絵柄<select data-companion-scene>${Object.entries(themes).map(([id,{name}])=>`<option value="${id}" ${id===sceneFor[invite.theme]?'selected':''}>${name}</option>`).join('')}</select></label>
    ${pref?`<label class="check-row"><input type="checkbox" data-companion-place value="${e(pref)}">${e(pref)}を添える</label>`:''}
    <div class="actions"><button type="button" class="button" data-save-companion-image disabled>記念絵を画像に保存</button>${link(back,'旅の予定へ戻る','back','text-link')}</div>
    <p class="muted">自分の端末に保存します。名前、日記、写真、座標、予定番号は画像に入りません。</p>
    <p role="status" data-companion-image-status class="exchange-status"></p>
  </section>`;
}

function paintTraveler(ctx,appearance,direction,x){
  const sprite=document.createElement('canvas');
  sprite.width=sprite.height=320;
  sprite.dataset.direction=direction;
  character(sprite,appearance,'look');
  if(sprite._waitingForArt)return false;
  ctx.drawImage(sprite,x,121,253,253);
  return true;
}

function paper(ctx,background,pref){
  ctx.fillStyle='#f9efda';
  ctx.fillRect(0,0,720,530);
  ctx.strokeStyle='#b69059';
  ctx.lineWidth=2;
  ctx.strokeRect(10,10,700,510);
  ctx.drawImage(background,23,23,674,337);
  ctx.fillStyle='#344b3b';
  ctx.textAlign='center';
  ctx.font='bold 39px serif';
  ctx.fillText('おとも旅の記念絵',360,438);
  ctx.font='24px sans-serif';
  ctx.fillText(pref?`${pref}の思い出　·　創作のイラスト`:'自分の旅人と創作の旅人',360,487);
}

export function mountCompanionIllustration(root,memory){
  const panel=root.querySelector('.companion-illustration');
  if(!panel||!memory)return;
  const canvas=panel.querySelector('canvas'),ctx=canvas.getContext('2d');
  const scene=panel.querySelector('[data-companion-scene]'),place=panel.querySelector('[data-companion-place]');
  const save=panel.querySelector('[data-save-companion-image]'),status=panel.querySelector('[data-companion-image-status]');
  const images=new Map();
  const own=memory.avatar??avatarDefaults;
  const characters=Promise.all([travelerAssets(own),travelerAssets(illustratedCompanion)]);
  let request=0;
  async function paint(){
    const current=++request,key=scene.value,pref=place?.checked?place.value:'';
    save.disabled=true;
    status.textContent='';
    if(!Object.hasOwn(themes,key))return;
    if(!images.has(key)){
      const background=new Image();
      background.src='./assets/world/'+key+'.webp';
      images.set(key,background);
    }
    const background=images.get(key);
    try{
      await Promise.all([background.decode(),characters]);
      if(!panel.isConnected||current!==request)return;
      paper(ctx,background,pref);
      const ownReady=paintTraveler(ctx,own,'southeast',127);
      const guestReady=paintTraveler(ctx,illustratedCompanion,'southwest',340);
      if(!ownReady||!guestReady)throw new Error();
      ctx.fillStyle='#fff7e6';
      for(const x of [182,395])ctx.fillRect(x,339,143,33);
      ctx.fillStyle='#324b3e';ctx.font='bold 21px sans-serif';
      ctx.fillText('自分の旅人',253,363);
      ctx.fillText('創作の旅人',466,363);
      canvas.setAttribute('aria-label',`${themes[key].alt}に、自分の旅人と創作の旅人。${pref?'記録した地域は'+pref+'。':''}`);
      save.disabled=false;
    }catch{
      if(panel.isConnected&&current===request){
        ctx.clearRect(0,0,canvas.width,canvas.height);
        status.textContent='絵を読み込めませんでした。通信できる状態で、もう一度お試しください。';
      }
    }
  }
  scene.addEventListener('change',paint);
  place?.addEventListener('change',paint);
  save.addEventListener('click',()=>{
    const current=request;
    save.disabled=true;
    canvas.toBlob(blob=>{
      if(!panel.isConnected||current!==request)return;
      save.disabled=false;
      if(!blob){status.textContent='画像を作れませんでした。';return;}
      const url=URL.createObjectURL(blob),anchor=document.createElement('a');
      anchor.href=url;anchor.download='おとも旅の記念絵.jpg';anchor.click();
      status.textContent='画像を作成しました。端末のダウンロードをご確認ください。';
      setTimeout(()=>URL.revokeObjectURL(url),30000);
    },'image/jpeg',.93);
  });
  paint();
}
