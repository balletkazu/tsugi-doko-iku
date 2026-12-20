import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {extname,join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const host='127.0.0.2';
const dist=process.env.TEST_DIST?pathToFileURL(resolve(process.env.TEST_DIST)+'/'):new URL('../dist/',import.meta.url);
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.webp':'image/webp','.png':'image/png'};
const server=createServer(async(req,res)=>{
  const name=new URL(req.url,'http://127.0.0.2').pathname.slice(1)||'index.html';
  try{
    const body=await readFile(new URL(name,dist));
    res.writeHead(200,{'Content-Type':types[extname(name)]??'application/octet-stream'});res.end(body);
  }catch{res.writeHead(404);res.end();}
});
await new Promise(resolve=>server.listen(0,host,resolve));
const origin=`http://${host}:${server.address().port}/`;
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  const phone=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const page=await phone.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const medals=await page.goto(origin+'#medals');
  assert.ok(medals.ok());
  const award=id=>page.locator(`[data-medal="${id}"]`);
  const ids=['stone-and-water','lives-by-the-water','festival-colors','regional-tables'];
  for(const id of ids)assert.equal(await award(id).count(),0);

  async function record(id,activity,awardId){
    await page.goto(origin+'#cabinet?'+new URLSearchParams({item:id}));
    await page.getByRole('link',{name:'訪れた体験を記録する'}).tap();
    await page.getByRole('button',{name:activity,exact:true}).tap();
    await page.getByRole('button',{name:'記録を確認'}).tap();
    await page.getByRole('button',{name:'自分の体験として記録'}).tap();
    await page.waitForURL(/#memories\?event=/);
    const entry=await page.evaluate(async()=>(await (await import('/storage.js')).read('world')).entries[0]);
    assert.ok(entry.finds.includes(id));
    if(!awardId)return;
    await page.getByRole('link',{name:'届いた勲章を見る'}).tap();
    await award(awardId).getByRole('button',{name:'勲章を受け取る'}).waitFor();
  }
  await record('nature-folio-boulder','自然観察','stone-and-water');
  await record('nature-folio-horseshoe','自然観察','lives-by-the-water');
  await record('karatsu-festival-fish','観光','festival-colors');
  await record('hachinohe-ichigoni-bowl','ご当地の食事');
  await record('watari-harako-rice-box','ご当地の食事','regional-tables');
  for(const id of ids)assert.equal(await award(id).count(),1);
  await award('festival-colors').getByRole('button',{name:'勲章を受け取る'}).tap();
  await award('festival-colors').getByRole('button',{name:'称号にする'}).tap();
  await award('festival-colors').getByRole('button',{name:'称号を外す',pressed:true}).waitFor();
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await phone.setOffline(true);
  await page.reload();
  await award('festival-colors').getByRole('button',{name:'称号を外す',pressed:true}).waitFor();
  if(process.env.ARTIFACT_DIR){
    await award('stone-and-water').scrollIntoViewIfNeeded();
    await page.evaluate(()=>document.querySelector('[data-medal="stone-and-water"]').scrollIntoView({block:'start'}));
    await page.screenshot({path:join(process.env.ARTIFACT_DIR,'regional-medals-phone.png'),scale:'css'});
    await award('regional-tables').scrollIntoViewIfNeeded();
    await page.screenshot({path:join(process.env.ARTIFACT_DIR,'regional-medals-title.png'),scale:'css'});
  }
  await page.setViewportSize({width:320,height:760});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);
  console.log('PASS four regional medals from confirmed activities, title selection, narrow viewport, and offline restoration.');
}finally{
  await browser?.close();
  server.close();
}
