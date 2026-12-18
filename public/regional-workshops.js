import {kinkiTowns} from './regional-kinki.js';
import {nationalTowns} from './regional-national.js';

const newTowns=[
  ['ojiya','JP-15','小千谷市',37.314442,138.795013],
  ['takayama','JP-21','高山市',36.146049,137.252243],
  ['osaki','JP-04','大崎市',38.577541,140.955719],
  ['osaka','JP-27','大阪市',34.69389,135.502228],
  ['ono','JP-28','小野市',34.85788,134.93988],
  ['yuki','JP-08','結城市',36.289623,139.871475],
  ['marugame','JP-37','丸亀市',34.289886,133.798706],
  ['hasami','JP-42','波佐見町',33.138393,129.895432],
  ['midori-ward','JP-23','名古屋市緑区',35.070831,136.952225],
  ['kurashiki','JP-33','倉敷市',34.584999,133.771942],
  ['gujo','JP-21','郡上市',35.748611,136.964447],
  ['utsunomiya','JP-09','宇都宮市',36.555115,139.882599],
  ['tomakomai','JP-01','苫小牧市',42.634071,141.60553],
  ['sakai-fukui','JP-18','坂井市',36.166943,136.231674],
  ['narusawa','JP-19','鳴沢村',35.481388,138.706665],
  ['gyoda','JP-11','行田市',36.138889,139.455841],
  ['yoshinogari','JP-41','吉野ヶ里町',33.32111,130.398895],
  ['sakura','JP-12','佐倉市',35.723492,140.223969],
  ['niihama','JP-38','新居浜市',33.960297,133.283401],
  ['mima','JP-36','美馬市',34.053825,134.169724],
  ['shimizu-shizuoka','JP-22','清水町',35.09903,138.902771],
];

export const workshopTowns=Object.fromEntries(newTowns.map(([key,pref,name,lat,lon])=>{
  const id='workshop-'+key;
  return [id,{id,pref,name,lat,lon}];
}));

export const workshopNames={
  'JP-01':'火山のふもとの旅','JP-04':'宮城の湯の里と手仕事','JP-08':'常陸の織りとやきもの',
  'JP-09':'石を訪ねる栃木','JP-11':'埼玉の古墳と木工','JP-12':'千葉の水辺と暮らし',
  'JP-15':'越後の工房をめぐる手帖','JP-17':'加賀の縫い仕事','JP-18':'若狭と越前の旅',
  'JP-19':'富士の麓の洞窟','JP-21':'飛騨・郡上の木と布','JP-22':'駿河の竹と湧き水',
  'JP-23':'尾張の布と土','JP-27':'大阪の木工と建築','JP-28':'播磨と但馬の手仕事',
  'JP-29':'大和の古い星空','JP-33':'岡山の窯と蔵のまち','JP-36':'阿波の水辺と町並み',
  'JP-37':'讃岐の竹と漆','JP-38':'伊予の織りと鉱山','JP-41':'肥前の窯と弥生の里','JP-42':'長崎の窯と里',
};

