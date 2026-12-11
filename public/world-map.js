import outline from './data/japan-outline.js';
import lakeBiwa from './data/lake-biwa.js';
import rawAreas from './data/prefecture-areas.js';
import {atlasRegions} from './atlas-data.js';
import {prefectures} from './world-data.js';

const sea='#b2d3c8';
const nationalBounds=[121.8,147.2,23.4,46.8];
const regionInks=new Map(atlasRegions.map(region=>[region.name,region]));
// Natural Earth groups several Kagoshima islands with Okinawa. The Amami
// archipelago in this latitude/longitude box is Kagoshima, east of Okinawa's
// Iōtorishima. Keep the source geometry and use the corrected atlas grouping.
const amami=([outer])=>outer.every(([lon,lat])=>lon>128.3&&lon<130.1&&lat>27&&lat<28.6);
const atlasAreas={...rawAreas,
  'JP-46':[...rawAreas['JP-46'],...rawAreas['JP-47'].filter(amami)],
  'JP-47':rawAreas['JP-47'].filter(polygon=>!amami(polygon))
};
const outlineBounds=new Map();
const significantAreas=new Map(prefectures.map(pref=>[pref.id, atlasAreas[pref.id].filter(([ring])=>ring.length>=9)]));
function boundsFor(ids){
  const key=ids.join(',');
  if(outlineBounds.has(key))return outlineBounds.get(key);
  const extrema=ids.flatMap(id=>(significantAreas.get(id)??[]).flatMap(([ring])=>ring))
    .reduce(([west,east,south,north],[lon,lat])=>[Math.min(west,lon),Math.max(east,lon),Math.min(south,lat),Math.max(north,lat)],
      [Infinity,-Infinity,Infinity,-Infinity]);
  const box=extrema.every(Number.isFinite)?padBounds(extrema):nationalBounds;
  outlineBounds.set(key,box);
  return box;
}
function padBounds([west,east,south,north]){
  const lon=(west+east)/2,lat=(south+north)/2;
  const x=Math.max(.43,(east-west)*.61,(north-south)*.84), y=x*.72;
  return [lon-x,lon+x,lat-y,lat+y];
}
function connect(path,rings,project){
  for(const ring of rings){
    ring.forEach(([lon,lat],i)=>path[i?'lineTo':'moveTo'](...project(lon,lat)));
    path.closePath();
  }
}
function safeBounds(keys,points=[]){
  if(!points.length)return boundsFor(keys);
  const [west,east,south,north]=boundsFor(keys);
  if(points.every(([lat,lon])=>lon>=west&&lon<=east&&lat>=south&&lat<=north))return [west,east,south,north];
  const [lat,lon]=points[0];
  return padBounds([lon-.68,lon+.68,lat-.44,lat+.44]);
}

