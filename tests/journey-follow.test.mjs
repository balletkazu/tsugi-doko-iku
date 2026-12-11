import assert from 'node:assert/strict';
import test from 'node:test';
import {journeyMotion} from '../public/journey-follow.js';

const now=1_000_000;
function fix(age,{latitude=35,longitude=139,accuracy=9,speed=1.2}={}){
  return {coords:{latitude,longitude,accuracy,speed},timestamp:now-age};
}

test('walking takes consistent fresh high-quality fixes',()=>{
  const observe=journeyMotion();
  assert.equal(observe(fix(8500),now),'uncertain');
  assert.equal(observe(fix(5400),now),'uncertain');
  assert.equal(observe(fix(2200),now),'walking');
  assert.equal(observe(fix(2000,{accuracy:80}),now),'improving');
  assert.equal(observe(fix(100,{speed:11}),now),'uncertain');
});

test('a stale fix and an overlapping accuracy circle yield no motion claim',()=>{
  const observe=journeyMotion();
  assert.equal(observe(fix(27000),now),'improving');
  assert.equal(observe(fix(11000,{speed:null}),now),'uncertain');
  assert.equal(observe(fix(6500,{latitude:35.00005,speed:null}),now),'uncertain');
  assert.equal(observe(fix(2000,{latitude:35.0001,speed:null}),now),'uncertain');
});

test('coordinate displacement alone can support movement without identifying the travel mode',()=>{
  const observe=journeyMotion();
  assert.equal(observe(fix(17000,{latitude:35,speed:null}),now),'uncertain');
  assert.equal(observe(fix(12000,{latitude:35.0006,speed:null}),now),'uncertain');
  assert.equal(observe(fix(8000,{latitude:35.0012,speed:null}),now),'moving');
  assert.equal(observe(fix(7000,{latitude:35.0012,speed:null}),now),'moving');
});
