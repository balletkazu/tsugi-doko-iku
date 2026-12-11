import assert from 'node:assert/strict';
import {join} from 'node:path';

export async function verifyCompanionExchange(browser,origin,errors){
  const options={viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,reducedMotion:'reduce'};
  const senderContext=await browser.newContext(options);
  const recipientContext=await browser.newContext({...options,viewport:{width:320,height:720}});
  try{
    const sender=await senderContext.newPage();
    const recipient=await recipientContext.newPage();
    const loadWorld=page=>page.evaluate(async()=>await (await import('/storage.js')).read('world'));
    const checkWidth=async page=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    const capture=async (page,file)=>{
      if(process.env.ARTIFACT_DIR){
        await page.locator('#notice').waitFor({state:'hidden'});
        await page.screenshot({path:join(process.env.ARTIFACT_DIR,file+'.png'),scale:'css',animations:'disabled'});
      }
    };
    for(const page of [sender,recipient]){
      page.setDefaultTimeout(12000);
      page.on('pageerror',error=>errors.push(error.message));
      await page.clock.setFixedTime(new Date('2026-12-10T15:03:00Z'));
    }
    for(const page of [sender,recipient])await page.addInitScript(()=>{
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async value=>{window.copiedInvite=value;}}});
    });
    await sender.goto(origin+'?private=query#companions');
    assert.equal(await sender.getByLabel('出発日（日本時間）').inputValue(),'2026-12-11');
    await sender.getByLabel('都道府県',{exact:true}).selectOption('JP-26');
    await sender.getByLabel('旅の目的').selectOption('craft');
    await sender.getByRole('button',{name:'旅のリンクを作る'}).tap();
    const field=sender.getByLabel('相手に渡すリンク');
    const shareUrl=await field.inputValue();
    assert.match(shareUrl,/\/#companions\?invite=1\.[a-f0-9-]+\.2026-12-11\.JP-26\.craft$/);
    assert.equal(new URL(shareUrl).search,'');
    await sender.getByRole('button',{name:'リンクをコピー'}).tap();
    assert.equal(await sender.evaluate(()=>window.copiedInvite),shareUrl);
    await checkWidth(sender);
    await capture(sender,'companion-exchange-sender');

    await recipient.goto(shareUrl);
    await recipient.getByRole('heading',{name:'旅の誘いが届きました'}).waitFor();
    assert.equal(await loadWorld(recipient),undefined);
    await checkWidth(recipient);
    await capture(recipient,'companion-exchange-receiver');
    await recipient.getByRole('button',{name:'手帖に予定を保存'}).tap();
    await recipient.getByRole('heading',{name:'手帖に置いた旅の予定'}).waitFor();
    const saved=await loadWorld(recipient),trip=saved.companions.sharedTrips[0];
    assert.equal(trip.direction,'received');
    assert.equal(saved.entries,undefined);
    assert.equal(saved.localFinds,undefined);
    assert.equal(saved.economy,undefined);
    await recipient.goto(shareUrl);
    await recipient.getByRole('heading',{name:'手帖に置いた旅の予定'}).waitFor();
    assert.equal((await loadWorld(recipient)).companions.sharedTrips.length,1);
    assert.equal((await loadWorld(sender)).companions.sharedTrips[0].replies,undefined);
    await recipient.getByRole('button',{name:'参加する予定'}).tap();
    const firstReply=await recipient.getByLabel('相手に返すリンク').inputValue();
    assert.match(firstReply,/\/#companions\?reply=1\.[a-f0-9-]+\.2026-12-11\.JP-26\.craft\.[a-f0-9-]+\.1\.join$/);
    await recipient.getByRole('button',{name:'返信リンクをコピー'}).tap();
    assert.equal(await recipient.evaluate(()=>window.copiedInvite),firstReply);
    await checkWidth(recipient);
    await capture(recipient,'companion-reply-compose');
    await sender.goto(firstReply);
    await sender.getByRole('heading',{name:'旅の返事が届きました'}).waitFor();
    assert.equal((await loadWorld(sender)).companions.sharedTrips[0].replies,undefined);
    await capture(sender,'companion-reply-preview');
    await sender.getByRole('button',{name:'返事を手帖に保存'}).tap();
    await sender.getByRole('list',{name:'受け取った返事'}).getByText('参加する予定').waitFor();
    await recipient.getByRole('button',{name:'今回は見送る'}).tap();
    await recipient.waitForFunction(()=>document.querySelector('[data-exchange-reply]')?.value.endsWith('.2.skip'));
    const newerReply=await recipient.getByLabel('相手に返すリンク').inputValue();
    await sender.goto(newerReply);
    await sender.getByRole('button',{name:'返事を手帖に保存'}).tap();
    await sender.getByRole('list',{name:'受け取った返事'}).getByText('今回は見送る').waitFor();
    assert.equal((await loadWorld(sender)).companions.sharedTrips[0].replies.length,1);
    await sender.goto(firstReply);
    await sender.getByRole('heading',{name:'新しい返事を保存済みです'}).waitFor();
    assert.equal(await sender.getByRole('button',{name:'返事を手帖に保存'}).count(),0);
    await sender.getByRole('link',{name:'元の旅の予定へ'}).tap();
    await sender.getByText('この端末の予定の整理',{exact:true}).tap();
    await sender.getByRole('button',{name:'予定を非表示にする'}).tap();
    await sender.getByRole('heading',{name:'非表示にした旅の予定'}).waitFor();
    await sender.goto(newerReply);
    await sender.getByRole('heading',{name:'この返事は保留しました'}).waitFor();
    await sender.getByRole('link',{name:'おとも旅へ'}).tap();
    await sender.getByText('非表示の予定（1件）',{exact:true}).tap();
    await sender.locator('.exchange-manage li a').tap();
    await sender.getByRole('button',{name:'予定を一覧に戻す'}).tap();
    await sender.getByRole('list',{name:'受け取った返事'}).getByText('今回は見送る').waitFor();
    await recipient.getByRole('link',{name:'自分の体験を記録'}).tap();
    assert.equal(await recipient.getByLabel('訪問日').inputValue(),'2026-12-11');
    assert.equal(await recipient.getByLabel('都道府県',{exact:true}).inputValue(),'JP-26');
    await recipient.getByRole('button',{name:'アート鑑賞'}).tap();
    await recipient.getByLabel('訪ねた場所').fill('前庭の展示室');
    await recipient.getByLabel('思い出のひとこと').fill('壁の色と木の香りを覚えている。');
    await recipient.getByRole('button',{name:'記録を確認'}).tap();
    await recipient.getByRole('button',{name:'自分の体験として記録'}).tap();
    await recipient.getByText('壁の色と木の香りを覚えている。').waitFor();
    const entry=(await loadWorld(recipient)).entries[0];
    assert.equal(entry.sharedTripId,trip.id);
    assert.equal(entry.source,'self-confirmed');
    assert.equal((await loadWorld(sender)).entries,undefined);
    await recipient.getByRole('link',{name:'おとも旅の予定へ'}).tap();
    await recipient.getByRole('link',{name:'前庭の展示室'}).waitFor();
    await checkWidth(recipient);
    await capture(recipient,'companion-exchange-memory');
    await recipient.getByRole('link',{name:'この地域の地図'}).tap();
    await recipient.getByRole('heading',{name:'日本地図'}).waitFor();

    await recipient.goto(new URL('#memories?'+new URLSearchParams({entry:entry.id}),origin).href);
    await recipient.getByRole('link',{name:'旅の絵はがきを作る'}).tap();
    await recipient.getByRole('heading',{name:'旅の絵はがきを作る'}).waitFor();
    await recipient.locator('[data-postcard-preview] img').evaluate(img=>img.decode());
    await checkWidth(recipient);
    await capture(recipient,'journey-postcard-compose');
    await recipient.getByLabel('京都府',{exact:true}).check();
    await recipient.getByLabel('絵柄',{exact:true}).selectOption('maple');
    await recipient.getByRole('button',{name:'この内容で共有リンクを作る'}).tap();
    const cardUrl=await recipient.getByLabel('絵はがきの共有リンク').inputValue();
    assert.match(cardUrl,/\/#companions\?postcard=1\.[a-f0-9-]+\.maple\.JP-26\.\.$/);
    await recipient.getByRole('button',{name:'リンクをコピー'}).tap();
    assert.equal(await recipient.evaluate(()=>window.copiedInvite),cardUrl);
    await recipient.getByLabel('アート鑑賞',{exact:true}).check();
    assert.equal(await recipient.getByLabel('絵はがきの共有リンク').isVisible(),false);
    await recipient.getByRole('button',{name:'この内容で共有リンクを作る'}).tap();
    const revisedCardUrl=await recipient.getByLabel('絵はがきの共有リンク').inputValue();
    assert.notEqual(new URL(revisedCardUrl).hash.split('.')[1],new URL(cardUrl).hash.split('.')[1]);

    await sender.goto(cardUrl);
    await sender.getByRole('heading',{name:'旅の絵はがきが届きました'}).waitFor();
    await sender.locator('.journey-postcard img').evaluate(img=>img.decode());
    assert.equal((await loadWorld(sender)).companions.postcards,undefined);
    assert.equal(await sender.getByText('前庭の展示室').count(),0);
    await checkWidth(sender);
    await capture(sender,'journey-postcard-incoming');
    await sender.getByRole('button',{name:'便りをこの端末に保存'}).tap();
    await sender.getByRole('heading',{name:'手帖に置いた絵はがき'}).waitFor();
    assert.equal((await loadWorld(sender)).companions.postcards[0].pref,'JP-26');
    assert.equal((await loadWorld(sender)).entries,undefined);
    assert.equal((await loadWorld(sender)).economy,undefined);
    await sender.getByText('この便りの整理',{exact:true}).tap();
    await sender.getByRole('button',{name:'この便りを非表示にする'}).tap();
    await sender.getByRole('heading',{name:'この便りを非表示にしています'}).waitFor();
    await sender.goto(cardUrl);
    await sender.getByRole('heading',{name:'この便りを非表示にしています'}).waitFor();
    assert.equal(await sender.getByText('京都府',{exact:true}).count(),0);
    await sender.getByRole('button',{name:'この便りを表示する'}).tap();
    await sender.getByRole('heading',{name:'手帖に置いた絵はがき'}).waitFor();
    await sender.getByText('この便りの整理',{exact:true}).tap();
    await sender.getByRole('button',{name:'この便りを手帖から外す'}).tap();
    await sender.getByRole('heading',{name:'受け取った絵はがき'}).waitFor();
    assert.equal((await loadWorld(sender)).companions.postcards.length,0);
  }finally{
    await senderContext.close();
    await recipientContext.close();
  }
  console.log('PASS private invitation, reply, and real journey postcard links in separate 390px and 320px browsers, explicit consent, revisions, local visibility, personal diary and atlas links.');
}
