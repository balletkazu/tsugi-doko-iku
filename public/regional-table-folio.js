// Municipality representative points from the GSI address search.
const towns=[
  ['goshogawara','JP-02','五所川原市',40.807739,140.446075],
  ['watari','JP-04','亘理町',38.044262,140.86792],
  ['sakata','JP-06','酒田市',38.914639,139.836548],
  ['niigata','JP-15','新潟市',37.916077,139.036545],
  ['saku','JP-20','佐久市',36.24889,138.476944],
  ['kyotango','JP-26','京丹後市',35.624168,135.061111],
  ['uwajima','JP-38','宇和島市',33.223251,132.560867],
  ['ozu','JP-38','大洲市',33.50618,132.544495],
  ['fukuoka','JP-40','福岡市',33.59,130.401672],
  ['saiki','JP-44','佐伯市',32.959805,131.900009],
  ['hitoyoshi','JP-43','人吉市',32.205631,130.760162],
  ['miyazaki','JP-45','宮崎市',31.907681,131.420288],
];
export const tableFolioTowns=Object.fromEntries(towns.map(([key,pref,name,lat,lon])=>{
  const id='table-folio-'+key;
  return [id,{id,pref,name,lat,lon}];
}));
const reusedTowns={
  hachinohe:['nature-folio-hachinohe','JP-02','八戸市'],tsuruoka:['route-tsuruoka','JP-06','鶴岡市'],
  sado:['culture-sado','JP-15','佐渡市'],nagano:['alps-nagano','JP-20','長野市'],
  koya:['koya','JP-30','高野町'],takamatsu:['takamatsu','JP-37','高松市'],
  tatsugo:['route-tatsugo','JP-46','龍郷町'],kagoshima:['kagoshima','JP-46','鹿児島市'],
};

export const tableFolioNames={
  'JP-02':'浜と津軽の食卓','JP-04':'川と海をめぐる食卓','JP-06':'庄内の冬と節句',
  'JP-15':'佐渡と越後の食卓','JP-20':'信濃の里と水田','JP-26':'丹後の祭りの食卓','JP-30':'高野の台所',
  'JP-37':'讃岐の台所','JP-38':'伊予の祝いの食卓','JP-40':'博多の朝ごはん',
  'JP-43':'人吉球磨の秋祭り','JP-44':'佐伯の漁師町','JP-45':'日向の夏の台所','JP-46':'薩摩と奄美の食卓',
};

