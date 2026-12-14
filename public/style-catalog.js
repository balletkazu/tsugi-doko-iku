export const styleGroups = {outdoor:'野山', town:'街歩き', japanese:'和装', coast:'海辺', home:'部屋着', winter:'冬', formal:'フォーマル', work:'仕事着', rain:'雨支度', layered:'重ね着対応', short:'短髪', medium:'ミディアム', long:'ロング・結び髪', curls:'くせ毛'};
const topsForOuters=new Set(['field-jacket','ochre-overcoat','cotton-sailor','folk-knit','apricot-wrap','tool-pocket-coat',
  'plaid-dungarees','cable-cardigan','canvas-pocket-jacket']);
export const supportsOuter=style=>topsForOuters.has(style?.id);
const outfit = (id,name,groups,cell,sheet='garments') => ({id,name,groups,cell,sheet});
const travelTop=(id,name,groups,sheet,row,height,hem,sleeve)=>{
  const coat=outfit(id,name,groups,row*5,sheet);
  return {...coat,reference:{sheet,row,height,hem,sleeve}};
};
const rows = {
  hair:[
    ...[
      ['field-short','風に遊ぶショート','short'],['round-bob','丸いボブ','medium'],['two-braids','二つ編み','long'],['round-curls','くるくるカール','curls'],
      ['side-part','斜め分け','medium'],['high-bun','高いおだんご','long'],['short-undercut','短い刈り上げ','short'],['wolf-cut','ウルフカット','medium'],
      ['shoulder-bob','肩までのボブ','medium'],['ribbon-tie','リボンの低い結び髪','long'],['side-braid','片側の三つ編み','long'],['middle-part','真ん中分け','medium'],
      ['long-wave','ゆれるロング','long'],['pixie','はねるピクシー','short'],['double-bun','二つのおだんご','long'],['soft-ringlets','丸い短いカール','curls']
    ].map(([id,name,group],i)=>({id,name,groups:[group],sheet:'head-core',cell:i})),
    ...[
      ['buzz-cut','坊主','short'],['open-middle','短めのセンターパート','medium'],['two-block','ツーブロック','short'],['tight-fade','細かなカールの短髪','curls'],
      ['crew-cut','立ち上げたクルーカット','short'],['receding-wave','生え際の高いウェーブ','curls'],['short-drape','前髪を長めに流すショート','short'],['brush-back','後ろに流すショート','short']
    ].map(([id,name,group],i)=>({id,name,groups:[group],sheet:i<4?'head-cuts-a-v1':'head-cuts-b-v1',cell:(i%4)*4}))
  ],
  outfit:[
    outfit('field-jacket','旅の上着',['outdoor'],0),
    outfit('ochre-overcoat','山吹の作業着',['outdoor','town','work'],1),
    outfit('rain-poncho','雨のポンチョ',['outdoor','rain'],4),
    outfit('summer-dress','夏のワンピース',['town','coast'],7),
    outfit('overalls','オーバーオール',['outdoor','work'],5),
    outfit('indigo-travel-robe','藍の旅着',['japanese'],2),
    outfit('knit-sweater','ニットのセーター',['home','winter'],3),
    outfit('winter-duffle','冬のダッフル',['winter'],6),
    outfit('town-cardigan','街角のカーディガン',['town'],0,'wardrobe'),
    outfit('coast-embroidered','海辺の刺しゅうシャツ',['coast'],4,'wardrobe'),
    outfit('long-town-coat','長い街歩きコート',['town','winter'],8,'wardrobe'),
    outfit('cotton-roomwear','木綿の部屋着',['home'],12,'wardrobe'),
    outfit('town-overshirt','街歩きのオーバーシャツ',['town'],0,'atelier-towns'),
    outfit('charcoal-tailoring','チャコールのジャケットスーツ',['formal','town'],4,'atelier-towns'),
    outfit('quilted-workwear','キルトの仕事着',['winter','outdoor','work'],8,'atelier-towns'),
    outfit('haori-hakama','藍の羽織と袴',['japanese','formal'],12,'atelier-towns'),
    outfit('workshop-vest','藍の工房ベスト',['town'],0,'wardrobe-rig'),
    outfit('rust-haori','赤茶の短い羽織',['japanese','town'],5,'wardrobe-rig'),
    travelTop('cotton-sailor','波止場のセーラー襟',['coast','town'],'wardrobe-harbor',0,36,-24,.89),
    travelTop('folk-knit','幾何模様の編みセーター',['winter','home'],'wardrobe-harbor',1,34,-24,.91),
    travelTop('apricot-wrap','木綿の合わせ着',['japanese','home'],'wardrobe-harbor',2,36,-23,.88),
    travelTop('tool-pocket-coat','道具ポケットの作業着',['town','work'],'wardrobe-workshop',0,37,-22,.93),
    travelTop('plum-cloak','フードつきの外套',['winter','town'],'wardrobe-workshop',1,39,-20,null),
    travelTop('plaid-dungarees','格子の袖と胸当て',['outdoor','work'],'wardrobe-workshop',2,35,-24,.93),
    travelTop('cable-cardigan','縄編みのカーディガン',['winter','home'],'wardrobe-mountain',0,35,-23,.92),
    travelTop('layered-field-vest','襟つきシャツと野歩きベスト',['outdoor','work'],'wardrobe-mountain',1,34,-24,.91),
    travelTop('wood-toggle-cape','木の留め具のケープ',['winter','outdoor'],'wardrobe-mountain',2,39,-20,null),
    travelTop('quilted-hanten','格子の綿入れ半纏',['japanese','winter'],'wardrobe-weather',0,36,-23,.93),
    travelTop('canvas-pocket-jacket','生成りのポケット上着',['town','work'],'wardrobe-weather',1,36,-24,.92),
    travelTop('ridge-rain-shell','山道の雨支度',['outdoor','rain'],'wardrobe-weather',2,36,-23,.93)
  ].map(style=>supportsOuter(style)?{...style,groups:[...style.groups,'layered']}:style),
  bottom:[
    {id:'outfit-bottom',name:'洋服に合わせる'},
    {id:'carpenter-cropped-trousers',name:'くるぶし丈の仕事ズボン',row:0,top:-32,height:18,widths:[24,21,16,21,24]},
    {id:'slate-stitch-trousers',name:'青灰色の縫い目ズボン',row:1,top:-32,height:23,widths:[22,20,15,20,22]},
    {id:'brushed-wool-skirt',name:'起毛ウールのフレアスカート',row:2,top:-32,height:16,widths:[29,26,21,26,29]}
  ],
  outer:[
    {id:'none',name:'なし'},
    {id:'cinnamon-tool-gilet',name:'赤茶の道具ベスト',row:0,height:28,widths:[28,25,18,26,28]},
    {id:'blue-field-gilet',name:'青灰色の綿入れベスト',row:1,height:29,widths:[30,26,19,27,30]},
    {id:'plum-wool-gilet',name:'赤紫の縁取りベスト',row:2,height:33,widths:[33,28,21,29,33]}
  ],
  hat:[
    {id:'none',name:'なし'}, {id:'straw-trail',name:'山歩き帽'},
    {id:'rib-knit',name:'ニット帽'}, {id:'indigo-cap',name:'キャップ'}, {id:'leaf-beret',name:'ベレー'},
    {id:'oiled-canvas-bucket',name:'帆布のバケット帽',travelRow:0},
    {id:'fleece-earflap-cap',name:'雪道の耳あて帽',travelRow:1},
    {id:'woven-flat-cap',name:'織り格子のハンチング',travelRow:2}
  ],
  glasses:[
    {id:'none',name:'なし'}, {id:'round-frames',name:'丸眼鏡'}, {id:'square-frames',name:'角眼鏡'},
    {id:'gold-half-rim',name:'金縁のハーフリム'}, {id:'teal-oval',name:'青緑の楕円眼鏡'}
  ],
  shoes:[
    {id:'outfit-default',name:'服に合わせる'}, {id:'canvas-shoes',name:'帆布靴'},
    {id:'red-shoes',name:'赤い靴'}, {id:'rain-boots',name:'長靴'},
    {id:'braided-walking-sandals',name:'編み革のサンダル',journeyRow:0},
    {id:'quilted-trail-boots',name:'キルティングの山靴',journeyRow:1},
    {id:'fleece-lined-trail-boots',name:'羊毛裏の冬靴',journeyRow:2}
  ],
  bag:[
    {id:'none',name:'なし'}, {id:'leather-pack',name:'革のリュック'}, {id:'cloth-pack',name:'布のリュック'},
    {id:'canvas-rolltop-pack',name:'帆布の巻き口リュック',journeyRow:0},
    {id:'wide-leather-travel-pack',name:'横長の革の旅かばん',journeyRow:1},
    {id:'striped-drawstring-pack',name:'縞織りの巾着リュック',journeyRow:2}
  ],
  accessory:[
    {id:'none',name:'なし'}, {id:'film-camera',name:'カメラ'}, {id:'knit-scarf',name:'スカーフ'},
    {id:'flower-hairpin',name:'花飾り'}, {id:'leaf-earrings',name:'イヤリング'}, {id:'river-pendant',name:'小さな石のネックレス'}
  ]
};
export const styles = Object.freeze(rows);
export const styleGroupNames=slot=>Object.entries(styleGroups).filter(([id])=>(styles[slot]??[]).some(item=>item.groups?.includes(id)));
const indices = Object.fromEntries(Object.entries(styles).map(([slot,items])=>{
  const ids=new Map(items.map((item,index)=>[item.id,index]));
  if(ids.size!==items.length)throw new Error('Duplicate style ID in '+slot);
  return [slot,ids];
}));
const normalize = value => value.normalize('NFKC').toLocaleLowerCase('ja-JP').trim();
const searchIndex=Object.fromEntries(Object.entries(styles).map(([slot,items])=>[slot,items.map((item,value)=>({
  ...item,value,terms:normalize([item.name,...(item.groups??[]).map(key=>styleGroups[key])].join(' '))
}))]));
export function styleIndex(slot,input) {
  return indices[slot]?.get(input.styleIds?.[slot]) ?? input[slot];
}
export function styleIds(avatar) {
  return Object.fromEntries(Object.entries(styles).map(([slot,items])=>[slot,items[avatar[slot]].id]));
}
export function searchStyles(slot,query='',group='') {
  const keyword=normalize(query);
  return (searchIndex[slot]??[]).filter(item=>(!group||item.groups?.includes(group))&&item.terms.includes(keyword));
}
