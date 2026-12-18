import {discoveryByKey} from './atlas-data.js';
import {homeTime} from './companion-life.js';
import riverLines from './data/atlas-rivers.js';

// These rows borrow coordinates and sources from the existing discovery records.
// Each drawing marks a place or a representative point, never a terrain extent.
const landmarks=[
  ['mountain-100:fuji','summit',true], ['mountain-100:hyaku-5','summit',true],
  ['world-heritage:wh-663','grove',true], ['mountain-100:hyaku-16','summit',true],
  ['mountain-100:hyaku-49','summit',true], ['world-heritage:himeji','castle',true],
  ['mountain-100:hyaku-93','summit',true], ['mountain-100:hyaku-97','summit',true],
  ['world-heritage:yakushima','grove',true], ['world-heritage:wh-972','castle',true],
  ['mountain-100:hyaku-1','summit'], ['mountain-100:hyaku-9','summit'],
  ['mountain-100:hyaku-11','summit'], ['mountain-100:hyaku-13','summit'],
  ['mountain-100:hyaku-28','summit'], ['mountain-100:hyaku-47','summit'],
  ['mountain-100:hyaku-54','summit'], ['mountain-100:hyaku-55','summit'],
  ['mountain-100:hyaku-87','summit'], ['mountain-100:hyaku-89','summit'],
  ['mountain-100:hyaku-91','summit'], ['mountain-100:hyaku-92','summit'],
  ['mountain-100:hyaku-98','summit'], ['world-heritage:wh-1193','grove'],
  ['world-heritage:shirakawago','gassho'], ['world-heritage:wh-660','gate'],
  ['world-heritage:wh-776','gate'], ['world-heritage:wh-913','gate'],
  ['world-heritage:wh-1449','workshop'],
  ['national-park:akan-mashu','lake'], ['national-park:shikotsu-toya','lake'],
  ['national-park:towada-hachimantai','lake'], ['national-park:kushiro-shitsugen','marsh'],
  ['national-park:oze','marsh'], ['national-park:rishiri-rebun-sarobetsu','marsh'],
  ['national-park:sanriku-fukko','coast'], ['national-park:sanin-kaigan','coast'],
  ['national-park:ise-shima','coast'], ['national-park:kerama-shoto','coast'],
  ['national-park:ashizuri-uwakai','coast'], ['national-park:iriomote-ishigaki','coast'],
  ['national-park:aso-kuju','volcano'], ['national-park:kirishima-kinkowan','volcano'],
  ['wd:Q37321','falls'], ['wd:Q11603215','falls']
];
export const atlasLandmarks=landmarks.map(([id,art,national=false])=>({place:discoveryByKey(id),art,national}));

const seasonal={
  春:{sea:['#e0edda','#c1ddd1','#9bc1b5'],paper:'#f8d7d269',leaf:'#8ea369'},
  夏:{sea:['#d1e8dc','#a9cfc5','#88b4ae'],paper:'#e9efb957',leaf:'#719a68'},
  秋:{sea:['#dfebe0','#b9d5c8','#9bb9ab'],paper:'#edbd8b65',leaf:'#b38654'},
  冬:{sea:['#dcece7','#bad5d5','#97b9c0'],paper:'#dce9e377',leaf:'#879d88'}
};
const evening={morning:'#fff3bc3b',day:null,evening:'#d2a67c38',night:'#596b984d'};
export function atlasLight(date){
  const {season,period,label}=homeTime(date);
  return {...seasonal[season],season,period,name:`${season}の${label}`,glaze:evening[period]};
}

function path(ctx,points,fill,stroke,width=.9){
  ctx.beginPath();
  for(const [index,point] of points.entries())ctx[index?'lineTo':'moveTo'](...point);
  if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
}

const line='#6a6751';
const pale='#fff5dc';

function summit(ctx,light){
  path(ctx,[[-16,-2],[-11,-11],[-8,-10],[-4,-17],[3,-2]],'#a7a884',line);
  path(ctx,[[-5,-2],[5,-23],[9,-15],[12,-9],[17,-2]],'#8c9a7f',line);
  path(ctx,[[5,-23],[9,-15],[11,-10],[7,-12],[4,-10],[2,-13]],light.season==='夏'?'#e2e2c3':'#fff7e4');
  path(ctx,[[5,-15],[4,-9],[8,-8],[10,-3]],null,'#596f63');
  path(ctx,[[-13,-4],[-9,-7],[-6,-6],[-2,-10]],null,'#f2e8c7',.8);
}

