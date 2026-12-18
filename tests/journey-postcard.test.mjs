import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createPostcard,decodePostcard,encodePostcard,hidePostcard,keepPostcard,postcardComposerUrl,
  postcardScreen,postcardShareUrl,postcardSource,removePostcard} from '../public/journey-postcard.js';

const recordId='00000000-0000-4000-8000-000000000001';
const cardId='00000000-0000-4000-8000-000000000002';
const date=Date.parse('2026-11-30T16:00:00Z');
const recorded={id:recordId,source:'self-confirmed',date,pref:'JP-26',activity:'art',
  place:'PRIVATE PLACE',note:'PRIVATE NOTE',lon:135.76,lat:35.01,photo:'PRIVATE PHOTO',
  avatar:{name:'PRIVATE NAME'},sharedTripId:'PRIVATE INVITE'};
const game={entries:[recorded],companions:{sharedTrips:['an older invitation']}};
const drafts=(entries=[])=>new URLSearchParams([['scene','trail'],...entries]);

test('postcard fragments contain only explicitly selected coarse summary fields',()=>{
  const source=postcardSource(game,'memory',recordId);
  const empty=createPostcard(source,drafts(),cardId);
  assert.deepEqual(empty,{id:cardId,scene:'trail',pref:'',activity:'',month:''});
  const card=createPostcard(source,drafts([['pref','private'],['month','anything'],['activity','yes'],['photo','raw']]),cardId);
  assert.deepEqual(card,{id:cardId,scene:'trail',pref:'JP-26',month:'2026-12',activity:'art'});
  const payload=encodePostcard(card),url=new URL(postcardShareUrl(card,'https://example.test/app?secret=query#memory'));
  assert.equal(url.pathname,'/app');
  assert.equal(url.search,'');
  assert.equal(url.hash,'#companions?postcard='+payload);
  assert.deepEqual(decodePostcard(payload),card);
  assert.doesNotMatch(url.href,/PRIVATE|135\.76|35\.01|query/);
  assert.equal(postcardComposerUrl('memory',recordId),'#companions?compose=memory&source='+recordId);
  assert.equal(postcardSource({entries:[{...recorded,source:'sample'}]},'memory',recordId),null);
});

test('away or missing journeys cannot yield a confirmed trip postcard, and unknown fields and mixed routes are rejected',()=>{
  const trip={id:recordId,pref:'JP-26',startedAt:date,endedAt:null,steps:[{kind:'notice',note:'PRIVATE NOTE',at:date}]};
  assert.equal(postcardSource({dayTrips:[trip]},'day-trip',recordId),null);
  const closed={...trip,endedAt:date+1};
  assert.deepEqual(postcardSource({dayTrips:[closed]},'day-trip',recordId),
    {scene:'maple',pref:'',month:'2026-12',activity:'',back:'#activity?today=1&daytrip='+recordId});
  assert.equal(postcardSource({dayTrips:[closed],entries:[{...recorded,pref:'JP-13',dayTripId:recordId}]},'day-trip',recordId).pref,'JP-13');
  const valid=encodePostcard(createPostcard(postcardSource(game,'memory',recordId),drafts([['month','on']]),cardId));
  for(const bad of [valid+'.GPS',valid.replace('trail','mountain'),valid.replace('2026-12','2026-13'),'2'+valid.slice(1),valid.replace(cardId,'id')]){
    assert.equal(decodePostcard(bad),null);
  }
  assert.match(postcardScreen(game,new URLSearchParams({postcard:valid,invite:'malformed'})),/開けませんでした/);
  assert.match(postcardScreen(game,new URLSearchParams({postcard:valid})),/旅の絵はがきが届きました/);
});

test('recipients keep bounded fields, do not gain any trips or rewards, and control local visibility independently',()=>{
  const card=createPostcard(postcardSource(game,'memory',recordId),drafts([['pref','on']]),cardId);
  const saved=keepPostcard(game,{...card,place:'unprocessable',photo:'unprocessable'});
  assert.deepEqual(saved.companions.postcards,[card]);
  assert.equal(saved.entries,game.entries);
  assert.equal(saved.companions.sharedTrips,game.companions.sharedTrips);
  assert.equal(saved.economy,undefined);
  assert.equal(keepPostcard(saved,card),saved);
  assert.throws(()=>keepPostcard(saved,{...card,pref:'JP-16'}),/保存済み/);
  const hidden=hidePostcard(saved,card.id,true);
  assert.throws(()=>keepPostcard(hidden,card),/受け取りを止めています/);
  assert.doesNotMatch(postcardScreen(hidden,new URLSearchParams({postcard:encodePostcard(card)})),/京都府/);
  assert.match(postcardScreen(hidePostcard(hidden,card.id,false),new URLSearchParams({card:card.id})),/京都府/);
  assert.deepEqual(removePostcard(hidden,card.id).companions.postcards,[]);
});
