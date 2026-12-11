import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright');
const dist=process.env.TEST_DIST?pathToFileURL(resolve(process.env.TEST_DIST)+'/'):new URL('../dist/',import.meta.url);
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.webp':'image/webp','.png':'image/png'};
const server=createServer(async(req,res)=>{
  const name=new URL(req.url,'http://127.0.0.2').pathname.slice(1)||'index.html';
  try{
    const body=await readFile(new URL(name,dist));
    res.writeHead(200,{'Content-Type':types[extname(name)]??'application/octet-stream'});res.end(body);
  }catch{res.writeHead(404);res.end();}
});

await new Promise(resolve=>server.listen(0,'127.0.0.2',resolve));
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??undefined});
  const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const capture=name=>process.env.ARTIFACT_DIR? page.screenshot({path:resolve(process.env.ARTIFACT_DIR,`keepsakes-${name}.png`),scale:'css',animations:'disabled'}):null;
  const entry='iwaizumi-blue-cave-model';
  const title='龍泉洞の青い地底湖';
  await page.goto(`http://127.0.0.2:${server.address().port}/#activity?today=1&pref=JP-03`);
  await page.getByRole('button',{name:'旅を始める'}).tap();
  await page.waitForURL(/daytrip=/);
  const day=page.url();
  const id=new URLSearchParams(new URL(day).hash.split('?')[1]).get('daytrip');
  await page.getByRole('link',{name:'旅人を地図で見る'}).tap();
  const cove=page.getByRole('link',{name:/龍泉洞/});
  await cove.scrollIntoViewIfNeeded();
  await cove.locator('img').evaluate(image=>image.decode());
  await capture('map');
  await cove.tap();
  await page.getByRole('heading',{name:title}).waitFor();
  assert.equal(new URLSearchParams(new URL(page.url()).hash.split('?')[1]).get('daytrip'),id);
  assert.equal(await page.getByRole('link',{name:/岩泉町・龍泉洞/}).getAttribute('href'),'https://www.iwate-ryusendo.jp/');
  await page.getByRole('heading',{name:title}).scrollIntoViewIfNeeded();
  await page.locator('.cabinet-shelves img').evaluate(image=>image.decode());
  await capture('cabinet');
  await page.getByRole('link',{name:'訪れた体験を記録する'}).tap();
  assert.equal(await page.getByLabel('訪ねた場所').inputValue(),'龍泉洞');
  assert.equal(await page.getByLabel('都道府県',{exact:true}).inputValue(),'JP-03');
  await page.getByRole('button',{name:'観光',exact:true}).tap();
  await page.getByRole('button',{name:'記録を確認',exact:true}).tap();
  await page.getByRole('button',{name:'自分の体験として記録'}).tap();
  await page.getByText(`${title}が図鑑に届きました。`).waitFor();
  const memory=await page.evaluate(async()=>(await (await import('/storage.js')).read('world')).entries[0]);
  assert.equal(memory.dayTripId,id);
  assert.deepEqual(memory.reward.finds,[entry]);
  await page.getByRole('link',{name:'家に飾る',exact:true}).tap();
  const stage=page.locator('[data-home-view]');
  await stage.waitFor();await stage.focus();await stage.press('ArrowLeft');await stage.press('ArrowUp');await stage.press('Enter');
  await page.getByText(`${title}を置きました。`).waitFor();
  await capture('home');
  await page.getByRole('button',{name:'配置を保存'}).tap();
  await page.getByRole('heading',{name:'旅人の家'}).waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS mobile route keepsake from active trip to atlas, sourced cabinet, confirmed memory, and home placement.');
}finally{await browser?.close();server.close();}