export function atlas(canvas,selected,choose,highlighted=[],detail={}) {
  const ctx=canvas.getContext('2d'),w=Number(canvas.dataset.logicalWidth)||canvas.width,h=Number(canvas.dataset.logicalHeight)||canvas.height;
  const density=canvas.width/w;
  ctx.setTransform(density,0,0,density,0,0);
  const towns=detail.towns??[];
  const zoomed=!!detail.zoomed, district=detail.area;
  const scene=detail.replayPoints;
  const journeyAreas=scene?.length?[...new Set(scene.map(point=>point.id))]:null;
  const activeIds=new Set(journeyAreas??(zoomed?[selected]:district?detail.areaPrefs??[]:prefectures.map(pref=>pref.id)));
  const scope=zoomed&&towns.length&&!detail.focusCoords?.length?regionBounds(towns):
    zoomed||district?safeBounds([...activeIds],detail.focusCoords):nationalBounds;
  const bounds=journeyAreas?boundsFor(journeyAreas):scope;
  const center=(!journeyAreas&&detail.focusCoords?.[0])||[(bounds[2]+bounds[3])/2,(bounds[0]+bounds[1])/2];
  const scale=journeyAreas?1:1.45**(detail.scale??0);
  const [west,east,south,north]=bounds.map((value,i)=>center[i<2?1:0]+(value-center[i<2?1:0])/scale);
  const coords=(lon,lat)=>[(lon-west)/(east-west)*w,(north-lat)/(north-south)*h];
  const visible=(x,y,padding=0)=>x>=padding&&x<=w-padding&&y>=padding&&y<=h-padding;
  const water=ctx.createLinearGradient(0,0,w,h);
  water.addColorStop(0,'#c3ddd0');water.addColorStop(.53,sea);water.addColorStop(1,'#a0c2b9');
  ctx.fillStyle=water;ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='#90b6aa';ctx.lineWidth=1.05;
  for(let y=14;y<h;y+=35)for(let x=17+(y%4)*14;x<w;x+=59){
    ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+5,y-3,x+10,y);ctx.quadraticCurveTo(x+15,y+3,x+20,y);ctx.stroke();
    if((x+y)%3===0){ctx.beginPath();ctx.moveTo(x+7,y+4);ctx.quadraticCurveTo(x+12,y+1,x+17,y+4);ctx.stroke();}
  }
  const land=new Path2D();
  connect(land,outline,coords);
  ctx.fillStyle='#e9dfc5';ctx.strokeStyle='#718876';ctx.lineWidth=1.7;
  ctx.fill(land,'evenodd');ctx.stroke(land);
  const shapes=[];
  for(const pref of prefectures){
    const ink=regionInks.get(pref.region);
    const path=new Path2D();
    for(const polygon of atlasAreas[pref.id])connect(path,polygon,coords);
    const selectedPref=selected===pref.id;
    const active=activeIds.has(pref.id);
    ctx.fillStyle=selectedPref?'#f0d497':active?ink.ink:'#dedcc5';
    ctx.strokeStyle=active?'#77856a':'#a6ad96';
    ctx.lineJoin='round';ctx.lineWidth=selectedPref?2:1.05;
    ctx.fill(path,'evenodd');ctx.stroke(path);
    if(active)shapes.push([pref.id,path]);
  }
  const lake=new Path2D();
  connect(lake,[lakeBiwa],coords);
  ctx.fillStyle=sea;ctx.strokeStyle='#728c7d';ctx.lineWidth=1.4;
  ctx.fill(lake);ctx.stroke(lake);
  const labelBoxes=[];
  function tag(text,x,y,{size=20,fill='#fcf3da',ink='#29483f',tryLeft=true}={}){
    if(!visible(x,y))return null;
    ctx.font='bold '+size+'px serif';
    const width=ctx.measureText(text).width+12,height=size+8;
    const choices=[[x+9,y-height-2],[x+9,y+7],...(tryLeft?[[x-width-9,y-height-2],[x-width-9,y+7]]:[])];
    const box=choices.find(([left,top])=>visible(left,top,2)&&visible(left+width,top+height,2)&&!labelBoxes.some(
      b=>left<b.x+b.w+3&&left+width>b.x-3&&top<b.y+b.h+3&&top+height>b.y-3
    ));
    if(!box)return null;
    const [left,top]=box;
    const area={x:left,y:top,w:width,h:height};
    labelBoxes.push(area);
    ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(left,top,width,height,5);ctx.fill();
    ctx.fillStyle=ink;ctx.fillText(text,left+6,top+height-6);
    return area;
  }
  const captions=(text,x,y,size=19)=>{
    if(!visible(x,y,10))return;
    ctx.fillStyle='#42695e';ctx.font=size+'px serif';ctx.fillText(text,x,y);
  };
  if(zoomed)captions('琵琶湖',...coords(136.081,35.303),18);
  if(!zoomed&&!district&&!journeyAreas){
    captions('日 本 海',...coords(133.5,39.0));
    captions('太 平 洋',...coords(142.0,30.4));
  }
  ctx.save();ctx.clip(land,'evenodd');
  // Small paper flecks tint each prefecture without inventing geography.
  const flecks=['#fff5da54','#8c795035','#fff9e643'];
  for(let i=0;i<410;i++){
    ctx.fillStyle=flecks[i%flecks.length];
    ctx.fillRect((i*179)%w,(i*337)%h,i%4?1:2,i%7?1:2);
  }
  ctx.restore();
  const labelHits=[],markerHits=[],features=[];
  const point=(x,y,r,color)=>{
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
    ctx.lineWidth=1.8;ctx.strokeStyle='#fff3d6';ctx.stroke();
  };
  if(!zoomed&&!district&&!journeyAreas){
    for(const region of atlasRegions){
      const [x,y]=coords(...region.label);
      const area=tag(region.name,x,y,{size:23,ink:region.shade});
      if(area)labelHits.push({area,id:region.id,kind:'district'});
    }
  }
  for(const pref of prefectures){
    if(!activeIds.has(pref.id))continue;
    const [x,y]=coords(pref.lon,pref.lat);
    if(!visible(x,y,4))continue;
    if(!zoomed||journeyAreas)point(x,y,selected===pref.id?6:3.5,'#825c49');
    const area=journeyAreas?tag(pref.name,x,y+39,{size:21,ink:'#715231'}):district&&!zoomed?tag(pref.name,x,y,{size:19}):null;
    if(area)labelHits.push({area,id:pref.id,kind:'pref'});
    markerHits.push({x,y,id:pref.id,kind:'pref',r:11});
  }
  for(const town of journeyAreas?[]:[...towns].sort((a,b)=>Number(b.id===detail.city)-Number(a.id===detail.city))){
    const [x,y]=coords(town.lon,town.lat),current=town.id===detail.city;
    if(!visible(x,y,2))continue;
    point(x,y,current?9:6,current?'#a65b43':'#395f50');
    const area=tag(town.name,x,y,{size:22});
    if(area)labelHits.push({area,id:town.id,kind:'town'});
    markerHits.push({x,y,id:town.id,kind:'town',r:22});
  }
  for(const p of journeyAreas?[]:highlighted){
    const [x,y]=coords(p.lon,p.lat);
    if(!visible(x,y,4)||!p.pref)continue;
    point(x,y,6,'#347263');
    markerHits.push({x,y,id:p.pref,kind:'pref',r:15});
  }
  for(const place of journeyAreas?[]:detail.discoveries??[]){
    const current=place.id===detail.focus;
    const positions=place.coords.map(([lat,lon])=>coords(lon,lat)).filter(([x,y])=>visible(x,y,9));
    // Prevent neighbouring discoveries from rendering as a single opaque dot.
    for(const [x,y] of current?positions:positions.slice(0,1)){
      if(!current&&markerHits.some(hit=>Math.hypot(hit.x-x,hit.y-y)<15))continue;
      const color={parks:'#38694b',mountains:'#516d83',culture:'#a4533e',springs:'#944b68'}[place.kind];
      features.push({x,y,current,color,id:place.id,name:place.name,kind:'feature',r:current?22:17});
      markerHits.push(features.at(-1));
    }
  }
  features.sort((a,b)=>Number(a.current)-Number(b.current));
  for(const {x,y,current,color,name} of features){
    const r=current?9:6;
    ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r,y);ctx.closePath();
    ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#fff3d6';ctx.lineWidth=1.5;ctx.stroke();
    if(current)tag(name,x,y,{size:18,ink:color});
  }
  ctx.save();ctx.translate(33,38);
  ctx.strokeStyle='#49756a85';ctx.lineWidth=1;
  ctx.beginPath();ctx.arc(0,4,14,0,Math.PI*2);ctx.stroke();
  ctx.fillStyle='#325b50';ctx.font='bold 13px serif';ctx.fillText('N',-5,-13);
  ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(-6,11);ctx.lineTo(0,7);ctx.lineTo(6,11);ctx.closePath();ctx.fill();
  ctx.restore();
  for(const anchor of scene??[]){
    const [x,y]=coords(anchor.lon,anchor.lat);
    if(visible(x,y,5))point(x,y,5,'#9b652c');
  }
  if(detail.live){
    const {lat,lon,accuracy}=detail.live;
    const [x,y]=coords(lon,lat);
    if(visible(x,y)){
      const [edgeX,edgeY]=coords(lon+accuracy/Math.max(100,111200*Math.cos(lat*Math.PI/180)),lat+accuracy/111200);
      ctx.save();ctx.strokeStyle='#145081a6';ctx.fillStyle='#3982b925';ctx.lineWidth=1.25;ctx.setLineDash([3,3]);
      ctx.beginPath();ctx.ellipse(x,y,Math.max(10,Math.abs(edgeX-x)),Math.max(10,Math.abs(edgeY-y)),0,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.restore();
    }
  }
  const open=match=>{
    if(match.kind==='town')detail.chooseCity?.(match.id);
    if(match.kind==='district')detail.chooseArea?.(match.id);
    if(match.kind==='feature')detail.chooseDiscovery?.(match.id);
    if(match.kind==='pref')choose(match.id,true);
  };
  canvas.onclick=event=>{
    const box=canvas.getBoundingClientRect(),x=(event.clientX-box.left)*w/box.width,y=(event.clientY-box.top)*h/box.height;
    const label=labelHits.find(({area})=>x>=area.x&&x<=area.x+area.w&&y>=area.y&&y<=area.y+area.h);
    if(label){open(label);return;}
    let closest=null,distance=Infinity;
    for(const hit of markerHits){
      const delta=Math.hypot(x-hit.x,y-hit.y);
      if(delta<=hit.r&&delta<distance){closest=hit;distance=delta;}
    }
    if(closest){open(closest);return;}
    if(!zoomed){
      const match=shapes.find(([,path])=>ctx.isPointInPath(path,x*density,y*density,'evenodd'));
      if(match)choose(match[0],true);
    }
  };
  return {project:coords,visible,width:w,height:h};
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
