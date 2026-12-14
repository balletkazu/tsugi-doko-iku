import {toyamaDestinations,toyamaPrefecture} from './toyama-trip.js';

const kushimotoGuide='https://nankikumanogeo.jp/magutorugo/';
const manyosenGuide='https://www.manyosen.co.jp/';
const komatsuGuide='https://www.city.komatsu.lg.jp/soshiki/1985/rosenbasu/2/3198.html';
const kushimotoDestinations=[
  {id:'kushimoto-hashigui',name:'橋杭岩',stop:'magutoru/4_01',nearby:true,activity:'tour',source:kushimotoGuide,
    description:'串本の海に、大小の岩が列をなす風景。',arrivalNote:'海岸へは公式案内で進み方を確認してください。'},
  {id:'kushimoto-shionomisaki',name:'潮岬',stop:'magutoru/5_01',nearby:true,activity:'tour',source:kushimotoGuide,
    description:'本州最南端の岬。観光タワーと南紀熊野ジオパークセンターの前を通ります。',arrivalNote:'ジオパークセンターの観覧時間や施設の開館日を確認してください。'},
  {id:'kushimoto-kashino',name:'樫野埼灯台',stop:'magutoru/6_01',nearby:true,activity:'tour',source:kushimotoGuide,
    description:'紀伊大島の灯台。樫野灯台口で降ります。'},
  {id:'kushimoto-umikongo',name:'海金剛',stop:'magutoru/7_01',nearby:true,activity:'tour',source:kushimotoGuide,
    description:'断崖から海を望む景勝地。',arrivalNote:'海金剛で降りて再乗車する場合、1乗車券では再度運賃がかかります。'}
];

export const transitAreas={
  toyama:{id:'toyama',name:'富山市',shortcut:'富山市の乗換案内',pref:toyamaPrefecture,center:[36.7,137.21],mixed:true,
    intro:'富山地方鉄道の市内電車、まいどはやバス、徒歩を組み合わせます。',
    start:'maidohaya/31_01',destinationStart:'chitetsu-tram/3001-C15_01',end:'chitetsu-tram/3003-C39_01',destinations:toyamaDestinations},
  kushimoto:{id:'kushimoto',name:'串本町',shortcut:'串本町の周遊バス',pref:'JP-30',center:[33.47571,135.782207],
    intro:'くしもと観光周遊バス「まぐトル号」と、収録した停留所間の徒歩を組み合わせます。',
    start:'magutoru/1_01',destinationStart:'magutoru/1_01',end:'magutoru/4_01',destinations:kushimotoDestinations,guide:kushimotoGuide,
    fareNote:'運賃は1乗車券の合計です。海金剛で降りて同じ便に戻る場合の追加運賃と、2日券・子ども運賃は計算に含みません。'},
  manyosen:{id:'manyosen',name:'高岡・射水',shortcut:'高岡から海王丸へ',pref:'JP-16',center:[36.7667,137.0641],
    intro:'万葉線の時刻表を収録しています。高岡駅から海王丸や越ノ潟への行き方を探せます。',
    start:'manyosen/0_01',destinationStart:'manyosen/0_01',end:'manyosen/23_01',guide:manyosenGuide,
    fareNote:'運賃は乗る区間により変わります。万葉線の公式案内で確認できます。',
    destinations:[{id:'manyosen-kaiwomaru',name:'海王丸パーク',stop:'manyosen/23_01',nearby:true,activity:'tour',
      description:'射水の港で、帆船と海辺の景色に出会う。',arrivalNote:'公式案内では海王丸駅から徒歩約10分。',source:'https://www.kaiwomaru.jp/access/'}]},
  komatsu:{id:'komatsu',name:'小松市',shortcut:'小松駅から木場潟へ',pref:'JP-17',center:[36.3753,136.4568],
    intro:'小松市コミュニティバスの木場潟線を収録しています。小松駅から木場潟の園地や道の駅へ。',
    start:'kibagatasen/300_1',destinationStart:'kibagatasen/300_1',end:'kibagatasen/312_0',guide:komatsuGuide,publisherLabel:'小松市',
    fareNote:'区間運賃とフリー乗降区間は小松市の公式案内で確認できます。検索は時刻表の停留所を使います。',
    destinations:[
      {id:'komatsu-kibagata',name:'木場潟公園',stop:'kibagatasen/312_0',nearby:true,activity:'walk',
        description:'木場潟中央園地の停留所へ。水辺の道や白山を望む風景。',source:komatsuGuide},
      {id:'komatsu-roadside',name:'道の駅こまつ木場潟',stop:'kibagatasen/308_0',nearby:true,activity:'tour',
        description:'木場潟周辺の旅の途中で立ち寄れる道の駅。',source:komatsuGuide}
    ]}
};
export const transitArea=id=>Object.hasOwn(transitAreas,id)?transitAreas[id]:transitAreas.toyama;
export const transitAreasForPref=pref=>Object.values(transitAreas).filter(area=>area.pref===pref);
export const transitDestination=id=>Object.values(transitAreas).flatMap(area=>area.destinations).find(place=>place.id===id);
export function transitPilotUrl(area,destination){
  const query=new URLSearchParams({...area==='toyama'?{}:{area},...destination?{destination}:{} });
  return '#pilot'+(query.size?'?'+query:'');
}
