import {kinkiTowns} from './regional-kinki.js';
import {nationalTowns} from './regional-national.js';

// Municipality representative points from the GSI address index, 2026-12-11.
const part=[
  ['katashina','JP-10','片品村',36.772343,139.225296],
  ['kamikawa','JP-01','上川町',43.847122,142.770462],
  ['nasushiobara','JP-09','那須塩原市',36.961666,140.046127],
  ['iwaizumi','JP-03','岩泉町',39.843109,141.796417],
  ['kitashiobara','JP-07','北塩原村',37.655678,139.937637],
  ['arao','JP-43','荒尾市',32.986668,130.433334],
  ['ino','JP-39','いの町',33.548717,133.427811],
  ['maniwa','JP-33','真庭市',35.075607,133.752716],
  ['kaga','JP-17','加賀市',36.302776,136.315002],
  ['haebaru','JP-47','南風原町',26.191133,127.728523],
  ['tatsugo','JP-46','龍郷町',28.413055,129.589447],
  ['izumo','JP-32','出雲市',35.367027,132.754669],
  ['ube','JP-35','宇部市',33.951824,131.247314],
  ['kochi','JP-39','高知市',33.558723,133.531097],
  ['gifu','JP-21','岐阜市',35.426201,136.759933],
  ['hioki','JP-46','日置市',31.633722,130.40239],
  ['shirahama','JP-30','白浜町',33.678158,135.348129],
  ['mikasa','JP-01','三笠市',43.24567,141.875244],
  ['noboribetsu','JP-01','登別市',42.412777,141.106674],
  ['nikko','JP-09','日光市',36.720013,139.697617],
  ['sasebo','JP-42','佐世保市',33.17992,129.715088],
  ['hamada','JP-32','浜田市',34.899166,132.080002],
  ['yamagata','JP-06','山形市',38.255459,140.339767],
  ['tsuruoka','JP-06','鶴岡市',38.727219,139.826675],
  ['iga','JP-24','伊賀市',34.749832,136.142258],
  ['tonami','JP-16','砺波市',36.647499,136.962234],
  ['suwa','JP-20','諏訪市',36.039165,138.114166],
  ['kushimoto','JP-30','串本町',33.485687,135.787018],
  ['toho','JP-40','東峰村',33.397308,130.870117],
];
export const routeKeepsakeTowns=Object.fromEntries(part.map(([id,pref,name,lat,lon])=>[
  'route-'+id,{id:'route-'+id,pref,name,lat,lon}
]));
export const routeKeepsakeNames={
  'JP-01':'北海道の岩と水の表情','JP-03':'岩手の石と水の表情','JP-07':'磐梯の湖と会津の手仕事',
  'JP-09':'塩原の地層と益子の窯','JP-10':'尾瀬と上州の手仕事','JP-20':'木曽と信州の高原',
  'JP-21':'美濃の紙と飛騨の屋根','JP-32':'出雲の岬と手仕事','JP-35':'長州の石と土',
  'JP-06':'山形の織りと鋳物','JP-16':'富山の海と山の手仕事','JP-17':'加賀の木地と紙紐',
  'JP-24':'伊賀と伊勢の手仕事','JP-28':'但馬の岩と水','JP-30':'紀伊半島の岬と海',
  'JP-33':'岡山の竹と窯','JP-39':'土佐の紙と鍛冶','JP-40':'福岡の窯と織り',
  'JP-42':'長崎の湯けむりと焼きもの','JP-43':'肥後の焼きものと水辺',
  'JP-46':'薩摩の窯と奄美の織り','JP-47':'沖縄の森と織りの仕事',
};
const craft=code=>['伝統的工芸品産業振興協会','https://kougeihin.jp/craft/'+code+'/'];
const nature=['nature','tour','walk','photo'];
const craftVisit=['art','tour'];
const sheet='regional-routes-01';
const rows=[
  [0,'oze-daylily-watercolor','katashina','尾瀬のニッコウキスゲの絵','nature','尾瀬ヶ原',['尾瀬のニッコウキスゲ','尾瀬国立公園'],nature,
    ['片品村観光協会','https://oze-katashina.info/kanko/151/'],
    '尾瀬の湿原では、夏に黄色いニッコウキスゲが咲きます。','黄色い花と湿原の水面を画板に描いた、小さな風景画です。'],
  [1,'sounkyo-waterfall-model','kamikawa','層雲峡の岩壁と滝','nature','層雲峡',['銀河・流星の滝','銀河の滝','流星の滝'],nature,
    ['層雲峡観光協会','https://sounkyo.net/view/detail.html?content=7'],
    '層雲峡では、柱状節理の岩壁から銀河の滝と流星の滝が流れ落ちます。','秋の岩肌と白い水の筋を丸い台に組み立てた、峡谷の小景です。'],
  [2,'shiobara-fossil-leaf-glass','nasushiobara','塩原の葉をとじた飾り玉','nature','塩原温泉の木の葉化石園',['木の葉化石園','塩原の木の葉石'],nature,
    ['産業技術総合研究所 地質調査総合センター','https://www.gsj.jp/data/chishitsunews/77_01_02.pdf'],
    '塩原の湖の堆積層から、葉の形や葉脈が残る植物化石が見つかっています。','昔の葉の姿を緑のガラスに描いた架空の飾りです。'],
  [3,'iwaizumi-blue-cave-model','iwaizumi','龍泉洞の青い地底湖','nature','龍泉洞',['龍泉洞の地底湖','龍泉新洞科学館'],nature,
    ['岩泉町・龍泉洞','https://www.iwate-ryusendo.jp/'],
    '岩泉町の龍泉洞では、鍾乳石と澄んだ水の青い地底湖が見られます。','石灰岩の陰に青い湖を描いた、手のひらに収まる洞窟です。'],
  [4,'goshiki-ponds-autumn-disk','kitashiobara','五色沼の秋をうつす丸絵','nature','五色沼湖沼群',['裏磐梯の五色沼','五色沼自然探勝路','毘沙門沼','青沼'],nature,
    ['裏磐梯観光協会','https://www.urabandai-inf.com/?page_id=141'],
    '裏磐梯の五色沼では、見る場所や季節、日差しなどによって湖沼の色が違って見えます。','黄葉の間に見えた青や緑の水面を、丸い板に重ねて描きました。',{wall:true}],
  [5,'arao-glaze-stream-vase','arao','小代の釉薬を思う花入れ','craft','小代焼',['小代焼の窯','小代焼ふもと窯'],craftVisit,craft('0428'),
    '熊本県北部で作られる小代焼には、釉薬を流しかけて景色を出すものがあります。','砂色の胴に青い釉が流れる、小さな創作の花入れです。'],
  [6,'ino-paper-fiber-roll','ino','土佐の繊維が透ける和紙','craft','土佐和紙',['いの町紙の博物館','土佐和紙の紙すき'],craftVisit,craft('0909'),
    '土佐和紙はコウゾなどの繊維を使って漉き、薄い紙から厚みのある紙まで作られています。','柔らかな繊維の筋を残した紙を、藍の紐でまとめました。'],
  [7,'katsuyama-handled-bamboo-basket','maniwa','勝山の竹を編んだ手かご','craft','勝山竹細工',['勝山の竹細工','真庭の竹細工'],craftVisit,craft('0628'),
    '真庭市勝山では竹を細く割ったひごで、ざるやかごなどの生活用具を編む技が受け継がれています。','持ち手が弧を描く小さなかごに、ひごの重なりを描きました。'],
  [8,'haebaru-star-weave','haebaru','星を織り込んだ琉球の小布','craft','琉球絣',['琉球かすり','琉球かすり会館'],craftVisit,craft('0130'),
    '琉球絣では染め分けた糸を織り合わせ、暮らしに身近なものを幾何学模様に表します。','藍の布に旅人が考えた星模様を織った、架空の飾り布です。'],
  [9,'tatsugo-pattern-swatch','tatsugo','奄美の織りのひと片','craft','本場大島紬',['奄美大島の大島紬','泥染め','龍郷柄'],craftVisit,craft('0125'),
    '本場大島紬には絹糸を先に染め、経糸と緯糸の柄を合わせて織り上げるものがあります。','焦げ茶の地に、島歩きで見た葉の形を織り込んだ架空の見本です。'],
  [10,'izumo-cape-wall-plaque','izumo','日御碕の岩と灯りの壁絵','community','出雲日御碕灯台',['日御碕灯台','日御碕の海岸'],nature,
    ['出雲観光協会','https://www.izumo-kankou.gr.jp/677'],
    '出雲日御碕灯台は島根半島西端の岬に立つ白い石造灯台です。','海と岬を小さな板に描き、浜辺で聞いた波の音を思い出せるようにしました。',{wall:true}],
  [11,'yamanaka-red-lidded-lacquer','kaga','山中のろくろ目のある蓋物','craft','山中漆器',['山中塗','山中温泉の漆器'],craftVisit,craft('0514'),
    '加賀の山中漆器は、椀などの木地をろくろで挽き、細い筋を彫る加飾挽きなどの技法で知られます。','朱色にうっすら木目が透ける、旅人の小さな蓋物です。'],
  [12,'ube-akama-inkstone','ube','赤間石の小さな硯','craft','赤間硯',['赤間石','赤間硯の工房'],craftVisit,craft('1009'),
    '赤間硯は、きめが細かい赤間石を彫って仕上げる、山口県の石の工芸です。','縁に石の質感を残した硯と、丸い水滴を並べました。'],
  [13,'tosa-smithy-tool-model','kochi','土佐の鍛冶の手仕事飾り','craft','土佐打刃物',['土佐の鍛冶','土佐打ち刃物'],craftVisit,craft('0713'),
    '土佐打刃物には、熱した鉄を打って農林業の鎌などを作る手仕事があります。','鍛冶場で使う道具の形を描き分けた、木と陶の小さな模型です。'],
  [14,'gifu-maple-paper-lantern','gifu','岐阜の紅葉透かし提灯','craft','岐阜提灯',['岐阜ちょうちん','岐阜提灯の工房'],craftVisit,craft('1409'),
    '岐阜提灯は、竹のひごと薄い紙などで作り、表面に草花や風景などを描きます。','紅葉の紙に夕方の灯りが透ける、小さな架空の提灯です。'],
  [15,'hioki-color-painted-vase','hioki','薩摩の草花を思う色絵瓶','craft','薩摩焼',['美山の薩摩焼','白薩摩','薩摩焼の窯'],craftVisit,craft('0430'),
    '薩摩焼には白薩摩や黒薩摩があり、白薩摩では色絵の装飾を施すものがあります。','青と深い緑で葉の曲線を描いた、旅人の架空の色絵瓶です。'],
];

