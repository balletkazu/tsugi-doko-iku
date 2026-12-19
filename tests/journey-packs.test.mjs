import assert from 'node:assert/strict';
import test from 'node:test';
import {styles} from '../public/style-catalog.js';
import {fitJourneyPack} from '../public/journey-packs.js';
import {packBounds,packCell} from '../public/journey-pack-guides.js';
import {avatarFrom,saveAppearance} from '../public/world-data.js';
import {keepEarnedMedals,medalById,medalEarned} from '../public/medals.js';
import {keepsakesFor} from '../public/regional-data.js';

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

test('regional medals persist only after confirmed records with qualifying keepsakes',()=>{
  const record=(pref,place,activity='tour')=>{
    const entry={source:'self-confirmed',pref,place,activity};
    return {...entry,finds:keepsakesFor(entry)};
  };
  const ichigoni=record('JP-02','いちご煮','meal');
  const sushiko=record('JP-02','すしこ','meal');
  const harako=record('JP-04','はらこ飯','meal');
  const cases=[
    ['stone-and-water',[record('JP-17','百万貫の岩','nature')]],
    ['lives-by-the-water',[record('JP-33','笠岡市立カブトガニ博物館','nature')]],
    ['festival-colors',[record('JP-41','唐津くんち')]],
    ['regional-tables',[ichigoni,harako]]
  ];
  for(const [id,entries] of cases){
    const medal=medalById(id);
    assert.ok(medal.hidden);
    assert.ok(entries.every(entry=>entry.finds.length));
    assert.ok(medalEarned(medal,{},{},{entries}));
    for(const source of ['companion','virtual']){
      assert.equal(medalEarned(medal,{},{},{entries:[{...entries[0],source},...entries.slice(1)]}),false);
    }
    const earned=keepEarnedMedals({entries},{},{});
    assert.ok(earned.earnedMedals.includes(id));
    assert.ok(medalEarned(medal,{},{},{...earned,entries:[]}));
  }
  assert.equal(medalEarned(medalById('regional-tables'),{},{},{entries:[ichigoni,sushiko]}),false);
});

test('new workshop and waterfront medals require distinct real discoveries',()=>{
  const record=(pref,place,activity='tour')=>{
    const entry={source:'self-confirmed',pref,place,activity};
    return {...entry,finds:keepsakesFor(entry)};
  };
  const examples=[
    ['enamel-light',record('JP-23','尾張七宝'),record('JP-26','京七宝')],
    ['life-by-the-water',record('JP-25','八幡堀'),record('JP-26','伊根の舟屋')]
  ];
  for(const [id,a,b] of examples){
    assert.ok(a.finds.length&&b.finds.length);
    const earned=entries=>medalEarned(medalById(id),{},{},{entries});
    assert.equal(earned([a,a]),false);
    assert.equal(earned([a,{...b,source:'companion'}]),false);
    assert.equal(earned([a,{...b,source:'virtual'}]),false);
    assert.ok(earned([a,b]));
  }
});

test('booklet and cross-prefecture medals describe one closed trip without treating plans as visits',()=>{
  const journey={id:'trip-a',origin:{kind:'trip',id:'booklet-a'},endedAt:1710000000000};
  const a={source:'self-confirmed',pref:'JP-25',place:'八幡堀',dayTripId:journey.id};
  const b={...a,pref:'JP-26',place:'伊根の舟屋'};
  const has=(id,entries,dayTrips=[journey])=>medalEarned(medalById(id),{},{},{dayTrips,entries});
  assert.ok(has('booklet-to-memory',[a]));
  assert.equal(has('booklet-to-memory',[]),false);
  assert.equal(has('booklet-to-memory',[a],[{...journey,origin:{kind:'spot',id:'spot-a'}}]),false);
  assert.equal(has('booklet-to-memory',[a],[{...journey,endedAt:null}]),false);
  assert.ok(has('two-prefecture-album',[a,b]));
  assert.equal(has('two-prefecture-album',[a,{...b,place:' '}]),false);
  assert.equal(has('two-prefecture-album',[a,{...b,source:'virtual'}]),false);
  assert.equal(has('two-prefecture-album',[a,{...b,dayTripId:'trip-b'}],[journey,{...journey,id:'trip-b'}]),false);
  const saved=keepEarnedMedals({dayTrips:[journey],entries:[a,b]},{},{});
  assert.ok(medalEarned(medalById('two-prefecture-album'),{},{},{...saved,entries:[]}));
});
