import {hatBounds} from './travel-hat-guides.js';

export const travelHatSheet='travel-hats';
const fit=[
  {width:53,height:28,seat:-1,centers:[0,1,6,1,0]},
  {width:46,height:28,seat:5,centers:[0,0,2,-1,0]},
  {width:49,height:25,seat:0,centers:[0,1,5,0,0]}
];

export function fitTravelHat(row,view,widthRatio,cx,temple,headroom=Infinity){
  const style=fit[row];
  const [left,top,right,bottom]=hatBounds[row*5+view];
  const w=style.width*widthRatio*(view===2?.94:view===3?.96:1);
  const center=cx+style.centers[view]*widthRatio;
  const seat=temple+style.seat*widthRatio;
  const h=Math.min(w*(bottom-top)/(right-left),style.height*widthRatio,headroom+seat-4);
  return {row,view,x:center-w/2,y:seat-h,w,width:w,h,seat,cx,center:cx};
}

export function drawTravelHat(ctx,image,hat){
  const {row,view,x,y,w,h}=hat;
  const [left,top,right,bottom]=hatBounds[row*5+view];
  ctx.drawImage(image,view*256+left,row*256+top,right-left,bottom-top,x,y,w,h);
}
