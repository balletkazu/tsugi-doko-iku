import {escapeHtml as e} from './core.js';
import {entryKinds} from './stamp-book.js';
import {icon,external} from './ui.js';
import {places} from './data.js';
import {update,importPhoto} from './storage.js';
import {avatarDefaults,avatarFrom,saveAppearance,activities,prefectures,regions,inventory,items,estimateActivity,newEntry} from './world-data.js';
import {homesteadScreen,mountHomestead} from './homestead.js';
import {decorationUrl,readHome,validateHome} from './home-layout.js';
import {cabinetScreen,proposal,exportProposal,relicArt} from './cabinet.js';
import {keepsakesFor,eventFor} from './regional-data.js';
import {keepEarnedMedals,selectedTitle} from './medals.js';
import {collectionItem} from './item-catalog.js';
import {travelerAssets} from './traveler-art.js';
import {visibleMotion} from './avatar-rig.js';
import {dressingRoom,mountDressing} from './dressing-room.js';
import {gameStage,mountStage} from './game-stage.js';
import {animateWorld,character} from './world-art.js';
import {economy,reward,purchase,recordSteps,shopScreen,lifeTrips,companionScreen,parseInvitation,addDemoJoin,completeDemoHost,downloadCompanionPostcard,mountLife,dateInJapan} from './travel-life.js';
import {archiveInvite,chooseReply,copyInvite,decodeInvite,decodeReply,inviteThemes,keepInvite,keepReply,makeInvite,mountExchange,sharedTrip,ticketUrl} from './companion-exchange.js';
import {activeDayTrip,arrivalModeSuggestion,dayTrip,dayTripScreen,dayTripStart,dayTripUrl,finishDayTrip,recordStep,setJourneyMobility,startDayTrip,steps as daySteps} from './day-trip.js';
import {journeyModeOptions,validJourneyMode} from './journey-modes.js';
import {mountJourneyFollow} from './journey-follow.js';
import {postcardComposerUrl} from './journey-postcard.js';
import {nearbyTransport,toyamaMobility} from './mobility.js';
import {playRoomSound} from './room.js';
import {atlas,practicalMap,practicalMarkup} from './world-map.js';
import {atlasJourney,atlasJourneyCard,atlasMarkers,mountAtlasJourney} from './atlas-journey.js';
import {atlasPrefecturesFor,atlasRegionFor,atlasRegions,discoveryByKey,discoveryKinds,findDiscoveries,municipalitiesFor,wikidataSource} from './atlas-data.js';
import {planReferenceUrl} from './plan-reference.js';
import {changePlannedStop,plannedStop,plannedStops,plannedStopsBookletUrl,plannedStopsUrl} from './planned-stops.js';
import {transitAreasForPref,transitDestination,transitPilotUrl} from './transit-regions.js';
import {editionItems,editionItemsFor,editionNames,editionTownsFor} from './regional-editions.js';
import {regionGuide,regionalCabinetUrl} from './region-guide.js';
import {memoryUrl,tripById,tripUrl,visitTimestamp} from './toyama-trip.js';

const guideText=['はじめまして！','この世界には、まだあなたの知らない場所がたくさんあります。','これから一緒に、いろんな場所へ旅に出て、いろんなものに出会いましょう。'];
const person=(pose='look',extra='')=>`<canvas data-person data-pose="${pose}" width="96" height="96" aria-hidden="true" ${extra}></canvas>`;
const btn=(op,label,cls='world-btn')=>`<button type="button" data-world="${op}" class="${cls}">${label}</button>`;
const a=(url,label,cls='world-btn alt')=>`<a href="${e(url)}" class="${cls}">${label}</a>`;
const frame=(label,title,body)=>`<section class="world"><header class="world-heading"><div><p>${label}</p><h1>${title}</h1></div><span class="compass-seal" aria-hidden="true">✧</span></header>${body}</section>`;
const art=(kind,inside='',variant=kind)=>`<div class="world-scene ${kind}"><img src="./assets/world/${variant}.webp" width="900" height="450" alt="${{north:'雪山と冬の白樺林',spring:'桜並木と列車の走る橋',maple:'紅葉の谷にある鳥居',island:'夏の島の砂浜と小さな船',village:'海を望む街。線路の橋を小さな列車が渡る',cottage:'木の床と、草花を飾った丸窓のある家',trail:'野花の咲く道から島々と山並みを望む'}[variant]}">${inside}</div>`;
const characterSpot=(pose,extra='')=>`<div class="scene-person">${person(pose,extra)}</div>`;
const choice=(v,label,selected)=>`<option value="${e(v)}" ${selected?'selected':''}>${e(label)}</option>`;
const selectPref=(value,optional=false)=>(optional?choice('','記録しない',!value):'')+regions.map(region=>`<optgroup label="${region}">${prefectures.filter(p=>p.region===region).map(p=>choice(p.id,p.name,p.id===value)).join('')}</optgroup>`).join('');
const stamp=(text)=>`<span class="field-stamp"><span>✧</span>${e(text)}</span>`;
const dateLabel=date=>new Intl.DateTimeFormat('ja-JP',{year:'numeric',month:'short',day:'numeric',timeZone:'Asia/Tokyo'}).format(date);
const byId=id=>prefectures.find(p=>p.id===id);
const guideFooter=()=>btn('skip','案内をスキップ','world-text');
const where=(entry)=>[byId(entry.pref)?.name,entry.place].filter(Boolean).join('・')||'旅先';
const entryText=(entry)=>`${where(entry)}で${activities[entry.activity][0]}を体験した。${items[activities[entry.activity][2]]}を旅の記念に持ち帰った。`;

