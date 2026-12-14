import assert from 'node:assert/strict';

export async function verifyAtlasJourney(browser,origin,errors,artifacts){
  const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true});
  await context.addInitScript(()=>{
    const mock={starts:0,stops:0};
    Object.defineProperty(navigator,'geolocation',{value:{
      watchPosition(receive){mock.starts++;mock.push=receive;return mock.starts;},
      clearWatch(){mock.stops++;}
    }});
    window.atlasGeo=mock;
  });
  const page=await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  const world=()=>page.evaluate(async()=>await (await import('/storage.js')).read('world'));
  const painted=selector=>page.waitForFunction(locator=>{
    const canvas=document.querySelector(locator);
    return canvas?.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data.some((alpha,index)=>index%4===3&&alpha>0);
  },selector);
  try{
    await page.goto(origin+'#atlas?pref=JP-16');
    await page.getByRole('heading',{name:'日本地図',exact:true}).waitFor();
    const fixture=await page.evaluate(async()=>{
      const {update}=await import('/storage.js');
      const now=Date.now();
      return update('world',state=>({...state,
        companions:{sharedTrips:[{id:'test-invitation',date:'2026-01-01',direction:'received',decision:{answer:'join'}}]},
        dayTrips:[{id:'test-journey',pref:'JP-16',startedAt:now-100000,endedAt:now,steps:[],origin:{kind:'companion',id:'test-invitation'},mobility:{kind:'shinkansen',at:now-50000}}],
        entries:[
          {id:'test-niigata',date:now,dayTripId:'test-journey',dayTripMode:'train',source:'self-confirmed',sharedTripId:'test-invitation',activity:'tour',pref:'JP-15',place:'新潟の思い出'},
          {id:'test-toyama',date:now-20000,dayTripId:'test-journey',dayTripMode:'shinkansen',source:'self-confirmed',activity:'train',pref:'JP-16',place:'富山の思い出'},
          {id:'test-komatsu',date:now-50000,dayTripId:'test-journey',source:'self-confirmed',activity:'walk',pref:'JP-17',place:'石川の思い出'}
        ]}));
    });
    await page.goto(origin+'#atlas?pref=JP-16&ride=test-journey');
    await page.reload();
    const card=page.getByRole('region',{name:'石川県から新潟県へ'});
    await card.getByText('記録した都道府県を代表地点でたどる').waitFor();
    await card.getByText('新幹線',{exact:true}).waitFor();
    await card.getByText('電車',{exact:true}).waitFor();
    assert.equal(await page.locator('#japan-map').getAttribute('width'),'1200');
    assert.equal(await page.evaluate(()=>window.atlasGeo.starts),0);
    const replay=page.locator('[data-atlas-replay-marker]');
    const live=page.locator('[data-atlas-live]');
    const guest=page.getByLabel('創作の旅仲間も表示');
    assert.equal(await guest.isChecked(),false);
    await guest.check();
    await replay.evaluate(marker=>{
      const modes=new Set(),positions=new Set();
      const observer=new MutationObserver(changes=>{
        for(const {attributeName,oldValue} of changes){
          if(attributeName==='class')for(const className of (oldValue??'').split(' '))modes.add(className);
          if(attributeName==='style'){
            const left=/(?:^|;)\s*left:\s*([\d.]+%)/.exec(oldValue??'')?.[1];
            if(left)positions.add(left);
          }
        }
        for(const className of marker.classList)modes.add(className);
        if(marker.style.left)positions.add(marker.style.left);
      });
      observer.observe(marker,{attributes:true,attributeFilter:['class','style'],attributeOldValue:true});
      marker.replayEvidence={modes,positions};
    });
    await card.getByRole('button',{name:'旅をたどる'}).tap();
    await replay.locator('i').waitFor({state:'visible'});
    await replay.locator('.atlas-companion-marker').waitFor({state:'visible'});
    await painted('.atlas-companion-marker');
    assert.equal(await page.getByRole('button',{name:'絵地図を拡大'}).isDisabled(),true);
    await page.waitForFunction(()=>document.querySelector('[data-atlas-replay-marker]').replayEvidence.positions.size>1);
    assert.equal(await page.locator('[data-atlas-view-note]').textContent(),'記録した都道府県の代表地点（演出）');
    assert.equal(await page.evaluate(()=>window.atlasGeo.starts),0);
    assert.ok(await replay.evaluate(marker=>marker.replayEvidence.modes.has('mode-shinkansen')));
    await painted('[data-atlas-replay-marker] .atlas-travel-token canvas');
    if(artifacts){
      await page.evaluate(()=>scrollTo(0,0));
      await page.screenshot({path:`${artifacts}/atlas-journey-replay.png`,scale:'css'});
    }
    await page.getByText('電車',{exact:true}).and(page.locator('[data-atlas-mode-note]')).waitFor();
    assert.match(await replay.getAttribute('class'),/mode-train/);
    await card.getByRole('button',{name:'旅人の表示を閉じる'}).tap();
    await replay.locator('i').waitFor({state:'hidden'});
    assert.equal(await page.getByRole('button',{name:'絵地図を拡大'}).isDisabled(),false);
    await page.getByRole('button',{name:'現在地を表示'}).tap();
    assert.equal(await page.evaluate(()=>window.atlasGeo.starts),1);
    await page.evaluate(()=>window.atlasGeo.push({coords:{latitude:36.70,longitude:137.21,accuracy:14},timestamp:Date.now()}));
    await page.getByText('測位の精度 約14 m。',{exact:true}).waitFor();
    await page.getByText('現在地（測位） · 約14 m',{exact:true}).waitFor();
    await live.locator('i').waitFor({state:'visible'});
    const earlier=await live.evaluate(node=>node.style.left);
    await page.evaluate(()=>window.atlasGeo.push({coords:{latitude:36.81,longitude:137.77,accuracy:12},timestamp:Date.now()}));
    await page.getByText('測位の精度 約12 m。',{exact:true}).waitFor();
    assert.notEqual(await live.evaluate(node=>node.style.left),earlier);
    await painted('[data-atlas-live] canvas');
    assert.deepEqual(await world(),fixture);
    if(artifacts){
      await page.evaluate(()=>scrollTo(0,0));
      await page.screenshot({path:`${artifacts}/atlas-journey-gps.png`,scale:'css'});
    }
    await page.getByRole('link',{name:'実用地図',exact:true}).tap();
    await page.locator('.tile-widget canvas').waitFor();
    assert.equal(await page.evaluate(()=>window.atlasGeo.stops),1);
    assert.deepEqual(await world(),fixture);
    const modes=await page.evaluate(async()=>{
      const {journeyModes}=await import('/journey-modes.js');
      const {atlasJourney,atlasJourneyCard}=await import('/atlas-journey.js');
      const {read}=await import('/storage.js');
      const game=await read('world');
      const gallery=document.createElement('section');
      gallery.id='mode-gallery';
      gallery.style.cssText='display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:12px;background:#f7f2e5';
      const results=[];
      for(const [kind,label] of Object.entries(journeyModes)){
        const modeGame={...game,entries:game.entries.map(entry=>({...entry,dayTripMode:kind}))};
        const journey=atlasJourney(modeGame,{ride:'test-journey'});
        const tile=document.createElement('div');
        tile.style.cssText='background:#fbf4e3;border:1px solid #dbc9a9;border-radius:10px;overflow:hidden;text-align:center;padding:4px';
        tile.innerHTML=atlasJourneyCard(journey);
        const art=tile.querySelector('.atlas-journey-art');
        tile.replaceChildren(art,document.createTextNode(label));
        gallery.append(tile);
        results.push({kind:journey.mode,position:''});
      }
      document.body.prepend(gallery);
      const nodes=[...gallery.querySelectorAll('.atlas-journey-art')];
      const url=getComputedStyle(nodes[0]).backgroundImage.match(/^url\("?(.*?)"?\)$/)[1];
      const bitmap=new Image();bitmap.src=url;await bitmap.decode();
      return results.map(({kind},index)=>({kind,position:getComputedStyle(nodes[index]).backgroundPosition,width:bitmap.naturalWidth}));
    });
    assert.equal(modes.length,11);
    assert.equal(new Set(modes.map(({position})=>position)).size,11);
    assert.ok(modes.every(({width})=>width>=480));
    if(artifacts)await page.locator('#mode-gallery').screenshot({path:`${artifacts}/atlas-journey-modes.png`,scale:'css'});
    await page.evaluate(async()=>{
      const {update}=await import('/storage.js');
      const now=Date.now();
      const local={dayTripId:'test-nara',source:'self-confirmed',activity:'tour',pref:'JP-29'};
      await update('world',state=>({...state,dayTrips:[...state.dayTrips,{id:'test-nara',pref:'JP-29',startedAt:now-50000,endedAt:now,steps:[]}],
        entries:[...state.entries,{...local,id:'nara-horyuji',date:now-50000,dayTripSpot:'world-heritage:wh-660',place:'法隆寺地域の仏教建造物'},
          {...local,id:'nara-city',date:now,dayTripSpot:'world-heritage:wh-870',place:'古都奈良の文化財',dayTripMode:'cycle'}]}));
    });
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto(origin+'#atlas?pref=JP-29&region=1&ride=test-nara');
    await page.reload();
    const localReplay=page.getByRole('region',{name:'法隆寺地域の仏教建造物から古都奈良の文化財へ'});
    await localReplay.getByText('自転車',{exact:true}).waitFor();
    await localReplay.getByRole('button',{name:'旅をたどる'}).tap();
    const mapLabel=page.locator('[data-atlas-view-note]');
    assert.equal(await mapLabel.textContent(),'記録した見どころ・都道府県の代表地点（演出）');
    assert.match(await replay.getAttribute('class'),/mode-cycle/);
    assert.ok(await replay.evaluate(node=>parseFloat(node.style.top)>24),'local replay reserves room for the traveler above the northern endpoint');
    if(artifacts){
      await page.evaluate(()=>scrollTo(0,0));
      await page.screenshot({path:`${artifacts}/atlas-journey-local.png`,scale:'css'});
    }
  }finally{await context.close();}
  console.log('PASS atlas replay uses confirmed representative points, explicit live GPS moves independently and clears on navigation, no stored position.');
}
