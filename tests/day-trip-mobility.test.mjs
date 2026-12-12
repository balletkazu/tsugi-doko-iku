import assert from 'node:assert/strict';
import test from 'node:test';
import {arrivalModeSuggestion,dayTrip,finishDayTrip,recordStep,setJourneyMobility,startDayTrip} from '../public/day-trip.js';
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

test('the suggested arrival mode follows the chosen time and does not fill older dates or ended journeys',()=>{
  const t=Date.parse('2026-12-11T00:00:00Z');
  const journey={endedAt:null,modes:[{kind:'train',at:t},{kind:'walk',at:t+1000}]};
  assert.equal(arrivalModeSuggestion(journey,{at:t+500},t,t+2000),'train');
  assert.equal(arrivalModeSuggestion(journey,null,t,t+2000),'walk');
  assert.equal(arrivalModeSuggestion(journey,null,t-86400000,t+2000),'');
  assert.equal(arrivalModeSuggestion({...journey,endedAt:t+1000},null,t,t+2000),'');
});
