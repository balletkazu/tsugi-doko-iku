import assert from 'node:assert/strict';

// Runs from the shared mobile regression server, with a fresh private save.
export async function verifyHomeExpansion(browser,origin,errors,artifactDir){
  const context=await browser.newContext({
    viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3,reducedMotion:'reduce'
  });
  try{
    const page=await context.newPage();
    page.setDefaultTimeout(12000);
    page.on('pageerror',error=>errors.push(error.message));
    await page.clock.setFixedTime(new Date('2026-12-10T03:00:00Z'));
    const canvas=page.locator('[data-home-view]');
    const status=page.locator('[data-house-status]');
    const capture=async name=>{
      if(artifactDir){
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        await page.screenshot({path:artifactDir+'/home-wave-'+name+'.png',scale:'css',animations:'disabled'});
      }
    };
    async function place(id,name,x,y,wall=false){
      if(!await page.locator('[data-furnish="'+id+'"]').count()){
        await page.getByRole('searchbox',{name:'家具を探す'}).fill(name);
        await page.locator('.furniture-search').getByRole('button',{name:'探す'}).tap();
      }
      await page.locator('[data-furnish="'+id+'"]').tap();
      const position=await canvas.evaluate(async (element,{x,y,wall})=>{
        const {homeAreas,homeProjection}=await import('/home-layout.js');
        const spec=homeAreas[element.closest('[data-homestead]').dataset.homestead], projection=homeProjection(spec);
        const {width,height}=element.getBoundingClientRect();
        const zoom=Math.max(height/projection.height,width/(projection.width*1.2));
        const point=wall?[projection.toPlane([x+.5,0])[0],projection.top*(.27+.52*(y+.5)/spec.height)]:projection.toPlane([x+.5,y+.5]);
        return {x:(point[0]-projection.width/2)*zoom+width/2,y:(point[1]-projection.height/2)*zoom+height/2};
      },{x,y,wall});
      await canvas.tap({position});
      await status.getByText(name+'を置きました。',{exact:true}).waitFor();
    }
    async function save(){
      await page.getByRole('button',{name:'配置を保存',exact:true}).tap();
      await page.getByRole('link',{name:'模様替え',exact:true}).waitFor();
    }
    async function use(name,line){
      await page.getByRole('button',{name:'家具を使う',exact:true}).tap();
      await page.getByRole('button',{name,exact:true}).tap();
      await status.getByText(line,{exact:true}).waitFor();
    }
    await page.goto(origin+'#decorate');
    await canvas.waitFor();
    assert.equal((await context.request.get(origin+'assets/catalog/home-wave-02.webp')).status(),200);
    assert.equal(await page.locator('[data-furnish="rose-garden-arch"]').count(),0);
    await place('writing-secretary','手帖をひらく書きもの机',3,3);
    await place('indigo-quilt-mat','藍と生成りの継ぎ布敷き',3,4);
    await place('walnut-wall-clock','くるみの木の飾り時計',6,3,true);
    await save();
    await use('手帖をひらく書きもの机','手帖をひらいて、旅のひとこまを書きとめた。');
    await capture('room');
    await page.getByRole('link',{name:'庭',exact:true}).tap();
    await page.getByRole('link',{name:'模様替え',exact:true}).tap();
    await page.locator('[data-furnish="rose-garden-arch"]').waitFor();
    assert.equal(await page.locator('[data-furnish="walnut-wall-clock"]').count(),0);
    await place('rose-garden-arch','つるバラの庭のアーチ',4,3);
    await place('terracotta-strawberries','鉢に実ったいちご',7,4);
    await place('cloth-garden-pinwheel','庭先の布風車',6,5);
    await save();
    await use('鉢に実ったいちご','葉の陰に、赤くなった実をひとつ見つけた。');
    await capture('garden');
    await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
    await context.setOffline(true);
    await page.reload();
    await use('庭先の布風車','庭の風が布を揺らした。');
    await page.getByRole('link',{name:'居間',exact:true}).tap();
    await use('手帖をひらく書きもの机','手帖をひらいて、旅のひとこまを書きとめた。');
    await page.goto(origin+'#activity');
    await page.getByText('ほかの体験',{exact:true}).tap();
    await page.getByRole('button',{name:'船',exact:true}).tap();
    await page.getByLabel('訪ねた場所').fill('海沿いの港');
    await page.getByRole('button',{name:'記録を確認',exact:true}).tap();
    await page.getByRole('button',{name:'自分の体験として記録',exact:true}).tap();
    await page.getByRole('link',{name:'届いた勲章を見る',exact:true}).tap();
    const medal=page.locator('[data-medal="wake-watcher"]');
    await medal.getByRole('button',{name:'勲章を受け取る',exact:true}).tap();
    await medal.getByRole('button',{name:'称号にする',exact:true}).tap();
    await medal.getByRole('button',{name:'称号を外す',exact:true}).waitFor();
    await medal.scrollIntoViewIfNeeded();
    await capture('medal');
    await context.setOffline(false);
    await page.locator('#notice').waitFor({state:'hidden'});
    await page.goto(origin+'#decorate');
    await place('earthenware-tea-shelf','茶碗を並べた茶棚',2,2);
    await place('iron-cabin-stove','鋳物の小さな薪ストーブ',3,5);
    await place('painted-valley-panel','渓谷の絵額',2,1,true);
    await save();
    await use('鋳物の小さな薪ストーブ','小さな火が、部屋をゆっくり暖めていた。');
    await capture('04-room');
    await page.getByRole('link',{name:'庭',exact:true}).tap();
    await page.getByRole('link',{name:'模様替え',exact:true}).tap();
    await place('wisteria-garden-arch','藤の花の庭アーチ',6,2);
    await place('bamboo-stone-water-basin','竹の水口と石の手水鉢',6,4);
    await place('stone-border-shade-bed','石組みの木陰花壇',4,7);
    await save();
    await use('竹の水口と石の手水鉢','竹の水口から落ちる、水の音を聴いた。');
    await capture('04-garden');
    assert.equal((await context.request.get(origin+'assets/catalog/home-wave-04.webp')).status(),200);
    await context.setOffline(true);
    await page.reload();
    await use('竹の水口と石の手水鉢','竹の水口から落ちる、水の音を聴いた。');
  }finally{
    await context.close();
  }
  console.log('PASS new furnishings place by touch, play interactions, survive offline reload, and confirmed travel earns a wearable title.');
}