const valleys='regional-routes-02';
const valleyRows=[
  [0,'shirahama-engetsu-model','shirahama','円月島の波くぐり','nature','円月島',['高嶋','白浜の円月島'],nature,
    ['文化庁 国指定文化財等データベース','https://kunishitei.bunka.go.jp/heritage/detail/401/00003688'],
    '白浜の高嶋は、島の中央に円い形の穴が見えることから円月島と呼ばれます。','白い岩の向こうに見える海を、小さな丸い台の上に描きました。'],
  [1,'toyooka-basalt-columns-model','toyooka','玄武洞の柱が並ぶ小景','nature','玄武洞',['玄武洞公園','青龍洞'],nature,
    ['玄武洞公園','https://genbudo-park.jp/'],
    '豊岡の玄武洞では、冷えた溶岩がつくる柱状節理が岩肌を覆っています。','岩の柱の間に影が落ちるよう、手のひらサイズの洞をつくりました。'],
  [2,'mikasa-ammonite-board','mikasa','三笠の渦をならべた化石板','nature','三笠市立博物館',['三笠のアンモナイト','三笠の化石'],nature,
    ['三笠市立博物館','https://www.city.mikasa.hokkaido.jp/museum/'],
    '三笠市立博物館は、北海道で見つかったアンモナイトの化石を展示しています。','大きさの異なる三つのアンモナイトを、石に似せた粘土に写しました。'],
  [3,'noboribetsu-steaming-crater','noboribetsu','登別の湯けむり谷','nature','登別地獄谷',['登別温泉の地獄谷','登別の噴気孔'],['spa',...nature],
    ['登別国際観光コンベンション協会','https://noboribetsu-spa.jp/spot/spot0034/'],
    '登別地獄谷は日和山の火山活動でできた爆裂火口跡で、湧出口や噴気孔が点在します。','白い湯けむりと谷の岩肌を小さな模型に描きました。'],
  [4,'nikko-flower-relief-panel','nikko','日光の木彫りの花板','craft','日光彫',['日光彫の体験','日光彫の工房'],craftVisit,
    ['日光市観光協会','https://www.nikko-kankou.org/spot/542'],
    '日光彫では、ヒッカキと呼ばれる刃物を手前に引いて木地に文様を彫ります。','渦を巻く花を、ひとつずつ陰を付けて彫った架空の小板です。',{wall:true}],
  [5,'mikawachi-blue-bird-vase','sasebo','三川内の藍の小鳥の瓶','craft','三川内焼',['みかわち焼','三川内焼美術館'],craftVisit,craft('0426'),
    '三川内焼には、白い磁器に藍色で文様を描く染付の器が作られてきました。','野のすみにとまる小鳥を、一筆ずつ描いた架空の花入れです。'],
  [6,'ryukyu-lacquer-crescent-box','naha','琉球の貝を散らした月の文箱','craft','琉球漆器',['沖縄の漆器','琉球漆器の螺鈿'],craftVisit,craft('0523'),
    '琉球漆器には、貝を切り出して文様をつくる螺鈿などの装飾技法があります。','月と葉を淡い貝の光で描いた、小さな手紙入れです。'],
  [7,'hamada-sekishu-flower-tile','hamada','石州の花を押した小瓦','craft','石州瓦',['石州瓦工業組合','浜田の瓦'],craftVisit,
    ['石州瓦工業組合','https://www.sekisyu-kawara.jp/howto/quality/index.html'],
    '島根県西部の石見で作られる石州瓦は、耐火性の高い粘土を1,200度以上で焼き締めます。','軒先が花壇を見おろすよう、小さな花の印を付けた架空の瓦です。'],
  [8,'kaga-mizuhiki-blossom-case','kanazawa','加賀の水引の花入れ袋','craft','加賀水引細工',['加賀水引','加賀の水引'],craftVisit,
    ['津田水引折型','https://kagamizuhiki.com/apps/note/company/'],
    '加賀水引細工では、水引を立体的に結んで花などの形をつくる技が受け継がれています。','和紙の紐で赤と薄黄の花を結び、小さな袋に添えました。'],
  [9,'yamagata-cast-iron-kettle','yamagata','山形の薄肉の鋳鉄瓶','craft','山形鋳物',['山形の鋳物','山形の鉄瓶'],craftVisit,craft('0702'),
    '山形鋳物は、鋳肌のきめ細かさや、薄くつくる技に特徴があります。茶の湯釜なども作られてきました。','取っ手にやわらかな弧を描いた、棚に置くための小さな鉄瓶です。'],
  [10,'uetsu-shina-fiber-mat','tsuruoka','羽越のしな布の小敷物','craft','羽越しな布',['しな織','関川しな織'],craftVisit,craft('0103'),
    '羽越しな布は、シナノキなどの樹皮から繊維を取り出し、糸にして織る布です。','粗さの残る織り目に斜めの線を入れた、架空の敷物です。'],
  [11,'iga-kumihimo-marudai','iga','伊賀の丸台と組紐','craft','伊賀くみひも',['伊賀組紐','伊賀の組紐'],craftVisit,craft('0302'),
    '伊賀くみひもには、絹糸などを丸台や角台で組む手法があります。','糸を組んでいく途中を、丸台と赤い紐の模型にしました。'],
  [12,'shogawa-turned-wood-vessel','tonami','庄川の木目を追う花筒','craft','庄川挽物木地',['庄川の挽物木地','庄川の木工ろくろ'],craftVisit,craft('1501'),
    '庄川挽物木地は、木の塊をろくろで回しながら刃物で削り、木目を生かして仕上げる工芸です。','木目が流れる小さな花筒に、秋の穂を数本挿しました。'],
  [13,'kirigamine-azalea-tray','suwa','霧ヶ峰のつつじの小庭','nature','霧ヶ峰',['霧ヶ峰高原','霧ヶ峰のレンゲツツジ'],['hike','peak',...nature],
    ['霧ヶ峰自然保護センター','https://www.kirigamine-vc.jp/nature/life'],
    '霧ヶ峰の草原では、初夏にレンゲツツジがまとまって花を咲かせます。','つつじの咲く斜面を、苔色の小さな庭に描きました。'],
  [14,'shionomisaki-lighthouse-picture','kushimoto','潮岬の灯りのしずく額','community','潮岬灯台',['串本の潮岬灯台','潮岬'],nature,
    ['南紀串本観光協会','https://kankou-kushimoto.jp/watch/%e6%bd%ae%e5%b2%ac%e7%81%af%e5%8f%b0/'],
    '潮岬灯台は串本町に建つ白い灯台で、明治時代に設けられ、今も周辺を航行する船の目印になっています。','波の線と白い塔がのぞく、しずく形の小さな額です。'],
  [15,'toho-takatori-tea-bowl','toho','高取の釉がゆれる茶碗','craft','高取焼',['東峰村の高取焼','小石原の高取焼'],craftVisit,
    ['東峰村観光情報サイト','https://toho-info.com/articles/detail/bc51baa1-3c7a-43eb-8f8e-716b40354e1b'],
    '福岡県東峰村の小石原には高取焼を作る窯元があり、村ではそれぞれの窯の器を見ることができます。','足に土の赤みを残し、胴に淡い釉薬をかけた架空の茶碗です。'],
];

