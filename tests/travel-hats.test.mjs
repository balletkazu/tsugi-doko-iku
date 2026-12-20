import test from 'node:test';
import assert from 'node:assert/strict';
import {homecomingMemory,homeLine,homeTime} from '../public/companion-life.js';
import {fitTravelHat} from '../public/travel-hats.js';
import {avatarFrom,saveAppearance} from '../public/world-data.js';
import {styles} from '../public/style-catalog.js';

test('new hats retain stable appearance IDs and stay within the supported crown sizes',()=>{
  assert.equal(avatarFrom({styleIds:{hat:'leaf-beret'},hat:0}).hat,4);
  const additions=styles.hat.filter(hat=>hat.travelRow!==undefined);
  assert.equal(additions.length,3);
  for(const [index,style] of additions.entries()){
    assert.equal(saveAppearance(avatarFrom({styleIds:{hat:style.id}})).styleIds.hat,style.id);
    for(const view of [0,1,2,3,4]){
      const fit=fitTravelHat(index,view,1,0,-80);
      assert.ok(fit.w>=40&&fit.h>18&&fit.y> -113&&fit.seat< -72);
    }
  }
});

test('a greeting can use a confirmed memory from the last trip ended on the current date in Japan',()=>{
  const at=new Date('2026-12-11T15:04:00Z');
  const state={dayTrips:[{id:'previous',endedAt:Date.parse('2026-12-11T14:59:00Z')},
      {id:'current',endedAt:Date.parse('2026-12-11T15:02:00Z')},{id:'future',endedAt:at.getTime()+5000}],
    entries:[{dayTripId:'current',source:'virtual',place:'絵地図'},
      {dayTripId:'previous',source:'self-confirmed',place:'昨日の旅'},
      {dayTripId:'current',source:'self-confirmed',place:'潮風の歩道'}]};
  const memory=homecomingMemory(state,at);
  assert.equal(memory,'潮風の歩道');
  assert.match(homeLine(homeTime(at),0,'',memory),/おかえり。 潮風の歩道で見た景色/);
  assert.equal(homecomingMemory({...state,entries:state.entries.slice(0,2)},at),'');
});
