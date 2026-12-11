import assert from 'node:assert/strict';
import test from 'node:test';
import {decodeInvite,encodeInvite,exchangeScreen,invitationUrl,keepInvite,makeInvite,sharedTrip,sharedTrips} from '../public/companion-exchange.js';

const id='4c1cbc8c-3192-4b9c-abb0-5909666236b9';
const date='2026-12-11';
const invite={id,date,pref:'JP-26',theme:'craft'};
const fields=new URLSearchParams({'meet-date':date,'meet-pref':'JP-26','meet-theme':'craft',name:'私の名前',note:'私的なメモ',lat:'35.2'});

test('shared invitation preserves only the four public fields in the fragment',()=>{
  assert.deepEqual(makeInvite(fields,date,id),invite);
  const url=new URL(invitationUrl(invite,'https://example.com/preview/?personal=private#companions'));
  assert.equal(url.search,'');
  assert.equal(url.pathname,'/preview/');
  const params=new URLSearchParams(url.hash.split('?')[1]);
  assert.deepEqual([...params.keys()],['invite']);
  assert.deepEqual(decodeInvite(params.get('invite')),invite);
  assert(!url.href.includes('private'));
  assert(!url.href.includes('35.2'));
});

test('invitation accepts legitimate old links and rejects invalid dates, prefectures and payloads',()=>{
  assert.throws(()=>makeInvite(fields,'2026-12-12',id),/今日以降/);
  const payload=encodeInvite(invite);
  for(const invalid of [null,payload+'.address',payload.replace('JP-26','JP-48'),payload.replace('craft','住所'),payload.replace(date,'2026-02-29'),'2'+payload.slice(1),payload.replace(id,id.toUpperCase()),'a'.repeat(700)]){
    assert.equal(decodeInvite(invalid),null);
  }
  assert.match(exchangeScreen({},new URLSearchParams({invite:payload}),'2027-05-01'),/手帖に予定を保存/);
  assert.match(exchangeScreen({},new URLSearchParams(`invite=${payload}&invite=${payload}`),date),/リンクを確認/);
});

test('sender and recipient can save the same plan independently without creating a visit',()=>{
  const prior={companions:{automatic:true,joins:[{pref:'JP-16'}]},entries:[],localFinds:[]};
  const sender=keepInvite(prior,invite,'sent');
  const guest=keepInvite({},invite,'received');
  assert.deepEqual(sharedTrips(prior),[]);
  assert.equal(sharedTrip(sender,id).direction,'sent');
  assert.equal(sharedTrip(guest,id).direction,'received');
  assert.strictEqual(keepInvite(sender,invite,'received'),sender);
  assert.throws(()=>keepInvite(guest,{...invite,theme:'food'},'received'),/同じ番号/);
  assert.deepEqual(sender.entries,[]);
  assert.deepEqual(sender.localFinds,[]);
  assert.deepEqual(sender.companions.joins,prior.companions.joins);
  assert.equal(sender.companions.automatic,true);
  const params=new URLSearchParams({ticket:id});
  assert.match(exchangeScreen(guest,params,date),/この地域の地図.+自分の体験を記録/s);
  assert.doesNotMatch(exchangeScreen(guest,params,'2026-12-10'),/自分の体験を記録/);
});
