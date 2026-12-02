import assert from 'node:assert/strict';
import {buildRailPath,trainPoses,footprint,projectVehiclePoint,TRAIN} from '../public/train.js';
const D=[[1,0],[0,1],[-1,0],[0,-1]];
function route(turns,dir=0){let x=0,y=0;return turns.map(turn=>{const entry=(dir+2)%4;dir=(dir+turn+4)%4;const tile={x,y,entry,dir};x+=D[dir][0];y+=D[dir][1];return tile;});}
function overlap(a,b){for(const shape of [a,b])for(let i=0;i<shape.length;i++){const p=shape[i],q=shape[(i+1)%shape.length],nx=-(q.y-p.y),ny=q.x-p.x,aa=a.map(v=>v.x*nx+v.y*ny),bb=b.map(v=>v.x*nx+v.y*ny);if(Math.max(...aa)<=Math.min(...bb)||Math.max(...bb)<=Math.min(...aa))return false;}return true;}
const project=(x,y,z)=>({x:200+(x-y)*25,y:200+(x+y)*18.75-z});
let samples=0,maxHeadingStep=0,minClearance=Infinity;
for(let dir=0;dir<4;dir++)for(const turns of [[0,0,0,0,-1,0,0,0],[0,0,0,0,1,0,0,0],[0,0,0,-1,1,-1,1,0,0,0],[0,0,0,1,1,0,0,0],[0,0,0,-1,-1,0,0,0]]){
 const track=buildRailPath(route(turns,dir));let previous=null;
 for(let head=0;head<turns.length-.3;head+=.005){const poses=trainPoses(track,head,5);
  for(const p of poses){
   assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.ux));assert.ok(Math.abs(Math.hypot(p.ux,p.uy)-1)<1e-10);
   const base=projectVehiclePoint(p,0,0,0,project,50),roof=projectVehiclePoint(p,0,0,TRAIN.height,project,50);
   assert.equal(base.x,roof.x);assert.ok(roof.y<base.y,'vehicle stays upright');
   if(previous?.[p.index]){const prev=previous[p.index],step=Math.acos(Math.max(-1,Math.min(1,p.ux*prev.ux+p.uy*prev.uy)));maxHeadingStep=Math.max(maxHeadingStep,step);assert.ok(step<.04,'no orientation discontinuity');assert.ok(Math.hypot(p.x-prev.x,p.y-prev.y)<.01,'no position jump');}
  }
  for(let i=1;i<poses.length;i++){assert.ok(Math.abs(poses[i-1].distance-poses[i].distance-TRAIN.spacing)<1e-8);assert.equal(overlap(footprint(poses[i-1]),footprint(poses[i])),false,'adjacent car bodies must not intersect');minClearance=Math.min(minClearance,Math.hypot(poses[i].x-poses[i-1].x,poses[i].y-poses[i-1].y));}
  previous=poses;samples++;
 }
}
console.log(JSON.stringify({samples,maxHeadingStepDegrees:maxHeadingStep*180/Math.PI,minCenterDistance:minClearance,constantSpacing:TRAIN.spacing,upright:true,overlaps:0}));
