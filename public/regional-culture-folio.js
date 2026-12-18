const sheet='regional-culture-folio-history';
const places={
  hiraizumi:['culture-hiraizumi','JP-03','平泉町',38.986588,141.113846],
  tomioka:['culture-tomioka','JP-10','富岡市',36.259815,138.889526],
  sado:['culture-sado','JP-15','佐渡市',38.018604,138.368011],
  oda:['culture-oda','JP-32','大田市',35.192223,132.499725],
  nakagusuku:['culture-nakagusuku','JP-47','中城村',26.262011,127.789619],
  hagi:['hagi','JP-35','萩市'],
  karatsu:['karatsu','JP-41','唐津市'],
  sendai:['sendai','JP-04','仙台市'],
  hirosaki:['craft-hirosaki','JP-02','弘前市'],
  suwa:['route-suwa','JP-20','諏訪市'],
  hanamaki:['culture-hanamaki','JP-03','花巻市',39.388611,141.116898],
  munakata:['culture-munakata','JP-40','宗像市',33.80558,130.540588],
  ise:['culture-ise','JP-24','伊勢市',34.487492,136.709335],
  imabari:['imabari','JP-38','今治市'],
  yamagata:['route-yamagata','JP-06','山形市'],
  aomori:['culture-aomori','JP-02','青森市',40.822639,140.746964]
};

// GSI address-search points for new municipalities. These are regional selectors.
export const cultureTowns=Object.fromEntries(Object.values(places)
  .filter(([, , ,lat])=>Number.isFinite(lat))
  .map(([id,pref,name,lat,lon])=>[id,{id,pref,name,lat,lon}]));

export const cultureNames={
  'JP-02':'津軽の灯と縄文の記憶','JP-03':'祈りの庭と山の楽','JP-04':'仙台の七夕と街の暮らし',
  'JP-06':'山形の山寺と里','JP-10':'上州の糸とものづくり','JP-15':'佐渡の砂金と島の記憶',
  'JP-20':'諏訪の山と暮らし','JP-24':'伊勢の海辺の景色','JP-32':'石見の鉱山と山里',
  'JP-35':'萩の町と学び','JP-38':'瀬戸内の潮と航海','JP-40':'宗像の海と祈り',
  'JP-41':'唐津の曳山と城下町','JP-47':'琉球の城と石積み'
};

