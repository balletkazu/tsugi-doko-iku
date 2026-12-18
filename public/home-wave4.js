const sheet='home-wave-04';
export const eveningHomeArt={
  [sheet]:[
    [7,35,120,119],[7,16,120,119],[9,9,119,119],[9,9,119,119],
    [19,9,109,119],[38,9,89,119],[24,9,104,119],[7,14,120,119],
    [15,9,113,119],[12,9,115,119],[7,24,120,119],[8,9,119,119],
    [15,9,112,119],[7,18,120,119],null,[7,13,120,119]
  ]
};

const pieces=[
  ['earthenware-tea-shelf','茶碗を並べた茶棚',0,2,1,1.53,{inside:true,pose:'look',line:'茶棚から、手になじむ器を選んだ。'}],
  ['lacquer-tea-tray','漆盆の茶道具',1,1,1,.82,{inside:true,pose:'look',line:'小さな茶碗に、あたたかいお茶を注いだ。'}],
  ['mending-wicker-box','針仕事のかご',2,1,1,.78,{inside:true,pose:'look',line:'旅で使った布袋のほつれを繕った。'}],
  ['painted-valley-panel','渓谷の絵額',3,1,1,1.19,{inside:true,wall:true}],
  ['iron-cabin-stove','鋳物の小さな薪ストーブ',4,1,1,.91,{inside:true,pose:'look',line:'小さな火が、部屋をゆっくり暖めていた。'}],
  ['paper-tripod-lamp','花柄の三脚ランプ',5,1,1,.56,{inside:true}],
  ['carved-standing-mirror','木彫りの置き鏡',6,1,1,.73,{inside:true,pose:'look',line:'鏡の前で、出かける支度を整えた。'}],
  ['indigo-two-step','藍布の二段踏み台',7,1,1,.88,{inside:true}],
  ['ume-terracotta-planter','梅の花の素焼き鉢',8,1,1,.91,{outside:true,pose:'look',line:'梅の枝に、淡い花がひとつ開いた。'}],
  ['bamboo-stone-water-basin','竹の水口と石の手水鉢',9,1,1,.99,{outside:true,pose:'look',line:'竹の水口から落ちる、水の音を聴いた。'}],
  ['moss-and-mushroom-stump','きのこと苔の切り株',10,1,1,.97,{outside:true}],
  ['wisteria-garden-arch','藤の花の庭アーチ',11,2,1,1.57,{outside:true,pose:'look',line:'藤の花の下を、風が抜けていった。'}],
  ['paired-copper-lamps','銅のつり灯り',12,1,1,.88,{outside:true}],
  ['cedar-garden-cupboard','杉板の庭道具入れ',13,2,1,1.51,{outside:true}],
  ['stone-border-shade-bed','石組みの木陰花壇',15,2,1,1.60,{outside:true,pose:'look',line:'石のそばに、木陰を好む草花が並んでいた。'}]
];

export const eveningHomeModels=Object.fromEntries(pieces.map(([id,name,art,w,h,scale,traits])=>[
  id,{sheet,art,name,w,h,scale,...traits}
]));
