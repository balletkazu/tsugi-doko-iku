import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {collectionItem} from '../public/item-catalog.js';
import {canPlace,decorationUrl,footprint,furnitureForArea,homePath,homeStock,readHome,validateHome} from '../public/home-layout.js';
import {homeWaveArt,homeWaveModels} from '../public/home-wave2.js';
import {eveningHomeArt,eveningHomeModels} from '../public/home-wave4.js';
import {travelFixtureArt,travelFixtureModels} from '../public/travel-fixtures.js';
import {keepEarnedMedals,medalById,medalEarned} from '../public/medals.js';

for(const [art,models,inside,garden,byteBudget] of [
  [homeWaveArt,homeWaveModels,8,8,100_000],
  [eveningHomeArt,eveningHomeModels,8,7,115_000],
  [travelFixtureArt,travelFixtureModels,2,2,30_000]
]){
  const sheet=Object.keys(art)[0];
  test(`${sheet} has distinct artwork, starter availability and consistent area filters`,async()=>{
    const entries=Object.entries(models),stock=homeStock({});
    assert.equal(entries.length,inside+garden);
    assert.equal(entries.filter(([,item])=>item.outside).length,garden);
    assert.equal(entries.filter(([,item])=>item.inside).length,inside);
    assert.equal(new Set(entries.map(([,item])=>item.art)).size,inside+garden);
    const bytes=await readFile(new URL(`../public/assets/catalog/${sheet}.webp`,import.meta.url));
    assert.ok(bytes.byteLength<byteBudget);
    assert.equal(bytes.toString('ascii',8,12),'WEBP');
    for(const [id,item] of entries){
      const [x,y,right,bottom]=art[item.sheet][item.art];
      assert.ok(x>=4&&y>=4&&right<=124&&bottom<=124&&x<right&&y<bottom);
      assert.ok(stock.includes(id));
      assert.equal(collectionItem(id).category,item.outside?'garden':'objects');
      assert.equal(!!furnitureForArea('room',id),item.inside??false);
      assert.equal(!!furnitureForArea('studio',id),item.inside??false);
      assert.equal(!!furnitureForArea('garden',id),item.outside??false);
      assert.equal(!!furnitureForArea('orchard',id),item.outside??false);
    }
  });
}

test('new fixtures honor rotated, wall and walkable floor placement with stable saved IDs',()=>{
  const desk={id:'desk-1',kind:'writing-secretary',x:3,y:3,r:0};
  const clock={id:'clock-1',kind:'walnut-wall-clock',x:3,y:3,r:0};
  const quilt={id:'quilt-1',kind:'indigo-quilt-mat',x:3,y:3,r:0};
  const step={id:'step-1',kind:'pebble-mosaic-step',x:5,y:1,r:0};
  assert.deepEqual(footprint(desk),[2,1]);
  assert.deepEqual(footprint({...desk,r:1}),[1,2]);
  assert.equal(canPlace('room',[desk],clock),true);
  assert.equal(canPlace('room',[desk],quilt),true);
  assert.equal(canPlace('garden',[],clock),false);
  assert.equal(canPlace('room',[],step),false);
  assert.deepEqual(homePath('garden',[step],[5,0],[[5,1]]),[[5,1]]);
  const layout=readHome({});
  layout.items.room.push(desk,clock,quilt);
  layout.items.garden.push(step);
  assert.deepEqual(validateHome({},layout),layout);
  assert.equal(decorationUrl({homestead:layout},step.kind),'#decorate/garden?item=pebble-mosaic-step');
});

test('new exploration medals treat confirmed, virtual and companion memories independently',()=>{
  const earned=(id,game)=>medalEarned(medalById(id),{},{},game);
  const real={source:'self-confirmed',activity:'boat',finds:['koka-shigaraki']};
  const virtual={...real,source:'virtual',finds:['hakusan-alpine']};
  const companion={...real,source:'companion'};
  const entries=[real,virtual,companion];
  assert.ok(earned('first-travel-memory',{entries}));
  assert.ok(earned('wake-watcher',{entries}));
  assert.equal(earned('first-travel-memory',{entries:[virtual,companion]}),false);
  assert.equal(earned('wake-watcher',{entries:[virtual,companion]}),false);
  assert.equal(earned('first-storybook-walk',{entries}),false);
  assert.ok(earned('first-storybook-walk',{entries,explored:['JP-26']}));
  assert.equal(earned('first-storybook-walk',{explored:['JP-00','JP-48']}),false);
  assert.equal(earned('crafted-and-found',{entries}),false);
  assert.ok(earned('crafted-and-found',{entries:[...entries,{...virtual,source:'self-confirmed'}]}));
  assert.ok(earned('local-table',{entries:[{...real,activity:'meal',place:'近江八幡'}]}));
  assert.equal(earned('local-table',{entries:[{...real,activity:'meal',place:' '}]}),false);
  const game=keepEarnedMedals({entries:[{...real,activity:'snow'}]}, {}, {});
  assert.ok(earned('weather-on-paper',{...game,entries:[]}));
  assert.deepEqual(keepEarnedMedals(game,{},{}).earnedMedals,game.earnedMedals);
});
