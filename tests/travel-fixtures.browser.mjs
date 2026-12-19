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
  const name=new URL(req.url,`http://${host}`).pathname.slice(1)||'index.html';
  try{
    const file=await readFile(new URL(name,dist));
    res.writeHead(200,{'Content-Type':types[extname(name)]??'application/octet-stream'}).end(file);
  }catch{res.writeHead(404).end();}
});
await new Promise(done=>server.listen(0,host,done));
const origin=`http://${host}:${server.address().port}/`;

let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  await context.addInitScript(()=>sessionStorage.setItem('tsugi-opening-seen','1'));
  const page=await context.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.clock.setFixedTime(new Date('2026-12-19T03:00:00Z'));
  const canvas=page.locator('[data-home-view]'),status=page.locator('[data-house-status]');
  const photo=async name=>{
    if(process.env.ARTIFACT_DIR){
      await page.locator('#notice').waitFor({state:'hidden'});
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
      await page.screenshot({path:join(process.env.ARTIFACT_DIR,`travel-fixture-${name}.png`),scale:'css',animations:'disabled'});
    }
  };
  const open=hash=>page.goto(origin+hash);
  async function place(id,name,x,y,wall=false){
    const control=page.locator(`[data-furnish="${id}"]`);
    await page.getByRole('searchbox',{name:'家具を探す'}).fill(name);
    await page.locator('.furniture-search').getByRole('button',{name:'探す'}).tap();
    await control.tap();
    const point=await canvas.evaluate(async(element,{x,y,wall})=>{
      const {homeAreas,homeProjection}=await import('/home-layout.js');
      const spec=homeAreas[element.closest('[data-homestead]').dataset.homestead],projection=homeProjection(spec);
      const {width,height}=element.getBoundingClientRect(),zoom=Math.max(height/projection.height,width/(projection.width*1.2));
      const [px,py]=wall?[projection.toPlane([x+.5,0])[0],projection.top*(.27+.52*(y+.5)/spec.height)]:projection.toPlane([x+.5,y+.5]);
      return {x:(px-projection.width/2)*zoom+width/2,y:(py-projection.height/2)*zoom+height/2};
    },{x,y,wall});
    await canvas.tap({position:point});
    await status.getByText(name+'を置きました。',{exact:true}).waitFor();
  }
  async function save(){
    await page.getByRole('button',{name:'配置を保存',exact:true}).tap();
    await page.getByRole('link',{name:'模様替え',exact:true}).waitFor();
  }
  async function use(name,line){
    await page.getByRole('button',{name:'家具を使う',exact:true}).tap();
    await page.getByRole('button',{name,exact:true}).tap();
    await status.getByText(line,{exact:true}).waitFor();
  }
  await open('#decorate');
  await place('rolled-map-stand','地図を広げた旅支度台',4,3);
  await place('postcard-display-rail','旅の絵はがき飾り',6,3,true);
  await save();
  await use('地図を広げた旅支度台','地図を広げ、次の旅で立ち寄りたい場所を眺めた。');
  await photo('room');
  await open('#decorate/garden');
  await place('rain-chain-barrel','雨だれを受ける木桶',6,4);
  await place('herb-waymarker-planter','道しるべの草花鉢',4,5);
  await save();
  await use('雨だれを受ける木桶','庭の木桶に、鎖からしずくが落ちる音を聴いた。');
  await photo('garden');
  const layout=await page.evaluate(async()=>(await (await import('/storage.js')).read('world')).homestead.items);
  assert.ok(layout.room.some(item=>item.kind==='postcard-display-rail'));
  assert.ok(layout.garden.some(item=>item.kind==='herb-waymarker-planter'));

  await open('#trip/new');
  await page.getByLabel('タイトル',{exact:true}).fill('手仕事と水辺の旅');
  await page.getByRole('button',{name:'保存する',exact:true}).tap();
  await page.getByRole('link',{name:'旅人と出かける',exact:true}).tap();
  await page.getByLabel('行き先の都道府県').selectOption('JP-23');
  await page.getByRole('button',{name:'旅を始める'}).tap();
  await page.getByRole('heading',{name:'愛知県',exact:true}).waitFor();
  const tripHash=new URL(page.url()).hash;
  const dayTripId=new URLSearchParams(tripHash.split('?')[1]).get('daytrip');
  assert.ok(dayTripId);

  for(const item of ['owari-enamel-flower-pin','kyoto-enamel-sail-frame','hachiman-boat','ine-boathouse']){
    await open('#cabinet?'+new URLSearchParams({item,daytrip:dayTripId}));
    await page.getByRole('link',{name:'訪れた体験を記録する'}).tap();
    await page.getByRole('button',{name:'観光',exact:true}).tap();
    await page.getByRole('button',{name:'記録を確認'}).tap();
    await page.getByRole('button',{name:'自分の体験として記録'}).tap();
    await page.waitForURL(/#memories\?event=/);
  }
  const earned=id=>page.locator(`[data-medal="${id}"]`);
  await open('#medals');
  await earned('enamel-light').getByRole('button',{name:'勲章を受け取る'}).waitFor();
  await earned('life-by-the-water').getByRole('button',{name:'勲章を受け取る'}).waitFor();
  assert.equal(await earned('two-prefecture-album').count(),0);
  await open(tripHash);
  await page.getByRole('button',{name:'今日の旅を閉じる'}).tap();
  await page.getByRole('heading',{name:'旅を振り返る',exact:true}).waitFor();
  await open('#medals');
  await earned('booklet-to-memory').getByRole('button',{name:'勲章を受け取る'}).waitFor();
  await earned('two-prefecture-album').getByRole('button',{name:'勲章を受け取る'}).tap();
  await earned('two-prefecture-album').getByRole('button',{name:'称号にする'}).tap();
  await earned('two-prefecture-album').getByRole('button',{name:'称号を外す',pressed:true}).waitFor();
  await earned('enamel-light').evaluate(node=>node.scrollIntoView({block:'start'}));
  await photo('medals');
  await earned('booklet-to-memory').evaluate(node=>node.scrollIntoView({block:'start'}));
  await photo('title');

  await page.setViewportSize({width:320,height:760});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
  await context.setOffline(true);
  await page.reload();
  await earned('two-prefecture-album').getByRole('button',{name:'称号を外す',pressed:true}).waitFor();
  await open('#cottage/garden');
  await use('道しるべの草花鉢','道しるべの足元に、小さな花が咲いていた。');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);
  console.log('PASS four original furnishings and four permanent travel medals from real journeys, including offline restore at 320px.');
}finally{
  await browser?.close();
  server.close();
}
