const sheet='home-wave-02';
export const homeWaveArt={
  [sheet]:[
    [39,9,89,119],[29,9,99,119],[14,9,114,119],[7,15,120,119],
    [7,31,120,119],[11,9,116,119],[22,9,105,119],[7,55,120,119],
    [9,9,118,119],[10,9,117,119],[7,54,120,119],[32,9,95,119],
    [7,40,120,119],[32,9,95,119],[7,25,120,119],[7,43,120,119]
  ]
};

// Permanent IDs. Width and depth are grid tiles. Scale controls visual
// width independently so slim props stand in a walkable proportion.
const entries=[
  ['glazed-umbrella-jar','藍の傘立て',1,1,.40,{inside:true}],
  ['brass-globe','真鍮の地球儀',1,1,.53,{inside:true,pose:'look',line:'地球儀を回して、いつか訪れたい場所を眺めた。'}],
  ['linen-ladder-shelf','リネンのはしご棚',1,1,.9,{inside:true}],
  ['writing-secretary','手帖をひらく書きもの机',2,1,1.48,{inside:true,pose:'read',line:'手帖をひらいて、旅のひとこまを書きとめた。'}],
  ['wicker-laundry-basket','手ぬぐい入りの籐かご',1,1,.69,{inside:true}],
  ['walnut-wall-clock','くるみの木の飾り時計',1,1,.94,{inside:true,wall:true}],
  ['linen-peg-rail','エプロンの壁掛け',1,1,1.20,{inside:true,wall:true}],
  ['indigo-quilt-mat','藍と生成りの継ぎ布敷き',2,2,1.90,{inside:true,flat:true}],
  ['rose-garden-arch','つるバラの庭のアーチ',2,1,1.72,{outside:true}],
  ['terracotta-strawberries','鉢に実ったいちご',1,1,.76,{outside:true,pose:'look',line:'葉の陰に、赤くなった実をひとつ見つけた。'}],
  ['garden-boot-scraper','木枠の泥落とし',1,1,.82,{outside:true}],
  ['cedar-rain-gauge','杉の脚の雨量計',1,1,.36,{outside:true,pose:'look',line:'細い筒にたまった雨水を見た。'}],
  ['split-firewood-rack','割り木の小棚',2,1,1.42,{outside:true}],
  ['cloth-garden-pinwheel','庭先の布風車',1,1,.45,{outside:true,pose:'look',line:'庭の風が布を揺らした。'}],
  ['terracotta-sundial','素焼きの日時計',1,1,.80,{outside:true,pose:'look',line:'短い影の先を眺めて、立ち止まった。'}],
  ['pebble-mosaic-step','小石を並べた丸い飛び石',1,1,.91,{outside:true,flat:true}]
];
export const homeWaveModels=Object.fromEntries(entries.map(([id,name,w,h,scale,traits],art)=>[
  id,{sheet,art,name,w,h,scale,...traits}
]));