function grove(ctx,light){
  for(const [x,y,size] of [[-10,-7,7],[8,-7,7],[-2,-10,10]]){
    path(ctx,[[x,y+1],[x+.5,-2]],null,'#775f49',1.6);
    ctx.beginPath();
    ctx.moveTo(x-size,y);
    ctx.bezierCurveTo(x-size-2,y-4,x-size+2,y-size+1,x-size*.51,y-size+2);
    ctx.bezierCurveTo(x-size*.12,y-size-3,x+size*.67,y-size-1,x+size*.7,y-size+3);
    ctx.bezierCurveTo(x+size+3,y-size+6,x+size,y+1,x+size*.35,y+1);
    ctx.bezierCurveTo(x,y+4,x-size+2,y+2,x-size,y);
    ctx.fillStyle=light.leaf;ctx.fill();ctx.strokeStyle=line;ctx.lineWidth=.85;ctx.stroke();
    path(ctx,[[x-size*.58,y-size*.55],[x-size*.3,y-size*.79],[x+size*.2,y-size*.8]],null,'#eadfba',1);
  }
}

function castle(ctx){
  path(ctx,[[-12,-2],[-10,-9],[11,-9],[14,-2]],'#c5ad90',line);
  path(ctx,[[-8,-7],[-8,-18],[8,-18],[8,-7]],'#f5e7cf',line);
  path(ctx,[[-13,-11],[-7,-14],[7,-14],[13,-11],[8,-9],[-8,-9]],'#81937e',line);
  path(ctx,[[-10,-17],[-5,-20],[1,-23],[6,-20],[11,-17],[6,-16],[-6,-16]],'#668177',line);
  path(ctx,[[-4,-15],[-4,-13]],null,'#805f51',1.25);
  path(ctx,[[1,-15],[1,-13]],null,'#805f51',1.25);
  path(ctx,[[5,-15],[5,-13]],null,'#805f51',1.25);
  path(ctx,[[-8,-5],[10,-5]],null,'#aa8c70');
}

function gassho(ctx){
  path(ctx,[[-8,-2],[-8,-11],[8,-11],[8,-2]],'#f4dfb7',line);
  path(ctx,[[-14,-8],[-4,-23],[2,-21],[14,-8],[9,-6],[0,-15],[-10,-6]],'#a27b55',line);
  path(ctx,[[-11,-8],[-4,-19]],null,'#e3c995',1.1);
  path(ctx,[[2,-19],[11,-8]],null,'#ebcf9b',1.1);
  path(ctx,[[-3,-2],[-3,-8],[3,-8],[3,-2]],'#a57552',line);
}

function gate(ctx){
  path(ctx,[[-7,-3],[-8,-17],[-5,-17],[-4,-3]],'#ad6a52',line);
  path(ctx,[[4,-3],[5,-17],[8,-17],[7,-3]],'#ad6a52',line);
  path(ctx,[[-12,-12],[12,-12],[12,-10],[-12,-10]],'#b97654',line);
  path(ctx,[[-14,-22],[-8,-20],[8,-20],[14,-22],[13,-18],[-13,-18]],'#815b4b',line);
  path(ctx,[[-11,-18],[11,-18],[11,-16],[-11,-16]],'#d09a71',line);
}

function workshop(ctx){
  path(ctx,[[-13,-2],[-13,-12],[13,-12],[13,-2]],'#ddbd99',line);
  path(ctx,[[-15,-12],[-7,-17],[8,-17],[15,-12]],'#957662',line);
  path(ctx,[[-7,-2],[-7,-9],[-3,-9],[-3,-2]],'#a77858',line);
  path(ctx,[[1,-8],[5,-8],[5,-4],[1,-4]],'#fff2d3',line);
  path(ctx,[[8,-8],[11,-8],[11,-4],[8,-4]],'#fff2d3',line);
}

function lake(ctx,light){
  path(ctx,[[-17,-6],[-12,-13],[-8,-16],[-3,-13],[1,-9],[5,-11],[9,-15],[16,-8],[17,-3],[-17,-3]],light.leaf,line);
  ctx.beginPath();ctx.ellipse(0,-5,14,4,0,0,Math.PI*2);
  ctx.fillStyle='#7fb9b3';ctx.fill();ctx.strokeStyle='#557b76';ctx.lineWidth=.8;ctx.stroke();
  path(ctx,[[-8,-6],[-4,-5],[4,-5],[8,-6]],null,'#e9eed4');
}

