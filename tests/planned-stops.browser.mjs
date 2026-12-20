import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright');
const dist=process.env.TEST_DIST?pathToFileURL(resolve(process.env.TEST_DIST)+'/'):new URL('../dist/',import.meta.url);
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.webp':'image/webp','.png':'image/png'};
const server=createServer(async(req,res)=>{
  const name=new URL(req.url,'http://127.0.0.1').pathname.slice(1)||'index.html';
  try{
    const body=await readFile(new URL(name,dist));
    res.writeHead(200,{'Content-Type':types[extname(name)]??'application/octet-stream'}).end(body);
  }catch{res.writeHead(404).end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin=`http://127.0.0.1:${server.address().port}/`;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??undefined});
const targets=[{id:'wd:Q123146797',pref:'JP-29',name:'箱本館 「紺屋」'},
  {id:'national-park:yakushima',pref:'JP-46',name:'屋久島国立公園'}];
try{
  for(const width of [390,320]){
    const context=await browser.newContext({viewport:{width,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    const errors=[];
    const page=await context.newPage();
    page.on('pageerror',error=>errors.push(error.message));
    const capture=async(name,locator)=>{
      if(!process.env.ARTIFACT_DIR)return;
      await locator?.scrollIntoViewIfNeeded();
      await page.screenshot({path:resolve(process.env.ARTIFACT_DIR,`planned-stops-${width}-${name}.png`),scale:'css',animations:'disabled'});
    };
    for(const {id,pref,name} of targets){
      await page.goto(origin+'#atlas?'+new URLSearchParams({pref,region:'1',spot:id}));
      await page.getByRole('button',{name:name+'を立ち寄り候補に追加'}).tap();
      await page.getByRole('button',{name:name+'を候補から外す'}).waitFor();
    }
    await page.getByRole('link',{name:'立ち寄り候補を開く'}).tap();
    const queue=page.getByRole('region',{name:'立ち寄り候補'});
    assert.deepEqual(await queue.getByRole('listitem').getByRole('link').allTextContents(),targets.map(stop=>stop.name));
    await capture('atlas',queue);
    await queue.getByRole('link',{name:'候補からしおりを作る'}).tap();
    const title=page.getByLabel('タイトル',{exact:true});
    await title.fill('立ち寄りを考える旅');
    assert.equal(await page.getByRole('group',{name:'しおりに入れる立ち寄り候補'}).getByRole('checkbox',{checked:true}).count(),2);
    await page.getByRole('button',{name:'保存する',exact:true}).tap();
    await page.getByRole('heading',{name:'立ち寄りを考える旅'}).waitFor();
    const booklet=page.url();
    const stops=page.locator('.plan-stop-list');
    assert.deepEqual(await stops.getByRole('listitem').locator('strong').allTextContents(),targets.map(stop=>stop.name));
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await capture('booklet',stops);
    await stops.getByRole('link',{name:'行き方を調べる'}).first().tap();
    await page.waitForURL(/#pilot\?area=koriyama&destination=koriyama-konya/);
    await page.getByRole('button',{name:'経路を検索'}).waitFor();
    assert.equal(await page.getByLabel('目的地',{exact:true}).inputValue(),'kingyobus/3_0');
    await capture('transport',page.getByRole('heading',{level:1}));
    await page.goto(booklet);
    await stops.getByRole('link',{name:'行き方を調べる'}).last().tap();
    assert.equal(await page.getByLabel('目的地',{exact:true}).inputValue(),targets[1].name);
    await page.goto(booklet);
    await page.getByRole('link',{name:'編集する'}).tap();
    await page.getByRole('checkbox',{name:targets[1].name,exact:false}).uncheck();
    await page.getByRole('button',{name:'変更を保存する'}).tap();
    await stops.waitFor();
    assert.deepEqual(await stops.locator('strong').allTextContents(),[targets[0].name]);
    await page.goto(origin+'#atlas?show=saved');
    await queue.getByRole('button',{name:targets[0].name+'を候補から外す'}).tap();
    await queue.getByRole('button',{name:targets[0].name+'を候補から外す'}).waitFor({state:'detached'});
    assert.equal(await queue.getByRole('listitem').count(),1);
    const game=await page.evaluate(async()=>await (await import('/storage.js')).read('world'));
    assert.deepEqual(game.planStops,[{id:targets[1].id,pref:targets[1].pref}]);
    assert.equal((game.entries??[]).length,0);
    assert.equal((game.dayTrips??[]).length,0);
    await page.goto(booklet);
    await page.getByRole('link',{name:'旅人と出かける'}).tap();
    assert.equal(await page.getByLabel('行き先の都道府県',{exact:false}).inputValue(),targets[0].pref);
    await page.getByRole('button',{name:'旅を始める'}).tap();
    await page.getByText('手帖で選んだ行き先',{exact:false}).waitFor();
    assert.equal((await page.evaluate(async()=>await (await import('/storage.js')).read('world'))).dayTrips[0].origin.spot,targets[0].id);
    assert.deepEqual(errors,[]);
    await context.close();
  }
  console.log('PASS ordered map candidates → local booklet → timetable or destination field, separate from confirmed travel (390px + 320px).');
}finally{await browser.close();server.close();}
