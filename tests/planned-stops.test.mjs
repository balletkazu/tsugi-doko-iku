import assert from 'node:assert/strict';
import {test} from 'node:test';
import {atlasDiscoveries} from '../public/atlas-data.js';
import {changePlannedStop,plannedStops,selectedStopReferences,stopList} from '../public/planned-stops.js';

test('planning keeps only published place IDs, keeps their order, and leaves confirmed travel alone',()=>{
  const yakushima={id:'national-park:yakushima',pref:'JP-46'};
  const horyuji={id:'world-heritage:wh-660',pref:'JP-29'};
  const entries=[{id:'my-visit',source:'self-confirmed'}];
  const first=changePlannedStop({entries},yakushima.id,yakushima.pref,true);
  const second=changePlannedStop(first,horyuji.id,horyuji.pref,true);
  assert.deepEqual(second,{entries,planStops:[yakushima,horyuji]});
  assert.equal(changePlannedStop(second,yakushima.id,yakushima.pref,true),second);
  assert.throws(()=>changePlannedStop(first,horyuji.id,yakushima.pref,true),/立ち寄り候補/);
  assert.deepEqual(changePlannedStop(second,yakushima.id,yakushima.pref,false).planStops,[horyuji]);
  assert.deepEqual(selectedStopReferences(['JP-46|national-park:yakushima','JP-46|world-heritage:wh-660','JP-29|world-heritage:wh-660','JP-46|national-park:yakushima','unknown']),[yakushima,horyuji]);
  assert.match(stopList(plannedStops(second.planStops)),/#route\?to=/);
});

test('a saved list holds at most twelve distinct published destinations',()=>{
  const source=atlasDiscoveries.filter(spot=>spot.prefs.length).slice(0,13);
  const game=source.slice(0,12).reduce((current,spot)=>changePlannedStop(current,spot.id,spot.prefs[0],true),{});
  assert.equal(game.planStops.length,12);
  assert.throws(()=>changePlannedStop(game,source[12].id,source[12].prefs[0],true),/12件まで/);
});
