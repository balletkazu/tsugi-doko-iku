import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright');
const dist=process.env.TEST_DIST?pathToFileURL(resolve(process.env.TEST_DIST)+sep):new URL('../dist/',import.meta.url);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png'};
const server=createServer(async(request,response)=>{
  const name=new URL(request.url,'http://localhost').pathname.slice(1)||'index.html';
  try{
    const bytes=await readFile(new URL(name,dist));
    response.writeHead(200,{'Content-Type':types[extname(name)]??'application/octet-stream'});
    response.end(bytes);
  }catch{response.writeHead(404);response.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.2',resolve));
const origin=`http://127.0.0.2:${server.address().port}/`;
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??undefined});
  for(const {name,pref,heading,suffix,mask,end,narrow} of [
    {name:'海王丸パーク',pref:'JP-16',heading:'高岡・射水で行き方を探す',suffix:'manyosen',mask:1,end:'10:47',narrow:false},
    {name:'木場潟公園',pref:'JP-17',heading:'小松市で行き方を探す',suffix:'komatsu',mask:2,end:'11:54',narrow:true}
  ]){
    const context=await browser.newContext({viewport:{width:narrow?320:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3,reducedMotion:'reduce'});
    const page=await context.newPage(),errors=[];
    const tiles=new Set();
    page.on('pageerror',error=>errors.push(error.message));
    page.on('response',response=>{
      if(response.ok()&&response.url().startsWith('https://cyberjapandata.gsi.go.jp/'))tiles.add(response.url());
    });
    if(!process.env.TEST_LIVE_GEODATA)await page.route('https://cyberjapandata.gsi.go.jp/**',route=>route.abort());
    await page.goto(origin+'#atlas?pref='+pref+'&region=1');
    const place=page.locator('.toyama-destinations li').filter({hasText:name});
    await place.getByRole('link',{name:'行き方を探す',exact:true}).tap();
    await page.getByRole('heading',{name:heading,exact:true}).waitFor();
    await page.getByRole('heading',{name,exact:true}).waitFor();
    await page.getByLabel('日付',{exact:true}).fill('2026-12-14');
    await page.getByLabel('出発時刻（日本時間）',{exact:true}).fill('10:00');
    await page.getByRole('button',{name:'経路を検索',exact:true}).tap();
    const result=page.locator(`article.pilot-result[data-modes="${mask}"]`).first();
    await result.waitFor();
    assert.match(await result.innerText(),new RegExp(end));
    await result.getByText('運賃の全区間分は収録されていません').waitFor();
    await page.getByText('路線と収録済みの徒歩経路を表示しています。徒歩時間は概算です。').waitFor();
    const capture=async subject=>{
      if(process.env.ARTIFACT_DIR)await page.screenshot({path:resolve(process.env.ARTIFACT_DIR,`hokuriku-${suffix}-${subject}.png`),scale:'css',animations:'disabled'});
    };
    await page.locator('#pilot-results').scrollIntoViewIfNeeded();
    if(process.env.TEST_LIVE_GEODATA){
      await page.waitForLoadState('networkidle');
      assert.ok(tiles.size>0);
    }
    await capture('route');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await result.getByRole('button',{name:'この経路をしおりに保存'}).tap();
    await page.getByRole('heading',{name:name+'への旅',exact:true}).waitFor();
    await page.getByText('保存した経路を地図で見る',{exact:true}).tap();
    await page.locator('[data-saved-journey-map] canvas').waitFor();
    await page.locator('#notice').waitFor({state:'hidden'});
    if(process.env.TEST_LIVE_GEODATA)await page.waitForLoadState('networkidle');
    await capture('saved');
    await page.getByRole('link',{name:'この条件で検索し直す'}).tap();
    await page.getByRole('heading',{name:heading,exact:true}).waitFor();
    assert.equal(await page.getByLabel('日付',{exact:true}).inputValue(),'2026-12-14');
    assert.deepEqual(errors,[]);
    await context.close();
  }
  console.log('PASS Hokuriku atlas to Manyosen and Komatsu schedules, real routes, saved itinerary and reopened dated search.');
}finally{await browser?.close();server.close();}
