import assert from 'node:assert/strict';
import test from 'node:test';
import {homeReply,homeRoutine,homeTime,homeTopics,latestHomecoming} from '../public/companion-life.js';

test('home routines follow Japan time, the area, and the season',()=>{
  const morning=homeTime(new Date('2026-04-11T22:00:00Z'));
  const day=homeTime(new Date('2026-07-12T03:00:00Z'));
  const evening=homeTime(new Date('2026-11-12T09:00:00Z'));
  const night=homeTime(new Date('2026-12-12T14:00:00Z'));
  assert.deepEqual([morning,day,evening,night].map(time=>homeRoutine(time,false).id),['prepare','reading','recall','bedside']);
  assert.equal(homeRoutine(day,false).pose,'read');
  assert.deepEqual(homeRoutine(night,false).kinds,['bed']);
  assert.deepEqual([morning,day,evening,night].map(time=>homeRoutine(time,true).kinds[0]),[
    'blue-sprout-pot','lily-basin','russet-maple-bonsai','moss-stone-seat'
  ]);
});

test('each optional topic has a response and a private album link requires a confirmed homecoming',()=>{
  const now=new Date('2026-12-12T14:40:00Z'),ended=+now-60_000,time=homeTime(now);
  const state={
    dayTrips:[{id:'home',endedAt:ended},{id:'future',endedAt:+now+5_000}],
    entries:[{dayTripId:'home',source:'external',place:'候補'},{dayTripId:'home',source:'self-confirmed',place:'川のほとり'}]
  };
  const memory=latestHomecoming(state,now);
  assert.deepEqual(memory,{id:'home',place:'川のほとり'});
  assert.equal(homeTopics.length,4);
  assert.equal(homeReply('memory',time,memory).trip,'home');
  assert.match(homeReply('memory',time,memory).line,/川のほとり/);
  assert.equal(homeReply('rest',time,memory).trip,undefined);
  assert.match(homeReply('rest',time,memory).line,/何かしなくても/);
  assert.equal(homeReply('other',time,memory),null);
  assert.equal(latestHomecoming({...state,entries:state.entries.slice(0,1)},now),null);
  assert.equal(latestHomecoming(state,new Date(+now+24*60*60_000)),null);
});
