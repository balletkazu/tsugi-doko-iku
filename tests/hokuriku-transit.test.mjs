import assert from 'node:assert/strict';
import test from 'node:test';
import {geometryForLeg,loadTransitPilot,pilotRoutes} from '../public/transit-pilot.js';
import {makeJourney,timeAt} from '../public/saved-journey.js';
import {transitAreasForPref} from '../public/transit-regions.js';

const examples=[
  {region:'manyosen',pref:'JP-16',mode:'tram',from:'高岡駅',to:'海王丸',start:'10:00',end:'10:47',stations:47,trips:358,until:'20270831'},
  {region:'komatsu',pref:'JP-17',mode:'bus',from:'小松駅',to:'木場潟中央園地',start:'11:30',end:'11:54',stations:28,trips:12,until:'20270930'}
];

for(const example of examples)test(example.region+' preserves actual calls, route shapes and timetable boundaries',async()=>{
  const pilot=await loadTransitPilot(example.region);
  const {area,schedule}=pilot;
  assert.ok(transitAreasForPref(example.pref).includes(area));
  assert.equal(schedule.points.length,example.stations);
  assert.equal(schedule.journeys.length,example.trips);
  assert.equal(schedule.feeds[0].license,'CC0-1.0');
  assert.equal(schedule.end,example.until);
  assert.ok(schedule.journeys.every(journey=>Number.isInteger(journey[3])));
  assert.ok(area.destinations.every(place=>schedule.points.some(([key])=>key===place.stop)));
  const request={from:area.start,to:area.end,date:'2026-12-14',time:'10:00',limit:0,mixed:false};
  const route=pilotRoutes(pilot,request).routes.find(candidate=>candidate.rides);
  const journey=makeJourney(pilot,request,route,area.destinations[0].id);
  const [leg]=journey.description;
  assert.equal(leg.mode,example.mode);
  assert.equal(leg.from,example.from);
  assert.equal(leg.to,example.to);
  assert.equal(timeAt(leg.start),example.start);
  assert.equal(timeAt(leg.end),example.end);
  const [shape]=geometryForLeg(pilot,route.legs[0]);
  assert.equal(shape.mode,example.mode);
  assert.ok(shape.coords.length>5);
  assert.equal(route.fare,null);
  const expired={...request,date:'2027-10-01'};
  assert.deepEqual(pilotRoutes(pilot,expired).routes,[]);
});

test('Yamatokoriyama offers the real bus fare and stops with no invented shapes',async()=>{
  const pilot=await loadTransitPilot('koriyama');
  const {area,schedule}=pilot;
  assert.ok(transitAreasForPref('JP-29').includes(area));
  assert.equal(schedule.feeds[0].license,'CC-BY-4.0');
  assert.deepEqual([schedule.points.length,schedule.routes.length,schedule.journeys.length],[75,3,19]);
  for(const place of area.destinations)assert.ok(schedule.points.some(([key])=>key===place.stop));
  const request={from:area.start,to:area.end,date:'2026-12-21',time:'10:30',limit:0,mixed:false};
  const [route]=pilotRoutes(pilot,request).routes;
  const journey=makeJourney(pilot,request,route,area.destinations[0].id);
  const [leg]=journey.description;
  assert.deepEqual([leg.mode,leg.line,leg.from,leg.to,timeAt(leg.start),timeAt(leg.end)],
    ['bus','元気城下町号','近鉄郡山駅','箱本館（紺屋）','11:07','11:21']);
  assert.equal(journey.fare,200);
  assert.deepEqual(geometryForLeg(pilot,route.legs[0]).map(point=>point.mode),['point','point']);
  for(const date of ['2026-12-20','2026-12-29','2027-04-01']){
    assert.deepEqual(pilotRoutes(pilot,{...request,date}).routes,[],date);
  }
});

test('Tazawako loads public winter schedules, bus shapes and different service days',async()=>{
  const pilot=await loadTransitPilot('tazawako');
  const {area,schedule}=pilot;
  assert.ok(transitAreasForPref('JP-05').includes(area));
  assert.equal(schedule.feeds[0].license,'CC-BY-4.0');
  assert.deepEqual([schedule.points.length,schedule.routes.length,schedule.journeys.length],[74,5,138]);
  assert.ok(schedule.journeys.every(journey=>Number.isInteger(journey[3])));
  assert.ok(area.destinations.every(place=>schedule.points.some(([key])=>key===place.stop)));
  const destination=area.destinations[1];
  const request={from:area.start,to:destination.stop,date:'2026-12-21',time:'10:30',limit:0,mixed:false};
  for(const date of ['2026-12-21','2026-12-26','2026-12-29']){
    const [route]=pilotRoutes(pilot,{...request,date}).routes;
    const journey=makeJourney(pilot,{...request,date},route,destination.id);
    const [leg]=journey.description;
    assert.deepEqual([leg.mode,leg.line,leg.from,leg.to,timeAt(leg.start),timeAt(leg.end)],
      ['bus','乳頭線','田沢湖駅前','乳頭温泉','10:40','11:27']);
    assert.equal(journey.fare,null);
    const [shape]=geometryForLeg(pilot,route.legs[0]);
    assert.equal(shape.mode,'bus');
    assert.ok(shape.coords.length>5);
  }
  assert.deepEqual(pilotRoutes(pilot,{...request,date:'2027-04-01'}).routes,[]);
});
