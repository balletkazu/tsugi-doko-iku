// Municipality representative points from the GSI address search.
const towns=[
  ['shimogyo','JP-26','京都市下京区',34.987606,135.755478],
  ['shimada','JP-22','島田市',34.836121,138.176941],
  ['hakodate','JP-01','函館市',41.768688,140.728943],
  ['muko','JP-26','向日市',34.94838,135.698364],
  ['ikoma','JP-29','生駒市',34.691944,135.700562],
  ['kamikawa','JP-28','神河町',35.064217,134.739838],
  ['kasai','JP-28','加西市',34.927864,134.841797],
  ['okuizumo','JP-32','奥出雲町',35.197498,133.002502],
  ['tsu','JP-24','津市',34.718613,136.505676],
  ['awaji','JP-28','淡路市',34.439732,134.914963],
  ['kainan','JP-30','海南市',34.157532,135.23967],
  ['okazaki','JP-23','岡崎市',34.954803,137.173065],
  ['hamamatsu','JP-22','浜松市',34.710808,137.726303],
  ['nishinoshima','JP-32','西ノ島町',36.091824,133.013474],
  ['tono','JP-03','遠野市',39.330688,141.531387],
  ['sakaiminato','JP-31','境港市',35.539627,133.231628],
  ['shingu','JP-30','新宮市',33.724136,135.992538],
  ['yufu','JP-44','由布市',33.180122,131.426834],
];
const makeTown=([key,pref,name,lat,lon])=>({id:'heritage-'+key,pref,name,lat,lon});
export const heritageTowns=Object.fromEntries(towns.map(row=>{const town=makeTown(row);return [town.id,town];}));
const townFor=key=>heritageTowns['heritage-'+key]??(key==='iga'?{id:'route-iga',pref:'JP-24',name:'伊賀市'}:null);

export const heritageNames={
  'JP-01':'函館の港と建物','JP-03':'遠野の水辺と昔話','JP-22':'茶畑と織りの手帖','JP-23':'岡崎の醸造文化',
  'JP-24':'伊賀・伊勢の手仕事','JP-26':'京の工房と竹林','JP-28':'播磨の草原と淡路の香り',
  'JP-29':'生駒の竹と茶','JP-30':'紀州の漆器と熊野の食卓','JP-31':'弓ヶ浜の食卓',
  'JP-32':'出雲と隠岐の手帖','JP-44':'大分の小麦の食文化'
};

