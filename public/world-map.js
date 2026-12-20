import outline from './data/japan-outline.js';
import lakeBiwa from './data/lake-biwa.js';
import rawAreas from './data/prefecture-areas.js';
import {atlasRegions} from './atlas-data.js';
import {atlasLandmarks,atlasLight,drawAtlasLandmark,drawAtlasRivers} from './atlas-illustration.js';
import {prefectures} from './world-data.js';

const sea='#b2d3c8';
const nationalBounds=[121.8,147.2,23.4,46.8];
const reliefURL=new URL('./assets/world/japan-relief.webp',import.meta.url).href;
const reliefRedraws=new WeakMap();
let reliefImage,reliefDecoded;
const regionInks=new Map(atlasRegions.map(region=>[region.name,region]));
const discoveryInks={
  parks:'#416749',mountains:'#4c6585',culture:'#9c4937',springs:'#884863',
  museums:'#745987',water:'#2c6875',temples:'#7b6036'
};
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
function padBounds([west,east,south,north],minimum=.43){
  const lon=(west+east)/2,lat=(south+north)/2;
  const x=Math.max(minimum,(east-west)*.61,(north-south)*.84), y=x*.72;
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

function mapScale(w,h,west,east,latitude){
  const fullWidth=(east-west)*111.32*Math.cos(latitude*Math.PI/180);
  const target=fullWidth*.185;
  const decade=10**Math.floor(Math.log10(target));
  const km=([5,2,1].find(step=>step*decade<=target)??1)*decade;
  const width=w*km/fullWidth;
  return {text:`約 ${km} km`,x:w-width-23,y:h-21,width};
}

function drawMapScale(ctx,{text,x,y,width}){
  ctx.save();
  ctx.font='bold 17px serif';ctx.textAlign='right';ctx.textBaseline='bottom';
  const textWidth=ctx.measureText(text).width;
  ctx.fillStyle='#fcf4dfd9';ctx.beginPath();
  ctx.roundRect(x+width-Math.max(width,textWidth)-8,y-25,Math.max(width,textWidth)+16,32,5);ctx.fill();
  ctx.fillStyle='#355248';ctx.fillText(text,x+width,y-5);
  ctx.strokeStyle='#355248';ctx.lineWidth=1.7;
  ctx.beginPath();ctx.moveTo(x,y-3);ctx.lineTo(x,y+2);ctx.lineTo(x+width,y+2);ctx.lineTo(x+width,y-3);ctx.stroke();
  ctx.restore();
}

function atlasRelief(canvas,redraw){
  if(!reliefImage){
    reliefImage=new Image();
    reliefImage.src=reliefURL;
    reliefDecoded=reliefImage.decode().then(()=>true,()=>false);
  }
  if(reliefImage.complete&&reliefImage.naturalWidth)return reliefImage;
  if(!reliefRedraws.has(canvas))reliefDecoded.then(ready=>{
    const render=reliefRedraws.get(canvas);
    reliefRedraws.delete(canvas);
    if(ready&&canvas.isConnected)render();
  });
  reliefRedraws.set(canvas,redraw);
  return null;
}

function drawAtlasRelief(ctx,image,coords,[west,east,south,north]){
  const [rWest,rEast,rSouth,rNorth]=nationalBounds;
  const left=Math.max(rWest,west),right=Math.min(rEast,east);
  const bottom=Math.max(rSouth,south),top=Math.min(rNorth,north);
  if(left>=right||bottom>=top)return false;
  const xScale=image.naturalWidth/(rEast-rWest),yScale=image.naturalHeight/(rNorth-rSouth);
  const [x0,y0]=coords(left,top),[x1,y1]=coords(right,bottom);
  // Let the coarse relief recede at town scale before its pixels become obvious.
  ctx.globalAlpha=.84*Math.min(1,(east-west)/3.4);
  ctx.drawImage(image,(left-rWest)*xScale,(rNorth-top)*yScale,(right-left)*xScale,(top-bottom)*yScale,
    x0,y0,x1-x0,y1-y0);
  ctx.globalAlpha=1;
  return true;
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
  const preciseJourney=scene?.length&&scene.some(point=>point.spot);
  const sceneBounds=preciseJourney&&padBounds([
    Math.min(...scene.map(point=>point.lon)),Math.max(...scene.map(point=>point.lon)),
    Math.min(...scene.map(point=>point.lat)),Math.max(...scene.map(point=>point.lat))
  ],scene.length===1?.24:.04);
  const bounds=sceneBounds?[sceneBounds[0],sceneBounds[1],sceneBounds[2],sceneBounds[3]+(sceneBounds[3]-sceneBounds[2])*.3]:
    journeyAreas?boundsFor(journeyAreas):scope;
  const center=(!journeyAreas&&detail.focusCoords?.[0])||[(bounds[2]+bounds[3])/2,(bounds[0]+bounds[1])/2];
  const scale=journeyAreas?1:1.45**(detail.scale??0);
  const [west,east,south,north]=bounds.map((value,i)=>center[i<2?1:0]+(value-center[i<2?1:0])/scale);
  const coords=(lon,lat)=>[(lon-west)/(east-west)*w,(north-lat)/(north-south)*h];
  const visible=(x,y,padding=0)=>x>=padding&&x<=w-padding&&y>=padding&&y<=h-padding;
  const scaleMark=mapScale(w,h,west,east,center[0]);
  const light=atlasLight(detail.date);
  canvas.dataset.atlasSeason=light.season;
  canvas.dataset.atlasPeriod=light.period;
  const water=ctx.createLinearGradient(w*.12,0,w*.91,h);
  for(const [index,stop] of [0,.48,1].entries())water.addColorStop(stop,light.sea[index]);
  ctx.fillStyle=water;ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='#729f9573';ctx.lineWidth=1;ctx.lineCap='round';ctx.beginPath();
  for(let row=0,y=15;y<h;y+=38,row++)for(let col=0,x=16+(row%4)*13;x<w;x+=61,col++){
    const length=12+((row*3+col*7)%10), rise=1.7+((row+col)%4)*.4;
    ctx.moveTo(x,y);ctx.quadraticCurveTo(x+length*.3,y-rise,x+length*.57,y);
    ctx.quadraticCurveTo(x+length*.79,y+rise,x+length,y);
    if((row+col*3)%4===0){ctx.moveTo(x+3,y+5);ctx.quadraticCurveTo(x+7,y+2.5,x+11,y+5);}
  }
  ctx.stroke();ctx.lineCap='butt';
  const land=new Path2D();
  connect(land,outline,coords);
  // All shore marks follow the same Natural Earth outline as the drawn land.
  ctx.strokeStyle='#52887945';ctx.lineWidth=8;ctx.stroke(land);
  ctx.strokeStyle='#e1ebcaad';ctx.lineWidth=4.5;ctx.stroke(land);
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
  ctx.save();ctx.clip(land,'evenodd');
  const paper=ctx.createLinearGradient(w*.22,0,w*.72,h);
  paper.addColorStop(0,'#fff8dcc0');paper.addColorStop(.48,light.paper);paper.addColorStop(1,'#8a633b36');
  ctx.globalAlpha=.44;ctx.fillStyle=paper;ctx.fillRect(0,0,w,h);ctx.globalAlpha=1;
  const relief=atlasRelief(canvas,()=>atlas(canvas,selected,choose,highlighted,detail));
  canvas.dataset.atlasRelief=relief&&drawAtlasRelief(ctx,relief,coords,[west,east,south,north])?'visible':'unavailable';
  // The mottled paper treatment does not represent elevation or cover.
  const flecks=['#fff4d767','#8c79504a','#fff9e654'];
  for(let i=0;i<640;i++){
    ctx.fillStyle=flecks[i%flecks.length];
    ctx.fillRect((i*179+Math.floor(i/37)*13)%w,(i*337)%h,i%4?1:2,i%7?1:2);
  }
  ctx.restore();
  if(light.glaze){ctx.fillStyle=light.glaze;ctx.fillRect(0,0,w,h);}
  ctx.save();ctx.clip(land,'evenodd');
  const visibleRivers=drawAtlasRivers(ctx,coords,[west,east,south,north]);
  ctx.restore();
  const lake=new Path2D();
  connect(lake,[lakeBiwa],coords);
  ctx.fillStyle=sea;ctx.strokeStyle='#728c7d';ctx.lineWidth=1.4;
  ctx.fill(lake);ctx.stroke(lake);
  ctx.font='bold 17px serif';
  const seasonTag={x:15,y:61,w:ctx.measureText(light.name).width+16,h:24};
  const labelBoxes=[{x:13,y:14,w:40,h:47},seasonTag,{x:scaleMark.x-22,y:h-50,w:scaleMark.width+38,h:46}];
  const focusedLandmark=!journeyAreas&&detail.focus&&atlasLandmarks.find(({place})=>place.id===detail.focus);
  const landmarkBox=(x,y,s)=>({x:x-20*s,y:y-23*s,w:40*s,h:27*s});
  const roomFor=area=>labelBoxes.every(box=>area===box||area.x>=box.x+box.w||area.x+area.w<=box.x||area.y>=box.y+box.h||area.y+area.h<=box.y);
  const fits=area=>visible(area.x,area.y,3)&&visible(area.x+area.w,area.y+area.h,3)&&roomFor(area);
  let reserve;
  if(focusedLandmark){
    const [lat,lon]=focusedLandmark.place.coords[0],area=landmarkBox(...coords(lon,lat),1.38);
    if(fits(area)){reserve=area;labelBoxes.push(area);}
  }
  function tag(text,x,y,{size=20,fill='#fcf3da',ink='#29483f',leader=false}={}){
    if(!visible(x,y))return null;
    ctx.font='bold '+size+'px serif';
    const width=ctx.measureText(text).width+12,height=size+8;
    const choices=[[x+9,y-height-2],[x+9,y+7],[x-width-9,y-height-2],[x-width-9,y+7]];
    const box=choices.find(([left,top])=>visible(left,top,2)&&visible(left+width,top+height,2)&&!labelBoxes.some(
      b=>left<b.x+b.w+3&&left+width>b.x-3&&top<b.y+b.h+3&&top+height>b.y-3
    ));
    if(!box)return null;
    const [left,top]=box;
    const area={x:left,y:top,w:width,h:height};
    labelBoxes.push(area);
    if(leader){
      const [dx,dy]=[left+width/2-x,top+height/2-y],distance=Math.hypot(dx,dy);
      ctx.beginPath();ctx.moveTo(x+dx*8/distance,y+dy*8/distance);ctx.lineTo(x+dx,y+dy);
      ctx.strokeStyle='#4f675bbb';ctx.lineWidth=1.25;ctx.stroke();
    }
    ctx.fillStyle='#64503821';ctx.beginPath();ctx.roundRect(left,top+2,width,height,5);ctx.fill();
    ctx.fillStyle=fill;ctx.strokeStyle='#a8987385';ctx.lineWidth=.9;
    ctx.beginPath();ctx.roundRect(left,top,width,height,5);ctx.fill();ctx.stroke();
    ctx.fillStyle=ink;ctx.fillText(text,left+6,top+height-6);
    return area;
  }
  const captions=(text,x,y,size=19)=>{
    if(!visible(x,y,10))return;
    ctx.fillStyle='#42695e';ctx.font=size+'px serif';ctx.fillText(text,x,y);
  };
  if(!zoomed&&!district&&!journeyAreas){
    captions('日 本 海',...coords(133.5,39.0));
    captions('太 平 洋',...coords(142.0,30.4));
  }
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
    const area=tag(town.name,x,y,{size:22,leader:true});
    if(area)labelHits.push({area,id:town.id,kind:'town'});
    markerHits.push({x,y,id:town.id,kind:'town',r:22});
  }
  for(const p of journeyAreas?[]:highlighted){
    const [x,y]=coords(p.lon,p.lat);
    if(!visible(x,y,4)||!p.pref)continue;
    point(x,y,6,'#347263');
    markerHits.push(p.spot?{x,y,id:p.spot,kind:'feature',r:15}:{x,y,id:p.pref,kind:'pref',r:15});
  }
  const illustrated=new Map();
  const visibleDiscoveries=new Set(detail.discoveries?.map(place=>place.id));
  const wide=!zoomed&&!district&&scale<1.8;
  const candidates=focusedLandmark?[focusedLandmark,...atlasLandmarks.filter(landmark=>landmark!==focusedLandmark)]:atlasLandmarks;
  for(const {place,art,national} of journeyAreas?[]:candidates){
    if(!place.prefs.some(id=>activeIds.has(id)))continue;
    if(!detail.terrainRoam&&!visibleDiscoveries.has(place.id))continue;
    const current=place.id===detail.focus;
    if(wide&&!national&&!current)continue;
    const [lat,lon]=place.coords[0], [x,y]=coords(lon,lat);
    const iconScale=current?1.38:wide?1:1.12;
    const area=current&&reserve?reserve:landmarkBox(x,y,iconScale);
    if(!fits(area)||!current&&markerHits.some(hit=>hit.kind!=='pref'&&Math.hypot(x-hit.x,y-hit.y)<10))continue;
    drawAtlasLandmark(ctx,x,y,art,iconScale,light);
    illustrated.set(place.id,[x,y]);
    if(area!==reserve)labelBoxes.push(area);
    markerHits.push({x,y,id:place.id,kind:'feature',r:22});
    labelHits.push({area,id:place.id,kind:'feature'});
    if(current||!wide&&scale>=1.4){
      const name=place.name.length>14?place.name.slice(0,13)+'…':place.name;
      const named=tag(name,x,y,{size:18,leader:true});
      if(named)labelHits.push({area:named,id:place.id,kind:'feature'});
    }
  }
  canvas.dataset.atlasIllustrated=String(illustrated.size);
  for(const place of journeyAreas?[]:detail.discoveries??[]){
    const current=place.id===detail.focus;
    const figure=illustrated.get(place.id);
    const positions=place.coords.map(([lat,lon])=>coords(lon,lat)).filter(([x,y])=>visible(x,y,9));
    // Prevent neighbouring discoveries from rendering as a single opaque dot.
    for(const [x,y] of current?positions:positions.slice(0,1)){
      if(figure&&(!current||Math.hypot(x-figure[0],y-figure[1])<1))continue;
      if(!current&&markerHits.some(hit=>Math.hypot(hit.x-x,hit.y-y)<15))continue;
      const color=discoveryInks[place.kind]??'#535d50';
      features.push({x,y,current,color,id:place.id,name:place.name,kind:'feature',r:current?22:17});
      markerHits.push(features.at(-1));
    }
  }
  if((zoomed||district)&&!journeyAreas&&scale>=1.4)for(const river of visibleRivers){
    const candidates=[river.anchor,...river.segments.flatMap(line=>line.filter((_,index)=>index%5===0))];
    for(const point of candidates){
      const [x,y]=coords(...point);
      if(!visible(x,y,35)||markerHits.some(hit=>Math.hypot(hit.x-x,hit.y-y)<27))continue;
      if(tag(river.name,x,y,{size:16,fill:'#e4eae0',ink:'#3c6266',leader:true}))break;
    }
  }
  features.sort((a,b)=>Number(a.current)-Number(b.current));
  for(const {x,y,current,color,name} of features){
    const r=current?9:6;
    if(current){
      ctx.beginPath();ctx.arc(x,y,14,0,Math.PI*2);ctx.fillStyle='#fff0c08c';ctx.fill();
      ctx.strokeStyle=color;ctx.lineWidth=1.25;ctx.stroke();
    }
    ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r,y);ctx.closePath();
    ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#fff3d6';ctx.lineWidth=1.5;ctx.stroke();
    if(current)tag(name,x,y,{size:18,ink:color,leader:true});
  }
  if(zoomed&&!journeyAreas){
    const label='琵琶湖',size=18;
    ctx.font=size+'px serif';
    const width=ctx.measureText(label).width;
    for(const [lon,lat] of [[136.118,35.334],[136.065,35.293],[136.169,35.389]]){
      const [x,y]=coords(lon,lat),left=x-width/2,right=x+width/2;
      if(!visible(left,y-size,4)||!visible(right,y,4))continue;
      if(![[left,y-size],[right,y-size],[left,y],[right,y]].every(([a,b])=>ctx.isPointInPath(lake,a*density,b*density)))continue;
      if(markerHits.some(hit=>Math.abs(x-hit.x)<width/2+8&&y-size-6<hit.y&&hit.y<y+6))continue;
      captions(label,left,y,size);break;
    }
  }
  ctx.save();ctx.translate(33,38);
  ctx.fillStyle='#fcf4dfbf';ctx.strokeStyle='#517465ad';ctx.lineWidth=1.15;
  ctx.beginPath();ctx.arc(0,4,14,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.fillStyle='#325b50';ctx.font='bold 13px serif';ctx.fillText('N',-5,-13);
  ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(-6,11);ctx.lineTo(0,7);ctx.lineTo(6,11);ctx.closePath();ctx.fill();
  ctx.restore();
  ctx.beginPath();ctx.roundRect(seasonTag.x,seasonTag.y,seasonTag.w,seasonTag.h,5);
  ctx.fillStyle='#fcf4dfec';ctx.fill();ctx.strokeStyle='#8f9e82';ctx.lineWidth=.9;ctx.stroke();
  ctx.font='bold 17px serif';ctx.fillStyle='#3e594d';ctx.fillText(light.name,seasonTag.x+8,seasonTag.y+17);
  drawMapScale(ctx,scaleMark);
  if(scene?.length>1){
    ctx.save();ctx.beginPath();
    for(const [index,anchor] of scene.entries())ctx[index?'lineTo':'moveTo'](...coords(anchor.lon,anchor.lat));
    ctx.strokeStyle='#856648bb';ctx.lineWidth=2;ctx.setLineDash([3.5,5]);ctx.stroke();ctx.restore();
  }
  for(const anchor of scene??[]){
    const [x,y]=coords(anchor.lon,anchor.lat);
    if(!visible(x,y,5))continue;
    point(x,y,5,'#9b652c');
    if(anchor.spot)tag(anchor.name.length>13?anchor.name.slice(0,12)+'…':anchor.name,x,y,{size:18,ink:'#715231',leader:true});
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
