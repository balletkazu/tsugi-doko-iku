import {packBounds,packCell} from './journey-pack-guides.js';

export const journeyPackSheet='journey-packs';
const construction=[
  {height:32,width:[28,24,19,25,27],drop:0,strap:'#806044'},
  {height:26,width:[32,28,21,29,31],drop:6,strap:'#905f45'},
  {height:29,width:[28,25,18,26,28],drop:1,strap:'#6b5980'}
];
export const journeyPackStrap=row=>construction[row].strap;

export function fitJourneyPack(row,view,[center,bodyY],fit=1,sway=0){
  const style=construction[row];
  const height=style.height*fit,width=style.width[view]*fit;
  const offset=[-9,-7,-6,-1,0][view]*fit;
  const x=center+offset-width/2+sway*.22;
  const y=bodyY-height*.46+style.drop*fit+Math.abs(sway)*.16;
  return {x,y,width,height};
}

export function drawJourneyPack(ctx,image,row,view,anchor,fit,sway){
  const {x,y,width,height}=fitJourneyPack(row,view,anchor,fit,sway);
  const [left,top,right,bottom]=packBounds[row*5+view];
  ctx.drawImage(image,view*packCell+left,row*packCell+top,right-left,bottom-top,x,y,width,height);
}
