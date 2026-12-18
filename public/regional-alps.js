const craft='伝統的工芸品産業振興協会';
const places={
  takaoka:['JP-16','高岡市',36.754074,137.025711],
  nanto:['JP-16','南砺市',36.557453,136.875427],
  toyama:['JP-16','富山市',36.695904,137.213715],
  namerikawa:['JP-16','滑川市',36.764442,137.34111],
  tateyama:['JP-16','立山町',36.663486,137.313705],
  matsumoto:['JP-20','松本市',36.238056,137.971954],
  ueda:['JP-20','上田市',36.401978,138.248672],
  chikuma:['JP-20','千曲市',36.530811,138.114914],
  azumino:['JP-20','安曇野市',36.303944,137.905777],
  nagano:['JP-20','長野市',36.648537,138.194824],
  shiojiri:['JP-20','塩尻市',36.114998,137.953613]
};
export const alpsTowns=Object.fromEntries(Object.entries(places).map(([id,[pref,name,lat,lon]])=>['alps-'+id,{id:'alps-'+id,pref,name,lat,lon}]));
export const alpsNames={'JP-16':'富山の海と山の手仕事','JP-20':'信州の水と暮らし'};
const rows=[
  [0,'takaoka-lacquer','takaoka','蝶の貝を散らした漆の盆','craft','高岡漆器',['高岡地域地場産業センター'],['art','tour'],craft,'https://kougeihin.jp/craft/0512/','高岡漆器には、貝を使った青貝塗や彫刻塗などの技法があります。','光の角度で羽の色が変わる、旅人の小さな丸盆。'],
  [1,'inami-iris-carving','nanto','木彫りの花の小欄間','craft','井波彫刻',['井波彫刻総合会館','井波の彫刻'],['art','tour'],craft,'https://kougeihin.jp/craft/0615/','井波では寺院の彫刻を通して木彫りの技が継承され、欄間などの制作が続いています。','何層もの花びらに陰が落ちる、小さな欄間の模型。',{wall:true}],
  [2,'etchu-paper','nanto','繊維の見える和紙帖','craft','越中和紙',['五箇山和紙','五箇山の和紙'],['art','tour'],'高岡地域地場産業センター','https://www.takaokajibasan.or.jp/products#ettyu_washi','五箇山では加賀藩の御用紙を生産するなかで、上質な紙を漉く技が発達しました。','紙の端の毛羽と小枝を重ね、手漉きの感触を思い出す品にしました。'],
  [3,'gokayama-house-model','nanto','雪国の合掌家屋の模型','community','五箇山合掌造り集落',['相倉','菅沼','五箇山'],['tour','photo','walk'],'五箇山観光情報サイト','https://gokayama-info.jp/','五箇山の相倉と菅沼に、合掌造りの家屋が残る世界遺産の集落があります。','木の壁と急な茅葺き屋根を、手のひらサイズの家にしました。'],
  [4,'toyama-trout-sushi','toyama','笹を開くます寿司の桶','food','ます寿司',['ますずし','ます寿し','ますのすし'],['meal'],'農林水産省 うちの郷土料理','https://www.maff.go.jp/j/keikaku/syokubunka/k_ryouri/search_menu/menu/37_20_toyama.html','富山のます寿司は、薄紅色のますを酢飯と合わせた押し寿司です。笹を敷いた曲げ物で締めます。','旅先の食卓で蓋を開けたときを描いた、架空の小さな桶です。'],
  [5,'namerikawa-squid-globe','namerikawa','ほたるいかの光の玉','nature','ほたるいかミュージアム',['滑川のほたるいか','ホタルイカの光'],['nature','photo','tour'],'ほたるいかミュージアム','https://hotaruikamuseum.com/museum','滑川のほたるいかミュージアムは、光を放つほたるいかの生態を紹介しています。','淡い海の色と小さな光を、飾り玉の中に描きました。'],
  [6,'amaharashi-window','takaoka','雨晴の海と山の小額','nature','雨晴海岸',['雨晴','女岩'],['nature','photo','tour','walk'],'とやま観光ナビ','https://www.info-toyama.com/attractions/21011','雨晴海岸からは富山湾の向こうに立山連峰を望めることがあります。','遠い山と海の岩を小さく描いた、木枠の絵です。'],
  [7,'tateyama-sabo-model','tateyama','立山の砂防を伝える水の模型','community','本宮砂防堰堤',['立山砂防','立山砂防展示'],['tour','photo','art'],'国土交通省 立山砂防事務所','https://www.hrr.mlit.go.jp/tateyama/jigyo/shisetsu.html','立山砂防の設備には、国の重要文化財に指定されている本宮砂防堰堤などがあります。','石段と水の流れで砂防の働きを表した架空の模型です。'],
  [8,'matsumoto-castle-miniature','matsumoto','黒い軒を重ねた小さな城','tradition','松本城',['国宝松本城'],['tour','photo','art','walk'],'松本城公式ホームページ','https://www.matsumoto-castle.jp/','松本城には国宝に指定された天守が残ります。','黒い板壁と白い壁を手のひらに収めた、旅人の小さな模型です。'],
  [10,'shinshu-tsumugi-cloth','ueda','信州紬の青い布見本','craft','信州紬',['上田紬'],['art','tour'],craft,'https://kougeihin.jp/craft/0117/','信州紬は長野県内の各地で織られてきた紬の総称です。糸を先に染めて織るものがあります。','節のある糸の光が伝わるよう、青い布と糸巻きを組み合わせました。'],
  [11,'chikuma-apricot-tray','chikuma','千曲のあんずの小皿','food','あんずの里',['千曲のあんず','あんずの里物産館'],['meal','tour'],'信州千曲観光局','https://chikuma-kanko.com/tourist-guide/shinanonosato/','千曲市の森・倉科はあんずの産地として知られ、春には花が山あいを彩ります。','小さな枝葉を添えて、熟した実の色を木皿の上に描きました。'],
  [12,'azumino-wasabi-channel','azumino','わさび田の水路の飾り','nature','安曇野のわさび田',['安曇野わさび','大王わさび農場','わさび田'],['tour','nature','photo'],'安曇野市観光協会','https://azumino-e-tabi.net/wasabi/','安曇野では湧水を生かしてわさびが栽培されています。','水と小石の間に葉が並ぶ、わさび田を模した手のひらサイズの飾りです。'],
  [13,'taisho-pond-reflection','matsumoto','大正池の水鏡','nature','大正池',['上高地の大正池'],['walk','photo','nature','hike'],'上高地公式ウェブサイト','https://www.kamikochi.or.jp/learn/spots/11/','大正池は、1915年の焼岳の噴火で流れがせき止められて生まれました。','山と立ち枯れの木が水に映る風景を、小さな置き物にしました。'],
  [14,'togakushi-bamboo-basket','nagano','戸隠の竹を思う浅いざる','craft','戸隠竹細工センター',['戸隠竹細工','戸隠の竹細工'],['tour','art'],'戸隠観光協会','https://togakushi-21.jp/spot/383/','戸隠では竹細工の品を見ることができます。','細い竹ひごの重なりを描いた、架空の編みざるです。'],
  [15,'narai-post-town','shiojiri','奈良井宿の木造宿の模型','community','奈良井宿',['奈良井','奈良井の宿場'],['tour','walk','photo'],'奈良井宿観光協会','https://www.naraijuku.com/','奈良井宿は中山道・木曽路の宿場町で、木造の町並みが残っています。','細い木の格子と深い軒を写した、架空の旅人宿の模型です。']
];
const sheet='regional-alps-01';
export const alpsItems=Object.fromEntries(rows.map(([art,id,city,name,topic,subject,aliases,themes,sourceName,source,fact,story,options])=>{
  const town=alpsTowns['alps-'+city];
  return [id,{art,name,topic,subject,aliases:[subject,...aliases],themes,sourceName,source,fact,story,sheet,
    cityId:town.id,pref:town.pref,place:town.name,verified:'2026-12-10',booklet:true,...options}];
}));
export const alpsArt={[sheet]:[[7,21,120,119],[10,9,117,119],[7,22,120,119],[7,18,120,119],[7,17,120,119],[19,9,109,119],[7,18,120,119],[7,22,120,119],[7,10,120,119],null,[7,24,120,119],[7,21,120,119],[7,22,120,119],[7,9,120,119],[7,27,120,119],[7,28,120,119]]};
