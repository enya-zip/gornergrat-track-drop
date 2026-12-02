import assert from 'node:assert/strict';
import * as R from '../src/logic.js';
const begin=(mode='journey',seed=3100)=>R.applyAction(R.setup(['p']),'p',{type:'start',mode,seed});
let s=begin(),before=JSON.stringify(s);
assert.equal(R.validateAction(s,'intruder',{type:'place',x:2,y:6,turn:0}).ok,false);
assert.equal(R.validateAction(s,'p',{type:'place',x:2,y:6,turn:12}).ok,false);
assert.equal(R.validateAction(s,'p',{type:'place',x:3,y:6,turn:0}).ok,false);
s=R.applyAction(s,'p',{type:'place',x:2,y:6,turn:0});assert.equal(JSON.parse(before).path.length,2);assert.equal(s.path.length,3);
s=R.applyAction(s,'p',{type:'pause'});assert.equal(R.validateAction(s,'p',{type:'tick',dt:1/60}).ok,false);assert.equal(R.validateAction(s,'p',{type:'place',x:3,y:6,turn:0}).ok,false);
s=R.applyAction(s,'p',{type:'resume'});assert.equal(R.validateAction(s,'p',{type:'undo'}).ok,true);
assert.deepEqual(begin('daily',20261031),begin('daily',20261031));
for(let seed=1;seed<=20;seed++){
 s=begin('journey',seed);let frames=0;
 while(!s.ready&&s.phase!=='over'&&frames++<6000){
  const p=s.path.at(-1),d=[[1,0],[0,1],[-1,0],[0,-1]][p.dir],x=p.x+d[0],y=p.y+d[1];
  const a={type:'place',x,y,turn:x===6&&y===6?-1:0};
  if(R.validateAction(s,'p',a).ok)s=R.applyAction(s,'p',a);
  s=R.applyAction(s,'p',{type:'tick',dt:1/60});
 }
 assert.equal(s.ready,true,'Route must reach the station for seed '+seed);assert.equal(s.lives,3);assert.ok(s.score>=500);
 s=R.applyAction(s,'p',{type:'next'});assert.equal(s.level,1);assert.equal(s.path.length,2);
}
s=begin();for(const x of [2,3])s=R.applyAction(s,'p',{type:'place',x,y:6,turn:0});for(let i=0;i<6000&&s.phase!=='over';i++)s=R.applyAction(s,'p',{type:'tick',dt:1/60});assert.equal(s.phase,'over');assert.equal(s.lives,0);
s=begin('practice');for(const x of [2,3])s=R.applyAction(s,'p',{type:'place',x,y:6,turn:0});for(let i=0;i<6000;i++)s=R.applyAction(s,'p',{type:'tick',dt:1/60});assert.equal(s.lives,3);assert.equal(s.phase,'playing');
console.log('PASS: ownership, hostile input, pause, undo, seeded daily route, 20 playable maps, station transition, loss and training.');
