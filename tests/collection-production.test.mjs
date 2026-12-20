import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {compileEditions} from '../public/regional-index.js';
import {regionalBatches,editionItems,editionItemsFor} from '../public/regional-editions.js';
import {collectionSheets} from '../public/collection-art.js';
import {collectionItem,countOwnedRegional,searchCollection} from '../public/item-catalog.js';
import {keepsakesFor} from '../public/regional-data.js';
import {homeStock} from '../public/home-layout.js';
import {cabinetScreen} from '../public/cabinet.js';
import {prefectures} from '../public/world-data.js';

test('every prefecture has a keepsake and layered filters retain the stable ID',()=>{
  assert.ok(searchCollection('regional').length>=500);
  assert.ok(prefectures.every(pref=>searchCollection('regional','','',pref.id).length>0));
  assert.deepEqual(searchCollection('regional','駿河 竹','craft','JP-22').map(item=>item.id),['suruga-bamboo-vase']);
  assert.deepEqual(searchCollection('regional','駿河 竹','craft','JP-35'),[]);
  const local=editionItemsFor('JP-22','shizuoka');
  assert.ok(local.some(([id])=>id==='suruga-bamboo-vase'));
  assert.ok(local.every(([,item])=>item.pref==='JP-22'&&item.cityId==='shizuoka'));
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

test('a previously owned regional variant remains usable while the active kind is counted and awarded once',()=>{
  const original='kawatsura-ring-tray',variant='kawatsura-lacquer-tray';
  const owned={localFinds:[variant]};
  assert.equal(collectionItem(variant).variantOf,original);
  assert.ok(homeStock(owned).includes(variant));
  assert.deepEqual(searchCollection('regional','川連漆器','craft','JP-05').map(item=>item.id),[original]);
  assert.deepEqual(keepsakesFor({source:'self-confirmed',pref:'JP-05',place:'川連漆器',activity:'art'}),[original]);
  assert.equal(countOwnedRegional([variant,original]),1);
  assert.match(cabinetScreen(owned,new URLSearchParams({item:original})),/以前の所蔵品を見る/);
  assert.match(cabinetScreen(owned,new URLSearchParams({item:variant})),/家に飾る/);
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
