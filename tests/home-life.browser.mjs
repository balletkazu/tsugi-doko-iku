import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright');
const dist=process.env.TEST_DIST?pathToFileURL(resolve(process.env.TEST_DIST)+sep):new URL('../dist/',import.meta.url);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png'};
const server=createServer(async(req,res)=>{
  try{
    const path=new URL(req.url,'http://127.0.0.2').pathname.slice(1)||'index.html';
    const body=await readFile(new URL(path,dist));
    res.writeHead(200,{'Content-Type':types[extname(path)]??'application/octet-stream'});res.end(body);
  }catch{res.writeHead(404);res.end();}
});
await new Promise(ready=>server.listen(0,'127.0.0.2',ready));
const origin=`http://127.0.0.2:${server.address().port}/`;
let browser;
const errors=[],offsite=[];
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??undefined});
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:3});
  const page=await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',req=>{if(!req.url().startsWith(origin))offsite.push(req.url());});
  const status=page.locator('[data-house-status]');
  const story=page.locator('.house-dialogue');
  const talk=page.getByRole('button',{name:'旅人に話しかける'});
  const world=()=>page.evaluate(async()=>await (await import('/storage.js')).read('world'));
  const snap=async name=>{
    if(!process.env.ARTIFACT_DIR)return;
    await page.clock.runFor(200);
    await page.screenshot({path:`${process.env.ARTIFACT_DIR}/home-life-${name}.png`,scale:'css',animations:'disabled'});
  };
  await page.clock.install({time:new Date('2026-04-11T22:00:00Z')});
  await page.goto(origin+'#cottage');
  await status.getByText(/おはよう。/).waitFor();
  const initial=await world();
  await page.clock.runFor(11800);
  await status.getByText('旅の手帖をひらいて、出かける支度をしています。').waitFor();
  await page.locator('[data-house-routine=prepare]').waitFor();
  await snap('morning');
  await page.clock.runFor(7900);
  await status.waitFor({state:'hidden'});
  assert.equal(await page.locator('[data-house-routine]').count(),0);
  assert.deepEqual(await world(),initial);
  await page.clock.setSystemTime(new Date('2026-12-12T14:00:00Z'));
  await page.goto(origin+'#cottage/garden');
  await page.getByText('冬の夜',{exact:true}).waitFor();
  await page.clock.runFor(8200);
  await status.getByText('庭へ出て、静かな夜空を眺めています。').waitFor();
  await snap('garden');
  await page.setViewportSize({width:320,height:735});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.evaluate(async()=>{
    const {update}=await import('/storage.js'),now=Date.now();
    await update('world',(state={})=>({...state,dayTrips:[{id:'evening-trip',startedAt:now-60_000,endedAt:now-1000,steps:[]}],
      entries:[{id:'evening-entry',source:'self-confirmed',date:now-2000,activity:'walk',place:'潮風の歩道',dayTripId:'evening-trip'}]}));
  });
  await page.goto(origin+'#cottage');
  await page.reload();
  await status.getByText(/おかえり。 潮風の歩道/).waitFor();
  const saved=await world();
  await talk.tap();
  await story.getByRole('button',{name:'元気が出ない'}).tap();
  await story.getByRole('status').getByText(/何かしなくても、一緒にいられるよ。/).waitFor();
  assert.ok(await story.evaluate(el=>el.getBoundingClientRect().right<=innerWidth));
  await snap('quiet');
  await page.clock.runFor(8400);
  assert.equal(await page.locator('[data-house-routine]').count(),0);
  assert.deepEqual(await world(),saved);
  await story.getByRole('button',{name:'旅を思い出したい'}).tap();
  await story.getByRole('status').getByText(/潮風の歩道/).waitFor();
  assert.equal(await story.getByRole('link',{name:'この旅を振り返る'}).getAttribute('href'),'#activity?today=1&daytrip=evening-trip&album=1');
  await snap('return');
  await page.keyboard.press('Escape');
  assert.equal(await talk.getAttribute('aria-expanded'),'false');
  assert.equal(await talk.evaluate(el=>el===document.activeElement),true);
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await talk.tap();
  await story.getByRole('button',{name:'少し迷っている'}).tap();
  await story.getByRole('status').getByText(/ひと息ついてから考えよう/).waitFor();
  assert.deepEqual(await world(),saved);
  assert.deepEqual(offsite,[]);
  assert.deepEqual(errors,[]);
  console.log('PASS live home greeting, morning preparation, garden at night, interruptible activity, voluntary conversation, private homecoming and offline handling.');
}finally{
  await browser?.close();server.close();
}