const table=[
  ['hachinohe-ichigoni-bowl','hachinohe','八戸のいちご煮の青い椀','いちご煮',['八戸のいちご煮'],'ichigoni_aomori',
    '八戸市など青森県南部の太平洋沿岸では、ウニとアワビの吸い物「いちご煮」が伝わります。',
    'ウニの小さな粒が海の色の椀に浮かぶ、浜の食卓を思い出すミニチュアです。'],
  ['goshogawara-sushiko-tub','goshogawara','西北津軽のすしこの木鉢','すしこ',['津軽のすしこ','西北津軽の赤めし','すしこ（赤めし）'],'sushiko_aomori',
    '西北津軽の「すしこ」は、蒸したもち米に赤じそや野菜の漬物を混ぜ、乳酸発酵させる郷土食です。',
    '雪の季節の保存食を思い、小さな木鉢いっぱいに赤紫の粒を重ねました。'],
  ['watari-harako-rice-box','watari','亘理のはらこ飯の弁当箱','はらこ飯',['亘理のはらこ飯','荒浜のはらこ飯'],'harako_meshi_miyagi',
    '亘理町のはらこ飯は、煮たサケの汁で炊いたご飯に、サケの身とイクラを盛ります。',
    'サケとイクラを青い弁当箱に詰め、秋の旅で出会った味の飾りにしました。'],
  ['tsuruoka-sasamaki-leaf-parcels','tsuruoka','鶴岡の笹巻きの小さな盆','笹巻き',['鶴岡の笹巻き','庄内の笹巻き','笹巻'],'sasamaki_yamagata',
    '山形の笹巻きはもち米を笹の葉に包んでゆでる行事食です。鶴岡市南部には灰汁水で煮る作り方が伝わります。',
    'ひもで結んだ笹の包みを三つ並べ、端午の節句の小さな飾りにしました。',
    [['kagoshima-akumaki-bamboo-wrap','葉と灰汁を使う南の節句の味']]],
  ['sakata-dongara-winter-pot','sakata','庄内の寒鱈を煮る小鍋','どんがら汁',['寒鱈汁','酒田の寒鱈汁','庄内のどんがら汁'],'dongarajiru_yamagata',
    '庄内のどんがら汁は、冬の寒ダラをあらや内臓まで使って煮る汁物です。岩のりを添える食べ方もあります。',
    '雪の日に食べた温かな汁を思い、小さな深鍋に魚と具を盛りました。'],
  ['sado-igoneri-striped-plate','sado','佐渡のいごねりの角皿','いごねり',['佐渡のいごねり','いご草'],'igoneri_niigata',
    '佐渡のいごねりは、日本海で採れるいご草を煮溶かして練り、薄くのばして冷やした海藻の料理です。',
    '薄く切ったいごねりを少しずつ重ね、青い角皿に盛りました。',
    [['fukuoka-okyuto-oval-plate','博多にも伝わる海藻を固める食文化']]],
  ['niigata-noppe-red-lidded-bowl','niigata','越後ののっぺの朱椀','のっぺ',['新潟ののっぺ','越後ののっぺ'],'noppe_niigata',
    '新潟ののっぺは、里芋を中心に野菜やきのこを煮る家庭料理で、正月などにも食べられます。',
    '木のふたを少し開けて、角切りの具が見える小さな朱椀にしました。'],
  ['nagano-konetsuke-iron-pan','nagano','北信のこねつけの鉄鍋','こねつけ',['北信のこねつけ','信州のこねつけ'],'kone_tsuke_nagano',
    '北信・東信のこねつけは、ご飯と小麦粉をこねて焼き、みそだれやしょうゆだれなどをつける郷土食です。',
    '色の濃い焼き目を描いて、素朴なこねつけを小さな鉄鍋に残しました。'],
  ['saku-koi-miso-earthenware','saku','佐久の鯉こくの土鍋','鯉こく',['佐久鯉','佐久の鯉こく','こいこく'],'koikoku_nagano',
    '佐久では佐久平の水田を利用した鯉の養殖が行われてきました。鯉こくは鯉をみそで煮込む汁物です。',
    '大きな切り身とみその色を描き、両手で持つ小さな土鍋に仕立てました。'],
  ['kyotango-barazushi-wooden-box','kyotango','丹後ばらずしのまつぶた','丹後ばらずし',['ばらずし','京丹後のばらずし','丹後のばらずし'],'barazushi_kyoto',
    '丹後では、すし飯にサバのおぼろや具を重ねるばらずしを、「まつぶた」と呼ぶ浅い木箱に盛ります。',
    'サバのおぼろや卵の彩りを描き、祭りの食卓に置かれる木箱を一つの飾りにしました。'],
  ['koya-sesame-tofu-blue-dish','koya','高野のごま豆腐の青皿','ごま豆腐',['高野山のごま豆腐','胡麻豆腐','高野山の精進料理'],'goma_toufu_wakayama',
    '高野山の精進料理に親しまれてきたごま豆腐は、ごまと葛を練り上げて冷やし固めます。',
    'ごまの細かな粒が見える二切れを、青い小皿に並べました。'],
  ['takamatsu-shoyu-beans-bowl','takamatsu','讃岐のしょうゆ豆の小鉢','しょうゆ豆',['讃岐のしょうゆ豆','醤油豆','高松のしょうゆ豆'],'shouyu_mame_kagawa',
    '香川県のしょうゆ豆は、乾燥させたそら豆を煎り、熱いうちにしょうゆなどの調味液に漬け込む郷土食です。',
    '茶色く照るそら豆を一粒ずつ描き、木のさじを添えました。'],
  ['uwajima-fukumen-four-seasons-tray','uwajima','宇和島のふくめんの四季盆','ふくめん',['宇和島のふくめん','宇和島の四季のふくめん'],'fukumen_ehime',
    '宇和島周辺の祝い料理「ふくめん」は、糸こんにゃくの上を魚のそぼろやねぎ、みかんの皮で彩ります。彩りには四季を表すという説があります。',
    '四つの色が並ぶ形をもとに、架空の朱色の角盆に盛り付けました。'],
  ['ozu-imotaki-iron-kettle','ozu','大洲のいもたきの吊り鍋','いもたき',['大洲のいもたき','伊予のいもたき','芋炊き'],'imotaki_ehime',
    '大洲を発祥とするいもたきは、里芋と鶏肉などを煮る鍋料理です。愛媛では秋の河原などで鍋を囲む風習があります。',
    '丸い里芋をのぞかせ、川辺に持ち出せそうな吊り手の鍋に仕立てました。'],
  ['fukuoka-okyuto-oval-plate','fukuoka','博多のおきゅうとの細皿','おきゅうと',['博多のおきゅうと','福岡のおきゅうと','おきうど'],'oquto_fukuoka',
    '福岡市の「おきゅうと」は、海藻のエゴノリを煮溶かし、小判形に固めた朝食の定番でした。',
    '細く切ったおきゅうとに小さな薬味を添え、朝の食卓を思い出す器にしました。',
    [['sado-igoneri-striped-plate','佐渡でいご草を薄くのばす食文化']]],
  ['tatsugo-keihan-broth-set','tatsugo','奄美の鶏飯の椀とだし差し','鶏飯',['奄美の鶏飯','龍郷の鶏飯','けいはん'],'keihan_kagoshima',
    '奄美地域の鶏飯は、ご飯にほぐした鶏肉や錦糸卵などをのせ、鶏ガラのだしをかけるもてなしの料理です。',
    '具を放射状に並べた小さな椀に、手で傾ける姿を思い描けるだし差しを添えました。'],
  ['kagoshima-akumaki-bamboo-wrap','kagoshima','薩摩のあくまきの竹皮包み','あくまき',['鹿児島のあくまき','灰汁巻き','薩摩のあくまき'],'akumaki_kagoshima',
    '鹿児島のあくまきは、もち米を竹の皮で包み、灰汁で煮る端午の節句の餅菓子です。',
    '竹の皮の筋とむっちりした断面を描き、包みと切り分けた一皿を並べました。',
    [['tsuruoka-sasamaki-leaf-parcels','鶴岡に伝わる灰汁水で煮る笹巻き']]],
  ['saiki-gomadashi-blue-jar','saiki','佐伯のごまだしの青い壺','ごまだし',['佐伯のごまだし','ごまだしうどん','佐伯ごまだし'],'gomadashi_oita',
    '佐伯のごまだしは、焼き魚の身にごまやしょうゆを合わせてすりつぶす調味料で、うどんなどに使われます。',
    '漁師町の食卓を思い、魚とごまの粒が見える青い壺に仕立てました。'],
  ['hitoyoshi-tsubon-soup-bowl','hitoyoshi','人吉球磨のつぼん汁の深椀','つぼん汁',['人吉のつぼん汁','球磨のつぼん汁','壺の汁'],'tsubon_jiru_kumamoto',
    '人吉球磨のつぼん汁は、鶏肉や里芋、ごぼうなどを醤油味で煮る汁物で、秋祭りなどで供されてきました。',
    '角切りの具が見える木目の深椀に、とりわけ用のさじを添えました。'],
  ['miyazaki-hiyajiru-blue-set','miyazaki','日向の冷や汁の青い膳','冷や汁',['宮崎の冷や汁','日向の冷や汁','宮崎の冷汁'],'hiyajiru_miyazaki',
    '宮崎平野部の冷や汁は、魚やみそなどで作った冷たい汁に豆腐やきゅうりを合わせ、麦飯などにかけて食べます。',
    '涼しげな青い器と注ぎ器を合わせ、夏の日の食卓を飾れる膳にしました。'],
];