const association=code=>['伝統的工芸品産業振興協会','https://kougeihin.jp/craft/'+code+'/'];
const craft=['art','tour'];
const outdoors=['nature','walk','photo','tour'];
const heritage=['tour','photo','walk'];
const craftSheet='regional-workshops-01';
const landscapeSheet='regional-workshops-02';
const objects=[
  [0,'tsubame-hammered-river-vase','tsubame','燕の鎚目を映す花器','craft','燕鎚起銅器',['燕の鎚起銅器','鎚起銅器の工房'],craft,association('0704'),
    '燕鎚起銅器は一枚の銅板を鎚で打ち、鍋や花器などに形を整える工芸です。','打ったところを小さな粒の影で描き、川を思わせる青緑を足した花器です。'],
  [2,'ojiya-chijimi-starry-wrap','ojiya','小千谷の縮を思う星の包み布','craft','小千谷縮',['小千谷ちぢみ','小千谷縮の織物'],craft,association('0112'),
    '小千谷縮は麻の一種の苧麻を用い、緯糸に強く撚りをかけて独特のしぼを出します。','さらりとした布の手ざわりをしのび、夜空の小さな星を散らした包み布です。'],
  [3,'hida-ichii-leaf-orb','takayama','飛騨のイチイを思う木の葉玉','craft','一位一刀彫',['飛騨一位一刀彫','一位一刀彫の工房'],craft,association('0616'),
    '飛騨の一位一刀彫はイチイの木を彫り、彩色を加えず木肌の色を生かす技法です。','木の明暗で葉の重なりを表した、棚に置ける架空の飾り玉です。'],
  [4,'naruko-floral-wood-doll','osaki','鳴子の花を描いた木の小人形','craft','鳴子こけし',['日本こけし館','鳴子のこけし'],craft,association('1301'),
    '宮城伝統こけしの一つである鳴子こけしには、胴に花を描くものがあります。','旅人が見た花を少しずつ描き入れた、架空の丸顔の木人形です。'],
  [5,'osaka-hardwood-star-stool','osaka','大阪の指物を思う星の小椅子','craft','大阪唐木指物',['大阪の唐木指物','唐木指物の工房'],craft,association('0621'),
    '大阪唐木指物では唐木などの硬い木を使い、組み手で組み上げる家具が作られています。','異なる木目を星のように並べた、手のひらサイズの小椅子です。'],
  [6,'ono-five-columns-abacus','ono','播州の五列そろばん飾り','craft','播州そろばん',['小野のそろばん','そろばんビレッジ'],craft,association('1004'),
    '兵庫県小野市などの播州そろばんは、木の枠と珠を組み立てて作られます。','夕焼けの色に似た珠を五列だけ並べた、架空の小さな飾りです。'],
  [8,'kanazawa-iris-embroidery','kanazawa','加賀の花糸をたどる小さな刺繍','craft','加賀繍',['加賀の刺繍','加賀繍の工房'],craft,association('0301'),
    '加賀繍は絹糸などを使い、運針で花鳥などの文様を表す刺繍です。','藍色の布に季節の花を一輪置き、木枠ごと壁絵にしました。',{wall:true}],
  [9,'yuki-silk-preparation-spools','yuki','結城の糸仕事を思う二色の糸巻き','craft','結城紬',['本場結城紬','結城紬のつむぎの館'],craft,association('0104'),
    '結城紬の糸は真綿から手で引き出し、織りの準備を進めます。','手で糸を引くしごとを思い、秋の色の糸を巻いた飾り台を作りました。'],
  [10,'marugame-summer-breeze-fan','marugame','丸亀の夏風の竹うちわ','craft','丸亀うちわ',['うちわの港ミュージアム','丸亀のうちわ'],craft,association('1416'),
    '丸亀うちわには、一本の竹を割いて骨と柄を作る丸柄のうちわがあります。','木陰の色を選んで、竹の骨が透ける架空の夏うちわを仕立てました。'],
  [11,'hasami-indigo-petal-bowl','hasami','波佐見の藍色の花びら鉢','craft','波佐見焼',['波佐見の焼きもの','波佐見町陶芸の館'],craft,association('0427'),
    '波佐見焼では白磁や、藍色で絵を描く染付の器が作られてきました。','白い花びらの形をした小鉢に、藍の葉を三枚だけ描きました。'],
  [12,'takamatsu-incised-leaf-box','takamatsu','香川の葉脈を彫った漆の小箱','craft','香川漆器',['香川の漆器','蒟醤'],craft,association('0522'),
    '香川漆器の蒟醤では、塗った漆の面に文様を彫り、色漆を入れて研ぎ出します。','秋の葉の細い線を彫り込んだ架空の小箱にしました。'],
  [13,'arimatsu-tide-shibori-ring','midori-ward','有松の波を染めた丸い布絵','craft','有松・鳴海絞',['有松絞り','有松・鳴海絞会館','有松鳴海絞'],craft,association('0204'),
    '有松・鳴海絞には、布の一部を糸でくくって染め、模様を出す技法が受け継がれています。','淡い波の布を丸い木枠に張り、棚から眺める小さな布絵にしました。'],
  [14,'kurashiki-namako-storehouse','kurashiki','倉敷のなまこ壁の小さな蔵','community','倉敷美観地区',['倉敷川畔','倉敷の白壁'],heritage,
    ['岡山県観光連盟','https://www.okayama-kanko.jp/spot/detail_10226.html'],
    '倉敷美観地区の町並みには、白壁となまこ壁の蔵が残っています。','青い布のかかる戸口と、斜めに重なる壁の線を描いた小さな蔵です。'],
  [15,'gujo-soft-plaid-silk','gujo','郡上の山色を織った格子布','craft','郡上紬',['郡上の紬','郡上の草木染'],craft,
    ['郡上市観光連盟','https://tabitabigujo.com/spots/hachiman/%E9%83%A1%E4%B8%8A%E7%B4%AC%E8%97%8D%E6%9F%93%E3%81%9F%E3%81%AB%E3%81%96%E3%82%8F/'],
    '郡上で織られる郡上紬には、草木で染めた糸を使うものがあります。','山の秋を思い出す色を選び、架空の格子布を折りたたみました。'],
];

