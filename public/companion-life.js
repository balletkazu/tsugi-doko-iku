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
export function latestHomecoming(game,now=new Date()){
  const today=dayInJapan.format(now);
  const closed=(game.dayTrips??[]).filter(trip=>Number.isFinite(trip.endedAt)&&trip.endedAt<=now&&dayInJapan.format(trip.endedAt)===today);
  if(!closed.length)return null;
  const latest=closed.reduce((a,b)=>a.endedAt>b.endedAt?a:b);
  const entry=(game.entries??[]).find(entry=>entry.dayTripId===latest.id&&entry.source==='self-confirmed'&&entry.place);
  return entry?{id:latest.id,place:entry.place}:null;
}
export const homecomingMemory=(game,now)=>latestHomecoming(game,now)?.place??'';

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

const preparation={id:'prepare',pose:'read',kinds:['field-map-lectern','itinerary-drawers','writing-secretary','shelf'],
  line:'旅の手帖をひらいて、出かける支度をしています。',fallback:'朝の光の中で、今日のことを考えています。'};
const reading={id:'reading',pose:'read',kinds:['shelf','oak-desk','writing-secretary'],
  line:'本をひらいて、旅のことを読んでいます。',fallback:'少し立ち止まって、部屋の光を眺めています。'};
const remembering={id:'recall',pose:'read',kinds:['oak-desk','writing-secretary','shelf'],
  line:'旅の手帖をめくって、思い出を振り返っています。',fallback:'夕暮れの光を眺めて、旅のことを思い出しています。'};
const bedside={id:'bedside',pose:'look',kinds:['bed'],
  line:'ベッドのそばへ歩いて、夜のひと休み。',fallback:'夜の部屋で静かにひと息。'};
const nightSky={id:'sky',pose:'look',kinds:['moss-stone-seat','bench','cedar-lantern'],
  line:'庭で足を止め、静かな夜空を眺めています。',fallback:'庭へ出て、静かな夜空を眺めています。'};
const gardenSeason={
  春:{kinds:['blue-sprout-pot','ume-terracotta-planter','potted-hydrangea','wisteria-garden-arch'],line:'庭の鉢を覗きこんで、新しい芽を探しています。',fallback:'春の庭で、土の上に小さな芽を探しています。'},
  夏:{kinds:['lily-basin','cedar-birdbath','bamboo-stone-water-basin'],line:'庭の水鉢で、水のゆらぎを眺めています。',fallback:'夏の庭で、風を感じてひと休み。'},
  秋:{kinds:['russet-maple-bonsai','lavender-bed','moss-stone-seat'],line:'庭の葉が色づいていくのを眺めています。',fallback:'秋の庭で、落ち葉の色を眺めています。'},
  冬:{kinds:['ceramic-garden-house','moss-stone-seat','bench'],line:'庭で立ち止まり、小鳥の気配を待っています。',fallback:'冬の庭で、遠くの山を眺めています。'}
};

export function homeRoutine(time,outside){
  if(outside){
    if(time.period==='night')return nightSky;
    return {id:'garden',pose:'look',...gardenSeason[time.season]};
  }
  return {morning:preparation,day:reading,evening:remembering,night:bedside}[time.period];
}

export const homeTopics=[
  {id:'curiosity',label:'また旅に出たい'},
  {id:'memory',label:'旅を思い出したい'},
  {id:'uncertain',label:'少し迷っている'},
  {id:'rest',label:'元気が出ない'}
];

export function homeReply(topic,time,memory){
  switch(topic){
    case 'curiosity':return {pose:'joy',line:seasonalThoughts[time.season]+' 行き先は、気が向いたときに一緒に探そう。'};
    case 'memory':return {pose:'look',line:memory?`${memory.place}のこと、話してくれてありがとう。そこではどんな音がしただろう。`:'覚えていたい景色や音を、ひとつ思い浮かべてみようか。',trip:memory?.id};
    case 'uncertain':return {pose:'look',line:'迷うこと、あるよね。今日は決められるところまでで大丈夫。ひと息ついてから考えよう。'};
    case 'rest':return {pose:'look',line:'話してくれてありがとう。今日はここで、静かに過ごそう。何かしなくても、一緒にいられるよ。'};
    default:return null;
  }
}
