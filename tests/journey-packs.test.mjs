import assert from 'node:assert/strict';
import test from 'node:test';
import {styles} from '../public/style-catalog.js';
import {fitJourneyPack} from '../public/journey-packs.js';
import {packBounds,packCell} from '../public/journey-pack-guides.js';
import {avatarFrom,saveAppearance} from '../public/world-data.js';
import {medalById,medalEarned} from '../public/medals.js';

test('five turn views of each original pack use stable appended IDs and keep the gear on the back',()=>{
  assert.equal(avatarFrom({styleIds:{bag:'leather-pack'},bag:3}).bag,1);
  assert.equal(avatarFrom({bag:2}).bag,2);
  assert.equal(packBounds.length,15);
  for(const box of packBounds){
    assert.ok(box[0]>0&&box[1]>0&&box[2]<packCell&&box[3]<packCell);
    assert.ok(box[2]-box[0]>80&&box[3]-box[1]>130);
  }
  const packs=styles.bag.filter(style=>style.journeyRow!==undefined);
  assert.equal(packs.length,3);
  for(const style of packs){
    const saved=saveAppearance(avatarFrom({styleIds:{bag:style.id}}));
    assert.equal(saved.styleIds.bag,style.id);
    for(let view=0;view<5;view++){
      const fit=fitJourneyPack(style.journeyRow,view,[0,-42]);
      assert.ok(fit.y>=-60&&fit.y+fit.height<=-18);
      assert.ok(fit.width>=18&&fit.width<=32);
    }
  }
});

test('travel medals recognise only notes confirmed by the player in a single finished trip',()=>{
  const recent={id:'trip-a',endedAt:1710000000000};
  const more={id:'trip-b',endedAt:1710000004000};
  const photo={source:'self-confirmed',photo:new Blob(['photo']),finds:[],dayTripMode:'bus',dayTripId:recent.id};
  const craft={source:'self-confirmed',finds:['nara-brush'],dayTripMode:'walk',dayTripId:recent.id};
  const ids=['packed-memories','changing-windows'];
  for(const id of ids){
    const medal=medalById(id);
    assert.ok(medal.hidden);
    assert.ok(medalEarned(medal,{},{},{dayTrips:[recent],entries:[photo,craft]}));
    assert.ok(!medalEarned(medal,{},{},{dayTrips:[{...recent,endedAt:null}],entries:[photo,craft]}));
    assert.ok(!medalEarned(medal,{},{},{dayTrips:[recent],entries:[photo,{...craft,source:'virtual'}]}));
    assert.ok(!medalEarned(medal,{},{},{dayTrips:[recent,more],entries:[photo,{...craft,dayTripId:more.id}]}));
    assert.ok(medalEarned(medal,{medals:[id]},{},{}));
  }
});
