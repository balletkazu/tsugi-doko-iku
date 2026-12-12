const seasons=['冬','冬','春','春','春','夏','夏','夏','秋','秋','秋','冬'];
const gardenLight={春:'#f6bc8221',夏:null,秋:'#98673635',冬:'#97acc939'};
const theTimeInJapan=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Tokyo',month:'numeric',hour:'numeric',hourCycle:'h23'});
const dayInJapan=new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',dateStyle:'short'});
const seasonalThoughts={
  春:'春の花が咲いた道を、今度歩いてみたいな。',
  夏:'夏の朝は、木陰の道を歩いてみたいな。',
  秋:'どんな色の落ち葉が見つかるかな。',
  冬:'空気が澄んだ日に、遠くの山を眺めたいな。'
};

export function homeTime(date=new Date()){
  const parts=theTimeInJapan.formatToParts(date);
  const month=Number(parts.find(part=>part.type==='month').value);
  const hour=Number(parts.find(part=>part.type==='hour').value);
  const period=hour<5||hour>=20?'night':hour<10?'morning':hour<17?'day':'evening';
  const label={morning:'朝',day:'昼',evening:'夕暮れ',night:'夜'}[period];
  const season=seasons[month-1];
  return {period,season,label,gardenLight:gardenLight[season],
    shade:{morning:'#e8c68022',day:null,evening:'#8e392342',night:'#24375964'}[period]};
}
export function homecomingMemory(game,now=new Date()){
  const today=dayInJapan.format(now);
  const closed=(game.dayTrips??[]).filter(trip=>Number.isFinite(trip.endedAt)&&trip.endedAt<=now&&dayInJapan.format(trip.endedAt)===today);
  if(!closed.length)return '';
  const latest=closed.reduce((a,b)=>a.endedAt>b.endedAt?a:b);
  return (game.entries??[]).find(entry=>entry.dayTripId===latest.id&&entry.source==='self-confirmed'&&entry.place)?.place??'';
}

export function homeLine(time,index,place='',homecoming=''){
  if(index%4===0&&homecoming)return 'おかえり。 '+homecoming+'で見た景色、一緒に思い出そう。';
  const salutation={morning:'おはよう。',day:'ひと息つこうか。',evening:'おかえり。',night:'静かな夜だね。'}[time.period];
  const lines=[
    seasonalThoughts[time.season],
    place?place+'の思い出を話してくれて、ありがとう。':'一緒に過ごせるのがうれしいな。',
    'ひと息ついてから、ゆっくり考えよう。',
    'ただ休む一日も、いいものだね。'
  ];
  return salutation+' '+lines[index%lines.length];
}

export function homeIdleKinds(time,outside){
  if(outside){
    if(time.period==='night')return ['cedar-lantern','moss-stone-seat','bench'];
    if(time.season==='春')return ['blue-sprout-pot','potted-hydrangea','bench','reed-bench'];
    if(time.season==='夏')return ['lily-basin','cedar-birdbath','bench','reed-bench'];
    if(time.season==='秋')return ['russet-maple-bonsai','moss-stone-seat','bench','reed-bench'];
    return ['ceramic-garden-house','moss-stone-seat','bench','reed-bench'];
  }
  return time.period==='night'?['shelf','oak-desk','brass-wall-lantern']:['oak-desk','shelf','itinerary-drawers'];
}
