const sheet='home-wave-03';
export const trailHomeArt={[sheet]:[[7,33,120,119],[31,9,96,119],[7,39,120,119],[28,9,100,119],[13,9,114,119],[7,63,120,119],[22,9,106,119],[15,9,112,119],[32,9,96,119],[7,11,120,119],[16,9,112,119],[7,23,120,119],[7,40,120,119],[28,9,99,119],[7,20,120,119],[7,50,120,119]]};
const furnishings=[
  ['hinoki-stool','ヒノキの丸い腰掛け',1,1,1.03,'look','ヒノキの小さな腰掛けでひと休み。'],
  ['itinerary-drawers','旅の地図をしまう引き出し',1,1,.79,'read','引き出しから前の旅の地図を見つけた。'],
  ['woven-blanket-basket','継ぎ布の毛布かご',1,1,.92],
  ['brass-wall-lantern','真鍮の壁灯り',1,1,1.03,'look','小さなランプのそばに、やわらかな光が落ちた。',{wall:true}],
  ['green-tea-console','急須をのせたお茶棚',2,1,1.46,'look','お茶棚で急須を手に取った。'],
  ['charcoal-hall-runner','炭と生成りの廊下敷き',2,1,1.94,null,null,{flat:true}],
  ['folding-paper-screen','和紙の折りたたみ間仕切り',2,1,1.36],
  ['field-map-lectern','旅の地図台',1,1,1.02,'read','次の旅の地図をひらいた。'],
  ['blue-sprout-pot','青い小花の育苗鉢',1,1,.64,'look','芽の間に青い花が咲いた。'],
  ['russet-maple-bonsai','紅葉の小さな盆栽',1,1,1.05],
  ['rain-catch-barrel','雨水を受ける木桶',1,1,1.04,'look','雨水の中に空が映っていた。'],
  ['stone-post-gate','石柱の木戸',2,1,1.71],
  ['moss-step-mosaic','苔をまとった飛び石',2,1,1.62,null,null,{flat:true}],
  ['ceramic-garden-house','藍文様の陶の巣箱',1,1,.58,'look','巣箱の前で小鳥の声を待った。'],
  ['lavender-bed','香草の小さな花壇',2,1,1.39,'look','ラベンダーの香りに気づいた。'],
  ['moss-stone-seat','苔むす石の腰掛け',2,1,1.52,'look','石の腰掛けで庭を眺めた。']
];
export const trailHomeModels=Object.fromEntries(furnishings.map(([id,name,w,h,scale,pose,line,meta],art)=>
  [id,{name,w,h,scale,sheet,art,...(pose?{pose,line}:{}),...art<8?{inside:true}:{outside:true},...meta}]));
