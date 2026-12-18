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
  assert.equal(selected.mode,'');
  assert.deepEqual(selected.segments.map(segment=>segment.mode),['']);
  assert.deepEqual(selected.points.map(({id,entry})=>[id,entry]),[['JP-17','memory-700'],['JP-16','memory-1000']]);
  assert.equal(selected.planned,null);
  assert.deepEqual(state,saved);
});

test('each destination carries only its confirmed arrival mode, including trips that return to their start',()=>{
  const entries=[entry('JP-17',600,{id:'back',dayTripMode:'boat',dayTripOrder:700}),
    entry('JP-16',600,{id:'followup',dayTripMode:'walk',dayTripOrder:660}),
    entry('JP-16',600,{id:'second',dayTripMode:'shinkansen',dayTripOrder:640}),
    entry('JP-17',600,{id:'first',dayTripMode:'car',dayTripOrder:620})];
  const journey=atlasJourney({dayTrips:[trip],entries},{ride:trip.id});
  assert.deepEqual(journey.segments.map(({from,to,mode})=>[from.id,to.id,mode]),[
    ['JP-17','JP-16','shinkansen'],['JP-16','JP-17','boat']
  ]);
  assert.equal(journey.points[1].entry,'followup');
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

test('planned sight keeps its own point and multi-prefecture plans keep the chosen representative point',()=>{
  const sightTrip={...trip,pref:'JP-29',origin:{kind:'trip',spot:'world-heritage:wh-660'}};
  const planned=atlasJourney({dayTrips:[sightTrip]},{ride:trip.id});
  assert.equal(planned.planned.spot,'world-heritage:wh-660');
  assert.equal(planned.planned.name,'法隆寺地域の仏教建造物');
  assert.deepEqual(planned.points,[]);
  const broad={...trip,pref:'JP-30',origin:{kind:'spot',id:'world-heritage:wh-1142',pref:'JP-30'}};
  assert.equal(atlasJourney({dayTrips:[broad]},{ride:trip.id}).planned.name,'和歌山県');
});

test('recognized confirmed sights form local legs; free text and multi-prefecture sights retain a coarse point',()=>{
  const first=entry('JP-29',600,{place:'法隆寺地域の仏教建造物',dayTripSpot:'world-heritage:wh-660'});
  const second=entry('JP-29',700,{place:'古都奈良の文化財',dayTripSpot:'world-heritage:wh-870',dayTripMode:'cycle'});
  const changed=entry('JP-29',800,{place:'別の場所',dayTripSpot:'world-heritage:wh-660'});
  const broad=entry('JP-30',900,{place:'紀伊山地の霊場と参詣道',dayTripSpot:'world-heritage:wh-1142'});
  const journey=atlasJourney({dayTrips:[trip],entries:[broad,changed,second,first]},{ride:trip.id});
  assert.deepEqual(journey.points.map(({name,spot})=>[name,spot]),[
    [first.place,first.dayTripSpot],[second.place,second.dayTripSpot],['和歌山県',undefined]
  ]);
  assert.equal(journey.segments[0].mode,'cycle');
});

test('only bounded and recent geolocation fixes can run the live layer',()=>{
  const location={coords:{latitude:36.701,longitude:137.21,accuracy:9},timestamp:50000};
  assert.deepEqual(atlasFix(location,55000),{lat:36.701,lon:137.21,accuracy:9});
  assert.equal(atlasFix(location,76000),null);
  assert.equal(atlasFix(location,44000),null);
  assert.equal(atlasFix({...location,coords:{...location.coords,accuracy:15001}},55000),null);
  assert.equal(atlasFix({...location,coords:{...location.coords,latitude:91}},55000),null);
});
