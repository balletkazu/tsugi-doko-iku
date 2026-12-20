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
  const context=await browser.newContext({viewport:{width:Number(process.env.TEST_VIEWPORT_WIDTH??390),height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const capture=name=>process.env.ARTIFACT_DIR? page.screenshot({path:resolve(process.env.ARTIFACT_DIR,`keepsakes-${name}.png`),scale:'css',animations:'disabled'}):null;
  const fixtures={
    rakkyou:{entry:'table-second-tottori-rakkyou-jar',title:'砂丘のらっきょう漬けの透き瓶',place:'らっきょう漬け',pref:'JP-31',credit:/農林水産省 うちの郷土料理/,source:'https://www.maff.go.jp/j/keikaku/syokubunka/k_ryouri/search_menu/menu/rakkyou_zuke_tottori.html',activity:'ご当地の食事'},
    amamiMiki:{entry:'table-second-amami-miki-cup',title:'奄美のみきの白いひと杯',place:'奄美のみき',pref:'JP-46',credit:/農林水産省 うちの郷土料理/,source:'https://www.maff.go.jp/j/keikaku/syokubunka/k_ryouri/search_menu/menu/miki_kagoshima.html',activity:'ご当地の食事'},
    goshono:{entry:'culture-second-ichinohe',title:'御所野の土屋根の小さな家',place:'御所野遺跡',pref:'JP-03',city:'culture-second-ichinohe',credit:/縄文遺跡群世界遺産保存活用協議会/,source:'https://jomon-japan.jp/learn/jomon-sites/goshono'},
    nirayama:{entry:'culture-second-nirayama',title:'韮山の煉瓦炉と煙突の小景',place:'韮山反射炉',pref:'JP-22',city:'culture-second-izunokuni',credit:/伊豆の国市/,source:'https://www.city.izunokuni.shizuoka.jp/bunka_bunkazai/manabi/bunkazai/hansyaro/documents/hansyarotoha.html'},
    ryuo:{entry:'nature-second-three-rocks',title:'龍王峡の渓流重ね板',place:'龍王峡',pref:'JP-09',credit:/環境省 国立公園/,source:'https://www.env.go.jp/nature/nationalparks/list/nikko/spot/#PIN033'},
    myoken:{entry:'nature-second-elephant-coast',title:'天草の象に見える岩',place:'妙見浦の妙見岩',pref:'JP-43',credit:/環境省 国立公園/,source:'https://www.env.go.jp/nature/nationalparks/list/unzen-amakusa/spot/#PIN002'},
    oya:{entry:'oya-underground-stone-diorama',title:'大谷石の地下空間の小景',place:'大谷資料館',pref:'JP-09',credit:/大谷資料館/,source:'https://www.oya909.co.jp/'},
    fan:{entry:'kyoto-maple-folding-fan',title:'京の楓をひらく小扇',place:'京扇子',pref:'JP-26',credit:/伝統的工芸品産業振興協会/,source:'https://kougeihin.jp/craft/1411/',wear:true},
    shuttle:{entry:'ushikubi-silk-shuttle',title:'白峰の玉糸を運ぶ杼',place:'牛首紬',pref:'JP-17',credit:/伝統的工芸品産業振興協会/,source:'https://kougeihin.jp/craft/0118/'},
    ink:{entry:'nara-kneaded-ink-ball',title:'奈良の手揉みの墨玉',place:'奈良墨',pref:'JP-29',credit:/伝統的工芸品産業振興協会/,source:'https://kougeihin.jp/craft/10051/'},
    tono:{entry:'tono-kappa-pool-bridge',title:'カッパ淵を思う水辺の小景',place:'カッパ淵',pref:'JP-03',credit:/遠野市観光協会・遠野時間/,source:'https://tonojikan.jp/tourism/kappabuchi-pool/'},
    iwaizumi:{entry:'iwaizumi-blue-cave-model',title:'龍泉洞の青い地底湖',place:'龍泉洞',pref:'JP-03',credit:/岩泉町・龍泉洞/,source:'https://www.iwate-ryusendo.jp/'},
    sendai:{entry:'sendai-paper-streamers',title:'仙台の紙の吹き流し',place:'仙台七夕まつり',pref:'JP-04',credit:/仙台七夕まつり協賛会/,source:'https://www.sendaitanabata.com/'},
    imabari:{entry:'imabari-tidal-scroll',title:'島と潮の絵巻',place:'村上海賊ミュージアム',pref:'JP-38',credit:/今治市 村上海賊ミュージアム/,source:'https://www.city.imabari.ehime.jp/museum/suigun/'},
    karatsu:{entry:'karatsu-festival-fish',title:'唐津の赤い鯛の小車',place:'唐津くんちの曳山行事',pref:'JP-41',credit:/文化遺産オンライン/,source:'https://online.bunka.go.jp/heritages/detail/221914'},
    enamel:{entry:'owari-enamel-flower-pin',title:'尾張の七宝に着想を得た花の胸飾り',place:'尾張七宝',pref:'JP-23',credit:/伝統的工芸品産業振興協会/,source:'https://kougeihin.jp/craft/1410/',wear:true},
    higo:{entry:'higo-inlay-star-plaque',title:'肥後の金銀を入れた星の小板',place:'肥後象がん',pref:'JP-43',credit:/伝統的工芸品産業振興協会/,source:'https://kougeihin.jp/craft/0714/',wear:true},
    miyajima:{entry:'miyajima-woodgrain-rice-paddle',title:'宮島の木目を残した小さな杓子',place:'宮島細工',pref:'JP-34',credit:/伝統的工芸品産業振興協会/,source:'https://kougeihin.jp/craft/0629/'},
    yokote:{entry:'living-iburi-daikon',title:'横手の燻し大根の小盆',place:'いぶりがっこ',pref:'JP-05',credit:/農林水産省 うちの郷土料理/,source:'https://www.maff.go.jp/j/keikaku/syokubunka/k_ryouri/search_menu/menu/29_1_akita.html',activity:'ご当地の食事'},
    iya:{entry:'living-iya-buckwheat-grain-soup',title:'祖谷のそば米雑炊と穀粒',place:'そば米雑炊',pref:'JP-36',credit:/農林水産省 うちの郷土料理/,source:'https://www.maff.go.jp/j/keikaku/syokubunka/k_ryouri/search_menu/menu/44_1_tokushima.html',activity:'ご当地の食事'}
  };
  const {entry,title,place,pref,city,credit,source,wear,activity='観光'}=fixtures[process.env.TEST_KEEPSAKE??'iwaizumi'];
  await page.goto(`http://127.0.0.2:${server.address().port}/#activity?today=1&pref=${pref}`);
  await page.getByRole('button',{name:'旅を始める'}).tap();
  await page.waitForURL(/daytrip=/);
  const day=page.url();
  const id=new URLSearchParams(new URL(day).hash.split('?')[1]).get('daytrip');
  await page.getByRole('link',{name:'旅人を地図で見る'}).tap();
  if(city){
    await page.waitForURL(/#atlas\?/);
    const url=new URL(page.url()),params=new URLSearchParams(url.hash.slice('#atlas?'.length));
    params.set('city',city);
    url.hash='atlas?'+params;
    await page.goto(url.href);
  }
  const sight=page.locator('.region-entry').filter({hasText:place});
  await sight.scrollIntoViewIfNeeded();
  await sight.locator('img').evaluate(async image=>{
    await image.decode();
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
  });
  await capture('map');
  await sight.tap();
  await page.getByRole('heading',{name:title}).waitFor();
  assert.equal(new URLSearchParams(new URL(page.url()).hash.split('?')[1]).get('daytrip'),id);
  const creditLink=page.locator('.cabinet-shelves').getByRole('link',{name:credit});
  assert.equal(await creditLink.getAttribute('href'),source);
  await page.getByRole('heading',{name:title}).scrollIntoViewIfNeeded();
  await page.locator('.cabinet-shelves img').evaluate(image=>image.decode());
  if(process.env.ARTIFACT_DIR)await creditLink.scrollIntoViewIfNeeded();
  await capture('cabinet');
  await page.getByRole('link',{name:'訪れた体験を記録する'}).tap();
  assert.equal(await page.getByLabel('訪ねた場所').inputValue(),place);
  assert.equal(await page.getByLabel('都道府県',{exact:true}).inputValue(),pref);
  await page.getByRole('button',{name:activity,exact:true}).tap();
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
  if(process.env.ARTIFACT_DIR)await page.locator('#notice').waitFor({state:'hidden'});
  await capture('home');
  await page.getByRole('button',{name:'配置を保存'}).tap();
  await page.getByRole('heading',{name:'旅人の家'}).waitFor();
  if(wear){
    await page.goto(new URL('#avatar',page.url()).href);
    await page.getByRole('button',{name:'小物',exact:true}).tap();
    await page.getByRole('button',{name:'記念品',exact:true}).tap();
    await page.getByRole('button',{name:title,exact:true}).tap();
    await page.waitForFunction(()=>document.querySelector('[data-doll]')?._waitingForArt==='');
    await capture('wear');
    await page.getByRole('button',{name:'できあがり',exact:true}).tap();
    await page.getByRole('heading',{name:'旅人の家'}).waitFor();
    const pin=await page.evaluate(async()=>(await (await import('/storage.js')).read('world')).pin);
    assert.equal(pin,entry);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS mobile route keepsake from active trip to atlas, sourced cabinet, confirmed memory, and home placement.');
}finally{await browser?.close();server.close();}
