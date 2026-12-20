import {compileEditions} from './regional-index.js';
import {editionArt as firstArt} from './wardrobe-guides.js';
import {kinkiItems,kinkiTowns,kinkiNames,kinkiArt} from './regional-kinki.js';
import {nationalItems,nationalTowns,nationalEditionNames,nationalArt} from './regional-national.js';
import {alpsItems,alpsTowns,alpsNames,alpsArt} from './regional-alps.js';
import {continuityItems,continuityTowns,continuityNames,continuityArt} from './regional-continuity.js';
import {terrainItems,terrainTowns,terrainNames,terrainArt} from './regional-terrains.js';
import {routeKeepsakeItems,routeKeepsakeTowns,routeKeepsakeNames,routeKeepsakeArt} from './regional-routes.js';
import {workshopItems,workshopTowns,workshopNames,workshopArt} from './regional-workshops.js';
import {heritageItems,heritageTowns,heritageNames,heritageArt} from './regional-heritage.js';
import {cultureItems,cultureTowns,cultureNames,cultureArt} from './regional-culture-folio.js';
import {natureFolioItems,natureFolioTowns,natureFolioNames,natureFolioArt} from './regional-nature-folio.js';
import {tableFolioItems,tableFolioTowns,tableFolioNames,tableFolioArt} from './regional-table-folio.js';
import {craftFolioVolume} from './regional-craft-folio.js';
import {workbenchFolioVolume} from './regional-workbench-folio.js';
import {materialsFolioVolume} from './regional-materials-folio.js';
import {livingFolioVolume} from './regional-living-folio.js';
import {natureSecondVolume} from './regional-nature-second.js';
import {cultureSecondVolume} from './regional-culture-second.js';
import {tableSecondVolume} from './regional-table-second.js';

