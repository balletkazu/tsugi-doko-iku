import {nationalTowns} from './regional-national.js';

// Municipality representative points from GSI, 2026-12-11.
const municipalities={
  hirosaki:['JP-02','弘前市',40.603096,140.464035],
  semboku:['JP-05','仙北市',39.699993,140.730576],
  noshiro:['JP-05','能代市',40.211853,140.027084],
  ishinomaki:['JP-04','石巻市',38.43425,141.302734],
  yonago:['JP-31','米子市',35.428158,133.330948],
  oshu:['JP-03','奥州市',39.14447,141.139084],
  yamaguchi:['JP-35','山口市',34.177845,131.473022],
  namie:['JP-07','浪江町',37.494492,141.000748],
  echizen:['JP-18','越前市',35.903858,136.169006],
  murakami:['JP-15','村上市',38.224163,139.480011],
  kamo:['JP-15','加茂市',37.666386,139.040283],
  tokamachi:['JP-15','十日町市',37.127499,138.755569],
  kasama:['JP-08','笠間市',36.345196,140.30426]
};
export const terrainTowns=Object.fromEntries(Object.entries(municipalities).map(([id,[pref,name,lat,lon]])=>['craft-'+id,{id:'craft-'+id,pref,name,lat,lon}]));
export const terrainNames={
  'JP-02':'津軽の塗りと針仕事','JP-03':'奥州の木と金具','JP-04':'仙台・牡鹿の手仕事','JP-05':'秋田の木と漆',
  'JP-07':'福島の焼きものと宿場','JP-08':'茨城の土と風景','JP-15':'新潟の木、織り、金属','JP-18':'越前の工房',
  'JP-31':'因幡と伯耆の手仕事','JP-35':'山口の土と橋'
};
const rows=[
  ['tsugaru-layered-tray','hirosaki','津軽の色が重なる盆','津軽塗','0501','塗り重ねた表面を研ぎ出し、いくつもの色が現れる技法があります。','赤と飴色の模様の、小さな丸盆です。'],
  ['tsugaru-stitched-pouch','hirosaki','白い糸のこぎん巾着','津軽こぎん刺し',['津軽こぎん刺しとデザイン','https://kogin.net/'],'津軽に伝わる刺し子で、布目を数えて幾何学模様を刺します。','藍色の地に白い糸が並ぶ、小さな巾着です。'],
  ['kakunodate-bark-case','semboku','桜の樹皮の茶筒','樺細工','0603','山桜の樹皮を素材にする工芸で、角館では茶筒などが作られています。','樹皮の光を濃淡で描いた、小さな茶筒です。'],
  ['noshiro-cedar-tub','noshiro','杉の板を合わせた小桶','秋田杉桶樽','0605','秋田杉を使い、板材を組み合わせて桶や樽を作る手仕事です。','細かな杉の木目を持つ、手のひらサイズの桶です。'],
  ['ogatsu-stone-inkwell','ishinomaki','雄勝の石の硯','雄勝硯','1001','石巻市雄勝の石を使い、石の形と質に合わせて硯を作ります。','木箱に収めた架空の硯。石の黒と縁の色を描きました。'],
  ['kawatsura-lacquer-tray','yuzawa','川連の木目の盆','川連漆器','0505','秋田県湯沢市の川連では漆器の生産が続いています。','うすく木目が見える、架空の飾り盆です。'],
  ['yumihama-cotton-roll','yonago','弓浜のかすり布','弓浜絣','0121','鳥取県西部に伝わる綿の絣で、染めた糸を織り合わせて模様を作ります。','藍色の地に白い模様が浮かぶ、布の見本です。'],
  ['iwayado-step-drawers','oshu','岩谷堂の金具のある小箪笥','岩谷堂箪笥','0602','装飾金具と木目の見える箪笥が岩谷堂の工芸として伝わります。','段違いに引き出しを置いて、金具の陰を描きました。'],
  ['ouchi-gilded-bowl','yamaguchi','大内の花を添えた椀','大内塗','0521','山口に伝わる漆器で、色や金箔を使った装飾の技法があります。','夜のような地に小花を散らした、蓋つきの架空の椀です。'],
  ['soma-horse-tea-cup','namie','走る馬を描いた湯のみ','大堀相馬焼','0401','大堀相馬焼には青ひび、走り駒、二重焼きなどの特徴があります。','青みのある釉薬と走る馬を、小さな架空の器に描きました。'],
  ['echizen-forged-kitchen-model','echizen','越前の台所道具の木飾り','越前打刃物','0709','越前には、熱した金属を打って形をつくる刃物の手仕事が伝わります。','木にのせた、小さな台所用の道具の模型です。'],
  ['echizen-joinery-chest','echizen','越前の継ぎ手の小箪笥','越前箪笥','0618','越前箪笥には、木を組む継ぎ手の技と装飾金具が使われます。','引き出しの木目を描き込んだ架空の箪笥です。'],
  ['murakami-relief-canister','murakami','村上の浮き彫りの筒','村上木彫堆朱','0509','新潟県村上では、木地に模様を彫り、漆を塗り重ねる工芸が伝わります。','朱色の上に小さな花の凹凸を付けた、架空の筒です。'],
  ['kamo-paulownia-box','kamo','桐で組んだ小箱','加茂桐箪笥','0611','新潟県加茂では桐材を生かした箪笥の製作が続いています。','桐の淡い色を生かして組んだ、手紙を置く架空の小箱です。'],
  ['tokamachi-pattern-sample','tokamachi','十日町の絣の布見本','十日町絣','0115','新潟県十日町に伝わる織物で、糸を染め分けて文様を表現します。','赤茶の地に白い模様を並べた、ちいさな布の見本です。'],
  ['kasama-glazed-bowl','kasama','笠間の釉薬の鉢','笠間焼','0403','茨城県笠間には焼きものの産地があり、作り手ごとに多様な器が見られます。','青緑と茶色の釉薬を重ねた、旅人の架空の小鉢です。']
];
const sheet='regional-terrains-01';
export const terrainItems=Object.fromEntries(rows.map(([id,city,name,subject,reference,fact,story],art)=>{
  const town=terrainTowns['craft-'+city]??nationalTowns[city];
  const [sourceName,source]=Array.isArray(reference)?reference:
    ['伝統的工芸品産業振興協会','https://kougeihin.jp/craft/'+reference+'/'];
  const aliases=subject==='岩谷堂箪笥'?['岩谷堂簞笥']:subject==='加茂桐箪笥'?['加茂桐簞笥']:subject==='津軽こぎん刺し'?['こぎん刺し']:[];
  return [id,{art,sheet,name,subject,cityId:town.id,pref:town.pref,place:town.name,topic:'craft',
    aliases:[subject,...aliases],themes:['art','tour'],sourceName,source,fact,story,verified:'2026-12-11',booklet:true,
    ...(id==='kawatsura-lacquer-tray'?{variantOf:'kawatsura-ring-tray'}:{})}];
}));
export const terrainArt={[sheet]:[[7,26,120,119],[7,19,120,119],[18,9,109,119],[16,9,111,119],[7,9,120,119],[7,33,120,119],[7,21,120,119],[14,9,114,119],[7,9,120,119],[18,9,109,119],[7,26,120,119],[7,15,120,119],[24,9,103,119],[7,28,120,119],[7,26,120,119],[7,16,120,119]]};
