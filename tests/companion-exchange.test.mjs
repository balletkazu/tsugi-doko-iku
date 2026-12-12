import assert from 'node:assert/strict';
import test from 'node:test';
import {archiveInvite,chooseReply,decodeInvite,decodeReply,encodeInvite,encodeReply,exchangeScreen,invitationUrl,keepInvite,keepReply,makeInvite,replyUrl,sharedTrip,sharedTrips} from '../public/companion-exchange.js';

const id='4c1cbc8c-3192-4b9c-abb0-5909666236b9';
const date='2026-12-11';
const replyId='6ecc64dd-abc2-4a66-882e-bd01ae016122';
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

test('companion illustration requires a current accepted ticket and locally confirmed entry',()=>{
  const params=new URLSearchParams({ticket:id,illustrate:'1'});
  const guest=keepInvite({},invite,'received');
  const record={id:'private-record-id',sharedTripId:id,source:'self-confirmed',pref:'JP-26',place:'秘密の場所',note:'私の日記',avatar:{name:'私の名前'}};
  const accepted=chooseReply({...guest,entries:[record]},id,'join',replyId);
  assert.match(exchangeScreen(accepted,params,date),/おとも旅の記念絵/);
  const illustration=exchangeScreen(accepted,params,date);
  for(const privateValue of ['秘密の場所','私の日記','私の名前','private-record-id'])assert.ok(!illustration.includes(privateValue));
  assert.doesNotMatch(illustration,/type="checkbox" checked/);
  const unaccepted=[{...guest,entries:[record]},{...accepted,entries:[{...record,source:'demo'}]},
    {...accepted,entries:[{...record,sharedTripId:'other-invitation'}]},archiveInvite(accepted,id,true)];
  for(const game of unaccepted)assert.match(exchangeScreen(game,params,date),/記念絵を作るには/);
  assert.match(exchangeScreen(accepted,params,'2026-12-10'),/記念絵を作るには/);
});

test('a person can consciously return an anonymous reply link to the original invitation',()=>{
  const guest=keepInvite({entries:[{place:'秘密の場所'}]},invite,'received');
  const decided=chooseReply(guest,id,'join',replyId);
  const reply={invite,...sharedTrip(decided,id).decision};
  assert.equal(reply.revision,1);
  const url=new URL(replyUrl({...reply,privateNote:'私のメモ'},'https://example.com/preview/?private=1'));
  assert.equal(url.search,'');
  assert.equal(url.pathname,'/preview/');
  const params=new URLSearchParams(url.hash.split('?')[1]);
  assert.deepEqual([...params.keys()],['reply']);
  assert.deepEqual(decodeReply(params.get('reply')),reply);
  assert.deepEqual(decided.entries,guest.entries);
  assert.equal(decided.economy,undefined);
  assert.match(exchangeScreen({},params,date),/元の招待を作った端末/);
  for(const payload of [null,'',encodeReply(reply)+'.Tokyo',encodeReply({...reply,revision:0}),encodeReply({...reply,revision:Number.MAX_SAFE_INTEGER+1}),encodeReply({...reply,answer:'住所'})])
    assert.equal(decodeReply(payload),null);
  assert.throws(()=>chooseReply(keepInvite({},invite,'sent'),id,'join',replyId),/返信する旅/);
});

test('only the matching outgoing invitation can take a reply and late duplicates preserve the newer decision',()=>{
  const thought=chooseReply(keepInvite({},invite,'received'),id,'join',replyId);
  const first={invite,...sharedTrip(thought,id).decision};
  const revised=chooseReply(thought,id,'skip');
  const second={invite,...sharedTrip(revised,id).decision};
  assert.equal(second.id,replyId);
  assert.equal(second.revision,2);
  assert.strictEqual(chooseReply(revised,id,'skip'),revised);
  const host=keepInvite({entries:[{place:'手帖の絵'}]},invite,'sent');
  const imported=keepReply(keepReply(host,first),second);
  assert.strictEqual(keepReply(imported,first),imported);
  assert.strictEqual(keepReply(imported,second),imported);
  assert.equal(sharedTrip(imported,id).replies.length,1);
  assert.equal(sharedTrip(imported,id).replies[0].answer,'skip');
  assert.deepEqual(imported.entries,host.entries);
  assert.throws(()=>keepReply(imported,{...first,invite:{...invite,pref:'JP-15'}}),/受け取れる/);
  assert.throws(()=>keepReply(imported,{...second,answer:'join'}),/受け取れる/);
  assert.match(exchangeScreen(imported,new URLSearchParams({reply:encodeReply(first)}),date),/新しい返事を保存済み/);
  const archived=archiveInvite(imported,id,true);
  assert.match(exchangeScreen(archived,new URLSearchParams(),date),/非表示の予定（1件）/);
  assert.match(exchangeScreen(archived,new URLSearchParams({ticket:id}),date),/予定を一覧に戻す/);
  assert.throws(()=>keepReply(archived,first),/受け取れる/);
  assert.equal(archiveInvite(archived,id,false).companions.sharedTrips[0].archived,false);
});
