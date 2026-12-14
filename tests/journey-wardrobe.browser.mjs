import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {verifyTravelHats} from './travel-hats.browser.mjs';
import {verifyJourneyPacks} from './journey-packs.browser.mjs';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const origin='http://127.0.0.2:3421';
const server=spawn(process.execPath,['scripts/serve.mjs'],{env:{...process.env,PORT:'3421'},stdio:['ignore','pipe','inherit']});
try{
  const [banner]=await once(server.stdout,'data');
  assert.match(banner.toString(),/3421/);
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try{
    const phone=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    const page=await phone.newPage();
    const errors=[];
    const shoeRequests=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('request',request=>{if(request.url().endsWith('/journey-footwear.webp'))shoeRequests.push(request.url());});
    await page.goto(origin+'/#avatar');
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    await page.getByRole('button',{name:'服',exact:true}).tap();
    assert.equal(shoeRequests.length,0,'when shoes are closed their optional sheet stays deferred');
    await page.getByRole('button',{name:'靴',exact:true}).tap();
    await page.getByRole('button',{name:'キルティングの山靴'}).tap();
    const doll=page.locator('[data-person][data-doll]');
    await page.waitForFunction(()=>!document.querySelector('[data-person][data-doll]')._waitingForArt);
    assert.ok(shoeRequests.length>0);
    assert.ok(await doll.evaluate(canvas=>canvas.width>500));
    if(process.env.ARTIFACT_DIR)await page.screenshot({path:process.env.ARTIFACT_DIR+'/journey-shoes-phone.png',scale:'css'});
    await page.getByRole('button',{name:/コーデを保存/}).tap();
    await page.getByText('コーデを保存しました。').waitFor();
    await phone.setOffline(true);
    await page.reload();
    await page.getByRole('button',{name:'コーデ 1',exact:true}).tap();
    const look=await page.locator('#avatar-form').evaluate(form=>form.readAppearance());
    assert.equal(look.shoes,5);
    await page.waitForFunction(()=>!document.querySelector('[data-person][data-doll]')._waitingForArt);

    const matrix=await browser.newContext({viewport:{width:1060,height:860},deviceScaleFactor:2,reducedMotion:'reduce'});
    const compare=await matrix.newPage();
    compare.on('pageerror',error=>errors.push(error.message));
    await compare.route(origin+'/render-matrix',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="ja"><meta charset="utf-8"><title>靴の描画比較</title><body></body></html>'}));
    await compare.goto(origin+'/render-matrix');
    const cases=await compare.evaluate(async()=>{
      const {styles}=await import('/style-catalog.js');
      const {approvedTurns,turnSequence}=await import('/avatar-frame.js');
      const {character,travelerAssets}=await import('/traveler-art.js');
      const panel=document.createElement('main');
      panel.id='journey-shoe-comparison';
      Object.assign(panel.style,{background:'#eee4cd',color:'#32493f',padding:'12px',font:'15px sans-serif'});
      document.body.append(panel);
      const stylesWithArtwork=styles.shoes.filter(x=>x.journeyRow!==undefined);
      let paints=0;
      function sample(a,direction,pose,frame){
        const canvas=document.createElement('canvas');canvas.width=canvas.height=384;
        canvas.style.width='min(100%,128px)';canvas.dataset.direction=direction;
        character(canvas,a,pose,frame);paints++;
        const data=canvas.getContext('2d').getImageData(134,293,120,53).data;
        if(data.filter((n,i)=>i%4===3&&n>180).length<260)throw Error('Footwear missing: '+a.shoes+' '+direction+' '+pose);
        return {canvas,data};
      }
      for(const [n,style] of stylesWithArtwork.entries()){
        const shoeIndex=styles.shoes.indexOf(style);
        const avatar={design:2,shoes:shoeIndex,hair:[23,8,0][n],skin:[17,0,8][n],outfit:[1,19,25][n],
          clothColor:[0,7,9][n],hat:[0,3,2][n],bag:n%2,glasses:n%2,accessory:[0,1,2][n],body:[0,1,2][n]};
        if(approvedTurns(avatar).length!==8)throw Error('Five-view footwear unexpectedly hides an angle');
        await travelerAssets(avatar);
        const title=document.createElement('strong');title.textContent=style.name+' · 静止 / 歩き';panel.append(title);
        const row=document.createElement('div');
        Object.assign(row.style,{display:'grid',gridTemplateColumns:'repeat(8,1fr)'});
        for(const direction of turnSequence){
          const stand=sample(avatar,direction,'look',0);
          const walk=sample(avatar,direction,'walk',8);
          const defaultShoe=sample({...avatar,shoes:0},direction,'look',0);
          if(!stand.data.some((value,index)=>value!==defaultShoe.data[index]))throw Error(style.id+' has no change when removed');
          if(!stand.data.some((value,index)=>value!==walk.data[index]))throw Error(style.id+' stride did not move its feet');
          const cell=document.createElement('div');cell.append(stand.canvas,walk.canvas);row.append(cell);
        }
        panel.append(row);
      }
      return paints;
    });
    assert.equal(cases,72);
    if(process.env.ARTIFACT_DIR)await compare.locator('#journey-shoe-comparison').screenshot({path:process.env.ARTIFACT_DIR+'/journey-shoes-comparison.png',scale:'css'});
    await phone.setOffline(false);
    await page.clock.install({time:new Date('2026-12-31T15:02:00Z')});
    await page.goto(origin+'/#cottage');
    await page.getByText('冬の夜',{exact:true}).waitFor();
    const room=page.locator('[data-home-view]');
    await room.focus();
    await room.press('Enter');
    await page.getByRole('status').filter({hasText:'空気が澄んだ日'}).waitFor();
    await page.clock.setSystemTime(new Date('2027-07-01T01:01:00Z'));
    await page.clock.fastForward(31000);
    await page.getByText('夏の昼',{exact:true}).waitFor();
    await page.getByRole('link',{name:'庭',exact:true}).tap();
    await page.getByText('夏の昼',{exact:true}).waitFor();
    if(process.env.ARTIFACT_DIR)await page.screenshot({path:process.env.ARTIFACT_DIR+'/journey-garden-summer.png',scale:'css'});
    await page.evaluate(async()=>{
      const {update}=await import('/storage.js');
      const now=Date.now();
      await update('world',(world={})=>({...world,dayTrips:[{id:'return-test',startedAt:now-60000,endedAt:now-1000,steps:[]}],
        entries:[{id:'return-entry',source:'self-confirmed',date:now-10000,activity:'walk',place:'潮風の歩道',dayTripId:'return-test'}]}));
    });
    await page.reload();
    await page.getByRole('button',{name:'旅人に話しかける'}).tap();
    await page.getByRole('status').filter({hasText:'潮風の歩道で見た景色、一緒に思い出そう。'}).waitFor();
    if(process.env.ARTIFACT_DIR){
      await page.evaluate(async()=>{const img=new Image();img.src='/assets/world/open-garden.webp';await img.decode();});
      await page.clock.runFor(480);
      await page.screenshot({path:process.env.ARTIFACT_DIR+'/travel-homecoming-mobile.png',scale:'css'});
    }
    console.log('PASS 72 renders, lazy mobile try-on, offline look restore, keyboard greeting, live Japan-time season update and homecoming memory.');
    await verifyTravelHats(browser,origin,errors);
    await verifyJourneyPacks(browser,origin,errors);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
}finally{server.kill();}
