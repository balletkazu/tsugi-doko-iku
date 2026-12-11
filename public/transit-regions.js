import {toyamaDestinations,toyamaPrefecture} from './toyama-trip.js';

const kushimotoGuide='https://nankikumanogeo.jp/magutorugo/';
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
  toyama:{id:'toyama',name:'富山市',pref:toyamaPrefecture,center:[36.7,137.21],mixed:true,
    intro:'富山地方鉄道の市内電車、まいどはやバス、徒歩を組み合わせます。',
    start:'maidohaya/31_01',destinationStart:'chitetsu-tram/3001-C15_01',end:'chitetsu-tram/3003-C39_01',destinations:toyamaDestinations},
  kushimoto:{id:'kushimoto',name:'串本町',pref:'JP-30',center:[33.47571,135.782207],
    intro:'くしもと観光周遊バス「まぐトル号」と、収録した停留所間の徒歩を組み合わせます。',
    start:'magutoru/1_01',destinationStart:'magutoru/1_01',end:'magutoru/4_01',destinations:kushimotoDestinations,guide:kushimotoGuide}
};
export const transitArea=id=>Object.hasOwn(transitAreas,id)?transitAreas[id]:transitAreas.toyama;
export const transitDestination=id=>Object.values(transitAreas).flatMap(area=>area.destinations).find(place=>place.id===id);
export function transitPilotUrl(area,destination){
  const query=new URLSearchParams({...area==='toyama'?{}:{area},...destination?{destination}:{} });
  return '#pilot'+(query.size?'?'+query:'');
}
