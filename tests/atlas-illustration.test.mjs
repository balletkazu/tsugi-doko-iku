import assert from 'node:assert/strict';
import test from 'node:test';
import {atlasLandmarks,atlasLight} from '../public/atlas-illustration.js';
import {discoveryByKey} from '../public/atlas-data.js';
import riverLines from '../public/data/atlas-rivers.js';

test('each landmark draws at the original sourced discovery and only selected landmarks appear nationwide',()=>{
  assert.equal(atlasLandmarks.length,45);
  assert.equal(new Set(atlasLandmarks.map(({place})=>place.id)).size,atlasLandmarks.length);
  assert.ok(atlasLandmarks.every(({place})=>place===discoveryByKey(place.id)&&place.source.startsWith('https://')));
  assert.ok(atlasLandmarks.some(({national})=>national)&&atlasLandmarks.some(({national})=>!national));
  const illustrations=new Set(atlasLandmarks.map(({art})=>art));
  assert.equal(illustrations.size,11);
  for(const art of ['lake','marsh','coast','volcano','falls'])assert.ok(illustrations.has(art));
});

test('the stylized lighting follows Japan time and the three Natural Earth lines stay in Japan',()=>{
  const spring=atlasLight(new Date('2026-03-01T00:30:00+09:00'));
  const winter=atlasLight(new Date('2026-02-28T19:30:00+09:00'));
  assert.equal(spring.name,'春の夜');
  assert.equal(winter.name,'冬の夕暮れ');
  assert.notDeepEqual(winter.sea,spring.sea);
  assert.deepEqual(riverLines.map(([name])=>name),['石狩川','最上川','利根川']);
  assert.ok(riverLines.every(([,segments])=>segments.length&&segments.every(line=>line.length>=2&&
    line.every(([lon,lat])=>lon>=128&&lon<=146&&lat>=30&&lat<=46))));
});
