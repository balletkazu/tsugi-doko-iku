import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {atlasDiscoveries,findDiscoveries,municipalitiesFor} from '../public/atlas-data.js';
import {prefectures} from '../public/world-data.js';
import {verifyAtlasJourney} from './atlas-journey.browser.mjs';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright');
const dist=process.env.TEST_DIST?pathToFileURL(resolve(process.env.TEST_DIST)+sep):new URL('../dist/',import.meta.url);
const contentTypes={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png'};
const server=createServer(async (request,response)=>{
  const name=new URL(request.url,'http://localhost').pathname.slice(1)||'index.html';
  try{
    const file=new URL(name,dist);
    const body=await readFile(file);
    response.writeHead(200,{'Content-Type':contentTypes[extname(name)]??'application/octet-stream'});
    response.end(body);
  }catch{response.writeHead(404);response.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.2',resolve));
const origin=`http://127.0.0.2:${server.address().port}/`;
let browser;
try{
  assert.equal(prefectures.length,47);
  assert.equal(atlasDiscoveries.length,3000);
  assert.equal(municipalitiesFor(prefectures.map(item=>item.id)).length,1495);
  assert.ok(prefectures.every(pref=>findDiscoveries([pref.id]).length>0));
  assert.equal(new Set(atlasDiscoveries.map(({id})=>id)).size,atlasDiscoveries.length);
  assert.ok(atlasDiscoveries.every(place=>place.source?.startsWith('https://')&&place.coords.every(pair=>pair.every(Number.isFinite))));
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??undefined});
  const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3});
  const page=await mobile.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  let releaseRelief;
  const waitForRelief=new Promise(resolve=>{releaseRelief=resolve;});
  await page.route('**/assets/world/japan-relief.webp',async route=>{
    await waitForRelief;
    await route.continue();
  });
  const tile=await readFile(new URL('../public/assets/icon-192.png',import.meta.url));
  await page.route('https://cyberjapandata.gsi.go.jp/**',route=>route.fulfill({body:tile,contentType:'image/png'}));
  const capture=async name=>{
    if(process.env.ARTIFACT_DIR)await page.screenshot({path:`${process.env.ARTIFACT_DIR}/${name}.png`,scale:'css',animations:'disabled'});
  };
  await page.clock.setFixedTime(new Date('2026-04-12T08:30:00+09:00'));
  await page.goto(origin+'#atlas',{waitUntil:'domcontentloaded'});
  await page.getByRole('heading',{name:'日本地図',exact:true}).waitFor();
  assert.equal(await page.locator('#pref-choice option').count(),47);
  assert.equal(await page.getByRole('navigation',{name:'地方を選ぶ'}).getByRole('link').count(),9);
  const chart=page.locator('#japan-map');
  assert.equal(await chart.getAttribute('data-atlas-season'),'春');
  assert.equal(await chart.getAttribute('data-atlas-period'),'morning');
  assert.ok(Number(await chart.getAttribute('data-atlas-illustrated'))>=4);
  assert.equal(await chart.getAttribute('data-atlas-relief'),'unavailable');
  const terrainPixels=()=>chart.evaluate(canvas=>{
    const ctx=canvas.getContext('2d');
    const x=lon=>Math.round((lon-121.8)/25.4*canvas.width);
    const y=lat=>Math.round((46.8-lat)/23.4*canvas.height);
    // Sample the central mountains and an offshore patch in the Pacific.
    const sample=(west,south,east,north)=>Array.from(ctx.getImageData(x(west),y(north),x(east)-x(west),y(south)-y(north)).data);
    return {land:sample(137,35.8,138,36.8),water:sample(141,30,142,31)};
  });
  const withoutRelief=await terrainPixels();
  await capture('atlas-before-relief');
  releaseRelief();
  await page.locator('#japan-map[data-atlas-relief="visible"]').waitFor();
  const withRelief=await terrainPixels();
  assert.notDeepEqual(withRelief.land,withoutRelief.land);
  assert.deepEqual(withRelief.water,withoutRelief.water);
  await capture('atlas-national');
  const size=await chart.boundingBox();
  await chart.tap({position:{x:(138.7275-121.8)/25.4*size.width,y:((46.8-35.360833)/23.4-12/490)*size.height}});
  await page.getByRole('complementary',{name:'選んだ見どころ'}).getByText('富士山',{exact:true}).waitFor();
  await capture('atlas-fuji');
  await page.clock.setFixedTime(new Date('2026-10-12T21:00:00+09:00'));
  await page.goto(origin+'#atlas');
  await page.locator('#japan-map[data-atlas-season="秋"]').waitFor();
  assert.equal(await chart.getAttribute('data-atlas-season'),'秋');
  assert.equal(await chart.getAttribute('data-atlas-period'),'night');
  await capture('atlas-autumn-night');
  await page.getByRole('navigation',{name:'地方を選ぶ'}).getByText('近畿',{exact:true}).tap();
  await page.getByRole('navigation',{name:'近畿の都道府県'}).waitFor();
  await capture('atlas-kinki');
  const coastMarker=await chart.evaluate(async canvas=>{
    const {atlas}=await import('/world-map.js');
    const {atlasRegions,atlasPrefecturesFor,discoveryByKey}=await import('/atlas-data.js');
    const area=atlasRegions.find(region=>region.name==='近畿');
    const areaPrefs=atlasPrefecturesFor(area).map(pref=>pref.id);
    const sandbox=document.createElement('canvas');
    sandbox.width=600;sandbox.height=490;
    const {project}=atlas(sandbox,areaPrefs[0],()=>{},[],{area,areaPrefs});
    const [[lat,lon]]=discoveryByKey('national-park:ise-shima').coords;
    const [x,y]=project(lon,lat),view=canvas.getBoundingClientRect();
    return {x:x/600*view.width,y:(y-12)/490*view.height};
  });
  await chart.tap({position:coastMarker});
  const coast=page.getByRole('complementary',{name:'選んだ見どころ'});
  await coast.getByText('伊勢志摩国立公園',{exact:true}).waitFor();
  await capture('atlas-ise-shima');
  if(process.env.ARTIFACT_DIR){
    await coast.scrollIntoViewIfNeeded();
    await capture('atlas-ise-shima-details');
  }
  await page.getByRole('navigation',{name:'地方を選ぶ'}).getByText('近畿',{exact:true}).tap();
  await page.getByRole('navigation',{name:'近畿の都道府県'}).getByText('奈良県',{exact:true}).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('heading',{name:'奈良県',exact:true}).waitFor();
  await page.getByRole('button',{name:'見どころ検索'}).tap();
  assert.equal(await page.evaluate(()=>document.activeElement.id),'atlas-discover-heading');
  await page.getByRole('navigation',{name:'見どころの分野'}).getByRole('link',{name:'文化・遺産'}).tap();
  await page.getByRole('link',{name:'文化・遺産',exact:true}).and(page.locator('[aria-current=page]')).waitFor();
  const question=page.getByRole('searchbox',{name:'場所の名前'});
  await question.fill('法隆寺');
  await page.locator('#atlas-search').getByRole('button',{name:'探す'}).tap();
  await page.waitForURL(address=>new URLSearchParams(address.hash.split('?')[1]).get('q')==='法隆寺');
  await page.waitForFunction(()=>document.activeElement.id==='atlas-discover-heading');
  const result=page.locator('.atlas-spotlist li').filter({hasText:'法隆寺地域の仏教建造物'});
  await result.getByText('法隆寺地域の仏教建造物',{exact:true}).waitFor();
  assert.equal(await result.count(),1);
  await result.getByRole('link',{name:'地図で見る'}).tap();
  const selected=page.getByRole('complementary',{name:'選んだ見どころ'});
  await selected.getByText('法隆寺地域の仏教建造物').waitFor();
  await selected.scrollIntoViewIfNeeded();
  await capture('atlas-horyuji');
  await page.getByRole('link',{name:'実用地図',exact:true}).tap();
  await page.locator('.tile-widget canvas').waitFor();
  assert.match(page.url(),/spot=world-heritage%3Awh-660/u);
  await selected.getByRole('link',{name:'場所の詳細'}).tap();
  await page.getByRole('heading',{name:'法隆寺地域の仏教建造物',exact:true}).waitFor();
  await page.getByRole('link',{name:'一覧・指定範囲の出典（別のタブ）'}).waitFor();
  await page.goto(origin+'#atlas?pref=JP-25&region=1');
  await page.getByRole('heading',{name:'琵琶湖と近江の暮らし'}).waitFor();
  await capture('atlas-biwa');
  for(const width of [320,390,768,1280]){
    await page.setViewportSize({width,height:844});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow at '+width);
  }
  if(process.env.ARTIFACT_DIR){
    await page.setViewportSize({width:390,height:844});
    await page.clock.setFixedTime(new Date('2026-07-12T14:00:00+09:00'));
    await page.goto(origin+'#atlas?pref=JP-10&region=1');
    await page.getByRole('heading',{name:'群馬県',exact:true}).waitFor();
    await page.getByRole('button',{name:'絵地図を拡大'}).tap();
    await capture('atlas-tone-river');
  }
  const timings=await page.evaluate(async()=>{
    const {indexDiscoveries,atlasDiscoveries}=await import('/atlas-data.js');
    const {atlas}=await import('/world-map.js');
    const sourced=atlasDiscoveries.filter(point=>point.external);
    const canvas=document.createElement('canvas');canvas.width=600;canvas.height=490;
    const clock=(times,operation)=>{
      const values=Array.from({length:times},()=>{
        const start=performance.now();operation();return performance.now()-start;
      }).sort((a,b)=>a-b);
      return Number(values[Math.floor(values.length/2)].toFixed(2));
    };
    return [1000,10000,30000].map(count=>{
      const records=Array.from({length:count},(_,id)=>({...sourced[id%sourced.length],id:'test-'+id}));
      let index;
      const build=clock(9,()=>{index=indexDiscoveries(records);});
      const nationwide=clock(31,()=>index.find([],'water','滝'));
      const prefecture=clock(31,()=>index.find(['JP-01'],'',''));
      const keys=new Set(index.find([],'','').map(item=>item.id));
      if(keys.size!==count)throw Error('Incorrect fixture index');
      const render=clock(19,()=>atlas(canvas,'JP-01',()=>{},[],{discoveries:records.slice(0,180),terrainRoam:true}));
      return {count,build,nationwide,prefecture,render};
    });
  });
  console.log('Median milliseconds in Chromium',JSON.stringify(timings));
  await verifyAtlasJourney(browser,origin,errors,process.env.ARTIFACT_DIR);
  assert.deepEqual(errors,[]);
  console.log(`PASS 47 prefectures, 8 districts, ${atlasDiscoveries.length} sourced places, keyboard district selection, discovery search, representative point, practical map and original stamp source.`);
}finally{
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
}
