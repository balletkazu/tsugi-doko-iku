import assert from 'node:assert/strict';

export async function verifyDayTrip(browser,origin,errors,artifacts){
  const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  await context.addInitScript(()=>{
    const mock={starts:0,stops:0,granted:true,visible:true};
    Object.defineProperty(navigator,'geolocation',{value:{
      watchPosition(onFix,onError,options){
        mock.starts++;
        mock.options=options;
        mock.push=onFix;
        if(!mock.granted)queueMicrotask(()=>onError({code:1}));
        return mock.starts;
      },
      clearWatch(){mock.stops++;}
    }});
    Object.defineProperty(document,'hidden',{get:()=>!mock.visible});
    window.journeyGeo=mock;
  });
  const page=await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  const state=()=>page.evaluate(async()=>await (await import('/storage.js')).read('world'));
  try{
    await page.goto(origin+'#activity');
    await page.getByRole('link',{name:'旅人と出かける'}).tap();
    await page.getByLabel('行き先の都道府県').selectOption('JP-20');
    await page.getByRole('button',{name:'旅を始める'}).tap();
    await page.getByRole('heading',{name:'長野県'}).waitFor();
    const stateBeforeFollow=await state();
    const follow=page.getByRole('region',{name:'旅人と歩く'});
    assert.equal(await page.evaluate(()=>window.journeyGeo.starts),0);
    await follow.getByRole('button',{name:'位置情報で旅人と歩く'}).tap();
    await page.evaluate(()=>{
      const now=Date.now();
      const push=(age,accuracy)=>window.journeyGeo.push({coords:{latitude:36.29123,longitude:137.65432,accuracy,speed:1.2},timestamp:now-age});
      push(9500,12);push(6000,9);push(2300,9);
    });
    await follow.getByText('歩く速さに近い動きです。').waitFor();
    assert.equal(await page.locator('.day-trip-scene canvas').getAttribute('data-pose'),'walk');
    assert.equal(await page.locator('[data-journey-line]').textContent(),'一歩ずつ、景色を見ながら行こう。');
    assert.deepEqual(await state(),stateBeforeFollow);
    if(artifacts){
      await page.evaluate(()=>document.activeElement.blur());
      await page.screenshot({path:artifacts+'/day-trip-sensor-mobile.png',scale:'css'});
    }
    await page.evaluate(()=>{
      window.journeyGeo.visible=false;
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await follow.getByText('この画面が非表示になったため停止しました。').waitFor();
    assert.equal(await page.evaluate(()=>window.journeyGeo.stops),1);
    await page.evaluate(()=>{
      window.journeyGeo.visible=true;
      document.dispatchEvent(new Event('visibilitychange'));
      window.journeyGeo.granted=false;
    });
    assert.equal(await page.evaluate(()=>window.journeyGeo.starts),1);
    await follow.getByRole('button',{name:'位置情報で旅人と歩く'}).tap();
    await follow.getByText('位置情報の許可がありません。手動で旅を続けられます。').waitFor();
    assert.equal(await page.evaluate(()=>window.journeyGeo.stops),2);
    await page.evaluate(()=>{window.journeyGeo.granted=true;});
    await follow.getByRole('button',{name:'位置情報で旅人と歩く'}).tap();
    await page.getByLabel('短いメモ').fill('池に山が映っていた');
    await page.getByRole('button',{name:'心に残るものを見た'}).tap();
    await page.getByText('池に山が映っていた',{exact:true}).waitFor();
    assert.equal(await page.evaluate(()=>window.journeyGeo.stops),3);
    assert.equal((await state()).entries?.length??0,0);
    assert.equal((await state()).localFinds?.length??0,0);
    const day=page.url();
    if(artifacts)await page.screenshot({path:artifacts+'/day-trip-mobile.png',scale:'css'});
    await page.goto(origin+'#activity');
    await page.getByRole('link',{name:'今日の旅を開く'}).tap();
    await page.waitForURL(day);
    await page.getByRole('link',{name:'この節目を絵日記へ'}).tap();
    assert.equal(await page.getByLabel('都道府県',{exact:true}).inputValue(),'JP-20');
    assert.equal(await page.getByLabel('思い出のひとこと').inputValue(),'池に山が映っていた');
    await page.getByLabel('訪ねた場所').fill('大正池');
    await page.getByRole('button',{name:'風景の撮影',exact:true}).tap();
    await page.getByRole('button',{name:'記録を確認'}).tap();
    await page.getByRole('button',{name:'自分の体験として記録'}).tap();
    await page.getByText('大正池の水鏡が図鑑に届きました。').waitFor();
    assert.equal((await state()).entries[0].source,'self-confirmed');
    assert.ok((await state()).entries[0].dayTripMarkId);
    await page.getByRole('link',{name:'今日の旅へ',exact:true}).tap();
    await page.getByRole('button',{name:'今日の旅を閉じる'}).tap();
    await page.getByRole('heading',{name:'旅を振り返る'}).waitFor();
    assert.equal((await state()).dayTrips.filter(trip=>trip.endedAt===null).length,0);
  }finally{await context.close();}
  console.log('PASS opt-in journey motion, visibility and navigation stops, denial fallback, then confirmed memory and recap.');
}
