const seasons=['冬','冬','春','春','春','夏','夏','夏','秋','秋','秋','冬'];

export function homeTime(date=new Date()){
  const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Tokyo',month:'numeric',hour:'numeric',hourCycle:'h23'}).formatToParts(date);
  const month=Number(parts.find(part=>part.type==='month').value);
  const hour=Number(parts.find(part=>part.type==='hour').value);
  const period=hour<5||hour>=20?'night':hour<10?'morning':hour<17?'day':'evening';
  const label={morning:'朝',day:'昼',evening:'夕暮れ',night:'夜'}[period];
  return {period,season:seasons[month-1],label,
    shade:{morning:'#e8c68022',day:null,evening:'#8e392342',night:'#24375964'}[period]};
}
export function homeLine(time,index,place=''){
  const salutation={morning:'おはよう。',day:'ひと息つこうか。',evening:'おかえり。',night:'静かな夜だね。'}[time.period];
  const lines=[
    '気が向いたら、知らない小道を一本だけ歩いてみよう。',
    place?place+'の思い出を話してくれて、ありがとう。':'一緒に過ごせるのがうれしいな。',
    'ひと息ついてから、ゆっくり考えよう。',
    'ただ休む一日も、いいものだね。'
  ];
  return salutation+' '+lines[index%lines.length];
}