const landscapes=[
  [0,'oya-underground-stone-diorama','utsunomiya','大谷石の地下空間の小景','nature','大谷資料館',['大谷石地下採掘場跡','大谷石の採石場'],[...outdoors,'art'],
    ['大谷資料館','https://www.oya909.co.jp/'],
    '宇都宮の大谷資料館では、大谷石を切り出したあとにできた地下空間を見学できます。','石の淡い緑と黄灯りを写した、手のひらほどの架空の小景です。'],
  [1,'tarumae-fire-and-forest','tomakomai','樽前の火山と森の小景','nature','樽前山',['樽前山の溶岩ドーム','樽前山七合目'],[...outdoors,'hike','peak'],
    ['気象庁','https://www.data.jma.go.jp/vois/data/sapporo/109_Tarumae/109_index.html'],
    '樽前山は支笏湖の南にある活火山で、山頂火口内に溶岩ドームがあります。','火山の成り立ちを想像して、赤い岩と森とを描いた架空の風景模型です。'],
  [2,'tojinbo-wave-gully','sakai-fukui','東尋坊の岩列と波の模型','nature','東尋坊',['東尋坊の柱状節理','東尋坊の断崖'],[...outdoors,'boat'],
    ['坂井市公式観光ガイド','https://kanko-sakai.com/feature/tojinbo_oshima/'],
    '坂井市の東尋坊では、柱状節理がつくる柱のような岩の断崖を海沿いに見ることができます。','岩の柱と岩間の波を、一つの小さな台に組みました。'],
  [3,'narusawa-crystal-cave','narusawa','鳴沢の氷を思う地下の小景','nature','鳴沢氷穴',['富士山の鳴沢氷穴','青木ヶ原の氷穴'],outdoors,
    ['富岳風穴・鳴沢氷穴の公式案内','https://www.mtfuji-cave.com/contents/ice_cave/'],
    '鳴沢氷穴は富士山麓の溶岩洞穴で、洞内では地下水が凍ってできる氷を見ることができます。','冷たい青の光が洞窟に立ち上がるよう、小さな飾りにしました。'],
  [4,'sakitama-clay-traveler','gyoda','さきたまの埴輪を思う素焼きの旅人','tradition','埼玉古墳群',['さきたま史跡の博物館','さきたま古墳公園','瓦塚古墳'],heritage,
    ['埼玉県立さきたま史跡の博物館','https://sakitama-muse.spec.ed.jp/%E5%9F%BC%E7%8E%89%E5%8F%A4%E5%A2%B3%E7%BE%A4%E7%B4%B9%E4%BB%8B'],
    '行田市の埼玉古墳群には、まとまって築かれた前方後円墳や円墳が残っています。','古墳時代の素焼きを思い、丸い目の旅人をかたどった架空の小像です。'],
  [5,'yoshinogari-yayoi-storehouse','yoshinogari','吉野ヶ里の高床の小さな倉','tradition','吉野ヶ里歴史公園',['吉野ヶ里遺跡','吉野ヶ里の弥生のむら'],heritage,
    ['吉野ヶ里歴史公園','https://www.yoshinogari.jp/information/map/'],
    '吉野ヶ里歴史公園では、弥生時代の遺跡をもとに集落の建物が復元されています。','屋根と床を支える木を組み、高床の建物をひとつの小景にしました。'],
  [7,'kitora-little-star-scroll','asuka','キトラの夜を思う星図の巻物','tradition','キトラ古墳',['キトラ古墳壁画体験館','四神の館','キトラ古墳の天文図'],[...heritage,'art'],
    ['奈良文化財研究所 四神の館','https://www.nabunken.go.jp/shijin/about/#paragraph_03'],
    'キトラ古墳の石室の天井には、星の位置や天体の動きに関わる円を示した天文図が描かれています。','旅人が見た夜の星を円の中に並べた、古墳の天文図に着想を得た架空の巻物です。'],
  [9,'sakura-windmill-water-basin','sakura','佐倉の水くみを思う木の風車','community','佐倉ふるさと広場',['佐倉のオランダ風車','佐倉ふるさと広場の風車'],[...heritage,'nature'],
    ['佐倉市観光協会','https://www.sakurashi-kankou.or.jp/facility/furusato/'],
    '佐倉ふるさと広場には、風の力で回る水くみ型のオランダ風車があります。','石の水鉢を添え、風が水を運ぶようすを木組みの架空の模型にしました。'],
  [12,'besshi-copper-mine-window','niihama','別子の鉱山を思う坑道の小景','tradition','別子銅山',['マイントピア別子','別子銅山の坑道','東平'],[...heritage,'train'],
    ['マイントピア別子','https://besshi.com/hadeba/mine-train/'],
    '新居浜の別子銅山の跡では、観光坑道を通して銅山の採掘や運搬の歴史を学べます。','木の梁と梯子の先に灯りを置いた、鉱山を思わせる架空の小景です。'],
  [13,'wakimachi-lattice-door-panel','mima','脇町の格子戸の小さな壁飾り','community','脇町うだつの町並み',['うだつの町並み','脇町南町'],heritage,
    ['徳島県観光情報サイト 阿波ナビ','https://www.awanavi.jp/archives/spot/19082'],
    '美馬市脇町の町並みには、藍の取引で栄えた頃の商家が残っています。','格子の向こうに光が入る、濃い朱色を選んだ架空の戸口の飾りです。',{wall:true}],
  [15,'kakitagawa-clear-water-garden','shimizu-shizuoka','柿田川の湧き水の小庭','nature','柿田川',['柿田川公園','柿田川湧水群'],outdoors,
    ['伊豆半島ジオパーク','https://izugeopark.org/geosites/kakitagawa/'],
    '清水町の柿田川には、富士山の溶岩のすき間を通ってきた水が湧き出しています。','石の間に青く澄んだ水が流れるさまを、手のひらの小庭にしました。'],
];