export const tableFolioItems=Object.fromEntries(table.map(([id,key,name,subject,aliases,sourceId,fact,story,related],index)=>{
  const newTown=tableFolioTowns['table-folio-'+key];
  const [cityId,pref,place]=reusedTowns[key]??[newTown.id,newTown.pref,newTown.name];
  const sheet=index<16?'regional-table-folio-01':'regional-table-folio-02';
  return [id,{name,cityId,topic:'food',subject,place,pref,aliases:[subject,...aliases],themes:['meal'],
    sourceName:'農林水産省 うちの郷土料理',source:`https://www.maff.go.jp/j/keikaku/syokubunka/k_ryouri/search_menu/menu/${sourceId}.html`,
    fact,story,verified:'2026-12-18',sheet,art:index%16,booklet:true,...(related?{related}:{})}];
}));

export const tableFolioArt={
  'regional-table-folio-01':[[7,61,120,119],[7,51,120,119],[7,52,120,119],[7,55,120,119],[7,70,120,119],[7,70,120,119],[7,41,120,119],[7,61,120,119],
    [7,68,120,119],[7,49,120,119],[7,65,120,119],[7,64,120,119],[7,52,120,119],[7,45,120,119],[7,73,120,119],[7,57,120,119]],
  'regional-table-folio-02':[[7,37,120,119],[7,43,120,119],[7,44,120,119],[7,44,120,119]],
};
