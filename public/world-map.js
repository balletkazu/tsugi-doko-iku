import outline from './data/japan-outline.js';
import lakeBiwa from './data/lake-biwa.js';
import { prefectures } from './world-data.js';

export function atlas(canvas,selected,choose,highlighted=[],detail={}) {
  const ctx=canvas.getContext('2d'), w=canvas.width, h=canvas.height;
  const towns=detail.towns??[];
  const [west,east,south,north]=towns.length?regionBounds(towns):[121.8,147.2,23.6,46.8];
  const coords=(lon,lat)=>[(lon-west)/(east-west)*w,(north-lat)/(north-south)*h];
  ctx.fillStyle='#b2d3c8';ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='#9ec8c1';ctx.lineWidth=1;
  for(let y=25;y<h;y+=37)for(let x=(y%5)*14;x<w;x+=96){ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+6,y+3,x+12,y);ctx.stroke();}
  for(const ring of outline){
    ctx.beginPath();ring.forEach(([x,y],i)=>ctx[i?'lineTo':'moveTo'](...coords(x,y)));ctx.closePath();
    ctx.fillStyle='#ece0ba';ctx.strokeStyle='#728c7d';ctx.lineWidth=2.3;ctx.stroke();ctx.fill();
  }
  ctx.beginPath();
  lakeBiwa.forEach(([lon,lat],i)=>ctx[i?'lineTo':'moveTo'](...coords(lon,lat)));
  ctx.closePath();
  ctx.fillStyle='#b2d3c8';
  ctx.strokeStyle='#728c7d';
  ctx.lineWidth=1.4;
  ctx.fill();
  ctx.stroke();
  if(detail.region==='JP-25'){
    const [x,y]=coords(136.131,35.306);
    ctx.font='20px serif';
    ctx.fillStyle='#385c53';
    ctx.fillText('琵琶湖',x-19,y-5);
  }
  const glyph=(lon,lat,symbol)=>{
    const [x,y]=coords(lon,lat);ctx.save();ctx.translate(x,y);ctx.lineWidth=1.7;
    ctx.strokeStyle='#637b60';ctx.fillStyle='#95a57c';ctx.beginPath();
    if(symbol==='peak'){ctx.moveTo(-8,4);ctx.lineTo(-1,-5);ctx.lineTo(3,0);ctx.lineTo(6,-2);ctx.lineTo(11,4);ctx.closePath();ctx.fill();ctx.stroke();}
    if(symbol==='tree'){for(let i=0;i<3;i++){const a=i*5-5,b=(i%2)*3;ctx.fillRect(a,b,2,4);ctx.beginPath();ctx.moveTo(a-3,b);ctx.lineTo(a+1,b-7);ctx.lineTo(a+5,b);ctx.fill();}}
    if(symbol==='gate'){ctx.fillStyle='#af7253';ctx.fillRect(-5,-5,12,2);ctx.fillRect(-4,-1,10,2);ctx.fillRect(-3,-4,2,9);ctx.fillRect(3,-4,2,9);}
    ctx.restore();
  };
  [[142.8,43.6,'peak'],[143.5,43.2,'tree'],[141,40,'tree'],[139.9,39.2,'peak'],[138,36.2,'peak'],[138.7,35.4,'peak'],[135.9,34.2,'gate'],[133.4,35.2,'peak'],[133.3,33.8,'tree'],[131.1,32.9,'peak']].forEach(a=>glyph(...a));
  const markers=(towns.length?[]:prefectures).map(p=>({...p,xy:coords(p.lon,p.lat)}));
  for(const p of markers){
    const [x,y]=p.xy;ctx.fillStyle='#83785b';ctx.fillRect(x-1,y-1,3,3);
    if(p.id===selected){ctx.strokeStyle='#f9f2d9';ctx.fillStyle='#af5c43';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,6,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#fff3cc';ctx.fillRect(x-1,y-1,2,2);}
  }
  ctx.fillStyle='#347263';ctx.strokeStyle='#fff4d6';ctx.lineWidth=1.5;
  for(const point of highlighted){const [x,y]=coords(point.lon,point.lat);ctx.beginPath();ctx.arc(x,y,4.5,0,Math.PI*2);ctx.fill();ctx.stroke();}
  const townHits=[];
  const boxes=[];
  for(const town of [...towns].sort((a,b)=>Number(b.id===detail.city)-Number(a.id===detail.city))){
    const [x,y]=coords(town.lon,town.lat),current=town.id===detail.city;
    ctx.beginPath();ctx.arc(x,y,current?9:6,0,Math.PI*2);
    ctx.fillStyle=current?'#a65b43':'#395f50';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#fff5da';ctx.stroke();
    ctx.font='bold 22px serif';
    const width=ctx.measureText(town.name).width+12;
    const alternatives=[[x+9,y-22],[x-width-9,y-22],[x+9,y+8],[x-width-9,y+8]];
    const label=alternatives.find(([a,b])=>a>=2&&a+width<w-2&&b>3&&b<h-32&&!boxes.some(([q,r,l])=>a<q+l&&a+width>q&&Math.abs(r-b)<28));
    if(label){
      boxes.push([...label,width]);ctx.fillStyle='#fff6de';ctx.fillRect(...label,width,29);
      ctx.fillStyle='#29483f';ctx.fillText(town.name,label[0]+6,label[1]+22);
    }
    townHits.push({id:town.id,x,y,label,width});
  }
  if(!towns.length){
    ctx.fillStyle='#506f64';ctx.font='16px serif';ctx.fillText('日 本 海',w*.49,h*.30);ctx.fillText('太 平 洋',w*.66,h*.69);
    ctx.fillStyle='#54746b';ctx.font='14px serif';ctx.fillText('沖縄',w*.15,h*.91);
  }
  ctx.fillStyle='#42685d';ctx.font='16px serif';ctx.fillText('N',25,29);
  ctx.beginPath();ctx.moveTo(31,34);ctx.lineTo(26,51);ctx.lineTo(31,47);ctx.lineTo(36,51);ctx.closePath();ctx.fill();
  let shown=false;
  if(detail.location){
    const [x,y]=coords(detail.location.lon,detail.location.lat);
    shown=x>=0&&x<=w&&y>=0&&y<=h;
    if(shown){
      ctx.fillStyle='#fff5de';ctx.strokeStyle='#2d6958';ctx.lineWidth=2.4;ctx.beginPath();ctx.arc(x,y,10,0,Math.PI*2);ctx.fill();ctx.stroke();
      if(detail.location.sprite)ctx.drawImage(detail.location.sprite,x-23,y-47,46,46);
    }
  }
  canvas.onclick=event=>{
    const box=canvas.getBoundingClientRect(),x=(event.clientX-box.left)*w/box.width,y=(event.clientY-box.top)*h/box.height;
    if(towns.length){
      const clicked=townHits.find(({label,width})=>label&&x>=label[0]&&x<=label[0]+width&&y>=label[1]&&y<=label[1]+29);
      const nearest=townHits.map(town=>[town.id,Math.hypot(x-town.x,y-town.y)]).sort((a,b)=>a[1]-b[1])[0];
      if(clicked||nearest?.[1]<24)detail.chooseCity?.(clicked?.id??nearest[0]);
      return;
    }
    const nearest=markers.map(p=>[p,Math.hypot(x-p.xy[0],y-p.xy[1])]).sort((a,b)=>a[1]-b[1])[0];
    const pin=highlighted.map(p=>[p,Math.hypot(x-coords(p.lon,p.lat)[0],y-coords(p.lon,p.lat)[1])]).sort((a,b)=>a[1]-b[1])[0];
    if(pin?.[0].pref&&pin[1]<12)choose(pin[0].pref);
    else if(nearest?.[1]<30)choose(nearest[0].id);
  };
  return shown;
}

