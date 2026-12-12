const movement={
  walk:{pose:'walk',cadence:19,seconds:2.4},hike:{pose:'walk',cadence:12,seconds:2.7},
  cycle:{pose:'look',seconds:2.1},motorbike:{pose:'look',seconds:1.9},car:{pose:'look',seconds:1.9},
  train:{pose:'look',seconds:2},shinkansen:{pose:'look',seconds:1.7},bus:{pose:'look',seconds:2.2},
  nightbus:{pose:'look',seconds:2.3},boat:{pose:'look',seconds:2.4},plane:{pose:'look',seconds:2}
};

const unknown={pose:'look',seconds:2};

export function journeyMotion(mode){
  return Object.hasOwn(movement,mode)?movement[mode]:unknown;
}

export function replayHeading(from,to){
  const east=(to.lon-from.lon)*Math.cos((from.lat+to.lat)*Math.PI/360);
  const north=to.lat-from.lat;
  const angle=Math.atan2(east,north);
  return {facing:['north','northeast','east','southeast','south','southwest','west','northwest'][Math.round(angle/(Math.PI/4)+8)%8],
    west:east<0,horizontal:Math.abs(east)>.002};
}

export function mirrorVehicle(mode,heading){
  if(!heading.horizontal||!Object.hasOwn(movement,mode)||movement[mode].pose==='walk')return false;
  const drawnFacingRight=['cycle','motorbike','boat'].includes(mode);
  return heading.west===drawnFacingRight;
}
