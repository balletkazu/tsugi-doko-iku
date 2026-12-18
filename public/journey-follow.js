const maximumFollowMs=180000;
const freshFixMs=25000;
const motionLabels={
  waiting:'位置情報を確認しています。',
  improving:'測位の精度を確認しています。',
  uncertain:'移動の様子を確認しています。',
  walking:'歩く速さに近い動きです。',
  moving:'移動しているようです。',
  quiet:'動きは小さいようです。',
  expired:'3分で位置情報の利用を終えました。',
  paused:'この画面が非表示になったため停止しました。',
  stopped:'位置情報の利用を停止しました。',
  unavailable:'この端末では位置情報を利用できません。',
  denied:'位置情報の許可がありません。手動で旅を続けられます。',
  error:'現在地を確認できませんでした。手動で旅を続けられます。'
};
const poses={walking:'walk',moving:'look',quiet:'look'};
const greetings={
  walking:'一歩ずつ、景色を見ながら行こう。',
  moving:'次の景色に会うのが楽しみだね。',
  quiet:'今の景色を、もう少し眺めようか。'
};
const vehicleThoughts={
  hike:'足元を確かめながら、ゆっくり行こう。',cycle:'風の向きが変わった気がするね。',motorbike:'休める場所が見つかったら、ひと息つこう。',
  car:'窓の向こうに、どんな景色が見えるかな。',train:'窓の向こうを、しばらく眺めようか。',shinkansen:'窓の向こうの町が、次々に遠くなるね。',
  bus:'次の曲がり角には、どんな景色があるかな。',nightbus:'夜の窓に、町の灯りが浮かぶね。',
  boat:'水の色を、帰ったら思い出したいな。',plane:'空から見える景色を、覚えておきたいな。'
};

function usableFix(position,now){
  const {latitude,longitude,accuracy,speed}=position.coords;
  if(!Number.isFinite(accuracy)||accuracy<0||accuracy>45||!Number.isFinite(latitude)||Math.abs(latitude)>90||
    !Number.isFinite(longitude)||Math.abs(longitude)>180||!Number.isFinite(position.timestamp)||
    position.timestamp<now-freshFixMs||position.timestamp>now+5000)return null;
  return {latitude,longitude,accuracy,speed,timestamp:position.timestamp};
}
function observedMotion(previous,current){
  if(Number.isFinite(current.speed)){
    if(current.speed>=0.5&&current.speed<=2.4)return 'walking';
    if(current.speed>2.4&&current.speed<=100)return 'moving';
    if(current.speed>=0&&current.speed<0.35)return 'quiet';
  }else if(current.timestamp-previous.timestamp>=4000){
    const deltaLat=(current.latitude-previous.latitude)*Math.PI/180;
    const deltaLon=(current.longitude-previous.longitude)*Math.PI/180;
    const arc=Math.sin(deltaLat/2)**2+Math.cos(previous.latitude*Math.PI/180)*Math.cos(current.latitude*Math.PI/180)*Math.sin(deltaLon/2)**2;
    const distance=12742000*Math.asin(Math.sqrt(Math.min(1,arc)));
    const lowerBound=distance-previous.accuracy-current.accuracy;
    const seconds=(current.timestamp-previous.timestamp)/1000;
    // Position displacement is evidence of movement when it exceeds the two
    // reported accuracy radii. It cannot distinguish travel modes.
    if(lowerBound/seconds>=0.5&&distance/seconds<=100)return 'moving';
  }
  return 'uncertain';
}

export function journeyMotion(){
  let previous=null, candidate='', consecutive=0, shown='waiting';
  return (position,now)=>{
    const current=usableFix(position,now);
    if(!current){
      previous=null;candidate='';consecutive=0;
      return (shown='improving');
    }
    if(!previous||current.timestamp-previous.timestamp>freshFixMs){
      previous=current;candidate='';consecutive=0;
      return (shown='uncertain');
    }
    if(current.timestamp-previous.timestamp<2500)return shown;
    // At rapid update rates, retain the baseline until a fallback calculation
    // can span enough time to exceed the two accuracy radii.
    if(!Number.isFinite(current.speed)&&current.timestamp-previous.timestamp<4000)return shown;
    const next=observedMotion(previous,current);
    previous=current;
    consecutive=next===candidate?consecutive+1:1;
    candidate=next;
    return (shown=consecutive>=2?next:'uncertain');
  };
}

export function mountJourneyFollow(root,{drawActor,reduced}){
  const widget=root.querySelector('[data-journey-follow]');
  if(!widget)return ()=>{};
  const scene=root.querySelector('.day-trip-scene');
  const actor=scene.querySelector('[data-day-actor]');
  scene.toggleAttribute('data-journey-animate',!reduced);
  const originalPose=actor.dataset.pose;
  const mode=scene.dataset.travelMode;
  const line=root.querySelector('[data-journey-line]');
  const originalLine=line.textContent;
  const start=widget.querySelector('button');
  const status=widget.querySelector('[role=status]');
  const listeners=new AbortController();
  const options={signal:listeners.signal};
  let running=false, watch=null, expires=null, stale=null, observe=null;
  let generation=0;

  function portray(state){
    const pose=poses[state]??(running?'look':originalPose);
    if(pose!==actor.dataset.pose){
      actor.dataset.pose=pose;
      drawActor(actor);
    }
    scene.dataset.journeyMotion=running?state:'manual';
    const speech=running?((state==='moving'&&vehicleThoughts[mode])||greetings[state]||'そばで景色を見ているよ。'):originalLine;
    if(line.textContent!==speech)line.textContent=speech;
    const description=motionLabels[state];
    if(status.textContent!==description)status.textContent=description;
  }
  function stop(state,render=true){
    if(!running)return;
    running=false;generation++;
    if(watch!==null)navigator.geolocation.clearWatch(watch);
    watch=null;
    clearTimeout(expires);clearTimeout(stale);observe=null;
    if(render){
      start.textContent='位置情報で旅人と歩く';
      portray(state);
    }
  }
  function follow(){
    if(running){stop('stopped');return;}
    if(document.hidden)return;
    if(!window.isSecureContext||!navigator.geolocation){
      portray('unavailable');
      return;
    }
    running=true;const attempt=++generation;
    observe=journeyMotion();
    start.textContent='位置情報を止める';
    portray('waiting');
    expires=setTimeout(()=>stop('expired'),maximumFollowMs);
    try{
      const id=navigator.geolocation.watchPosition(position=>{
        if(!running||attempt!==generation||document.hidden)return;
        portray(observe(position,Date.now()));
        clearTimeout(stale);
        stale=setTimeout(()=>{
          observe=journeyMotion();
          portray('waiting');
        },freshFixMs);
      },error=>{
        if(running&&attempt===generation)stop(error.code===1?'denied':'error');
      },{enableHighAccuracy:false,maximumAge:0,timeout:15000});
      if(running&&attempt===generation)watch=id;
      else navigator.geolocation.clearWatch(id);
    }catch{
      stop('error');
    }
  }
  start.addEventListener('click',follow,options);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop('paused');},options);
  window.addEventListener('pagehide',()=>stop('paused'),options);
  return ()=>{
    stop('stopped',false);
    listeners.abort();
  };
}
