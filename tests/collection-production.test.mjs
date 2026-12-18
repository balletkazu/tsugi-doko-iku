import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {compileEditions} from '../public/regional-index.js';
import {regionalBatches,editionItems,editionItemsFor} from '../public/regional-editions.js';
import {collectionSheets} from '../public/collection-art.js';
import {searchCollection} from '../public/item-catalog.js';
import {prefectures} from '../public/world-data.js';

test('every prefecture has a keepsake and layered filters retain the stable ID',()=>{
  assert.ok(prefectures.every(pref=>searchCollection('regional','','',pref.id).length>0));
  assert.deepEqual(searchCollection('regional','駿河 竹','craft','JP-22').map(item=>item.id),['suruga-bamboo-vase']);
  assert.deepEqual(searchCollection('regional','駿河 竹','craft','JP-35'),[]);
  assert.deepEqual(editionItemsFor('JP-22','shizuoka').map(([id])=>id),['suruga-bamboo-vase']);
  assert.deepEqual(editionItemsFor('JP-35','shizuoka'),[]);
});

test('all the packed production sheets match their runtime crops and newly released IDs',async()=>{
  for(const [sheet,frames] of Object.entries(collectionSheets)){
    const path=new URL('../public/assets/catalog/'+sheet+'.webp',import.meta.url);
    const art=await readFile(path);
    assert.equal(art.toString('ascii',12,16),'VP8X',sheet);
    assert.equal(art.readUIntLE(24,3)+1,512,sheet);
    assert.equal(art.readUIntLE(27,3)+1,128*Math.ceil(frames.length/4),sheet);
    for(const box of frames.filter(Boolean)){
      assert.ok(box[0]>=4&&box[1]>=4&&box[2]<=124&&box[3]<=124,sheet);
    }
  }
  assert.ok(Object.values(editionItems).every(item=>collectionSheets[item.sheet]?.[item.art]));
});

test('a bad editorial batch is rejected before it can replace an existing ID or unlink art',()=>{
  const seed=regionalBatches[0];
  assert.throws(()=>compileEditions([seed,seed]),/Duplicate/);
  const altered={...seed,items:{broken:{...seed.items['koka-shigaraki'],source:'http://example.org'}}};
  assert.throws(()=>compileEditions([altered]),/Invalid keepsake credit/);
  assert.throws(()=>compileEditions([{...seed,towns:{}}]),/Missing municipality/);
  assert.throws(()=>compileEditions([{...seed,art:{}}]),/Invalid or reused keepsake art/);
});

test('curated connections can link a nearby workshop or another prefecture without repeated entries',()=>{
  let nearby=false,farther=false;
  for(const [id,item] of Object.entries(editionItems)){
    const seen=new Set([id]);
    for(const [destination,reason] of item.related??[]){
      assert.ok(editionItems[destination],`${id}: ${destination}`);
      assert.ok(!seen.has(destination),`${id}: ${destination}`);
      assert.ok(reason.trim(),id);
      seen.add(destination);
      if(editionItems[destination].pref===item.pref)nearby=true;
      else farther=true;
    }
  }
  assert.ok(nearby&&farther);
});