const craft=['art','tour'],nature=['nature','walk','hike','photo','tour'],heritage=['tour','walk','photo','art'];
const association=code=>['伝統的工芸品産業振興協会','https://kougeihin.jp/craft/'+code+'/'];
const food=key=>['農林水産省 うちの郷土料理','https://www.maff.go.jp/j/keikaku/syokubunka/k_ryouri/search_menu/menu/'+key+'.html'];
const objects=[
  [0,'kyoto-maple-folding-fan','shimogyo','京の楓をひらく小扇','craft','京扇子',['扇子の工房','京扇子の工房'],craft,association('1411'),
    '京扇子には、骨や扇面などを分業で仕上げる技が伝わっています。','旅で出会った楓を架空の扇面に散らしました。小さな胸飾りにもできます。',{wear:true}],
  [1,'shimada-makinohara-tea-rows','shimada','牧之原の茶畑の小景','community','牧之原大茶園',['牧之原台地の茶畑','初倉の茶畑'],heritage,
    ['島田市観光協会','https://shimada-ta.jp/tourist/makinohara-tea-garden/'],
    '牧之原台地には茶畑が広がり、島田市の初倉周辺からも茶園の景観を眺められます。','茶の畝の丸い稜線を重ねた、指先で眺めるための畑の模型です。'],
  [2,'hakodate-red-brick-wharf-model','hakodate','函館の赤れんがの港倉庫','community','金森赤レンガ倉庫',['函館の赤レンガ倉庫','函館ベイエリア'],heritage,
    ['金森赤レンガ倉庫','https://hakodate-kanemori.com/'],
    '函館のベイエリアには港と倉庫の景観が残り、金森赤レンガ倉庫の建物を訪ねられます。','港の建物を思い、れんがと小窓を並べた架空の一棟です。'],
  [3,'muko-bamboo-path-model','muko','向日の竹の径の小庭','community','竹の径',['向日市の竹の径','向日丘陵の竹林'],heritage,
    ['向日市観光協会','https://muko-kankou.jp/recommend/detail.html?id=585'],
    '向日丘陵にある「竹の径」では、竹林を守りながら、竹の枝を束ねた垣などが整えられています。','竹の間を抜ける細い小径を思い、小さな庭の模型にしました。'],
  [4,'ikoma-bamboo-whisk','ikoma','高山の竹を割いた小茶筌','craft','高山茶筌',['高山竹林園','高山の茶せん','生駒の茶筌'],craft,association('0625'),
    '生駒市高山では竹を細く割り、穂を整えて茶筌を作る手業が伝わっています。','しなやかな穂の広がりを描き、小さな藍の敷布を添えました。',{related:[['suruga-bamboo-vase','竹を細く割って形にする手仕事'],['katsuyama-handled-bamboo-basket','竹のひごを編む暮らしの道具']]}],
  [6,'kamikawa-susuki-hill-miniature','kamikawa','砥峰のすすきの丘の小景','nature','砥峰高原',['とのみね自然交流館','砥峰のススキ'],nature,
    ['神河町公式観光サイト','https://www.kamikawa-navi.jp/guide/spot/795'],
    '砥峰高原は神河町の高原で、ススキの草原が見どころです。','秋の波のように穂を並べ、遠くに続く草原を小さく描きました。'],
  [7,'kasai-three-roof-diorama','kasai','一乗寺を思う三重の屋根','tradition','一乗寺三重塔',['加西の一乗寺','法華山一乗寺'],heritage,
    ['文化遺産オンライン','https://online.bunka.go.jp/heritages/detail/156925'],
    '加西市の一乗寺三重塔は、平安時代末期の建築として伝わる国宝です。','屋根の重なりをもとに、森の中にたたずむ架空の小さな塔にしました。'],
  [8,'iga-earth-glaze-flask','iga','伊賀の土肌を写す小徳利','craft','伊賀焼',['伊賀焼の窯','古伊賀','伊賀焼伝統産業会館'],craft,
    ['三重県立美術館','https://www.bunka.pref.mie.lg.jp/art-museum/55574038647.htm'],
    '伊賀では、桃山時代には茶の湯に用いる焼きものが焼かれていました。','土と薪の色を重ねた架空の小徳利と、おそろいの小杯です。'],
  [9,'okuizumo-wooden-soroban','okuizumo','雲州の珠を並べた木枠','craft','雲州そろばん',['横田のそろばん','雲州そろばん伝統産業会館'],craft,association('1006'),
    '雲州そろばんは島根県奥出雲町などで生産され、珠と枠を仕立てる手仕事が受け継がれています。','木の色が一粒ずつ異なる、机の上に置く架空の小さなそろばんです。',{related:[['ono-five-columns-abacus','珠と木枠を組むもう一つの産地']]}],
  [10,'tsu-ise-cotton-check-swatches','tsu','伊勢木綿を思う紺の格子の布巻き','craft','伊勢木綿',['伊勢木綿の工房','津の伊勢木綿'],craft,
    ['三重県観光連盟','https://www.kankomie.or.jp/spot/481'],
    '伊勢木綿は三重県津市などで織られてきた木綿の織物で、格子や縞の柄が見られます。','少しずつ太さの違う線を紺と白で織った架空の見本布です。'],
  [11,'awaji-incense-sand-bowl','awaji','淡路の香りを思う小さな香立て','craft','パルシェ香りの館',['淡路島の香りの館','香りの手作り体験'],craft,
    ['パルシェ 香りの館・香りの湯','https://www.parchez.co.jp/'],
    '淡路市の香りの館では、植物を使った香水などを仕立てる手作り体験が案内されています。','香りの思い出から発想した小さな陶器です。細い香を挿した形で、火を使わずに飾れます。'],
  [12,'kainan-vermilion-lacquer-tray','kainan','紀州の朱を重ねた小盆','craft','紀州漆器',['黒江の漆器','紀州漆器伝統産業会館','根来塗'],craft,association('0520'),
    '紀州漆器には、朱色の下から黒がのぞく根来塗などがあります。','使うほど色が重なって見えるように描いた、架空の朱の盆とふた付きの器です。'],
  [13,'okazaki-miso-weight-and-vat','okazaki','岡崎の味噌蔵を思う仕込み桶','food','八丁味噌',['八帖町の味噌蔵','八丁味噌の蔵'],['meal','tour'],
    ['岡崎市観光協会','https://okazaki-kanko.jp/feature/miso/top'],
    '岡崎の八丁味噌の伝統的な仕込みでは、大きな木桶に石の重しを積みます。','桶と石の組み合わせに着想を得た小さな模型で、蔵や商品の銘柄は入れていません。'],
  [14,'hamamatsu-enshu-indigo-folds','hamamatsu','遠州の藍色を重ねた織り布','craft','遠州綿紬',['浜松の遠州綿紬','遠州綿紬の織物'],craft,
    ['遠州綿紬 ぬくもり工房','https://nukumorikoubou.com/'],
    '遠州綿紬は浜松を含む遠州地域の木綿織物で、糸の色を変えて縞を表します。','遠くから見ると青い影に見えるよう、架空の濃紺の縞布を三枚折り重ねました。'],
  [15,'nishinoshima-kuniga-rock-and-waves','nishinoshima','国賀の岩と波の小景','nature','国賀海岸',['隠岐国賀海岸','摩天崖','通天橋'],nature,
    ['文化庁 国指定文化財等データベース','https://kunishitei.bunka.go.jp/heritage/detail/401/2198'],
    '西ノ島の国賀海岸では、長い海食崖や奇岩が見られます。','赤茶の岩と青い海が出会うようすを、指先ほどの小景にしました。',{related:[['tojinbo-wave-gully','日本海の波と岩がつくる別の海岸']]}],
];
const table=[
  [0,'sakaiminato-itadaki-leaf-dish','sakaiminato','弓ヶ浜のいただきの葉皿','food','いただき',['弓ヶ浜のいただき','鳥取のいただき'],['meal'],food('itadaki_tottori'),
    '鳥取県西部や弓ヶ浜に伝わる「いただき」は、油揚げに米と具を詰めて炊く郷土料理です。','葉の皿にふっくらした油揚げを二つ並べた、食卓の記憶の飾りです。'],
  [1,'yufu-yaseuma-blue-rim-plate','yufu','大分のやせうまの青縁皿','food','やせうま',['大分のやせうま','由布のやせうま'],['meal'],food('yaseuma_oita'),
    'やせうまは大分県に伝わる、小麦粉の平たい麺をゆでて、きな粉などをまぶす料理です。','素朴な麺の重なりを、青い縁の小皿に盛り付けました。'],
  [2,'shingu-mehari-leaf-parcels','shingu','熊野のめはりずしの葉皿','food','めはりずし',['めはり寿司','新宮のめはりずし','熊野のめはりずし'],['meal'],food('mehari_zushi_wakayama'),
    '和歌山県南部に伝わるめはりずしは、高菜の漬物の葉でご飯を包む郷土料理です。','二つの葉包みと小さな葉皿で、熊野での食事を思い出せます。',{related:[['sakaiminato-itadaki-leaf-dish','米を包む弓ヶ浜の郷土料理']]}],
  [3,'tono-kappa-pool-bridge','tono','カッパ淵を思う水辺の小景','tradition','カッパ淵',['遠野のカッパ淵','常堅寺裏のカッパ淵'],heritage,
    ['遠野市観光協会・遠野時間','https://tonojikan.jp/tourism/kappabuchi-pool/'],
    '遠野市土淵町のカッパ淵には、カッパが現れたという話が伝わっています。','小さな橋と水のゆらぎだけを描き、物語の続きを想像できる水辺にしました。',{lore:true}],
];
const objectSheet='regional-heritage-01',tableSheet='regional-heritage-table';

function keepsake([art,id,key,name,topic,subject,aliases,themes,[sourceName,source],fact,story,options],sheet){
  const town=townFor(key);
  return [id,{art,sheet,name,topic,subject,aliases:[subject,...aliases],themes,sourceName,source,fact,story,
    cityId:town.id,pref:town.pref,place:town.name,verified:'2026-12-14',booklet:true,...options}];
}
export const heritageItems=Object.fromEntries([
  ...objects.map(row=>keepsake(row,objectSheet)),
  ...table.map(row=>keepsake(row,tableSheet)),
]);

export const heritageArt={
  [objectSheet]:[[7,41,120,119],[7,26,120,119],[7,13,120,119],[7,11,120,119],[7,12,120,119],null,[7,25,120,119],[10,9,118,119],[7,11,120,119],[7,44,120,119],[7,26,120,119],[17,9,110,119],[7,38,120,119],[7,27,120,119],[7,18,120,119],[7,29,120,119]],
  [tableSheet]:[[7,50,120,119],[7,62,120,119],[7,51,120,119],[7,61,120,119],null,null,null,null,null,null,null,null,null,null,null,null]
};
