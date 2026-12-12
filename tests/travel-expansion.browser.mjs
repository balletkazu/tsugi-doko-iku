import assert from 'node:assert/strict';

export async function verifyTravelExpansion(browser,origin,errors,artifactDir){
  const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  try{
    const page=await context.newPage();
    page.setDefaultTimeout(12000);
    page.on('pageerror',error=>errors.push(error.message));
    const capture=name=>artifactDir?page.screenshot({path:artifactDir+'/'+name+'.png',scale:'css'}):Promise.resolve();
    await page.addInitScript(()=>{
      globalThis.fakeFollow={start:0,stop:0};
      Object.defineProperty(navigator,'geolocation',{value:{
        watchPosition(success){
          const now=Date.now();
          globalThis.fakeFollow.start++;
          [9000,6000,2000].forEach((ms,i)=>setTimeout(()=>success({timestamp:now-ms,
            coords:{latitude:36.73622,longitude:140.41177,accuracy:8,speed:1.3}}),40*i));
          return 21;
        },
        clearWatch(){globalThis.fakeFollow.stop++;}
      }});
    });
    await page.goto(origin+'#atlas?pref=JP-08&region=1');
    const search=page.locator('#atlas-search');
    await search.getByLabel('市町村').selectOption('Q1346817');
    await search.getByRole('button',{name:'探す'}).tap();
    const water=page.locator('.atlas-spotlist li').filter({hasText:'袋田の滝'});
    await water.getByRole('link',{name:'地図で見る'}).tap();
    await page.getByRole('button',{name:'絵地図を拡大'}).tap();
    await page.getByRole('button',{name:'絵地図を縮小'}).tap();
    const selected=page.getByRole('complementary',{name:'選んだ見どころ'});
    assert.match(await selected.getByRole('link',{name:/出典を開く/}).getAttribute('href'),/wikidata.org\/wiki\/Q37321$/);
    await selected.scrollIntoViewIfNeeded();
    await capture('exploration-map');
    await selected.getByRole('link',{name:'この場所で栞を作る'}).tap();
    assert.equal(await page.getByLabel('主な目的地').inputValue(),'袋田の滝');
    await page.getByRole('button',{name:'保存する'}).tap();
    await page.getByRole('heading',{name:'旅のきっかけ'}).waitFor();
    await page.getByRole('link',{name:'旅人と出かける'}).tap();
    assert.equal(await page.getByLabel('行き先の都道府県').inputValue(),'JP-08');
    await page.getByRole('button',{name:'旅を始める'}).tap();
    await page.getByRole('heading',{name:'茨城県'}).waitFor();
    assert.equal(await page.evaluate(()=>globalThis.fakeFollow.start),0);
    await page.getByRole('button',{name:'位置情報で旅人と歩く'}).tap();
    await page.getByText('歩く速さに近い動きです。',{exact:true}).waitFor();
    const coordsSaved=await page.evaluate(async()=>JSON.stringify(await (await import('/storage.js')).read('world')));
    assert.ok(!coordsSaved.includes('36.73622')&&!coordsSaved.includes('140.41177'));
    await capture('exploration-traveler');
    await page.getByRole('link',{name:'旅人を地図で見る'}).tap();
    await page.getByRole('heading',{name:'日本地図',exact:true}).waitFor();
    assert.equal(await page.evaluate(()=>globalThis.fakeFollow.stop),1);

    await page.goto(origin+'#pilot?area=kushimoto&destination=kushimoto-hashigui');
    await page.getByLabel('出発地',{exact:true}).waitFor();
    assert.equal(await page.getByLabel('目的地',{exact:true}).inputValue(),'magutoru/4_01');
    await page.getByLabel('日付',{exact:true}).fill('2026-12-11');
    await page.getByLabel('出発時刻（日本時間）').fill('10:00');
    await page.getByRole('button',{name:'経路を検索'}).tap();
    const bus=page.locator('.pilot-result[data-modes="2"]').first();
    await page.locator('[aria-controls="'+await bus.getAttribute('id')+'"]').tap();
    await bus.getByText(/収録運賃の合計 500円/).waitFor();
    await capture('exploration-kushimoto');
    await bus.getByRole('button',{name:'この経路をしおりに保存'}).tap();
    await page.getByRole('heading',{name:'橋杭岩への旅',exact:true}).waitFor();
    await page.getByRole('link',{name:'この条件で検索し直す'}).tap();
    await page.getByRole('heading',{name:'串本町で行き方を探す'}).waitFor();
    assert.equal(await page.getByLabel('目的地',{exact:true}).inputValue(),'magutoru/4_01');

    await page.goto(origin+'#cabinet?item=ogatsu-stone-inkwell');
    await page.getByRole('heading',{name:'雄勝の石の硯'}).waitFor();
    await page.getByRole('heading',{name:'次に見つける旅先'}).waitFor();
    await capture('exploration-collection');

    await page.goto(origin+'#avatar');
    await page.getByRole('button',{name:'服',exact:true}).tap();
    await page.getByRole('button',{name:'ボトムス',exact:true}).tap();
    await page.getByRole('button',{name:'青灰色の縫い目ズボン'}).tap();
    await page.getByRole('button',{name:'アウター',exact:true}).tap();
    await page.getByRole('button',{name:'赤茶の道具ベスト'}).tap();
    const preview=page.getByRole('img',{name:'選んだ旅人の全身'});
    await preview.evaluate(async element=>{
      const {travelerAssets}=await import('/traveler-art.js');
      await travelerAssets(element._avatar);
    });
    await capture('exploration-layered');
    await page.getByRole('button',{name:'できあがり'}).tap();
    await page.getByRole('link',{name:'模様替え'}).waitFor();
    const wardrobe=await page.evaluate(async()=> (await (await import('/storage.js')).read('world')).avatar.styleIds);
    assert.equal(wardrobe.bottom,'slate-stitch-trousers');
    assert.equal(wardrobe.outer,'cinnamon-tool-gilet');
    await page.goto(origin+'#decorate?item=field-map-lectern');
    const room=page.locator('[data-home-view]');
    await room.focus();
    await room.press('ArrowUp');
    await room.press('Enter');
    await page.getByText('旅の地図台を置きました。',{exact:true}).waitFor();
    await page.getByRole('button',{name:'配置を保存'}).tap();
    await page.getByRole('button',{name:'家具を使う'}).tap();
    await page.getByRole('button',{name:'旅の地図台',exact:true}).tap();
    await page.getByText('次の旅の地図をひらいた。',{exact:true}).waitFor();
    await capture('exploration-home');
    console.log('PASS municipality filter, atlas zoom, linked notebook, foreground movement, Kushimoto service, original craft, layered outfits and placed furniture.');
  }finally{await context.close();}
}