function marsh(ctx,light){
  path(ctx,[[-18,-3],[-15,-11],[-7,-13],[-2,-11],[6,-12],[12,-10],[17,-3],[12,0],[-10,0]],light.leaf,line);
  path(ctx,[[8,-10],[1,-8],[9,-6],[-1,-5],[4,-3],[-5,-1]],null,'#9dcac4',3);
  for(const x of [-12,-7,10,14])path(ctx,[[x,-4],[x-1.5,-8],[x,-5],[x+2,-8]],null,'#6a7355');
}

function coast(ctx,light){
  path(ctx,[[-18,-5],[-16,-9],[-3,-12],[15,-10],[18,-5],[12,-2],[-9,0]],'#83b4b6','#567c78');
  path(ctx,[[-17,-8],[-13,-16],[-8,-18],[-1,-15],[-3,-10],[-12,-8]],light.leaf,line);
  path(ctx,[[1,-8],[4,-14],[9,-16],[12,-14],[15,-9],[12,-7]],light.leaf,line);
  path(ctx,[[-13,-5],[-9,-4],[-4,-6],[1,-4],[6,-5],[11,-4],[16,-6]],null,'#ecedd0');
}

function volcano(ctx){
  path(ctx,[[-17,-3],[-11,-10],[-7,-16],[-3,-18],[0,-16],[4,-16],[7,-19],[10,-15],[17,-3]],'#c3a07c',line);
  path(ctx,[[-7,-16],[-2,-15],[4,-14],[8,-17]],null,'#815c51',1.35);
  path(ctx,[[7,-13],[7,-9],[10,-6],[11,-3]],null,'#e4ca96',1.15);
  path(ctx,[[-10,-7],[-5,-11],[-2,-9]],null,'#f4deb5');
}

function falls(ctx,light){
  path(ctx,[[-17,-7],[-14,-18],[-4,-21],[9,-19],[15,-14],[17,-5],[10,-2],[-11,-2]],'#a6a48b',line);
  path(ctx,[[-16,-15],[-10,-21],[-4,-19],[3,-20],[11,-18],[14,-13],[6,-15],[-7,-15]],light.leaf,line);
  path(ctx,[[-3,-17],[5,-17],[5,-11],[8,-5],[12,-3],[5,0],[-4,-1],[-8,-5],[-4,-10]],'#8bbdb7','#5d8b88');
  path(ctx,[[-1,-16],[-1,-11],[-4,-5],[0,-3],[6,-3]],null,'#edf0d6',1.8);
}

const artists={summit,grove,castle,gassho,gate,workshop,lake,marsh,coast,volcano,falls};
export function drawAtlasLandmark(ctx,x,y,art,scale,light){
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  ctx.lineJoin='round';ctx.lineCap='round';
  ctx.beginPath();ctx.ellipse(0,-7,19,14,0,0,Math.PI*2);ctx.fillStyle='#fff1ccbc';ctx.fill();
  ctx.strokeStyle='#fff1cc87';ctx.lineWidth=2;ctx.stroke();
  artists[art](ctx,light);
  ctx.beginPath();ctx.arc(0,1,2.6,0,Math.PI*2);ctx.fillStyle='#926b4d';ctx.fill();
  ctx.strokeStyle=pale;ctx.lineWidth=1.1;ctx.stroke();ctx.restore();
}

const rivers=riverLines.map(([name,segments])=>{
  const points=segments.flat();
  return {name,segments,west:Math.min(...points.map(point=>point[0])),east:Math.max(...points.map(point=>point[0])),
    south:Math.min(...points.map(point=>point[1])),north:Math.max(...points.map(point=>point[1])),anchor:segments[0][Math.floor(segments[0].length/2)]};
});

export function drawAtlasRivers(ctx,project,[west,east,south,north]){
  const visible=rivers.filter(river=>west<=river.east&&east>=river.west&&south<=river.north&&north>=river.south);
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
  for(const river of visible)for(const line of river.segments){
    for(const [index,[lon,lat]] of line.entries())ctx[index?'lineTo':'moveTo'](...project(lon,lat));
  }
  ctx.strokeStyle='#f3f4d4b3';ctx.lineWidth=3.8;ctx.stroke();
  ctx.strokeStyle='#5f9b9a';ctx.lineWidth=1.55;ctx.stroke();ctx.restore();
  return visible;
}
