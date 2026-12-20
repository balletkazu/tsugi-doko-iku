import {dateInJapan} from './travel-life.js';

export const toyamaPrefecture='JP-16';
export const toyamaDestinations=[
  {id:'toyama-glass',name:'富山市ガラス美術館',stop:'chitetsu-tram/3001-C08_01',nearby:true,activity:'art',
    description:'ガラス作品に出会う、市内の美術館。',arrivalNote:'美術館公式の案内では西町から徒歩約1分。',source:'https://toyama-glass-art-museum.jp/visitor/#about_access'},
  {id:'toyama-art',name:'富山県美術館',stop:'poi-tad',nearby:true,activity:'art',
    description:'運河沿いで、アートとデザインを楽しむ。',source:'https://tad-toyama.jp/'},
  {id:'iwasehama',name:'岩瀬浜',stop:'chitetsu-tram/3003-C39_01',nearby:true,activity:'beach',
    description:'路面電車で海のほうへ。'}
];
export const toyamaDestination=id=>toyamaDestinations.find(place=>place.id===id);
export const toyamaDestinationUrl=id=>'#pilot?'+new URLSearchParams({destination:id});
export const tripUrl=id=>'#trip/'+encodeURIComponent(id);
export const savedSearchUrl=id=>'#pilot?'+new URLSearchParams({trip:id});
export const tripActivityUrl=id=>'#activity?'+new URLSearchParams({trip:id});
export const memoryUrl=id=>'#memories?'+new URLSearchParams({entry:id});

export function visitTimestamp(date,today=dateInJapan()){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date??'')||date>today)throw new Error('今日までの訪問日を選んでください。');
  const stamp=Date.parse(date+'T12:00:00+09:00');
  if(!Number.isFinite(stamp)||dateInJapan(new Date(stamp))!==date)throw new Error('訪問日を確認してください。');
  return stamp;
}

export const memoriesForTrip=(entries,id)=>entries.filter(entry=>entry.tripId===id);
export const tripById=(data,id)=>data.trips.find(trip=>trip.id===id);
