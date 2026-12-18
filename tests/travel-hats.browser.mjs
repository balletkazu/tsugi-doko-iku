import assert from 'node:assert/strict';

export async function verifyTravelHats(browser,origin,errors){
  const phone=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  try{
    const page=await phone.newPage();
    const hatRequests=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('request',request=>{if(new URL(request.url()).pathname.endsWith('/travel-hats.webp'))hatRequests.push(request.url());});
    await page.goto(origin+'/#avatar');
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    await page.getByRole('button',{name:'服',exact:true}).tap();
    assert.equal(hatRequests.length,0);
    await page.getByRole('button',{name:'小物',exact:true}).tap();
    await page.getByRole('button',{name:'雪道の耳あて帽',exact:true}).tap();
    await page.waitForFunction(()=>!document.querySelector('[data-person][data-doll]')._waitingForArt);
    assert.ok(hatRequests.length>0);
    if(process.env.ARTIFACT_DIR){
      await page.evaluate(()=>document.activeElement.blur());
      await page.screenshot({path:process.env.ARTIFACT_DIR+'/travel-hats-mobile.png',scale:'css'});
    }
    await page.getByRole('button',{name:/コーデを保存/}).tap();
    await page.getByText('コーデを保存しました。').waitFor();
    await phone.setOffline(true);
    await page.reload();
    await page.getByRole('button',{name:'コーデ 1',exact:true}).tap();
    assert.equal(await page.locator('#avatar-form').evaluate(form=>form.readAppearance().hat),6);
    await page.waitForFunction(()=>!document.querySelector('[data-person][data-doll]')._waitingForArt);
  }finally{await phone.close();}

  const matrix=await browser.newContext({viewport:{width:1120,height:950},deviceScaleFactor:2,reducedMotion:'reduce'});
  try{
    const page=await matrix.newPage();
    page.on('pageerror',error=>errors.push(error.message));
    await page.route(origin+'/hat-matrix',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="ja"><meta charset="utf-8"><title>帽子の描画比較</title><body></body></html>'}));
    await page.goto(origin+'/hat-matrix');
    const rendered=await page.evaluate(async()=>{
      const {styles}=await import('/style-catalog.js');
      const {approvedTurns}=await import('/avatar-frame.js');
      const {character,travelerAssets}=await import('/traveler-art.js');
      const panel=document.createElement('main');
      panel.id='hat-review';
      Object.assign(panel.style,{background:'#eee4cd',color:'#32493f',padding:'14px',font:'16px sans-serif'});
      document.body.append(panel);
      const hats=styles.hat.filter(style=>style.travelRow!==undefined);
      let samples=0;
      for(const [index,style] of hats.entries()){
        const section=document.createElement('section');panel.append(section);
        const title=document.createElement('strong');title.textContent=style.name;section.append(title);
        const row=document.createElement('div');
        Object.assign(row.style,{display:'grid',gridTemplateColumns:'repeat(8,1fr)'});
        const outfit=[19,22,26][index];
        const hair=[8,0,23][index],hat=styles.hat.indexOf(style);
        const base={design:2,hair,outfit,hat,bag:0,skin:[9,17,1][index],hairTint:['#463322','#322a26','#703e27'][index],height:index===2?2:0};
        const legacy={...base,hair:[10,14,16][index]};
        const render=(avatar,direction)=>{
          const canvas=document.createElement('canvas');
          canvas.width=canvas.height=384;canvas.style.width='100%';canvas.dataset.direction=direction;
          character(canvas,avatar,'look',0);
          return canvas;
        };
        await Promise.all([travelerAssets(base),travelerAssets(legacy)]);
        for(const avatar of [base,legacy]){
          for(const direction of approvedTurns(avatar)){
            const canvas=render(avatar,direction),bare=render({...avatar,hat:0},direction);
            const pixels=canvas.getContext('2d').getImageData(0,0,384,162).data;
            const unadorned=bare.getContext('2d').getImageData(0,0,384,162).data;
            if(!pixels.some((value,i)=>value!==unadorned[i]))throw Error(style.name+' is invisible when worn at '+direction);
            if(pixels.subarray(0,384*4).some((value,i)=>i%4===3&&value>180))throw Error(style.name+' clips at '+direction);
            if(avatar===base)row.append(canvas);
            samples++;
          }
        }
        const old=document.createElement('div');
        Object.assign(old.style,{display:'flex',alignItems:'center',fontSize:'13px',borderBottom:'1px solid #cebd94'});
        const legacyFront=render(legacy,'south');legacyFront.style.width='84px';
        old.append(legacyFront,'旧型の髪との組み合わせ');section.append(row,old);
      }
      return samples;
    });
    assert.equal(rendered,38);
    if(process.env.ARTIFACT_DIR)await page.locator('#hat-review').screenshot({path:process.env.ARTIFACT_DIR+'/travel-hats-comparison.png',scale:'css'});
  }finally{await matrix.close();}
  console.log('PASS three travel hats, 38 directional renders including legacy hair, lazy phone fitting and offline saved look.');
}
