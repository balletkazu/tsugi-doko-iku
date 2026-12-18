import assert from 'node:assert/strict';
import test from 'node:test';
import {journeyAlbum,journeyAlbumScreen} from '../public/journey-album.js';
import {steps} from '../public/day-trip.js';

const time=Date.parse('2026-10-12T02:00:00Z');
const journey={id:'day',pref:'JP-20',startedAt:time-4000,endedAt:time+4000,steps:[
  {id:'pause',kind:'rest',note:'栗の木の下',at:time-1000},
  {id:'recorded',kind:'reach',at:time+1000}
]};
const linked={id:'note',dayTripId:'day',dayTripMarkId:'recorded',source:'self-confirmed',place:'大正池',activity:'photo',date:time,reward:{finds:['taisho-pond-reflection','missing']}};

test('the private album preserves moments and receipts without duplicating a journalled mark or showing another trip',()=>{
  const game={localFinds:['taisho-pond-reflection'],entries:[linked,{...linked,id:'another',place:'他の旅',dayTripId:'other'},
    {...linked,id:'guest',place:'共有の記録',source:'companion'}]};
  const album=journeyAlbum(game,journey,steps);
  assert.deepEqual(album.leaves.map(leaf=>leaf.title),['旅のはじまり','ひと息ついた','大正池','おかえり']);
  assert.deepEqual(album.keepsakes.map(item=>item.id),['taisho-pond-reflection']);
  assert.equal(journeyAlbum(game,{...journey,endedAt:null},steps),null);
  assert.doesNotMatch(journeyAlbumScreen(game,journey,'3',steps,{recap:'#activity'}),/共有の記録|missing|他の旅/);
});

test('an old trip with empty notes can be replayed without creating an activity or item',()=>{
  const game={dayTrips:[{...journey,steps:[]}],entries:[]};
  const previous=structuredClone(game);
  const html=journeyAlbumScreen(game,game.dayTrips[0],'1',steps,{recap:'#activity'});
  assert.match(html,/おかえり/);
  assert.doesNotMatch(html,/この旅の記念品/);
  assert.deepEqual(game,previous);
});
