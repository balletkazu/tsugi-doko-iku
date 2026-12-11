import assert from 'node:assert/strict';
import test from 'node:test';
import {atlasFix,atlasJourney} from '../public/atlas-journey.js';

const trip={id:'my-trip',pref:'JP-20',startedAt:500,endedAt:null,mobility:{kind:'train',at:550}};
const entry=(pref,date,details={})=>({id:`memory-${date}`,dayTripId:trip.id,pref,date,source:'self-confirmed',activity:'walk',...details});

test('replay takes only the selected journey’s own confirmed records, chronologically',()=>{
  const entries=[entry('JP-16',1000),entry('JP-17',600),entry('JP-17',700),entry('JP-16',900,{source:'companion'}),
    entry('JP-01',800,{dayTripId:'different-trip'}),entry('unlisted-pref',950)];
  const state={dayTrips:[trip],entries};
  const saved=structuredClone(state);
  const selected=atlasJourney(state,{pref:'JP-16',ride:trip.id});
  assert.equal(selected.tripId,'my-trip');
  assert.equal(selected.entry,'memory-1000');
  assert.equal(selected.mode,'train');
  assert.equal(selected.modeSource,'selected');
  assert.deepEqual(selected.points.map(({id,entry})=>[id,entry]),[['JP-17','memory-700'],['JP-16','memory-1000']]);
  assert.equal(selected.planned,null);
  assert.deepEqual(state,saved);
});

test('a chosen destination is represented separately from a recorded trip',()=>{
  const planned=atlasJourney({dayTrips:[trip]},{pref:trip.pref});
  assert.deepEqual(planned.points,[]);
  assert.equal(planned.planned.id,trip.pref);
  assert.equal(planned.mode,'train');
  assert.equal(atlasJourney({dayTrips:[trip]},{pref:'JP-01',ride:'unknown-trip'}),null);
  const old=atlasJourney({entries:[entry('JP-20',800,{activity:'hike'}),entry('JP-01',900)]},{pref:'JP-20'});
  assert.equal(old.mode,'hike');
  assert.equal(old.modeSource,'entry');
  assert.deepEqual(old.points.map(({id})=>id),['JP-20']);
});

test('only bounded and recent geolocation fixes can run the live layer',()=>{
  const location={coords:{latitude:36.701,longitude:137.21,accuracy:9},timestamp:50000};
  assert.deepEqual(atlasFix(location,55000),{lat:36.701,lon:137.21,accuracy:9});
  assert.equal(atlasFix(location,76000),null);
  assert.equal(atlasFix(location,44000),null);
  assert.equal(atlasFix({...location,coords:{...location.coords,accuracy:15001}},55000),null);
  assert.equal(atlasFix({...location,coords:{...location.coords,latitude:91}},55000),null);
});
