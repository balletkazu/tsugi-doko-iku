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
  for(const {name,pref,heading,suffix,mask,end,narrow,date='2026-12-14',time='10:00',fare,onlyStops,walkLimit} of [
    {name:'海王丸パーク',pref:'JP-16',heading:'高岡・射水で行き方を探す',suffix:'manyosen',mask:1,end:'10:47',narrow:false},
    {name:'木場潟公園',pref:'JP-17',heading:'小松市で行き方を探す',suffix:'komatsu',mask:2,end:'11:54',narrow:true},
    {name:'箱本館 「紺屋」',pref:'JP-29',heading:'大和郡山市で行き方を探す',suffix:'koriyama',mask:2,end:'11:21',narrow:true,
      date:'2026-12-21',time:'10:30',fare:200,onlyStops:true,walkLimit:'0'},
    {name:'乳頭温泉郷',pref:'JP-05',heading:'田沢湖地区で行き方を探す',suffix:'tazawako',mask:2,end:'11:27',narrow:false,
      date:'2026-12-21',time:'10:30',walkLimit:'0'}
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
    await page.getByLabel('日付',{exact:true}).fill(date);
    await page.getByLabel('出発時刻（日本時間）',{exact:true}).fill(time);
    if(walkLimit)await page.getByLabel('分単位で設定（0〜180分）').fill(walkLimit);
    await page.getByRole('button',{name:'経路を検索',exact:true}).tap();
    const result=page.locator(`article.pilot-result[data-modes="${mask}"]`).first();
    await result.waitFor();
    assert.match(await result.innerText(),new RegExp(end));
    await result.getByText(fare?`収録運賃の合計 ${fare}円`:'運賃の全区間分は収録されていません',{exact:!fare}).waitFor();
    await page.getByText(onlyStops?'形状が未収録の区間は両端の地点のみ。徒歩時間は概算です。':'路線と収録済みの徒歩経路を表示しています。徒歩時間は概算です。').waitFor();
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
    await page.reload();
    await page.getByRole('heading',{name:name+'への旅',exact:true}).waitFor();
    await page.getByText('乗り降りと徒歩を見る',{exact:true}).tap();
    await page.locator('.saved-journey').getByText(fare?`収録運賃 ${fare}円（割引等は未反映）`:'全区間の運賃は未収録',{exact:true}).waitFor();
    await page.getByText('乗り降りと徒歩を見る',{exact:true}).tap();
    await page.getByText('保存した経路を地図で見る',{exact:true}).tap();
    await page.locator('[data-saved-journey-map] canvas').waitFor();
    await page.getByText(onlyStops?'形状が未収録の区間は両端の地点のみ表示します。徒歩は概算です。':'収録時の路線と徒歩経路です。徒歩は概算です。').waitFor();
    await page.locator('#notice').waitFor({state:'hidden'});
    if(process.env.TEST_LIVE_GEODATA)await page.waitForLoadState('networkidle');
    await capture('saved');
    await page.getByRole('link',{name:'この条件で検索し直す'}).tap();
    await page.getByRole('heading',{name:heading,exact:true}).waitFor();
    assert.equal(await page.getByLabel('日付',{exact:true}).inputValue(),date);
    if(suffix==='manyosen'){
      await page.getByRole('navigation',{name:'乗換案内の地域'}).getByRole('link',{name:'高岡・射水'}).tap();
      const from=page.getByLabel('出発地',{exact:true});
      const to=page.getByLabel('目的地',{exact:true});
      assert.match(await from.locator('option[value="manyosen/1_01"]').textContent(),/次は片原町/);
      const towardTakaoka=await from.locator('option[value="manyosen/1_02"]').textContent();
      assert.match(towardTakaoka,/次は高岡駅/);
      await from.selectOption({label:towardTakaoka});
      await to.selectOption('manyosen/0_01');
      await page.getByLabel('日付',{exact:true}).fill('2026-12-14');
      await page.getByLabel('出発時刻（日本時間）',{exact:true}).fill('10:00');
      await page.getByLabel('分単位で設定（0〜180分）').fill('0');
      await page.locator('#pilot-form').scrollIntoViewIfNeeded();
      await capture('return-platform');
      await page.getByRole('button',{name:'経路を検索',exact:true}).tap();
      const returnRoute=page.locator('article.pilot-result[data-modes="1"]').first();
      await returnRoute.waitFor();
      assert.match(await returnRoute.innerText(),/10:06発 末広町.*10:09着 高岡駅/s);
      assert.match(await returnRoute.innerText(),/10:00以降 · 10:09着.*待ち時間込み 約9分/s);
      await capture('return-route');
      await returnRoute.getByRole('button',{name:'この経路をしおりに保存'}).tap();
      await page.getByRole('heading',{name:'高岡駅への旅',exact:true}).waitFor();
      await page.getByText(/10:00以降 · 10:09着 · 徒歩 約0分/).waitFor();
      await page.getByText('乗り降りと徒歩を見る',{exact:true}).tap();
      await page.locator('#notice').waitFor({state:'hidden'});
      await capture('return-saved');
      await page.getByRole('link',{name:'この条件で検索し直す'}).tap();
      assert.equal(await from.inputValue(),'manyosen/1_02');
    }
    assert.deepEqual(errors,[]);
    await context.close();
  }
  console.log('PASS Manyosen, Komatsu, Yamatokoriyama and Tazawako atlas to real timetables and saved itineraries.');
}finally{await browser?.close();server.close();}