function keepsake([art,id,cityId,name,topic,subject,aliases,themes,[sourceName,source],fact,story,options],group){
  const town=routeKeepsakeTowns['route-'+cityId]??kinkiTowns[cityId]??nationalTowns[cityId]??(cityId==='kanazawa'?{id:'kanazawa',pref:'JP-17',name:'金沢市'}:undefined);
  return [id,{art,sheet:group,name,topic,subject,aliases:[subject,...aliases],themes,sourceName,source,fact,story,
    cityId:town.id,pref:town.pref,place:town.name,verified:'2026-12-11',booklet:true,...options}];
}

export const routeKeepsakeItems=Object.fromEntries([
  ...rows.map(row=>keepsake(row,sheet)),
  ...valleyRows.map(row=>keepsake(row,valleys)),
]);
export const routeKeepsakeArt={
  [valleys]:[[7,29,120,119],[7,11,120,119],[7,22,120,119],[7,15,120,119],[7,12,120,119],[35,9,93,119],[7,32,120,119],[7,33,120,119],[7,12,120,119],[15,9,113,119],[7,26,120,119],[22,9,105,119],[20,9,107,119],[7,38,120,119],[14,9,113,119],[7,39,120,119]],
  [sheet]:[[12,9,116,119],[8,9,120,119],[15,9,112,119],[7,11,120,119],[10,9,118,119],[34,9,93,119],[13,9,114,119],[25,9,102,119],[10,9,117,119],[7,14,120,119],[9,9,119,119],[16,9,112,119],[7,29,120,119],[18,9,109,119],[18,9,109,119],[16,9,111,119]],
};