function keepsake([art,id,key,name,topic,subject,aliases,themes,[sourceName,source],fact,story,options],sheet){
  const town=workshopTowns['workshop-'+key]??nationalTowns[key]??kinkiTowns[key]
    ??(key==='kanazawa'?{id:'kanazawa',pref:'JP-17',name:'金沢市'}:null);
  return [id,{art,sheet,name,topic,subject,aliases:[subject,...aliases],themes,sourceName,source,fact,story,
    cityId:town.id,pref:town.pref,place:town.name,verified:'2026-12-12',booklet:true,...options}];
}

export const workshopItems=Object.fromEntries([
  ...objects.map(row=>keepsake(row,craftSheet)),
  ...landscapes.map(row=>keepsake(row,landscapeSheet)),
]);

export const workshopArt={
  [craftSheet]:[[38,9,89,119],null,[7,12,120,119],[16,9,111,119],[37,9,91,119],[7,15,120,119],[7,9,120,119],null,[9,9,119,119],[7,30,120,119],[19,9,109,119],[7,17,120,119],[10,9,117,119],[17,9,111,119],[7,11,120,119],[7,19,120,119]],
  [landscapeSheet]:[[7,10,120,119],[7,11,120,119],[7,22,120,119],[10,9,118,119],[28,9,100,119],[13,9,115,119],null,[7,22,120,119],null,[21,9,106,119],null,null,[9,9,119,119],[7,15,120,119],null,[8,9,120,119]],
};
