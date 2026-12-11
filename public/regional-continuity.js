const towns=[
  ['shimogo','JP-07','下郷町',37.255554,139.872238],
  ['shizuoka','JP-22','静岡市',34.975185,138.383286],
  ['hagi','JP-35','萩市',34.408054,131.39917],
  ['iwakuni','JP-35','岩国市',34.166595,132.218842]
];
export const continuityTowns=Object.fromEntries(towns.map(([id,pref,name,lat,lon])=>[id,{id,pref,name,lat,lon}]));
export const continuityNames={'JP-07':'会津の宿場の暮らし','JP-22':'駿河の竹の手仕事','JP-35':'山口の土と橋'};
const craft='伝統的工芸品産業振興協会',sheet='regional-continuity-01';
const rows=[
  ['ouchi-post-village','shimogo','大内宿の小さな雪景色','community','大内宿',['大内宿町並み展示館'],['tour','walk','photo'],'大内宿観光協会','https://ouchi-juku.com/','大内宿は会津若松と日光今市を結ぶ道の宿場でした。街道沿いに茅葺きの家並みが残っています。','雪を薄くまとった二軒を並べた、宿場の架空の小景です。'],
  ['suruga-bamboo-vase','shizuoka','駿河の竹ひごの花入れ','craft','駿河竹千筋細工',['駿河の竹細工'],['tour','art'],craft,'https://kougeihin.jp/craft/0614/','駿河竹千筋細工は、細く丸い竹ひごを曲げ、輪に組み込んで形をつくる工芸です。','竹ひごに光が入るよう、背の高い小さな花入れを考えました。'],
  ['hagi-tea-bowl','hagi','萩の土色の茶碗','craft','萩焼',['萩焼の窯','萩焼の茶碗'],['tour','art'],craft,'https://kougeihin.jp/craft/0419/','萩焼は茶の湯の道具として親しまれ、土や釉薬が見せる色合いに特徴があります。','貫入を淡く描いた、架空のうす紅色の茶碗です。'],
  ['kintaikyo-bridge-model','iwakuni','錦帯橋を思う木橋の模型','community','錦帯橋',['岩国の錦帯橋'],['tour','walk','photo'],'岩国市観光協会','https://www.iwakuni-kanko.com/kintaikyo/','錦川に架かる錦帯橋は、五連の反り橋を持つ木造の橋で、国の名勝です。','水に映る木の曲線を描いた架空の置き物です。']
];
export const continuityItems=Object.fromEntries(rows.map(([id,cityId,name,topic,subject,aliases,themes,sourceName,source,fact,story],art)=>{
  const {name:place,pref}=continuityTowns[cityId];
  return [id,{art,sheet,cityId,pref,place,name,topic,subject,aliases:[subject,...aliases],themes,sourceName,source,fact,story,verified:'2026-12-11',booklet:true}];
}));
export const continuityArt={[sheet]:[[7,39,120,119],[30,9,97,119],[7,22,120,119],[7,79,120,119],null,null,null,null,null,null,null,null,null,null,null,null]};
