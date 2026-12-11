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
      if(process.env.ARTIFACT_DIR)await page.screenshot({path:join(process.env.ARTIFACT_DIR,file+'.png'),scale:'css',animations:'disabled'});
    };
    for(const page of [sender,recipient]){
      page.setDefaultTimeout(12000);
      page.on('pageerror',error=>errors.push(error.message));
      await page.clock.setFixedTime(new Date('2026-12-10T15:03:00Z'));
    }
    await sender.addInitScript(()=>{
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
  }finally{
    await senderContext.close();
    await recipientContext.close();
  }
  console.log('PASS a private, timezone-aware invitation across separate browsers, explicit consent, no visit at acceptance, personal diary and atlas links at 390px and 320px.');
}
