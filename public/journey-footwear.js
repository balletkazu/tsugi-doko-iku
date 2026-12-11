import {footwearBounds} from './journey-footwear-guides.js';

const cell=256;
const fit=[
  // Width, height and centre offset in logical pixels. Profiles are one shoe.
  [[25,10.5,0],[28,10.5,.6],[20,10,4.4],[28,10.5,.4],[25,10,0]],
  [[26,15,0],[28,15,.7],[20,14.5,4],[28,15,.3],[26,14.5,0]],
  [[26,16,0],[28,16,.8],[20,16,4],[28,16,.4],[26,15.5,0]]
];
const ankles=[[[-6.8,0],[6.8,0]],[[-7,1],[5.1,0]],[[0,.6]],[[-5.5,0],[5.6,1]],[[-6.6,0],[6.6,0]]];
// The dividing paths follow the shoe in front when the pair overlaps.
// Each column is sampled top to bottom at equal intervals on the painted area.
const dividers=[
  [[.36,.36,.41,.51,.56,.59],[.50,.49,.43,.40,.39,.44]],
  [[.45,.44,.45,.46,.54,.61],[.47,.46,.47,.46,.45,.44]],
  [[.46,.46,.44,.45,.52,.60],[.45,.44,.43,.44,.44,.45]]
];

export function drawJourneyFootwear(ctx,image,row,view,steps,walking,scale,skin){
  const [sx,sy,sw,sh]=footwearBounds[row*5+view];
  const [width,h,centre]=fit[row][view],w=width*scale,left=centre-w/2;
  const points=ankles[view];
  const profile=view===2;
  const divider=view===1?dividers[row][0]:view===3?dividers[row][1]:[.5,.5];
  const draw=()=>ctx.drawImage(image,view*cell+sx,row*cell+sy,sw,sh,left,-h,w,h);
  if(!walking){
    points.forEach(([x,depth])=>{
      const ankle=x*scale,y=-h+depth;
      skin(ankle,Math.min(-15.6,y-3.9),ankle,y);
    });
    draw();
    return;
  }
  // Far foot first. Walking preserves the front/back relationship of the
  // painted pair. A profile uses the same unmarked boot for both sides.
  const order=view===1?[1,0]:[0,1];
  for(const n of order){
    const step=steps[n];
    const [ax,depth]=points[profile?0:n],ankle=ax*scale;
    ctx.save();
    const rise=-step.lift*.58,drift=step.x*(profile?.73:.34);
    const rotation=step.angle*(profile?.84:.44),opening=-h+depth;
    const hip=Math.min(-15.6,opening-3.9)-rise,offset=profile&&n===0?2:0;
    const upperX=ankle-Math.cos(rotation)*drift+Math.sin(rotation)*hip+offset;
    const upperY=Math.sin(rotation)*drift+Math.cos(rotation)*hip;
    ctx.translate(ankle+drift,rise);
    ctx.rotate(rotation);
    ctx.translate(-ankle-offset,0);
    if(offset)ctx.globalAlpha=.74;
    skin(upperX,upperY,ankle,opening);
    if(!profile){
      const edge=n===0?left:left+w;
      ctx.beginPath();ctx.moveTo(edge,-h);
      divider.forEach((fraction,i)=>ctx.lineTo(left+w*fraction,-h+h*i/(divider.length-1)));
      ctx.lineTo(edge,0);ctx.closePath();ctx.clip();
    }
    draw();
    ctx.restore();
  }
}
