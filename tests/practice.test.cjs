const test = require('node:test');
const assert = require('node:assert/strict');
const {tracker, activeGapMs} = require('../practice.js');
test('only active time between actual answers, no time during idle or hidden tabs', () => {
  let tick=0; const state=new Map();
  const t=tracker({getItem:k=>state.get(k),setItem:(k,v)=>state.set(k,v)},()=> '0123456789abcdef0123456789abcdef',{date:()=>new Date(2027,0,1,13),tick:()=>tick});
  t.answer(); tick=15000; t.answer(); tick=45000;t.answer();
  tick=120000;t.answer(); // idle > 60s
  t.pause(); tick=125000;t.answer(); tick=140000;t.answer();
  assert.equal(t.todaySeconds(),60);
  assert.deepEqual(t.snapshot(),{format:'notenfaenger-practice-v1',deviceId:'0123456789abcdef0123456789abcdef',days:[{day:'2027-01-01',seconds:60}]});
  const reopened=tracker({getItem:k=>state.get(k),setItem:(k,v)=>state.set(k,v)},()=> 'different',{date:()=>new Date(2027,0,1,13),tick:()=>tick});
  assert.equal(reopened.todaySeconds(),60);
  assert.equal(reopened.snapshot().deviceId,'0123456789abcdef0123456789abcdef');
});
test('date changes and time reversal do not generate fake elapsed time',()=>{
  assert.equal(activeGapMs({day:'2027-01-01',tick:1},{day:'2027-01-02',tick:2000}),0);
  assert.equal(activeGapMs({day:'2027-01-01',tick:1000},{day:'2027-01-01',tick:1}),0);
});
