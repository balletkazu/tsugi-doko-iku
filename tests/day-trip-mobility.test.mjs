import assert from 'node:assert/strict';
import test from 'node:test';
import {dayTrip,finishDayTrip,recordStep,setJourneyMobility,startDayTrip} from '../public/day-trip.js';
import {journeyModes} from '../public/journey-modes.js';

test('journey records only explicitly chosen modes and preserves existing steps and drafts',()=>{
  assert.equal(Object.keys(journeyModes).length,11);
  const active=startDayTrip({entries:[{id:'private'}]},{id:'journey',pref:'JP-16',origin:{kind:'trip',id:'plan'},avatar:{},at:10});
  const withStep=recordStep(active,'journey','leave','駅へ',15,'step');
  const riding=setJourneyMobility(withStep,'journey','train',20);
  assert.deepEqual(dayTrip(riding,'journey').mobility,{kind:'train',at:20});
  assert.equal(setJourneyMobility(riding,'journey','train',21),riding);
  assert.deepEqual(dayTrip(riding,'journey').steps,dayTrip(withStep,'journey').steps);
  assert.deepEqual(riding.entries,active.entries);
  assert.throws(()=>setJourneyMobility(riding,'journey','estimated-train',21));
  assert.throws(()=>setJourneyMobility(riding,'missing','walk',21));
  const closed=finishDayTrip(riding,'journey',12);
  assert.equal(dayTrip(closed,'journey').endedAt,20);
  assert.throws(()=>setJourneyMobility(closed,'journey','car',22));
});