export function createWorld(root,{go,notify,profile,records,onRecords}){
  let game={},clean=()=>{},busy=false,detected=null,stopLocation=()=>{},stopMotion=()=>{},motionActive=false,motionHint='';
  const avatar=()=>({...avatarFrom(game.avatar??avatarDefaults),pin:collectionItem(game.pin)?.wear&&inventory(game).includes(game.pin)?game.pin:null});
  const entries=()=>game.entries??[];
  const save=async(change,done)=>{
    if(busy)return;
    busy=true;
    try{game=await update('world',(latest={})=>change(latest));done?.();}
    catch(error){notify(error instanceof DOMException?'保存できませんでした。ブラウザーの空き容量と保存設定をご確認ください。':error.message);}
    finally{busy=false;}
  };
  function intro(){
    return frame('旅の手帖をひらく','旅のはじまり',art('trail',characterSpot('walk'))+
      `<div class="letter"><span class="folio">はじめの一歩　1 / 3</span><h2>${guideText[0]}</h2><p>${guideText[1]}</p><div class="world-actions">${a('#avatar?guide=1','旅人をつくる　→','world-btn')}${guideFooter()}</div></div>`);
  }
  function village(){
    return gameStage('street','風待ちの街',avatar());
  }
  function editor(guided){
    return dressingRoom(avatar(),inventory(game).filter(id=>collectionItem(id)?.wear),guided);
  }
  function cottage(id,guided){
    const guide=guided?`<section class="stage-guide"><p>${guideText[2]}</p><div class="world-actions">${a('#atlas?guide=1','地図をひらく　→','world-btn')}${guideFooter()}</div></section>`:'';
    return homesteadScreen(game,avatar(),id,false,guide,selectedTitle(profile()));
  }
  function episode(id){
    const record=entries().find(entry=>entry.id===id);
    const event=record?eventFor(record.activity,record.interest):null;
    if(!record)return '';
    const [title,description,,hint]=event??['旅の思い出が届きました','絵日記にこの日の思い出を残しました。'];
    const receipt=record.reward;
    const newFinds=new Set(receipt?.finds??record.finds??[]);
    const relief=(record.finds??receipt?.finds??[]).map(collectionItem).filter(Boolean);
    return `<section class="episode">${person(!receipt||receipt.item||receipt.coins||receipt.medals?.length||newFinds.size?'joy':'look')}<div><h2>${title}</h2><p>${description}</p>
      ${receipt?.item||receipt?.coins?`<p class="episode-reward">${receipt.item?e(items[receipt.item]):''}${receipt.item&&receipt.coins?' · ':''}${receipt.coins?receipt.coins+' 旅コイン':''}を受け取りました。</p>`:''}${hint?`<small>${hint}</small>`:''}${relief.map(item=>`<div class="episode-keepsake">${relicArt(item)}<div><span>${e(item.name)}${newFinds.has(item.id)?'が図鑑に届きました。':'は図鑑に所蔵しています。'}</span> ${a(decorationUrl(game,item.id),'家に飾る','world-text')}</div></div>`).join('')}</div>${relief.length?a('#cabinet','図鑑をひらく','world-text'):''}${receipt?.medals?.length?a('#medals','届いた勲章を見る','world-text'):''}</section>`;
  }
  const mapFilters={discover:'見どころ',visited:'訪問済み',saved:'行きたい場所',journal:'旅の記録'};
  let atlasResultsHash;
  function atlasContext(params){
    const area=atlasRegionFor(params.get('area'));
    const members=atlasPrefecturesFor(area);
    const pref=byId(params.get('pref'))??members[0]??byId(game.lastPref)??prefectures[15];
    const zoomed=params.get('region')==='1';
    const real=params.get('view')==='map',guided=params.get('guide')==='1';
    const filter=Object.hasOwn(mapFilters,params.get('show'))?params.get('show'):'discover';
    const kind=Object.hasOwn(discoveryKinds,params.get('kind'))?params.get('kind'):'';
    const query=(params.get('q')??'').trim().slice(0,60);
    const towns=zoomed?editionTownsFor(pref.id):[];
    const city=towns.find(town=>town.id===params.get('city'));
    const scopePrefs=zoomed||real?[pref.id]:members.map(p=>p.id);
    const localities=filter==='discover'&&(zoomed||real)?municipalitiesFor(scopePrefs):[];
    const municipality=localities.find(item=>item.id===params.get('muni'))?.id??'';
    const discoveries=filter==='discover'?findDiscoveries(scopePrefs,kind,query,municipality):[];
    const focus=discoveries.find(item=>item.id===params.get('spot'));
    const ride=game.dayTrips?.find(trip=>trip.id===params.get('ride'))?.id;
    const scoped={pref:pref.id,show:filter,view:real?'map':null,guide:guided?'1':null,area:area?.id,region:zoomed?'1':null,city:city?.id,muni:municipality,kind,q:query,spot:focus?.id,ride};
    const url=overrides=>'#atlas?'+new URLSearchParams(Object.entries({...scoped,...overrides}).filter(([,value])=>value));
    const spotUrl=(item,page)=>url({show:'discover',pref:item.prefs.includes(pref.id)?pref.id:item.prefs[0]??pref.id,region:'1',city:null,spot:item.id,p:page||null});
    return {pref,area,members,zoomed,real,guided,filter,kind,query,towns,city,discoveries,focus,url,spotUrl,localities,municipality,ride};
  }
  function journalsFor(pref){
    return (records().journals??[]).filter(journal=>{
      const place=journal.place?.trim()??'';
      const known=places.find(item=>item.name===place);
      return place.startsWith(pref.name)||known?.region.split('・').includes(pref.name);
    });
  }
  function pins(filter){
    if(filter==='saved')return [
      ...places.filter(p=>(profile().saved??[]).includes(p.id)).map(p=>({lat:p.lat,lon:p.lng,label:p.name,pref:prefectures.find(x=>p.region.split('・').includes(x.name))?.id})),
      ...plannedStops(game.planStops).map(({id,pref,spot})=>{
        const area=byId(pref);
        const [lat,lon]=spot.prefs.length===1?spot.coords[0]:[area.lat,area.lon];
        return {lat,lon,label:spot.name,pref,spot:id};
      })
    ];
    return prefectures.filter(p=>filter==='journal'?(entries().some(entry=>entry.pref===p.id)||journalsFor(p).length>0):entryKinds(profile(),'JP/prefecture/'+p.id,p,game).some(x=>x.kind==='self'||x.kind==='gps')).map(p=>({...p,label:p.name,pref:p.id}));
  }
  function mapPage(params){
    const map=atlasContext(params);
    const {pref,area,members,real,guided,filter,kind,query,zoomed,city,discoveries,focus,url,spotUrl,localities,municipality,ride}=map;
    const active=ride?dayTrip(game,ride):activeDayTrip(game);
    const journey=real?null:atlasJourney(game,{pref:pref.id,ride});
    const markers=filter==='discover'?[]:pins(filter);
    const visited=filter==='visited'&&markers.some(p=>p.pref===pref.id);
    const saved=places.filter(p=>(profile().saved??[]).includes(p.id)&&p.region.split('・').includes(pref.name));
    const recall=entries().filter(entry=>entry.pref===pref.id);
    const list=filter==='saved'?saved.map(p=>a('#place/'+p.id,e(p.name),'world-text')).join(''):
      filter==='journal'?[
        ...recall.map(entry=>a(memoryUrl(entry.id),e(where(entry)),'world-text')),
        ...journalsFor(pref).map(entry=>a('#journal/'+e(entry.id),e(entry.title),'world-text'))
      ].join(''):'';
    const scope=zoomed||real?pref.name:area?.name??'全国';
    const start=Math.max(0,Math.min(Math.ceil(discoveries.length/10)-1,Number.parseInt(params.get('p'),10)||0))*10;
    const stops=plannedStops(game.planStops);
    const focusStop=focus&&plannedStop(focus.id,focus.prefs.includes(pref.id)?pref.id:focus.prefs[0]);
    const kept=focusStop&&stops.some(stop=>stop.id===focusStop.id);
    const stopAction=(stop,keep,label)=>`<button type="button" class="world-text" data-world="plan-stop" data-id="${e(stop.id)}" data-pref="${e(stop.pref)}" data-keep="${keep}" aria-label="${e(label)}">${keep?'候補に追加':'候補から外す'}</button>`;
    const serviceAreas=transitAreasForPref(pref.id);
    const service=focus&&serviceAreas.find(item=>item.destinations.some(place=>place.name===focus.name));
    const transitPlace=service?.destinations.find(place=>place.name===focus.name);
    const memoryAtFocus=focus&&recall.find(entry=>entry.source==='self-confirmed'&&entry.dayTripSpot===focus.id);
    const samePlaceTitle=name=>name.normalize('NFKC').replace(/\s/gu,'');
    const keepsakeAtFocus=focus&&editionItemsFor(pref.id).find(([,item])=>[item.subject,...item.aliases]
      .some(name=>samePlaceTitle(name)===samePlaceTitle(focus.name)));
    const focusCard=focus?`<aside class="atlas-spot" aria-label="選んだ見どころ"><div><small>${e(focus.book)}</small><strong>${e(focus.name)}</strong><p>${e(focus.area)}${focus.external?' · Wikidata の掲載地点':''}</p></div>
      ${focus.external?external(focus.source,'出典を開く'):a(focus.href,'場所の詳細','world-btn alt')}
      ${a(planReferenceUrl({kind:'spot',id:focus.id,pref:pref.id}),'この場所で栞を作る','world-text')}
      ${focusStop?stopAction(focusStop,!kept,focus.name+(kept?'を候補から外す':'を立ち寄り候補に追加')):''}
      ${kept?a(plannedStopsUrl,'立ち寄り候補を開く','world-text'):''}
      ${active?.endedAt===null?a('#activity?'+new URLSearchParams({daytrip:active.id,spot:focus.id,pref:pref.id}),'ここで体験を残す','world-btn alt'):
        focus.prefs.includes(pref.id)?a(dayTripStart({spot:focus.id,pref:pref.id}),'旅人とここへ出かける','world-btn alt'):''}
      ${memoryAtFocus?a(memoryUrl(memoryAtFocus.id),'この場所の絵日記','world-text'):''}
      ${keepsakeAtFocus?a(regionalCabinetUrl(keepsakeAtFocus[0],active?.id),'この場所の記念品','world-text'):''}
      ${transitPlace?a(transitPilotUrl(service.id,transitPlace.id),service.id==='kushimoto'?'バスでの行き方':'時刻表で行き方を探す','world-text'):
        a('#route?'+new URLSearchParams({to:focus.name}),'行き方を調べる','world-text')}
      ${a(url({spot:null}),'選択解除','world-text')}</aside>`:'';
    const discoveryPanel=filter==='discover'?`<section class="atlas-discover" aria-labelledby="atlas-discover-heading">
      <header><h2 id="atlas-discover-heading" tabindex="-1">見どころを探す</h2><span>${e(scope)} · ${discoveries.length}件</span></header>
      <nav class="atlas-kinds" aria-label="見どころの分野">${[['','すべて'],...Object.entries(discoveryKinds)].map(([id,label])=>`<a href="${e(url({kind:id,spot:null}))}" ${id===kind?'aria-current="page"':''}>${e(label)}</a>`).join('')}</nav>
      <form id="atlas-search" class="atlas-search">${localities.length?`<label class="atlas-municipality">市町村<select name="muni"><option value="">すべての市町村</option>${localities.map(item=>choice(item.id,item.name,item.id===municipality)).join('')}</select></label>`:''}<label>場所の名前<input type="search" name="q" maxlength="60" value="${e(query)}" placeholder="例：富士山、世界遺産"></label><button class="button button-outline" type="submit">探す</button></form>
      ${discoveries.length?`<ul class="atlas-spotlist">${discoveries.slice(start,start+10).map(item=>`<li><div><small>${e(item.book)}</small>${item.external?`<strong>${e(item.name)}</strong>`:`<a href="${e(item.href)}">${e(item.name)}</a>`}<span>${e(item.area)}</span></div>${a(spotUrl(item,start/10),'地図で見る','world-text')}</li>`).join('')}</ul>`:'<p class="muted">この条件で見つかる場所はありません。</p>'}
      ${discoveries.length>10?`<nav class="catalog-pages" aria-label="見どころのページ">${start?a(url({p:start/10-1||null}),'前へ','world-text'):''}<span>${start+1}–${Math.min(start+10,discoveries.length)} / ${discoveries.length} 件</span>${start+10<discoveries.length?a(url({p:start/10+1}),'次へ','world-text'):''}</nav>`:''}
    </section>`:'';
    const national=url({area:null,region:null,city:null,spot:null,view:null});
    const sectionArea=atlasRegions.find(region=>region.name===pref.region);
    const prefectureMap=url({area:sectionArea?.id,region:'1',city:null,spot:null});
    return `<section class="page atlas-page"><header class="page-title atlas-title"><h1>日本地図</h1><p>${e(scope)} <span aria-hidden="true">／</span> ${real?'実用地図':zoomed?'都道府県の絵地図':area?'地方の絵地図':'47都道府県'}</p></header>
      <nav class="atlas-areas" aria-label="地方を選ぶ">
        <a href="${e(national)}" ${!area&&!zoomed&&!real?'aria-current="page"':''}>全国</a>
        ${atlasRegions.map(region=>`<a href="${e(url({area:region.id,pref:atlasPrefecturesFor(region)[0]?.id,region:null,city:null,spot:null,view:null}))}" ${area?.id===region.id&&!zoomed?'aria-current="page"':''}>${e(region.name)}</a>`).join('')}
      </nav>
      <nav class="travel-tabs" aria-label="地図に表示する記録">${Object.entries(mapFilters).map(([id,label])=>`<a href="${e(url({show:id,spot:null}))}" ${id===filter?'aria-current="page"':''}>${label}</a>`).join('')}</nav>
      <div class="atlas-card"><div class="map-tabs">${a(url({view:null}),'絵地図',real?'':'active')}${a(url({view:'map'}),'実用地図',real?'active':'')}${filter==='discover'?'<button type="button" class="world-text atlas-search-jump">見どころ検索</button>':''}</div>
      ${real?practicalMarkup(pref.name+'の実用地図'):`<div class="atlas-map-view"><canvas id="japan-map" width="600" height="490" role="img" aria-label="${e(scope)}の絵地図。地図の下の一覧からも場所や都道府県を選べます。"></canvas>${atlasMarkers}<div class="atlas-view-labels"><span class="atlas-view-note" data-atlas-view-note hidden></span><span class="atlas-view-note atlas-mode-note" data-atlas-mode-note hidden></span></div></div>`}
      <div class="atlas-foot"><label>都道府県<select id="pref-choice">${selectPref(pref.id)}</select></label><span>${mapFilters[filter]} ${filter==='discover'?discoveries.length:markers.length}件</span></div>
      <div class="atlas-tools">${zoomed?a(national,'日本全体の絵地図へ','world-text'):a(prefectureMap,pref.name+'を拡大','world-text')}
      ${real?'':`<div class="atlas-zoom" aria-label="絵地図の縮尺"><button class="world-text" type="button" data-atlas-scale="-1" aria-label="絵地図を縮小" disabled>−</button><button class="world-text" type="button" data-atlas-scale="1" aria-label="絵地図を拡大">＋</button></div><button class="world-text" type="button" data-atlas-locate aria-pressed="false" aria-describedby="atlas-location-note">現在地を表示</button>`}</div>
      ${real?'':`<div class="atlas-location-note" id="atlas-location-note"><span>この画面で最大3分。位置の保存や送信は行いません。</span><span data-atlas-position role="status"></span></div>`}</div>
      ${atlasJourneyCard(journey)}
      ${focusCard}
      ${filter==='saved'?`<section class="surface flow" aria-labelledby="atlas-planned-stops"><h2 id="atlas-planned-stops" tabindex="-1">立ち寄り候補</h2>
        ${stops.length?`<ol class="plan-stop-list">${stops.map(stop=>`<li>
          ${a('#atlas?'+new URLSearchParams({pref:stop.pref,region:'1',spot:stop.id}),e(stop.spot.name),'world-text')}
          <small class="muted">${e(byId(stop.pref).name)}</small> ${stopAction(stop,false,stop.spot.name+'を候補から外す')}</li>`).join('')}</ol>
          ${stops.some(stop=>stop.spot.prefs.length>1)?'<p class="muted">複数の都道府県にまたがる見どころは、選んだ都道府県の代表地点に印を表示します。</p>':''}
          <div class="actions">${a(plannedStopsBookletUrl,'候補からしおりを作る','button')}${a(url({show:'discover'}),'見どころを探す','world-text')}</div>`:
          `<p>見どころを選ぶと立ち寄り候補に加えられます。</p>${a(url({show:'discover'}),'見どころを探す','world-text')}`}
      </section>`:''}
      ${!zoomed&&!real&&members.length?`<nav class="atlas-pref-links" aria-label="${e(scope)}の都道府県">${members.map(p=>a(url({pref:p.id,region:'1',city:null,spot:null}),e(p.name),'world-text')).join('')}</nav>`:''}
      <details class="atlas-editions-menu"><summary>地域の手帖</summary><nav class="atlas-pref-links" aria-label="地域の手帖">
        ${Object.keys(editionNames).map(id=>a(url({pref:id,region:'1',area:null,city:null,spot:null}),e({'JP-25':'近江','JP-17':'加賀・能登','JP-18':'越前・若狭'}[id]??byId(id)?.name??editionNames[id]),'world-text')).join('')}
      </nav></details>
      <section class="travel-collection"><h2>${e(pref.name)}</h2>${visited?'<p class="muted">訪問記録があります。</p>':''}
      ${list?`<div class="world-actions">${list}</div>`:filter==='saved'?'<p class="muted">この都道府県で保存した旅先カードはまだありません。</p>':filter==='journal'?'<p class="muted">この都道府県の記録はまだありません。</p>':''}
      <div class="world-actions">${a('#stamps/prefecture?item='+pref.id,'スタンプを見る')}${a('#discover','旅先を探す','world-text')}${a('#nearby','寄り道','world-text')}</div>
      ${regionGuide(pref.id,city?.id,(id,p)=>url({region:'1',city:id,spot:null,rp:p??null}),params.get('rp'),dayTrip(game,ride)?.id)}
      ${serviceAreas.map(service=>`<section class="toyama-destinations" aria-label="${e(service.name)}の収録旅先">
        <h3>${e(({toyama:'富山で行き先を選ぶ',kushimoto:'串本の海へ'})[service.id]??service.shortcut)}</h3><ul class="item-list">${service.destinations.map(place=>`<li class="list-item">
          <div><strong>${e(place.name)}</strong><p class="muted">${e(place.description)}</p></div>
          ${a(transitPilotUrl(service.id,place.id),'行き方を探す','world-btn alt')}
        </li>`).join('')}</ul>
      </section>`).join('')}
      <details class="travel-secondary"><summary>この地域でできること</summary><div class="world-actions">${btn('explore','ここを散策する　→','world-btn alt')}${guided?guideFooter():a('#type','旅の好み診断','world-text')}</div></details></section>
      ${discoveryPanel}
      <p class="map-credit">地点データの出典　<a href="${wikidataSource}" target="_blank" rel="noopener noreferrer">Wikidata（CC0）</a>・各スタンプ帳。施設の開館・通行状況は公式案内をご確認ください。</p>
      <small class="map-credit">絵地図の簡略境界・河川・湖岸・地形の陰影　<a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">Natural Earth</a> · ◆と挿絵は見どころの代表地点です。色や季節の表現は絵地図の演出です。</small></section>`;
  }
  function trail(id){
    const p=byId(id)??prefectures[15];
    return frame('仮想の旅',p.name+'を散策',art('trail',characterSpot('walk'),({'北海道':'north','東北':'north','関東':'spring','中部':'spring','近畿':'maple','中国':'maple','四国':'island','九州・沖縄':'island'})[p.region])+`<div class="world-actions">${[['walk','小道を歩く'],['look','景色を眺める']].map(([pose,label])=>`<button type="button" class="world-btn alt" data-world="field-action" data-pose="${pose}">${label}</button>`).join('')}</div><p id="field-voice" role="status"></p><section class="letter"><div class="stamp-row">${stamp(p.name)}<div><small>散策のしるし</small><h2>${p.name}の一頁</h2></div></div><p>地方と四季をもとに描いた創作の風景です。この印は仮想の旅の記録です。</p><div class="world-actions">${a('#atlas?pref='+p.id,'地図に戻る','world-btn')}${a('#cottage','自分の世界へ')}</div></section>`);
  }
  function dayOrigin(params){
    const trip=tripById(records(),params.get('trip'));
    if(trip){
      const firstStop=plannedStops(trip.plannedStops)[0];
      const pref=trip.journey?.region||trip.prefecture||firstStop?.pref||'';
      const reference=trip.placeRef?.startsWith('spot:')?discoveryByKey(trip.placeRef.slice(5)):null;
      const spot=reference?.prefs.includes(pref)?reference.id:firstStop?.pref===pref?firstStop.id:null;
      return {kind:'trip',id:trip.id,pref,...(spot?{spot}:{})};
    }
    const invite=sharedTrip(game,params.get('co'));
    if(invite&&invite.date<=dateInJapan())return {kind:'companion',id:invite.id,pref:invite.pref};
    const spot=discoveryByKey(params.get('spot'));
    if(spot?.prefs.includes(params.get('pref')))return {kind:'spot',id:spot.id,pref:params.get('pref')};
    return {pref:byId(params.get('pref'))?.id??''};
  }
  function activity(params){
    if(params.get('today')==='1')return dayTripScreen(game,params,dayOrigin(params));
    const trip=tripById(records(),params.get('trip'));
    const local=Object.hasOwn(editionItems,params.get('regional'))?editionItems[params.get('regional')]:null;
    const today=dateInJapan();
    const savedInvite=!trip&&!local?sharedTrip(game,params.get('co')):null;
    const invite=savedInvite?.date<=today?savedInvite:null;
    const journey=dayTrip(game,params.get('daytrip'));
    const spot=journey?.endedAt===null?discoveryByKey(params.get('spot')):null;
    const spotPref=spot?.prefs.includes(params.get('pref'))?params.get('pref'):spot?.prefs[0];
    const mark=journey?.steps.find(item=>item.id===params.get('mark'));
    const quickPhoto=journey&&params.get('quick')==='photo';
    const active=activeDayTrip(game);
    const suggested=daySteps[mark?.kind]?.activity??local?.themes[0]??transitDestination(trip?.journey?.destination)?.activity??inviteThemes[invite?.theme]?.[1];
    const artId={walk:6,hike:4,tour:5,photo:7,cafe:7,meal:0,spa:6,beach:6};
    const primary=['walk','hike','meal','tour','photo','cafe'];
    if(suggested&&!primary.includes(suggested))primary.unshift(suggested);
    const tile=id=>`<button type="button" data-world="pick-activity" data-kind="${id}" aria-pressed="false"><span aria-hidden="true" class="relic-tile relic-${artId[id]??(Object.keys(activities).indexOf(id)%8)}"></span><span>${activities[id][0]}</span></button>`;
    const experiences=`<fieldset class="activity-experiences"><legend>どんな体験でしたか？</legend><input type="hidden" name="activity" value="">
      <div class="experience-picks">${primary.map(tile).join('')}</div>
      <details class="travel-secondary"><summary>ほかの体験</summary><div class="experience-picks">${Object.keys(activities).filter(id=>!primary.includes(id)).map(tile).join('')}</div></details>
      <div class="activity-preview" hidden>${person('look')}<p id="activity-label"></p></div>
    </fieldset>`;
    return `<section class="page page-narrow activity-page"><header class="page-title"><h1>${quickPhoto?'旅の一枚を残す':'旅を記録'}</h1><p>この端末だけの絵日記</p></header>
      ${!trip&&!local&&!invite&&!journey?`<div class="activity-session">${a(active?dayTripUrl(active.id):dayTripStart(),active?'今日の旅を開く':'旅人と出かける','world-text')}</div>`:''}
      <form id="activity-form" class="flow" ${quickPhoto?'data-initial-activity="photo"':spot?'data-initial-activity="tour"':''} data-trip-id="${e(trip?.id??(journey?.origin?.kind==='trip'?journey.origin.id:''))}" data-regional="${local?e(params.get('regional')):''}" data-companion-id="${e(invite?.id??(journey?.origin?.kind==='companion'?journey.origin.id:''))}" data-day-trip-id="${e(journey?.id??'')}" data-day-trip-mark="${e(mark?.id??'')}" data-day-trip-spot="${e(spot?.id??'')}">
        ${journey?`<p class="trip-context">${a(dayTripUrl(journey.id),journey.endedAt?'旅を振り返る':'今日の旅','world-text')}${mark?' · '+e(daySteps[mark.kind].label):''}</p>`:''}
        ${local?`<p class="trip-context">${e(local.place)} · ${e(local.subject)}</p>`:trip?`<p class="trip-context">${a(tripUrl(trip.id),e(trip.title),'world-text')} の絵日記</p>`:invite?`<p class="trip-context">${a(ticketUrl(invite.id),'おとも旅の予定','world-text')} に自分の体験を残す</p>`:''}
        <label class="activity-photo"><img id="activity-photo-preview" alt="選択した旅の写真" hidden><span id="activity-file-label">${icon('edit')} 写真を添える <small>任意</small></span><input name="photo" type="file" accept="image/jpeg,image/png,image/webp,image/avif" aria-labelledby="activity-file-label"></label>
        ${quickPhoto?`<details class="travel-secondary activity-quick-other"><summary>体験を変更 <span data-quick-activity></span></summary>${experiences}</details>`:experiences}
        <fieldset class="activity-location"><legend>訪ねた場所 <small>任意</small></legend>
          <label class="visually-hidden" for="activity-place">訪ねた場所</label><input id="activity-place" name="place" maxlength="80" placeholder="場所の名前" value="${e((local?.subject??spot?.name??trip?.place??'').slice(0,80))}">
          <label class="activity-pref"><span id="activity-pref-label">都道府県</span><select name="pref" aria-labelledby="activity-pref-label">${selectPref(local?.pref??spotPref??trip?.journey?.region??trip?.prefecture??invite?.pref??journey?.pref??'',true)}</select></label>
        </fieldset>
        ${trip||local||invite||journey?`<div class="field-grid"><label>訪問日<input type="date" name="visited" required max="${today}" value="${mark?dateInJapan(new Date(mark.at)):journey?.endedAt?dateInJapan(new Date(journey.endedAt)):invite?.date??today}"></label>
          <label>思い出のひとこと <small>任意</small><input name="note" maxlength="350" placeholder="心に残ったこと" value="${e(mark?.note??'')}"></label></div>`:''}
        <div class="activity-suggestions">${btn('sense','現在地から候補を探す','world-text')} <span id="sense-status" role="status"></span>
          <details class="travel-secondary"><summary>位置情報とセンサーについて</summary><p>候補を出す間だけ測位します。座標は保存・送信せず、画面を離れると測位を止めます。</p>${btn('motion','動きセンサーを試す','world-text')} <small id="motion-status" role="status"></small></details></div>
        <button type="button" class="button" data-world="review-activity">記録を確認</button>
        <dialog class="activity-review"><h2>この体験を残しますか？</h2><p data-review-name></p><p data-review-place></p><p data-review-date hidden></p><p data-review-photo></p>
          ${journey?`<label class="activity-review-mode">ここまでの移動手段<select name="arrival-mode">${journeyModeOptions('','記録しない')}</select></label>`:''}
          <p class="muted">本人が確認した体験として、この端末に保存します。</p>
          <div class="actions"><button type="button" class="button button-outline" data-world="edit-activity">戻る</button><button class="button">自分の体験として記録</button></div>
        </dialog>
      </form></section>`;
  }
  function chooseActivity(id){
    if(!Object.hasOwn(activities,id))return;
    root.querySelector('#activity-form [name=activity]').value=id;
    for(const button of root.querySelectorAll('[data-kind]'))button.setAttribute('aria-pressed',String(button.dataset.kind===id));
    const summary=root.querySelector('[data-quick-activity]');
    if(summary)summary.textContent=activities[id][0];
    renderActivity(id);
  }
  function memories(params){
    const chosen=params.get('entry');
    const journey=dayTrip(game,params.get('daytrip'));
    const visible=entries().filter(entry=>(!chosen||entry.id===chosen)&&(!journey||entry.dayTripId===journey.id)&&(!byId(params.get('pref'))||entry.pref===params.get('pref')));
    const linkToTrip=entry=>{
      const trip=tripById(records(),entry.tripId);
      const related=dayTrip(game,entry.dayTripId);
      return `${related?a(dayTripUrl(related.id),related.endedAt===null?'今日の旅へ':'旅の振り返りへ','world-text'):''}
        ${trip?a(tripUrl(trip.id),'この旅のしおりへ','world-text'):''}
        ${sharedTrip(game,entry.sharedTripId)?a(ticketUrl(entry.sharedTripId),'おとも旅の予定へ','world-text'):''}`;
    };
    return frame('自分だけの冒険記録',journey?'この旅の絵日記':'旅の絵日記',episode(params.get('event'))+`<div class="world-actions">${journey?a(dayTripUrl(journey.id),'旅を振り返る','world-btn')+a('#memories','すべての絵日記'):a('#activity','体験を記録　＋','world-btn')+a('#journal/new','自由に日記を書く')}</div>
      <h2>現実の旅 <small>${visible.length}件</small></h2>${visible.length?visible.map(entry=>`<article class="memory-card">${entry.photo?`<img data-memory-photo="${e(entry.id)}" alt="自分で選んだ旅の写真">`:''}<div class="memory-body">${person(activities[entry.activity][1],`data-entry="${e(entry.id)}" data-activity="${entry.activity}"`)}<div><small>${dateLabel(entry.date)} · 本人が記録</small><h3>${e(where(entry))}</h3><p>${e(entryText(entry))}</p>${entry.note?`<p class="prewrap">${e(entry.note)}</p>`:''}</div></div><div class="world-actions">${linkToTrip(entry)}${a(postcardComposerUrl('memory',entry.id),'旅の絵はがきを作る','world-text')}${btn('export','絵はがきを画像にする','world-text').replace('data-world','data-id="'+e(entry.id)+'" data-world')}${btn('booklet','絵入りの栞にする','world-text').replace('data-world','data-id="'+e(entry.id)+'" data-world')}${btn('remove','この記録を削除','world-text').replace('data-world','data-id="'+e(entry.id)+'" data-world')}</div></article>`).join(''):'<p class="letter">旅先で見たもの、食べたもの。最初の体験を記録すると、ここに絵日記が届きます。</p>'}
      <h2>仮想の旅 <small>${(game.explored??[]).length} / 47</small></h2><div class="world-actions">${(game.explored??[]).map(id=>a('#trail/'+id,stamp(byId(id)?.name??''),'stamp-link')).join('')||a('#atlas','絵地図をひらく')}</div>`);
  }
  function screen(name,id,params){
    if(name==='village'&&!game.started)return intro();
    switch(name){
      case 'village':return village();case 'welcome':return intro();case 'avatar':return editor(params.get('guide')==='1');case 'cottage':return cottage(id,params.get('guide')==='1');
      case 'decorate':return homesteadScreen(game,avatar(),id,true);case 'cabinet':return cabinetScreen(game,params);case 'atlas':return mapPage(params);case 'trail':return (game.explored??[]).includes(id)?trail(id):mapPage(params);
      case 'shop':return shopScreen(game);case 'companions':return companionScreen(game,params);
      case 'activity':return activity(params);case 'memories':return memories(params);
    }
  }
  function renderActivity(id,tentative=false){
    const c=root.querySelector('.activity-preview canvas');if(!c)return;
    c.parentElement.hidden=!id;
    c.dataset.pose=visibleMotion(activities[id]?.[1]);c.dataset.activity=id;
    character(c,avatar(),c.dataset.pose,0,id);
    root.querySelector('#activity-label').textContent=activities[id]?(tentative?`旅人の動きの候補「${activities[id][0]}」。`:`「${activities[id][0]}」を記録します。`):'体験を選ぶと、旅人も動きます。';
  }
  async function motion(button){
    if(motionActive){stopMotion();return;}
    const status=root.querySelector('#motion-status'),sensor=window.DeviceMotionEvent;
    if(!sensor){status.textContent='この端末では利用できません。';return;}
    try{
      if(typeof sensor.requestPermission==='function' && await sensor.requestPermission()!=='granted'){status.textContent='許可がないため使用しません。';return;}
      if(!button.isConnected||document.hidden)return;
      let samples=0,total=0;
      const receive=event=>{
        const v=event.acceleration;
        if(!v||![v.x,v.y,v.z].every(Number.isFinite))return;
        total+=Math.hypot(v.x,v.y,v.z);
        if(++samples>=10){motionHint=total/samples>1.2?'端末の揺れを検出':'端末の揺れは小さめ';status.textContent=motionHint+'（参考）';samples=0;total=0;}
      };
      motionActive=true;status.textContent='動きセンサーの計測値を待っています。';button.textContent='動きセンサーを止める';
      window.addEventListener('devicemotion',receive);const timer=setTimeout(()=>stopMotion(),60000);
      stopMotion=()=>{window.removeEventListener('devicemotion',receive);clearTimeout(timer);motionActive=false;motionHint='';button.textContent='動きセンサーを試す';status.textContent='計測を終了しました。';stopMotion=()=>{};};
    }catch{status.textContent='この端末では計測できません。';}
  }
  function sense(button){
    if(button.dataset.active){stopLocation();return;}
    const status=root.querySelector('#sense-status');
    if(!navigator.geolocation){status.textContent='この端末では測位できません。体験を手入力できます。';return;}
    let previous=null,watch,timeout,active=true,network=null;
    const observations=[];
    toyamaMobility().then(result=>{if(active)network=result;}).catch(()=>{});
    button.dataset.active='1';button.textContent='測位を止める';status.textContent='測位しています…';
    stopLocation=()=>{active=false;if(watch!==undefined)navigator.geolocation.clearWatch(watch);clearTimeout(timeout);previous=null;observations.length=0;detected=null;delete button.dataset.active;button.textContent='現在地から候補を探す';status.textContent='測位を終了しました。';stopLocation=()=>{};};
    watch=navigator.geolocation.watchPosition(position=>{
      if(!active)return;
      const {latitude:lat,longitude:lon,accuracy,speed,altitude:alt,altitudeAccuracy:altError}=position.coords;
      const current={lat,lon,accuracy,speed,alt,altError,time:position.timestamp};
      const next=estimateActivity(previous,current);previous=current;
      observations.push(current);
      if(observations.length>3)observations.shift();
      const candidates=nearbyTransport(observations,network);
      if(!next.kind&&candidates.length===1){
        next.kind=candidates[0];next.confidence='低';next.reason='富山の公開経路に沿っています。同行している交通手段をご確認ください。';
      }else if(!next.kind&&candidates.length>1){
        next.reason='富山のバスと路面電車の経路が近いため、実際に乗った交通手段を選んでください。';
      }
      const near=accuracy<=80?places.find(p=>Math.hypot((p.lat-lat)*111200,(p.lng-lon)*111200*Math.cos(lat*Math.PI/180))+accuracy<250):null;
      if(!next.kind&&near&&observations.length>=2&&Number.isFinite(speed)&&speed<2){
        next.kind='tour';next.confidence='低';next.reason='掲載地点の近くです。観光中かどうかはご自身で選べます。';
      }
      detected=next.kind;
      if(!root.querySelector('#activity-form [name=activity]').value&&detected)renderActivity(detected,true);
      status.replaceChildren(document.createTextNode(detected?`候補 · ${activities[detected][0]}${near?'（'+near.name+'の近く）':''}`:'候補を絞り込めません。体験を選べます。'));
      const more=document.createElement('details');more.className='travel-secondary';
      const summary=document.createElement('summary');summary.textContent='判定の内訳';
      const explanation=document.createElement('p');explanation.textContent=`確信度：${next.confidence}。 ${next.reason}${motionHint?' '+motionHint+'。':''}`;
      more.append(summary,explanation);
      if(detected){const use=document.createElement('button');use.type='button';use.className='world-text';use.dataset.world='use-detection';use.textContent=activities[detected][0]+'を選ぶ';status.append(use);}
      status.append(more);
    },()=>{if(active){stopLocation();status.textContent='位置情報を取得できません。手入力で記録できます。';}},{enableHighAccuracy:true,maximumAge:0,timeout:15000});
    timeout=setTimeout(()=>{if(active)stopLocation();},60000);
  }
  function hydrate(name,params){
    const reduced=profile().effects?.motion===false || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const revokes=[];let closeMap=()=>{},activeMap=true;
    for(const c of root.querySelectorAll('[data-entry]'))c._avatar=entries().find(x=>x.id===c.dataset.entry)?.avatar;
    for(const c of root.querySelectorAll('[data-day-actor]'))c._avatar=dayTrip(game,c.dataset.dayActor)?.avatar;
    const initialActivity=root.querySelector('#activity-form')?.dataset.initialActivity;
    if(initialActivity)chooseActivity(initialActivity);
    const actor=root.querySelector('.stage-player canvas');
    if(actor)actor._avatar=avatar();
    const closeDressing=mountDressing(root,avatar(),{reduced,looks:game.looks??[],saveLook:async draft=>{
      game=await update('world',(latest={})=>({...latest,looks:[{...saveAppearance(draft),pin:draft.pin},...(latest.looks??[])].slice(0,6)}));
      return game.looks;
    }});
    const hash=location.hash;
    const closeHome=mountHomestead(root,{game,avatar:avatar(),reduced,notify,focusItem:params.get('item'),commit:async(next,dest)=>{
      game=await update('world',(latest={})=>{
        if(readHome(latest).revision!==next.revision)throw new Error('別の画面で配置が変わりました。開き直してから編集してください。');
        return {...latest,homestead:{...validateHome(latest,next),revision:next.revision+1}};
      });
      if(location.hash===hash)go(dest);
    }});
    const closeStage=mountStage(root,go,reduced);
    const stopArt=animateWorld(root,avatar(),reduced);
    const stopJourneyFollow=mountJourneyFollow(root,{reduced,drawActor:canvas=>character(canvas,canvas._avatar??avatar(),canvas.dataset.pose,0)});
    mountLife(root,avatar());
    if(name==='companions')mountExchange(root,location.href,{game,save,go,notify});
    for(const img of root.querySelectorAll('[data-memory-photo]')){const blob=entries().find(x=>x.id===img.dataset.memoryPhoto)?.photo;if(blob){img.src=URL.createObjectURL(blob);revokes.push(img.src);}}
    for(const img of root.querySelectorAll('.journey-album-keepsake-art img')){
      const show=()=>img.closest('.journey-album-keepsake-art').toggleAttribute('data-album-image',img.naturalWidth>0);
      img.addEventListener('load',show,{once:true});show();
    }
    const selector=root.querySelector('#pref-choice');
    if(selector){
      const {pref:p,area,members,zoomed,filter,kind,query,municipality,towns,city,discoveries,focus,url,spotUrl,ride}=atlasContext(params);
      const canvas=root.querySelector('#japan-map'),markers=filter==='discover'?[]:pins(filter);
      const chooseCity=id=>go(url({city:id,region:'1',spot:null}));
      const chooseDiscovery=id=>{const item=discoveryByKey(id);if(item)go(spotUrl(item));};
      const chooseArea=id=>{const region=atlasRegionFor(id);if(region)go(url({area:id,pref:atlasPrefecturesFor(region)[0]?.id,region:null,city:null,spot:null}));};
      const searchHeading=root.querySelector('#atlas-discover-heading'),searchJump=root.querySelector('.atlas-search-jump');
      const scrollToSearch=()=>{searchHeading?.focus({preventScroll:true});searchHeading?.scrollIntoView({block:'start',behavior:'instant'});};
      if(searchJump)searchJump.onclick=scrollToSearch;
      if(atlasResultsHash&&atlasResultsHash===location.hash){
        atlasResultsHash=null;
        requestAnimationFrame(()=>{if(activeMap)scrollToSearch();});
      }
      if(params.has('rp')){
        const guideHeading=root.querySelector('#region-guide-title');
        requestAnimationFrame(()=>{if(activeMap)guideHeading?.focus();});
      }
      if(canvas){
        let scale=0;
        const logicalWidth=600,logicalHeight=490,density=Math.min(2,window.devicePixelRatio||1);
        canvas.dataset.logicalWidth=logicalWidth;canvas.dataset.logicalHeight=logicalHeight;
        canvas.width=Math.round(logicalWidth*density);canvas.height=Math.round(logicalHeight*density);
        const displayed=discoveries.length<=180?discoveries:Array.from({length:180},(_,index)=>discoveries[Math.floor(index*discoveries.length/180)]);
        const paint=({live,replayPoints})=>atlas(canvas,p.id,id=>changePref(id,params),markers,{
          area,areaPrefs:members.map(p=>p.id),zoomed,towns,city:city?.id,
          discoveries:focus?[focus,...displayed.filter(item=>item!==focus)]:displayed,focus:focus?.id,focusCoords:focus?.coords,
          chooseCity,chooseDiscovery,chooseArea,live,replayPoints,scale,
          terrainRoam:filter==='discover'&&!kind&&!query&&!municipality
        });
        const overlay=mountAtlasJourney(root,{journey:atlasJourney(game,{pref:p.id,ride}),avatar:avatar(),reduced,paint});
        overlay.refresh();closeMap=overlay.close;
        const zoomControls=[...root.querySelectorAll('[data-atlas-scale]')];
        for(const control of zoomControls)control.onclick=()=>{
          scale=Math.max(0,Math.min(4,scale+Number(control.dataset.atlasScale)));
          zoomControls[0].disabled=scale===0;zoomControls[1].disabled=scale===4;
          overlay.refresh();
        };
      }else{
        const townMarks=towns.map(town=>({id:town.id,coords:[town.lat,town.lon],label:town.name,kind:'saved'}));
        const personal=markers.filter(point=>point.pref===p.id).map(point=>({coords:[point.lat,point.lon],label:point.label,kind:'saved'}));
        const local=focus?[focus,...discoveries.filter(item=>item!==focus)]:discoveries;
        const sights=local.slice(0,75).map(item=>({id:item.id,coords:item.coords[0],label:item.id===focus?.id?item.name:'',kind:item.id===focus?.id?'end':'ride'}));
        const selected=city??p, center=focus?.coords[0]??[selected.lat,selected.lon];
        closeMap=practicalMap(root.querySelector('.tile-widget'),center,{
          markers:[...townMarks,...sights,...personal],fit:towns.length>0&&!city&&!focus,
          onSelect:id=>towns.some(town=>town.id===id)?chooseCity(id):chooseDiscovery(id)
        });
      }
    }
    clean=()=>{activeMap=false;const photo=root.querySelector('#activity-photo-preview');if(photo?.src)URL.revokeObjectURL(photo.src);stopJourneyFollow();stopArt();closeDressing();closeHome();closeStage();stopLocation();stopMotion();closeMap();revokes.forEach(url=>URL.revokeObjectURL(url));};
  }
  function changePref(id,params=new URLSearchParams(location.hash.split('?')[1])){
    const {url}=atlasContext(params),pref=byId(id);
    const area=atlasRegions.find(region=>region.name===pref?.region);
    if(pref)go(url({pref:id,area:area?.id,city:null,muni:null,region:'1',spot:null}));
  }
  root.addEventListener('change',event=>{
    const el=event.target;
    if(el.dataset.world==='companion-consent')save(g=>({...g,companions:{...lifeTrips(g),automatic:el.checked}}));
    if(el.id==='pref-choice')changePref(el.value);
    if(el.matches('#activity-form [name=photo]')){
      const preview=root.querySelector('#activity-photo-preview');
      if(preview.src)URL.revokeObjectURL(preview.src);
      const file=el.files?.[0];
      const oversize=(file?.size??0)>20*1024*1024;
      el.setCustomValidity(oversize?'20MB以内の写真を選んでください。':'');
      preview.hidden=!file||oversize;
      if(file&&!oversize)preview.src=URL.createObjectURL(file);else preview.removeAttribute('src');
    }
  });
  root.addEventListener('submit',async event=>{
    const form=event.target, fields=new FormData(form),sourceHash=location.hash;
    const afterSave=hash=>{if(form.isConnected&&location.hash===sourceHash)go(hash);};
    if(form.id==='start-day-trip'){
      event.preventDefault();
      const origin=dayOrigin(new URLSearchParams(sourceHash.split('?')[1]));
      const next={id:crypto.randomUUID(),pref:origin.kind==='spot'?origin.pref:fields.get('journey-pref')??'',origin,avatar:saveAppearance(avatar()),at:Date.now()};
      await save(g=>startDayTrip(g,next),()=>afterSave(dayTripUrl(activeDayTrip(game).id)));
      return;
    }
    if(form.id==='day-trip-mark'){
      event.preventDefault();
      const id=form.dataset.journeyId;
      await save(g=>recordStep(g,id,event.submitter?.value,fields.get('mark-note'),Date.now(),crypto.randomUUID()),()=>afterSave(dayTripUrl(id)));
      return;
    }
    if(form.id==='day-trip-mobility'){
      event.preventDefault();
      const id=form.dataset.journeyId;
      await save(g=>setJourneyMobility(g,id,fields.get('mode'),Date.now()),()=>afterSave(dayTripUrl(id)));
      return;
    }
    if(form.id==='atlas-search'){
      event.preventDefault();
      const {url}=atlasContext(new URLSearchParams(sourceHash.split('?')[1]));
      atlasResultsHash=url({q:String(fields.get('q')??'').trim().slice(0,60),muni:fields.get('muni')||null,spot:null});
      go(atlasResultsHash);
      return;
    }
    if(form.id==='make-companion-invite'){
      event.preventDefault();
      try{
        const invite=makeInvite(fields,dateInJapan());
        await save(g=>keepInvite(g,invite,'sent'),()=>afterSave(ticketUrl(invite.id)));
      }catch(error){notify(error.message);}
      return;
    }
    if(form.dataset.hostDraft){
      const id=form.dataset.hostDraft;
      await save(g=>{
        const trips=completeDemoHost(lifeTrips(g),id,fields.getAll('guest'));
        return {...g,companions:trips,economy:reward(economy(g),'practice-host:'+id,8,'試遊のおともを連れた旅')};
      },()=>afterSave('#companions'));
      return;
    }
    if(form.id==='cabinet-search'){event.preventDefault();go('#cabinet?'+new URLSearchParams({q:fields.get('q'),kind:fields.get('kind'),topic:fields.get('topic')??'',pref:fields.get('pref')??''}));return;}
    if(form.id==='proposal-form'){
      try{
        const draft=proposal(fields);
        await save(g=>({...g,localProposals:[draft,...(g.localProposals??[])]}),()=>{afterSave('#cabinet?draft=1');notify('提案をこの端末に保存しました。');});
      }catch(error){notify(error.message);}
      return;
    }
    if(!['avatar-form','activity-form','step-goal','step-log','companion-draft'].includes(form.id))return;
    event.preventDefault();
    if(form.id==='step-goal'){
      const goal=Number(fields.get('goal'));
      if(Number.isInteger(goal)&&goal>=100&&goal<=100000)await save(g=>({...g,economy:{...economy(g),goal}}),()=>notify('歩数目標を保存しました。'));
      return;
    }
    if(form.id==='step-log'){
      const date=fields.get('date'),value=Number(fields.get('steps'));
      await save(g=>({...g,economy:recordSteps(economy(g),date,value)}),()=>{afterSave('#shop');notify('歩数を記録しました。');});
      return;
    }
    if(form.id==='companion-draft'){
      try{
        const invitation={...parseInvitation(fields),id:crypto.randomUUID()};
        await save(g=>{const trips=lifeTrips(g);return {...g,companions:{...trips,drafts:[invitation,...trips.drafts]}};},()=>afterSave('#companions'));
      }catch(error){notify(error.message);}
      return;
    }
    if(form.id==='avatar-form'){const draft=form.readAppearance();const who=saveAppearance(draft);const pin=draft.pin;await save(g=>({...g,avatar:who,pin:collectionItem(pin)?.wear&&inventory(g).includes(pin)?pin:null}),()=>afterSave(form.dataset.guide==='true'?'#cottage?guide=1':'#cottage'));return;}
    if(form.dataset.saving || !form.querySelector('dialog')?.open)return;
    const subject=fields.get('activity'),file=fields.get('photo'),button=event.submitter;form.dataset.saving='1';if(button)button.disabled=true;
    try{
      const trip=tripById(records(),form.dataset.tripId);
      const invite=sharedTrip(game,form.dataset.companionId);
      const journey=dayTrip(game,form.dataset.dayTripId);
      const mark=journey?.steps.find(item=>item.id===form.dataset.dayTripMark);
      const linked=trip||invite||journey||Object.hasOwn(editionItems,form.dataset.regional);
      const date=linked?visitTimestamp(fields.get('visited')):Date.now();
      const photo=file?.size?await importPhoto(file):null;
      const entry=newEntry({activity:subject,place:fields.get('place'),pref:fields.get('pref'),photo,avatar:avatar(),date,id:crypto.randomUUID()});
      if(trip)entry.tripId=trip.id;
      if(invite)entry.sharedTripId=invite.id;
      if(journey){
        entry.dayTripId=journey.id;
        entry.dayTripMode=validJourneyMode(fields.get('arrival-mode'));
        entry.dayTripOrder=mark&&dateInJapan(new Date(mark.at))===fields.get('visited')?mark.at:Date.now();
        const spot=discoveryByKey(form.dataset.dayTripSpot);
        if(spot?.prefs.length===1&&spot.prefs[0]===entry.pref&&spot.name.slice(0,80)===entry.place)entry.dayTripSpot=spot.id;
      }
      if(mark)entry.dayTripMarkId=mark.id;
      if(linked){
        const note=String(fields.get('note')??'').trim().slice(0,350);
        if(note)entry.note=note;
      }
      const finds=keepsakesFor(entry);entry.finds=finds;
      const preferences=profile(),answers=preferences.quiz??[];
      const votes=new Map();
      for(const type of answers)votes.set(type,(votes.get(type)??0)+1);
      entry.interest=preferences.traveler??[...votes].sort((a,b)=>b[1]-a[1])[0]?.[0];
      await save(g=>{
        const prior=g.entries??[];
        if(mark&&prior.some(item=>item.dayTripId===journey.id&&item.dayTripMarkId===mark.id))
          throw new Error('この節目はすでに絵日記にあります。「今日の旅」から開けます。');
        if(photo && prior.reduce((n,x)=>n+(x.photo?.size??0),photo.size)>24*1024*1024)throw new Error('絵日記の写真は合計24MBまでです。写真を外すか、不要な記録を整理してください。');
        const owned=g.localFinds??[],oldCoins=economy(g);
        const newCoins=reward(oldCoins,'trip:'+dateInJapan(new Date(entry.date))+':'+entry.activity,12,'現実の旅の記録');
        const item=activities[entry.activity][2];
        const receipt={item:inventory(g).includes(item)?null:item,coins:oldCoins===newCoins?0:12,finds:finds.filter(id=>!owned.includes(id))};
        const previous=keepEarnedMedals(g,profile(),records());
        const next=keepEarnedMedals({...g,entries:[{...entry,reward:receipt},...prior],localFinds:[...new Set([...owned,...finds])],economy:newCoins},profile(),records());
        receipt.medals=next.earnedMedals.filter(id=>!previous.earnedMedals.includes(id));
        return next;
      },()=>{if(form.isConnected)go('#memories?'+new URLSearchParams({event:entry.id,...(entry.tripId||entry.sharedTripId||entry.dayTripId?{entry:entry.id}:{})}));notify('絵日記に保存しました。');});
    }catch(err){notify(err.message);}finally{delete form.dataset.saving;if(button)button.disabled=false;}
  });
  root.addEventListener('click',async event=>{
    const b=event.target.closest('[data-world]');if(!b)return;
    switch(b.dataset.world){
      case 'plan-stop':{
        const {id,pref,keep}=b.dataset,hash=location.hash,top=window.scrollY;
        await save(g=>changePlannedStop(g,id,pref,keep==='true'),()=>{
          if(location.hash!==hash)return;
          go(hash);
          window.scrollTo({top,behavior:'instant'});
          const next=[...root.querySelectorAll('[data-world="plan-stop"]')].find(button=>button.dataset.id===id);
          (next??root.querySelector('#atlas-planned-stops'))?.focus({preventScroll:true});
          notify(keep==='true'?'立ち寄り候補に加えました。':'立ち寄り候補から外しました。');
        });
        break;
      }
      case 'finish-day-trip':{
        const id=b.dataset.id,sourceHash=location.hash;
        await save(g=>keepEarnedMedals(finishDayTrip(g,id,Date.now()),profile(),records()),()=>{if(location.hash===sourceHash)go(dayTripUrl(id));});
        break;
      }
      case 'copy-invite':await copyInvite(b);break;
      case 'choose-companion-reply':{
        const {id,answer}=b.dataset,from=location.hash;
        await save(g=>chooseReply(g,id,answer),()=>{if(location.hash===from)go(ticketUrl(id));});
        break;
      }
      case 'receive-companion-reply':{
        const reply=decodeReply(b.dataset.reply),from=location.hash;
        if(reply)await save(g=>keepReply(g,reply),()=>{
          if(location.hash===from)go(ticketUrl(reply.invite.id));
          notify('返事をこの端末の手帖に保存しました。');
        });
        break;
      }
      case 'archive-companion-invite':{
        const {id,archived}=b.dataset,from=location.hash;
        await save(g=>archiveInvite(g,id,archived==='true'),()=>{if(location.hash===from)go(ticketUrl(id));});
        break;
      }
      case 'receive-invite':{
        const invite=decodeInvite(b.dataset.invite),from=location.hash;
        if(invite)await save(g=>keepInvite(g,invite,'received'),()=>{
          if(location.hash===from)go(ticketUrl(invite.id));
          notify('予定をこの端末の手帖に保存しました。');
        });
        break;
      }
      case 'export-proposal':{const draft=(game.localProposals??[]).find(x=>x.id===b.dataset.id);if(draft)exportProposal(draft);break;}
      case 'buy':await save(g=>({...g,economy:purchase(economy(g),b.dataset.id)}),()=>{go('#shop');notify(items[b.dataset.id]+'を購入しました。');});break;
      case 'close-draft':await save(g=>{const trips=lifeTrips(g);return {...g,companions:{...trips,drafts:trips.drafts.map(d=>d.id===b.dataset.id?{...d,closed:true}:d)}};},()=>go('#companions'));break;
      case 'demo-join':await save(g=>{
        const trips=addDemoJoin(lifeTrips(g),b.dataset.id);
        return {...g,companions:trips,economy:reward(economy(g),'practice:'+dateInJapan()+':'+b.dataset.id,5,'試遊のおとも旅')};
      },()=>go('#companions'));break;
      case 'thank-companions':await save(g=>{const trips=lifeTrips(g);return {...g,companions:{...trips,thanks:[...new Set([...trips.thanks,b.dataset.id])]}};},()=>go('#companions'));break;
      case 'demo-postcard':try{await downloadCompanionPostcard(b.closest('.companion-postcard'));}catch(error){notify(error.message);}break;
      case 'field-action':{const c=root.querySelector('.scene-person canvas');const pose=b.dataset.pose;c.dataset.pose=pose;character(c,avatar(),pose);root.querySelector('#field-voice').textContent={walk:'小道に足を進めました。',look:'旅人は立ち止まって、風景を眺めました。'}[pose];break;}
      case 'skip':await save(g=>({...g,started:true}),()=>go('#cottage'));break;
      case 'explore':{playRoomSound(profile(),'stamp');const id=root.querySelector('#pref-choice').value;await save(g=>({...g,started:true,lastPref:id,explored:[...new Set([...(g.explored??[]),id])]}),()=>go('#trail/'+id));break;}
      case 'motion':await motion(b);break;
      case 'sense':sense(b);break;
      case 'use-detection':chooseActivity(detected);break;
      case 'pick-activity':chooseActivity(b.dataset.kind);break;
      case 'review-activity':{
        const form=b.form, d=form.querySelector('dialog'), data=new FormData(form), kind=data.get('activity');
        if(!form.reportValidity())break;
        if(!Object.hasOwn(activities,kind)){notify('体験をひとつ選んでください。');form.querySelector('[data-kind]').focus();break;}
        d.querySelector('[data-review-name]').textContent=activities[kind][0];
        d.querySelector('[data-review-place]').textContent=[byId(data.get('pref'))?.name,data.get('place')?.trim()].filter(Boolean).join(' · ')||'場所の記録なし';
        const day=d.querySelector('[data-review-date]');
        day.textContent=data.get('visited')?'訪問日 '+data.get('visited'):'';
        day.hidden=!day.textContent;
        d.querySelector('[data-review-photo]').textContent=data.get('photo')?.size?'写真あり':'写真なし';
        const travelMode=form.elements.namedItem('arrival-mode');
        if(travelMode&&travelMode.dataset.date!==data.get('visited')){
          const trip=dayTrip(game,form.dataset.dayTripId);
          const mark=trip?.steps.find(item=>item.id===form.dataset.dayTripMark);
          travelMode.value=arrivalModeSuggestion(trip,mark,visitTimestamp(data.get('visited')),Date.now());
          travelMode.dataset.date=data.get('visited');
        }
        d.showModal();break;
      }
      case 'edit-activity':b.closest('dialog').close();break;
      case 'export':{const entry=entries().find(x=>x.id===b.dataset.id);if(entry)try{await exportCard(entry);}catch{notify('画像を書き出せませんでした。');}break;}
      case 'booklet':{
        if(b.disabled)return;
        const entry=entries().find(x=>x.id===b.dataset.id);if(!entry)return;
        b.disabled=true;
        try{
          const id='world-'+entry.id,photo=await postcard(entry,'image/jpeg');
          const date=new Date(entry.date);
          const formatted=dateInJapan(date);
          const records=await update('records',(current={trips:[],journals:[]})=>current.trips.some(x=>x.id===id)?current:
            {...current,trips:[{id,title:where(entry)+'の旅の栞',date:formatted,place:where(entry),body:entryText(entry),keepsakeIds:(entry.finds??[]).filter(id=>collectionItem(id)?.booklet),photos:[photo],updatedAt:Date.now()},...current.trips]});
          onRecords(records);if(b.isConnected)go('#trip/'+id);
        }catch{notify('栞を保存できませんでした。端末の空き容量をご確認ください。');}finally{b.disabled=false;}
        break;}
      case 'remove':if(confirm('この体験と絵日記をこの端末から削除しますか？'))await save(g=>({...g,entries:(g.entries??[]).filter(x=>x.id!==b.dataset.id)}),()=>go('#memories'));break;
    }
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stopLocation();stopMotion();}});
  window.addEventListener('pagehide',()=>{stopLocation();stopMotion();});
  return {snapshot:()=>game,visited:()=>new Set(entries().map(x=>x.pref).filter(Boolean)),themes:()=>entries().map(x=>({hike:'山',peak:'山',beach:'海・島',boat:'海・島',spa:'温泉',walk:'自然',photo:'文化・アート',nature:'自然'})[x.activity]).filter(Boolean),load:data=>{game=data??{};},screen,hydrate,release:()=>{clean();clean=()=>{};}};
}
async function postcard(entry,mime='image/png'){
  const canvas=document.createElement('canvas');canvas.width=840;canvas.height=780;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#f5ecd6';ctx.fillRect(0,0,840,780);
  const img=new Image();const url=entry.photo?URL.createObjectURL(entry.photo):'./assets/world/trail.webp';
  try{img.src=url;await img.decode();const scale=Math.min(792/img.width,470/img.height);ctx.drawImage(img,(840-img.width*scale)/2,26+(470-img.height*scale)/2,img.width*scale,img.height*scale);}finally{if(entry.photo)URL.revokeObjectURL(url);}
  await travelerAssets(entry.avatar);
  const sprite=document.createElement('canvas');sprite.width=sprite.height=256;character(sprite,entry.avatar,activities[entry.activity][1],0,entry.activity);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(sprite,39,511,130,130);
  ctx.fillStyle='#344b43';ctx.font='24px sans-serif';ctx.fillText(dateLabel(entry.date),185,556);ctx.font='bold 38px serif';ctx.fillText(where(entry),185,618,604);
  ctx.font='25px serif';ctx.fillText(activities[entry.activity][0]+'を体験した。',54,688,732);ctx.font='21px sans-serif';ctx.fillText('旅の絵日記　・　'+entry.avatar.name,54,743,732);
  const keepsake=(entry.finds??[]).map(collectionItem).find(item=>item?.booklet);
  if(keepsake){
    const marker=new Image();marker.src='./assets/catalog/'+keepsake.sheet+'.webp';
    try{
      await marker.decode();
      const i=keepsake.art;
      ctx.imageSmoothingEnabled=true;
      ctx.drawImage(marker,i%4*128,Math.floor(i/4)*128,128,128,706,651,85,85);
    }catch{}
  }
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,mime,.85));if(!blob)throw new Error('画像を作成できませんでした。');
  return blob;
}
async function exportCard(entry){
  const blob=await postcard(entry);
  const out=URL.createObjectURL(blob),anchor=document.createElement('a');anchor.href=out;anchor.download='旅の絵はがき.png';anchor.click();setTimeout(()=>URL.revokeObjectURL(out),30000);
}
