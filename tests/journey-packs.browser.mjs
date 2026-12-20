import assert from 'node:assert/strict';

export async function verifyJourneyPacks(browser,origin,errors){
  const phone=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  try{
    const page=await phone.newPage(),requests=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('request',request=>{if(new URL(request.url()).pathname.endsWith('/journey-packs.webp'))requests.push(request.url());});
    await page.goto(origin+'/#avatar');
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    await page.getByRole('button',{name:'服',exact:true}).tap();
    assert.equal(requests.length,0);
    await page.getByRole('button',{name:'小物',exact:true}).tap();
    await page.getByRole('button',{name:'リュック',exact:true}).tap();
    const choices=['帆布の巻き口リュック','横長の革の旅かばん','縞織りの巾着リュック'];
    for(const name of choices){
      const pick=page.getByRole('button',{name,exact:true});
      await pick.tap();
      assert.equal(await pick.getAttribute('aria-pressed'),'true');
    }
    assert.ok(requests.length>0);
    await page.waitForFunction(()=>!document.querySelector('[data-person][data-doll]')._waitingForArt);
    const turn=page.getByRole('button',{name:'右へ回す'});
    for(let i=0;i<4;i++)await turn.tap();
    await page.getByText('背面',{exact:true}).waitFor();
    if(process.env.ARTIFACT_DIR)await page.screenshot({path:process.env.ARTIFACT_DIR+'/journey-packs-mobile.png',scale:'css'});
    await page.getByRole('button',{name:/コーデを保存/}).tap();
    await page.getByText('コーデを保存しました。').waitFor();
    await phone.setOffline(true);
    await page.reload();
    await page.getByRole('button',{name:'コーデ 1',exact:true}).tap();
    assert.equal(await page.locator('#avatar-form').evaluate(form=>form.readAppearance().bag),5);
    await page.waitForFunction(()=>!document.querySelector('[data-person][data-doll]')._waitingForArt);
    await page.setViewportSize({width:320,height:760});
    await page.getByRole('button',{name:'小物',exact:true}).tap();
    await page.getByRole('button',{name:'リュック',exact:true}).tap();
    await page.getByRole('button',{name:choices[2],exact:true}).waitFor();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await phone.setOffline(false);
    await page.goto(origin+'/#medals');
    await page.getByRole('heading',{name:'旅の勲章と称号'}).waitFor();
    const home=page.locator('[data-medal=packed-memories]'),route=page.locator('[data-medal=changing-windows]');
    assert.equal(await home.count()+await route.count(),0);
    await page.evaluate(async()=>{
      const {update}=await import('/storage.js');
      const now=Date.now(),dayTripId='packs-test-return';
      const link={dayTripId,source:'self-confirmed',date:now-5000};
      await update('world',(state={})=>({...state,dayTrips:[{id:dayTripId,startedAt:now-60000,endedAt:now-2000,steps:[]}],entries:[
        {...link,id:'route-packs-photo',activity:'photo',dayTripMode:'bus',photo:new Blob(['fixture'])},
        {...link,id:'route-packs-visit',activity:'tour',dayTripMode:'walk',finds:['nara-brush']}
      ]}));
    });
    await page.reload();
    await home.getByRole('heading',{name:'思い出を持ち帰る旅人'}).waitFor();
    await route.getByRole('heading',{name:'景色を乗りつぐ旅人'}).waitFor();
    await home.getByRole('button',{name:'勲章を受け取る'}).tap();
    await home.getByRole('button',{name:'称号にする'}).tap();
    await home.getByRole('button',{name:'称号を外す',pressed:true}).waitFor();
    if(process.env.ARTIFACT_DIR){
      await page.getByText('勲章を受け取りました。',{exact:true}).waitFor({state:'hidden'});
      await home.scrollIntoViewIfNeeded();
      await page.screenshot({path:process.env.ARTIFACT_DIR+'/journey-packs-medals.png',scale:'css'});
    }
  }finally{await phone.close();}

  const matrix=await browser.newContext({viewport:{width:1120,height:990},deviceScaleFactor:2,reducedMotion:'reduce'});
  try{
    const page=await matrix.newPage();
    page.on('pageerror',error=>errors.push(error.message));
    await page.route(origin+'/pack-matrix',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="ja"><meta charset="utf-8"><title>旅かばんの比較</title><body></body></html>'}));
    await page.goto(origin+'/pack-matrix');
    const samples=await page.evaluate(async()=>{
      const {styles}=await import('/style-catalog.js');
      const {approvedTurns}=await import('/avatar-frame.js');
      const {character,travelerAssets}=await import('/traveler-art.js');
      const panel=document.createElement('main');panel.id='pack-review';
      Object.assign(panel.style,{background:'#eee4cd',color:'#32493f',padding:'18px',font:'17px sans-serif'});
      document.body.append(panel);
      const packs=styles.bag.filter(style=>style.journeyRow!==undefined);
      let renders=0;
      const render=(avatar,direction,pose='look',frame=0)=>{
        const canvas=document.createElement('canvas');canvas.width=canvas.height=384;
        canvas.style.width='100%';canvas.dataset.direction=direction;
        character(canvas,avatar,pose,frame);
        return canvas;
      };
      const pixels=canvas=>canvas.getContext('2d').getImageData(54,160,250,145).data;
      for(const [index,style] of packs.entries()){
        const section=document.createElement('section');panel.append(section);
        const base={design:2,hair:[23,0,8][index],outfit:[17,21,29][index],hat:[7,5,0][index],
          skin:[4,18,10][index],bag:styles.bag.indexOf(style),hairTint:['#292523','#8b492e','#50302b'][index]};
        const legacy={...base,hair:16+index,outfit:12+index,body:2};
        await Promise.all([travelerAssets(base),travelerAssets(legacy)]);
        const heading=document.createElement('h2');heading.textContent=style.name;heading.style.cssText='font-size:20px;margin:8px 0 2px;';section.append(heading);
        for(const avatar of [base,legacy]){
          const row=document.createElement('div');
          row.style.cssText='display:grid;grid-template-columns:repeat(8,1fr);border-bottom:1px solid #dac8a5;';
          section.append(row);
          for(const direction of approvedTurns(avatar)){
            const fitted=render(avatar,direction),without=render({...avatar,bag:0},direction),walking=render(avatar,direction,'walk',7);
            const visible=pixels(fitted),plain=pixels(without),step=pixels(walking);
            if(!visible.some((value,i)=>value!==plain[i]))throw Error(`${style.id} invisible at ${direction}`);
            if(!visible.some((value,i)=>value!==step[i]))throw Error(`${style.id} static at ${direction}`);
            if(avatar===base||['east','north'].includes(direction))row.append(fitted);
            renders+=2;
          }
          if(avatar===legacy){const note=document.createElement('span');note.textContent='従来の衣装とも組み合わせ';row.append(note);}
        }
      }
      return renders;
    });
    assert.equal(samples,84);
    if(process.env.ARTIFACT_DIR)await page.locator('#pack-review').screenshot({path:process.env.ARTIFACT_DIR+'/journey-packs-turns.png',scale:'css'});
  }finally{await matrix.close();}
  console.log('PASS three journey packs, 84 directional and walking comparisons, offline saved look, and two journey medals.');
}