const rows=[
  [0,'hiraizumi-pond-garden','hiraizumi','浄土庭園の小さな池','tradition','毛越寺',['毛越寺庭園','平泉の浄土庭園'],
    'ユネスコ世界遺産センター','https://whc.unesco.org/en/list/1277/',
    '平泉の毛越寺に残る浄土庭園は、仏教の浄土を地上の景観に表す庭園の一例です。',
    '水面と苔の色を重ねた小さな庭の模型です。境内の植物を採らず、旅の景色を持ち帰れます。'],
  [1,'tomioka-silk-reel','tomioka','富岡の糸巻き','craft','富岡製糸場',['富岡シルク','富岡製糸場と絹産業遺産群'],
    '富岡市 富岡製糸場','https://www.tomioka-silk.jp/_tomioka-silk-mill/',
    '明治時代に建設された富岡製糸場では、海外の技術を取り入れ、機械を使って繭から生糸を取りました。',
    '木の枠に淡い絹色の糸を巻いた創作の糸巻きです。'],
  [2,'sado-gold-pan','sado','砂金さらいの浅皿','tradition','西三川砂金山',['佐渡島の金山','佐渡金山','佐渡西三川ゴールドパーク'],
    'ユネスコ世界遺産センター','https://whc.unesco.org/en/list/1698/',
    '佐渡島の金山を構成する西三川砂金山では、砂礫を処理して砂金を採る技術が発達しました。',
    '黒い浅皿に金色の粒を描いた模型です。現地での採取は必要ありません。'],
  [3,'iwami-mine-lamp','oda','石見の坑道を思う灯り','tradition','石見銀山',['龍源寺間歩','石見銀山世界遺産センター'],
    'ユネスコ世界遺産センター','https://whc.unesco.org/en/list/1246/',
    '石見銀山には採掘・製錬の跡と、銀を運んだ道や港町を含む文化的景観が残っています。',
    '銅色の枠から光が漏れる架空の灯りです。坑道で使われた実物の復元品とは異なります。'],
  [4,'nakagusuku-stone-fort','nakagusuku','中城の曲線の石垣','tradition','中城城跡',['中城城','中城グスク'],
    '中城城跡 公式サイト','https://www.nakagusuku-jo.jp/',
    '中城城跡には、地形に沿って組まれた石垣と、石積みの技術の違いを見られる郭があります。',
    '弧を描く石垣に小さな葉を添えた創作の模型です。'],
  [5,'hagi-study-desk','hagi','萩の小さな文机','tradition','松下村塾',['松陰神社','吉田松陰'],
    'ユネスコ世界遺産センター','https://whc.unesco.org/en/list/1484/',
    '萩の松下村塾は吉田松陰が教えた私塾で、明治日本の産業革命遺産の構成資産の一つです。',
    '小さな机に紙と筆を置いた、旅先で学ぶ時間を思い出すための飾りです。'],
  [6,'karatsu-festival-fish','karatsu','唐津の赤い鯛の小車','community','唐津くんちの曳山行事',['唐津くんち','曳山展示場','唐津神社'],
    '文化遺産オンライン（文化庁）','https://online.bunka.go.jp/heritages/detail/221914',
    '唐津神社の秋祭りでは、獅子や兜、鯛などの形に作られた曳山が町を巡ります。',
    '折り紙のような鯛を小さな車に乗せた創作の飾りです。'],
  [7,'sendai-paper-streamers','sendai','仙台の紙の吹き流し','community','仙台七夕まつり',['仙台七夕','仙台七夕飾り'],
    '仙台七夕まつり協賛会','https://www.sendaitanabata.com/',
    '仙台七夕まつりでは、竹に下げた吹き流しなどの紙飾りが通りを彩ります。',
    '紙の重なりと風に揺れる色を写した小さな飾りです。'],
  [8,'hirosaki-neputa-fan','hirosaki','弘前の扇形の灯り','community','弘前ねぷたまつり',['弘前ねぷた','津軽藩ねぷた村'],
    '弘前観光コンベンション協会','https://www.hirosaki-kanko.or.jp/edit.html?id=cat02_summer_neputa',
    '弘前ねぷたまつりでは、扇形などのねぷたが市内を練り歩きます。',
    '扇形の明かりに赤と藍を重ねた独自の図柄です。'],
  [9,'suwa-festival-timber','suwa','諏訪の木と縄の小飾り','tradition','御柱祭',['諏訪大社','御柱'],
    '御柱祭公式サイト','https://onbashira.jp/',
    '諏訪大社の御柱祭では、山から選んだ木を曳き、社殿の周りに御柱を建てます。',
    '木肌と縄の表情を描いた架空の小飾りです。行事への参加は獲得条件に含みません。'],
  [10,'hanamaki-kagura-flute','hanamaki','早池峰の笛の小飾り','tradition','早池峰神楽',['大償神楽','岳神楽','早池峰神社'],
    'ユネスコ無形文化遺産','https://ich.unesco.org/en/RL/hayachine-kagura-00272',
    '早池峰神楽では、太鼓や鉦、笛の伴奏に合わせて舞が披露されます。',
    '竹の節と口元の赤い糸を描いた笛の模型です。'],
  [11,'munakata-island-miniature','munakata','宗像の海の小景','tradition','宗像大社',['海の道むなかた館','宗像・沖ノ島と関連遺産群','宗像大社辺津宮'],
    'ユネスコ世界遺産センター','https://whc.unesco.org/en/list/1535/',
    '宗像・沖ノ島と関連遺産群には、海上交通と結びついた古代の祭祀の跡が残っています。',
    '島影を遠くから眺める、小さな海の模型です。公開施設での見学や記録で獲得できます。'],
  [12,'ise-paired-rocks','ise','二見の岩と波の模型','tradition','二見興玉神社',['夫婦岩','二見浦'],
    '二見興玉神社','https://futamiokitamajinja.or.jp/',
    '二見浦の夫婦岩は沖合に並ぶ二つの岩で、岩の間に大注連縄が掛けられています。',
    '岸から望む岩と青い波を、手のひらに収まる景色にしました。'],
  [13,'imabari-tidal-scroll','imabari','島と潮の絵巻','tradition','村上海賊ミュージアム',['村上海賊','能島','宮窪'],
    '今治市 村上海賊ミュージアム','https://www.city.imabari.ehime.jp/museum/suigun/',
    '村上海賊は島々の間を通る潮流を知り、中世の瀬戸内海の航行に関わりました。',
    '群青色で島と潮を描いた創作の絵巻です。航行案内には使えません。',{wall:true}],
  [14,'yamadera-stone-steps','yamagata','山寺の石段の小景','tradition','立石寺',['山寺','宝珠山立石寺'],
    '宝珠山 立石寺','https://rissyakuji.jp/',
    '山形市の立石寺では、山の斜面の石段を登ると岩場や堂宇が見えてきます。',
    '苔色の岩の間に小さな階段を描いた、山寺の思い出の模型です。'],
  [15,'sannai-jomon-posts','aomori','縄文の柱穴をたどる模型','tradition','三内丸山遺跡',['三内丸山遺跡センター','大型掘立柱建物'],
    '縄文遺跡群世界遺産保存活用協議会','https://jomon-japan.jp/learn/jomon-sites/sannai-maruyama',
    '三内丸山遺跡では、大きな柱穴が六つ並ぶ大型掘立柱建物の跡が見つかりました。',
    '六本の柱と土の色を手掛かりにした創作の模型です。建物の形には複数の考え方があります。']
];

export const cultureItems=Object.fromEntries(rows.map(([art,id,key,name,topic,subject,aliases,sourceName,source,fact,story,options])=>{
  const [cityId,pref,place]=places[key];
  return [id,{name,cityId,pref,place,topic,subject,aliases:[subject,...aliases],themes:['tour','art','photo'],
    sourceName,source,fact,story,verified:'2026-12-18',art,sheet,booklet:true,...options}];
}));

export const cultureArt={[sheet]:[
  [7,61,120,119],[7,39,120,119],[7,47,120,119],[37,9,91,119],
  [7,41,120,119],[7,35,120,119],[7,29,120,119],[7,20,120,119],
  [7,29,120,119],[7,16,120,119],[7,48,120,119],[7,27,120,119],
  [7,44,120,119],[7,25,120,119],[7,13,120,119],[7,30,120,119]
]};