export function regionBounds(towns){
  const landmarks=towns[0]?.pref==='JP-25'?lakeBiwa:[];
  const lons=[...towns.map(town=>town.lon),...landmarks.map(([lon])=>lon)];
  const lats=[...towns.map(town=>town.lat),...landmarks.map(([,lat])=>lat)];
  const lon=(Math.max(...lons)+Math.min(...lons))/2,lat=(Math.max(...lats)+Math.min(...lats))/2;
  const size=Math.max(.29,(Math.max(...lats)-Math.min(...lats))*.72,(Math.max(...lons)-Math.min(...lons))*.60);
  return [lon-size*1.35,lon+size*1.35,lat-size,lat+size];

}
export const tileCredit='<a target="_blank" rel="noopener noreferrer" href="https://maps.gsi.go.jp/development/ichiran.html">出典：国土地理院（地理院タイル）</a>';
export function practicalMarkup(label) {
  return `<div class="tile-widget"><canvas width="600" height="388" aria-label="${label}" role="img"></canvas>
    <div class="tile-bar"><div class="map-keys"><button type="button" data-zoom="1" aria-label="地図を拡大">＋</button><button type="button" data-zoom="-1" aria-label="地図を縮小">−</button><button type="button" data-center>中心に戻る</button></div>${tileCredit}</div><small data-tile-status role="status"></small></div>`;
}
const mercator=([lat,lon],z)=>{const s=256*2**z,r=Math.sin(lat*Math.PI/180);return [(lon+180)/360*s,(.5-Math.log((1+r)/(1-r))/(4*Math.PI))*s];};
export function practicalMap(el,center,{legs=[],markers=[],zoom=11,fit=false,onSelect}={}) {
  const canvas=el.querySelector('canvas'),ctx=canvas.getContext('2d'),memo=new Map();
  const w=canvas.width,h=canvas.height, points=[...legs.flatMap(l=>l.coords),...markers.map(m=>m.coords)];
  if(fit && points.length){
    const bounds=points.reduce(([s,west,n,e],[lat,lon])=>[Math.min(s,lat),Math.min(west,lon),Math.max(n,lat),Math.max(e,lon)],[90,180,-90,-180]);
    center=[(bounds[0]+bounds[2])/2,(bounds[1]+bounds[3])/2];
    for(zoom=16;zoom>5;zoom--){const a=mercator(bounds.slice(0,2),zoom),b=mercator(bounds.slice(2),zoom);if(Math.abs(b[0]-a[0])<w-95&&Math.abs(b[1]-a[1])<h-80)break;}
  }
  const initialZoom=zoom;let focus=mercator(center,zoom), pointer,done=false,queued=false;
  const status=el.querySelector('[data-tile-status]');
  const mapPoint=coords=>{const [x,y]=mercator(coords,zoom);return [x-focus[0]+w/2,y-focus[1]+h/2];};
  function redraw(){if(done||queued)return;queued=true;requestAnimationFrame(()=>{queued=false;if(!done)draw();});}
  function draw(){
    const left=focus[0]-w/2,top=focus[1]-h/2;
    ctx.fillStyle='#e9eada';ctx.fillRect(0,0,w,h);let failed=false;
    for(let x=Math.floor(left/256);x<=Math.floor((left+w)/256);x++)for(let y=Math.floor(top/256);y<=Math.floor((top+h)/256);y++){
      const key=`${zoom}/${x}/${y}`;
      if(!memo.has(key)){
        const img=new Image();memo.set(key,img);
        img.onload=img.onerror=redraw;img.referrerPolicy='no-referrer';
        img.src=`https://cyberjapandata.gsi.go.jp/xyz/pale/${key}.png`;
        if(memo.size>72)memo.delete(memo.keys().next().value);
      }
      const img=memo.get(key);if(img.complete&&img.naturalWidth)ctx.drawImage(img,Math.round(256*x-left),Math.round(256*y-top));
      else if(img.complete)failed=true;
    }
    status.textContent=failed?'背景地図を読み込めません。通信環境をご確認ください。':'';
    const pos=mapPoint;
    for(const leg of legs){if(!leg.coords.length)continue;if(leg.mode==='point'){const [x,y]=pos(leg.coords[0]);ctx.fillStyle='#386947';ctx.fillRect(x-3,y-3,6,6);continue;}ctx.strokeStyle={bus:'#b55738',tram:'#285c83',rail:'#285c83',boat:'#765992',walk:'#386947'}[leg.mode];ctx.lineWidth=4;ctx.lineJoin='round';ctx.setLineDash(leg.mode==='walk'?[4,5]:[]);ctx.beginPath();leg.coords.forEach((p,i)=>ctx[i?'lineTo':'moveTo'](...pos(p)));ctx.stroke();}
    ctx.setLineDash([]);
    const marks=markers.length?markers:[{coords:center,kind:'saved'}];
    const labels=[];
    for(const mark of marks){
      const [x,y]=pos(mark.coords);
      if(x<0||x>w||y<0||y>h)continue;
      ctx.beginPath();ctx.arc(x,y,mark.kind==='saved'?5:9,0,Math.PI*2);
      ctx.fillStyle=({start:'#356255',end:'#a04e37',ride:'#315e7a',saved:'#356255'})[mark.kind]??'#765665';
      ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();
      if(mark.number){ctx.font='bold 11px sans-serif';ctx.fillStyle='#fff';ctx.textAlign='center';ctx.fillText(mark.number,x,y+4);ctx.textAlign='start';}
      if(!mark.label)continue;
      ctx.font='bold 13px sans-serif';
      const width=ctx.measureText(mark.label).width+8, nx=Math.min(w-width-2,Math.max(2,x+12));
      const ny=y-10;
      if(labels.some(([a,b,c])=>nx<a+c&&nx+width>a&&Math.abs(ny-b)<20))continue;
      labels.push([nx,ny,width]);ctx.fillStyle='#fff9ed';ctx.fillRect(nx,ny,width,18);ctx.fillStyle='#253d34';ctx.fillText(mark.label,nx+4,ny+13);
    }
  }
  el.onclick=e=>{const btn=e.target.closest('button');if(!btn)return;if(btn.hasAttribute('data-center')){zoom=initialZoom;focus=mercator(center,zoom);}else{const next=Math.min(17,Math.max(5,zoom+Number(btn.dataset.zoom)));focus=focus.map(x=>x*2**(next-zoom));zoom=next;}draw();};
  canvas.onpointerdown=e=>{pointer={id:e.pointerId,x:e.clientX,y:e.clientY,moved:0};canvas.setPointerCapture(e.pointerId);};
  canvas.onpointermove=e=>{if(pointer?.id!==e.pointerId)return;const box=canvas.getBoundingClientRect();focus[0]-=(e.clientX-pointer.x)*w/box.width;focus[1]-=(e.clientY-pointer.y)*h/box.height;pointer={id:e.pointerId,x:e.clientX,y:e.clientY,moved:pointer.moved+Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)};redraw();};
  canvas.onpointerup=e=>{
    if(!onSelect||pointer?.id!==e.pointerId||pointer.moved>8)return;
    const box=canvas.getBoundingClientRect(),x=(e.clientX-box.left)*w/box.width,y=(e.clientY-box.top)*h/box.height;
    const hits=markers.filter(mark=>mark.id).map(mark=>{const [a,b]=mapPoint(mark.coords);return [mark.id,Math.hypot(x-a,y-b)];}).sort((a,b)=>a[1]-b[1]);
    if(hits[0]?.[1]<24)onSelect(hits[0][0]);
  };
  canvas.onlostpointercapture=()=>{pointer=null;};
  draw();return ()=>{done=true;for(const img of memo.values()){img.onload=img.onerror=null;}memo.clear();};
}