// Representative municipality points from GSI's address search, checked 2026-12-10.
// Municipality pins are deliberately distinct from the destinations mentioned in the entries.
const towns=[
  ['koka','JP-25','甲賀市',34.966091,136.166275],['aisho','JP-25','愛荘町',35.168835,136.212341],
  ['omihachiman','JP-25','近江八幡市',35.128159,136.097687],['otsu','JP-25','大津市',35.017776,135.854721],
  ['kanazawa','JP-17','金沢市',36.56105,136.656494],['nomi','JP-17','能美市',36.446991,136.554169],
  ['noto','JP-17','能登町',37.310421,137.147781],['hakusan','JP-17','白山市',36.514442,136.565552],
  ['sabae','JP-18','鯖江市',35.956665,136.184448],['fukui','JP-18','福井市',36.064075,136.219589],
  ['wakasa','JP-18','若狭町',35.549015,135.908203],['hakui','JP-17','羽咋市',36.893608,136.7789]
];
const firstTowns=Object.fromEntries(towns.map(([id,pref,name,lat,lon])=>[id,{id,pref,name,lat,lon}]));
const firstNames={'JP-25':'琵琶湖と近江の暮らし','JP-17':'加賀の手仕事と能登・白山','JP-18':'越前と若狭の手帖'};
const sources={
  shigaraki:['伝統的工芸品産業振興協会','https://kougeihin.jp/craft/0413/'],
  jofu:['伝統的工芸品産業振興協会','https://kougeihin.jp/craft/0119/'],
  reed:['滋賀県 琵琶湖保全再生課','https://www.pref.shiga.lg.jp/dg00/2930.html'],
  moon:['大本山 石山寺','https://www.ishiyamadera.or.jp/about/literature'],
  funa:['農林水産省 うちの郷土料理','https://www.maff.go.jp/j/keikaku/syokubunka/k_ryouri/search_menu/menu/funa_zushi_shiga.html'],
  leaf:['伝統的工芸品産業振興協会','https://kougeihin.jp/craft/1502/'],
  kutani:['伝統的工芸品産業振興協会','https://kougeihin.jp/craft/0405/'],
  rice:['文化遺産オンライン（文化庁）','https://online.bunka.go.jp/heritages/detail/199492'],
  alpine:['環境省 白山国立公園','https://www.env.go.jp/park/hakusan/'],
  lacquer:['伝統的工芸品産業振興協会','https://kougeihin.jp/craft/0517/'],
  ichijodani:['福井県立一乗谷朝倉氏遺跡博物館','https://asakura-museum.pref.fukui.lg.jp/'],
  mikata:['福井県観光連盟','https://www.fuku-e.com/spot/detail_1506.html'],
  boat:['近江八幡観光物産協会','https://www.omi8.com/spot/detail_1030.html'],
  lattice:['かなざわ町家','https://kanazawa-machiya.net/_pages/bf094391efa08f36bfbf764b.html'],
  beach:['石川県観光連盟','https://www.hot-ishikawa.jp/spot/detail_5818.html'],
  heshiko:['農林水産省 うちの郷土料理','https://www.maff.go.jp/j/keikaku/syokubunka/k_ryouri/search_menu/menu/heshiko_fukui.html']
};
const rows=[
  ['koka-shigaraki','koka','信楽の土色の小壺','craft','信楽焼',['陶芸の森','信楽伝統産業会館'],['art','tour'],'shigaraki',
    '信楽焼は甲賀市信楽などで焼かれてきた陶器です。土の表情や薪の灰から生まれる色合いも見どころです。',
    '灰色と茶色の粒が浮かぶ小壺。旅で見た土の色を思い出せます。'],
  ['aisho-linen','aisho','近江上布の小さな布巻き','craft','近江上布',['近江上布伝統産業会館'],['art','tour'],'jofu',
    '近江上布は湖東で伝えられてきた麻織物です。糸を染め、柄を合わせて織る技に特徴があります。','ふわりと巻いた麻の布。白と藍の間に、風が通るような織り目です。'],
  ['hachiman-reed','omihachiman','湖のヨシの鉢','nature','西の湖',['近江八幡のヨシ','八幡のヨシ原'],['nature','walk','photo'],'reed',
    '滋賀県は琵琶湖や内湖のヨシ群落を保全しています。湖辺の生き物のすみかとなる植生です。','小さな鉢に金色のヨシを描いた模型。現地での採取は不要です。'],
  ['ishiyama-moon','otsu','石山寺を思う月の小額','tradition','石山寺',['石山の月'],['tour','art','photo'],'moon',
    '石山寺には、紫式部が参籠した折、月を眺めて源氏物語を書き始めたという伝承があります。','湖面に滲む月を小さな絵にしました。寺の所蔵品とは別の創作です。',{lore:true}],
  ['omi-funazushi','otsu','ふなずしの木皿','food','ふなずし',['鮒ずし','鮒寿司'],['meal'],'funa',
    'ふなずしは、魚を米などとともに漬けて発酵させる、滋賀に伝わるなれずしの一つです。','食卓の記憶を包むような、丸いふた付きの木皿です。'],
  ['kanazawa-gold','kanazawa','金沢の箔見本帖','craft','金沢箔',['金箔工芸','安江金箔工芸館'],['art','tour'],'leaf',
    '金沢では、金属を薄く打ち延ばして箔を作る技が受け継がれています。','柔らかな反射を小さな紙の帖に綴じました。'],
  ['nomi-kutani','nomi','色絵を思う水差し','craft','能美市九谷焼美術館',['九谷焼','九谷陶芸村'],['art','tour'],'kutani',
    '九谷焼には、上絵付けで鮮やかな色を重ねる技法があります。','青と黄土色の花弁を並べた、独自の図柄の水差しです。'],
  ['noto-rice','noto','奥能登の稲穂の小盆','tradition','あえのことの展示',['あえのこと','あえのコト'],['tour','art'],'rice',
    '奥能登のあえのことは、稲作に関わる田の神を迎える行事として伝えられています。','稲穂と椀を描いた、土地の話を聞いた思い出の小盆です。行事の再現や家庭への見学を求めません。',{lore:true}],
  ['hakusan-alpine','hakusan','白山の花の標本飾り','nature','白山国立公園',['白山室堂','南竜ヶ馬場','白峰'],['hike','nature','photo'],'alpine',
    '白山国立公園では、雪や標高に応じた植生が見られ、高山植物が風景を彩ります。','山で見た小花を、石の台に描いた架空の標本です。現地の植物はそのままに。'],
  ['sabae-lacquer','sabae','重ね塗りの小椀','craft','越前漆器',['うるしの里会館','河和田'],['art','tour'],'lacquer',
    '鯖江市河和田などでは、木地や塗りを分担して漆器を仕上げる技が伝えられてきました。','光の角度で赤茶に見える、ふた付きの小さな椀です。'],
  ['fukui-ichijodani','fukui','一乗谷の石畳の模型','tradition','一乗谷朝倉氏遺跡',['一乗谷','朝倉氏遺跡博物館'],['tour','art','photo'],'ichijodani',
    '一乗谷には、戦国時代の朝倉氏の城下町の跡が残り、発掘資料や復原町並などを通して当時の暮らしをたどれます。','石畳の質感を写したミニチュア。遺構の形をそのまま再現したものではありません。'],
  ['wakasa-lakes','wakasa','五つの湖の小さな地図','nature','三方五湖',['水月湖','三方湖','菅湖','久々子湖','日向湖'],['nature','tour','photo'],'mikata',
    '三方五湖は若狭町と美浜町にまたがり、湖によって水質や水深が異なります。','五つの水面の色を描いた、折り畳み式の飾りです。'],
  ['hachiman-boat','omihachiman','八幡堀の小舟','community','八幡堀',['八幡堀めぐり'],['tour','walk','boat','photo'],'boat',
    '八幡堀は近江八幡の町を巡る水路で、物資を運ぶ船が行き来したと伝わります。','水に揺れる舟を思って作った、手のひらサイズの模型です。'],
  ['kanazawa-lattice','kanazawa','町家の格子の小窓','community','金澤町家',['金沢町家','町家情報館'],['tour','art','photo'],'lattice',
    '金沢には、伝統的な商いや暮らしの面影を伝える町家が残っています。','木の間から静かに光が入る、小さな壁飾りです。',{wall:true}],
  ['hakui-sand','hakui','千里浜の砂模様の飾り','nature','千里浜',['千里浜なぎさドライブウェイ'],['beach','nature','photo','tour'],'beach',
    '千里浜の砂は粒が細かく、海水を含むと締まりやすい性質があります。','透明な台に砂の模様を描いた記念品です。砂の持ち帰りや浜の走行を条件にしません。'],
  ['wakasa-heshiko','wakasa','へしこの角皿','food','へしこ',['鯖へしこ'],['meal'],'heshiko',
    'へしこは魚を塩とぬかで漬け込む、若狭などに伝わる保存食です。','海辺の食卓をしのぶ、付け合わせを一枚添えた角皿です。']
];
const firstItems=Object.fromEntries(rows.map(([id,cityId,name,topic,subject,aliases,themes,credit,fact,story,extra],art)=>{
  const town=firstTowns[cityId];
  const [sourceName,source]=sources[credit];
  return [id,{name,cityId,topic,subject,place:town.name,pref:town.pref,aliases:[subject,...aliases],themes,sourceName,source,fact,story,art,
    verified:'2026-12-10',sheet:'regional-edition-01',booklet:true,...extra}];
}));
export const regionalBatches=[
  {names:firstNames,towns:firstTowns,items:firstItems,art:{'regional-edition-01':firstArt['regional-edition-01']}},
  {names:kinkiNames,towns:kinkiTowns,items:kinkiItems,art:kinkiArt},
  {names:nationalEditionNames,towns:nationalTowns,items:nationalItems,art:nationalArt},
  {names:alpsNames,towns:alpsTowns,items:alpsItems,art:alpsArt},
  {names:continuityNames,towns:continuityTowns,items:continuityItems,art:continuityArt},
  {names:terrainNames,towns:terrainTowns,items:terrainItems,art:terrainArt},
  {names:routeKeepsakeNames,towns:routeKeepsakeTowns,items:routeKeepsakeItems,art:routeKeepsakeArt},
  {names:workshopNames,towns:workshopTowns,items:workshopItems,art:workshopArt},
  {names:heritageNames,towns:heritageTowns,items:heritageItems,art:heritageArt},
  {names:cultureNames,towns:cultureTowns,items:cultureItems,art:cultureArt},
  {names:natureFolioNames,towns:natureFolioTowns,items:natureFolioItems,art:natureFolioArt},
  {names:tableFolioNames,towns:tableFolioTowns,items:tableFolioItems,art:tableFolioArt},
  craftFolioVolume,
  workbenchFolioVolume,
  materialsFolioVolume,
  livingFolioVolume,
  natureSecondVolume,
  cultureSecondVolume,
  tableSecondVolume
];
export const {names:editionNames,towns:regionalTowns,items:editionItems,art:regionalArt,
  itemsFor:editionItemsFor,townsFor:editionTownsFor}=compileEditions(regionalBatches);
