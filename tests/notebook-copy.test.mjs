import assert from 'node:assert/strict';
import test from 'node:test';
import {addNotebookCopy,notebookText} from '../public/notebook-copy.js';

const item='10000000-1100-4100-8100-000000000000';
const newId='10000000-1100-4100-8100-111111111111';
const contents={title:'港へ',date:'2028-02-29',place:'港',body:'晴れた。',transport:'船',mood:''};
const copy={kind:'trip',item,contents};
test('the notebook copy keeps selected text fields only and verifies calendar dates',()=>{
  assert.deepEqual(notebookText('trip',{...contents,photo:'blob',plannedStops:['id'],latitude:35,journey:{}}),contents);
  assert.equal(notebookText('journal',{...contents,mood:'うれしい'}).transport,'');
  assert.throws(()=>notebookText('trip',{...contents,date:'2026-02-29'}),/日付/);
});
test('receiving another version creates a separate local copy and repeat imports are idempotent',()=>{
  const original={...contents,id:item,body:'もとの文章',photos:['手元の写真'],journey:{stop:'駅'}};
  const input={trips:[original],journals:[{title:'私の日記'}]};
  const received=addNotebookCopy(input,copy,{newId,now:1000});
  assert.equal(received.result,'copy');
  assert.deepEqual(received.records.trips[1],original);
  assert.equal(received.records.trips[0].id,newId);
  assert.deepEqual(received.records.trips[0].photos,[]);
  assert.equal(addNotebookCopy(received.records,copy,{newId,now:2000}).result,'already');
  assert.deepEqual(received.records.journals,input.journals);
  assert.equal(addNotebookCopy({trips:[],journals:[]},copy,{newId,now:2000}).records.trips[0].id,item);
});
