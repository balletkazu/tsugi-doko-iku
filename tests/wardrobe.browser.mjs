import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';

// Build dist/ before running. The local server has the same routing and image types as preview.
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const server=spawn(process.execPath,['scripts/serve.mjs'],{env:{...process.env,PORT:'3417'},stdio:['ignore','pipe','inherit']});
try {
  const [banner]=await once(server.stdout,'data');
  assert.match(banner.toString(),/3417/);
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try {
    const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3,reducedMotion:'reduce'});
    const page=await context.newPage();
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto('http://127.0.0.2:3417/#avatar');
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    await page.getByRole('button',{name:'服',exact:true}).tap();
    await page.getByLabel('衣装の分類').selectOption('rain');
    await page.getByRole('button',{name:'山道の雨支度'}).tap();
    const doll=page.locator('[data-person][data-doll]');
    await page.waitForFunction(()=>!document.querySelector('[data-person][data-doll]')._waitingForArt);
    await page.getByRole('button',{name:'右へ回す'}).tap();
    await page.getByText('右斜め',{exact:true}).waitFor();
    const undyed=await doll.evaluate(canvas=>canvas.toDataURL());
    await page.getByRole('button',{name:'服の色',exact:true}).tap();
    await page.getByRole('button',{name:'夜藍',exact:true}).tap();
    assert.notEqual(await doll.evaluate(canvas=>canvas.toDataURL()),undyed);
    await page.getByRole('button',{name:/コーデを保存/}).tap();
    await page.getByText('コーデを保存しました。').waitFor();
    await page.getByRole('button',{name:'服',exact:true}).tap();
    if(process.env.ARTIFACT_DIR)await page.screenshot({path:process.env.ARTIFACT_DIR+'/travel-outfits-phone.png',scale:'css',animations:'disabled'});

    const painted=await page.evaluate(async()=>{
      const {styles}=await import('/style-catalog.js');
      const {turnSequence}=await import('/avatar-frame.js');
      const {character,travelerAssets}=await import('/traveler-art.js');
      const wardrobe=styles.outfit.filter(x=>x.reference);
      const cases=document.createElement('section');
      cases.id='travel-wardrobe-check';
      Object.assign(cases.style,{width:'560px',background:'#efe7d1',padding:'8px',color:'#344b43'});
      document.body.replaceChildren(cases);
      for(const [n,coat] of wardrobe.entries()){
        const label=document.createElement('strong');
        label.textContent=coat.name;
        label.style.fontSize='14px';
        cases.append(label);
        const row=document.createElement('div');
        Object.assign(row.style,{display:'grid',gridTemplateColumns:'repeat(8,1fr)'});
        cases.append(row);
        const color=[0,6,7,8][n%4];
        const outfit={design:2,hair:[0,8,23][n%3],skin:[1,7,16][n%3],outfit:styles.outfit.indexOf(coat),
          clothColor:color,hat:n%3,glasses:n%3,bag:n%2,accessory:n%5};
        const frames=new Set(),stand=document.createElement('canvas');
        stand.width=stand.height=256;
        await travelerAssets(outfit);
        for(const direction of turnSequence){
          const canvas=document.createElement('canvas');
          canvas.width=canvas.height=256;
          canvas.style.width='100%';
          canvas.dataset.direction=direction;
          character(canvas,outfit,'look',0);
          const pixels=canvas.getContext('2d').getImageData(40,55,176,150).data;
          if(pixels.filter((v,i)=>i%4===3&&v>180).length<1500)throw Error(coat.id+' blank: '+direction);
          frames.add(canvas.toDataURL());
          row.append(canvas);
        }
        if(frames.size!==8)throw Error(coat.id+' lacks distinct views');
        character(stand,outfit,'look',0);
        const standBody=stand.getContext('2d').getImageData(75,115,110,72).data;
        character(stand,{...outfit,clothColor:color?0:7},'look',0);
        const dyedBody=stand.getContext('2d').getImageData(75,115,110,72).data;
        if(!standBody.some((value,index)=>value!==dyedBody[index]))throw Error(coat.id+' does not dye');
      }
      return wardrobe.length*turnSequence.length;
    });
    assert.equal(painted,96);
    if(process.env.ARTIFACT_DIR)await page.locator('#travel-wardrobe-check').screenshot({path:process.env.ARTIFACT_DIR+'/travel-outfits-96.png',scale:'css'});

    await context.setOffline(true);
    await page.reload();
    const saved=page.getByRole('button',{name:'コーデ 1',exact:true});
    await saved.tap();
    const restored=await page.locator('#avatar-form').evaluate(form=>form.readAppearance());
    assert.equal(restored.outfit,29);
    assert.equal(restored.clothColor,7);
    await page.waitForFunction(()=>!document.querySelector('[data-person][data-doll]')._waitingForArt);
    assert.deepEqual(errors,[]);
    console.log('PASS nine fabric swatches, 96 eight-direction renders, filtered mobile try-on, saved outfit and offline restore.');
  } finally {
    await browser.close();
  }
} finally {
  server.kill();
}
