// Upright 2.5D rail vehicles. Ground-plane heading changes; world-up never does.
// Distances are board cells, never Bezier parameters or screen pixels.
const D=[[1,0],[0,1],[-1,0],[0,-1]], STEPS=48;
export const TRAIN=Object.freeze({length:.68,width:.22,wheelbase:.44,spacing:.96,height:.225});
function curve(tile,t){const a=D[tile.entry],b=D[tile.dir],u=1-t;return{x:tile.x+.5*a[0]*u*u+.5*b[0]*t*t,y:tile.y+.5*a[1]*u*u+.5*b[1]*t*t};}
export function buildRailPath(tiles){const samples=[];let distance=0,previous=null;for(let i=0;i<tiles.length;i++)for(let j=i?1:0;j<=STEPS;j++){const p=curve(tiles[i],j/STEPS);if(previous)distance+=Math.hypot(p.x-previous.x,p.y-previous.y);samples.push({...p,distance});previous=p;}return{samples,length:distance,tiles:tiles.length};}
export function distanceAtHead(track,head){const f=Math.max(0,Math.min(track.samples.length-1,head*STEPS)),i=Math.floor(f),a=track.samples[i],b=track.samples[Math.min(i+1,track.samples.length-1)];return a.distance+(b.distance-a.distance)*(f-i);}
export function pointAtDistance(track,d){const a=track.samples,n=a.length;let lo=0,hi=n-1;if(d<0)hi=1;else if(d>track.length)lo=n-2;else while(hi-lo>1){const m=(lo+hi)>>1;if(a[m].distance<d)lo=m;else hi=m;}const p=a[lo],q=a[hi],span=q.distance-p.distance,t=span>0?(d-p.distance)/span:0;return{x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t};}
export function trainPoses(track,head,coaches){const poses=[],lead=distanceAtHead(track,head);for(let i=0;i<=coaches;i++){const distance=lead-i*TRAIN.spacing;if(distance<0)break;const front=pointAtDistance(track,distance+TRAIN.wheelbase/2),rear=pointAtDistance(track,distance-TRAIN.wheelbase/2),dx=front.x-rear.x,dy=front.y-rear.y,n=Math.hypot(dx,dy);poses.push({x:(front.x+rear.x)/2,y:(front.y+rear.y)/2,ux:dx/n,uy:dy/n,front,rear,distance,engine:i===0,index:i});}return poses;}
function world(p,a,b,z=0){return{x:p.x+p.ux*a-p.uy*b,y:p.y+p.uy*a+p.ux*b,z};}
export function footprint(p){return[[-.34,-.11],[.34,-.11],[.34,.11],[-.34,.11]].map(([a,b])=>world(p,a,b));}
export function projectVehiclePoint(p,a,b,z,project,scale){const w=world(p,a,b,z);return project(w.x,w.y,z*scale);}
function face(g,pts,fill,stroke){g.beginPath();g.moveTo(pts[0].x,pts[0].y);for(let i=1;i<pts.length;i++)g.lineTo(pts[i].x,pts[i].y);g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=.45;g.stroke();}}
function shade(g,pts,top,bottom){const ys=pts.map(p=>p.y),lo=Math.min(...ys),hi=Math.max(...ys);const gr=g.createLinearGradient(0,lo,0,Math.max(lo+.01,hi));gr.addColorStop(0,top);gr.addColorStop(1,bottom);return gr;}
export function drawTrain(g,poses,project,scale){g.save();g.lineCap='round';g.lineJoin='round';for(let i=1;i<poses.length;i++){const leader=poses[i-1],follower=poses[i],a=projectVehiclePoint(leader,-TRAIN.length/2,0,.055,project,scale),b=projectVehiclePoint(follower,TRAIN.length/2,0,.055,project,scale);g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.strokeStyle='#1b2c2b';g.lineWidth=Math.max(1.3,scale*.028);g.stroke();}const ordered=[...poses].sort((a,b)=>(a.x+a.y)-(b.x+b.y));for(const pose of ordered)drawCar(g,pose,project,scale);g.restore();}
function drawCar(g,p,project,scale){
 const L=TRAIN.length/2,W=TRAIN.width/2,H=TRAIN.height,v=(a,b,z)=>projectVehiclePoint(p,a,b,z,project,scale);
 const polygon=(coords,color,line)=>face(g,coords.map(c=>v(...c)),color,line);
 polygon([[-L-.02,-W-.02,.006],[L+.02,-W-.02,.006],[L+.02,W+.02,.006],[-L-.02,W+.02,.006]],'rgba(10,33,28,.22)');
 // Bogies follow the actual rail curve independently of the rigid body.
 for(const axle of [p.rear,p.front])for(const side of [-1,1]){const x=axle.x-p.uy*W*side,y=axle.y+p.ux*W*side,center=project(x,y,.022*scale);g.fillStyle='#1e302e';g.beginPath();g.ellipse(center.x,center.y,Math.max(1.1,scale*.032),Math.max(1.1,scale*.028),0,0,Math.PI*2);g.fill();}
 polygon([[-L,-W,.038],[L,-W,.038],[L,W,.038],[-L,W,.038]],'#263a36');
 const planes=[
 {normal:[p.uy,-p.ux],kind:'side',side:-1,pts:[[-L,-W,.04],[L,-W,.04],[L-.035,-W,H-.02],[-L+.035,-W,H-.02]]},
 {normal:[-p.uy,p.ux],kind:'side',side:1,pts:[[L,W,.04],[-L,W,.04],[-L+.035,W,H-.02],[L-.035,W,H-.02]]},
 {normal:[p.ux,p.uy],kind:'end',side:1,pts:[[L,-W,.04],[L,W,.04],[L-.035,W,H-.02],[L-.035,-W,H-.02]]},
 {normal:[-p.ux,-p.uy],kind:'end',side:-1,pts:[[-L,W,.04],[-L,-W,.04],[-L+.035,-W,H-.02],[-L+.035,W,H-.02]]}];
 // Camera faces the positive x/y quadrant; never paint a hidden side over the front.
 for(const f of planes){if(f.normal[0]+f.normal[1]<=.000001)continue;const pts=f.pts.map(c=>v(...c));face(g,pts,shade(g,pts,'#ef5145','#ad1f24'),'#8f2024');
  if(f.kind==='side'){const b=W*f.side;polygon([[-L+.015,b,.067],[L-.015,b,.067],[L-.025,b,.087],[-L+.025,b,.087]],'#f0eadd');
   for(let i=0;i<5;i++){const a=-L+.065+i*.105,win=[[a,b,.111],[a+.085,b,.111],[a+.085,b,H-.05],[a,b,H-.05]].map(c=>v(...c));face(g,win,shade(g,win,'#183d42','#102426'));face(g,[[a+.008,b,H-.055],[a+.073,b,H-.055],[a+.066,b,H-.07],[a+.008,b,H-.07]].map(c=>v(...c)),'#819996');}
   const door=L-.055;g.beginPath();let q=v(door,b,.045);g.moveTo(q.x,q.y);q=v(door,b,H-.027);g.lineTo(q.x,q.y);g.strokeStyle='#81262a';g.lineWidth=.5;g.stroke();
  }else{const a=f.side*L,upper=f.side*(L-.035);polygon([[a,-W*.76,.118],[a,W*.76,.118],[upper,W*.76,H-.036],[upper,-W*.76,H-.036]],'#163237');for(const side of [-1,1]){const q=v(a,side*W*.62,.078);g.fillStyle=p.engine&&f.side===1?'#fff4c4':'#f3c7a4';g.beginPath();g.arc(q.x,q.y,Math.max(.65,scale*.015),0,Math.PI*2);g.fill();}}
 }
 // Fixed world-up roof and vents: no image rotation or sign-dependent mirroring.
 const roof=[[-L+.04,-W,H-.018],[L-.04,-W,H-.018],[L-.04,-W+.028,H],[L-.04,W-.028,H],[L-.04,W,H-.018],[-L+.04,W,H-.018],[-L+.04,W-.028,H],[-L+.04,-W+.028,H]],rp=roof.map(c=>v(...c));face(g,rp,shade(g,rp,'#f1f0e4','#afbcb5'),'#81978b');
 polygon([[-.12,-.058,H+.002],[.09,-.058,H+.002],[.09,.058,H+.002],[-.12,.058,H+.002]],'#83948c');
 for(let i=0;i<4;i++){const a=-.10+i*.045;g.beginPath();let q=v(a,-.04,H+.003);g.moveTo(q.x,q.y);q=v(a,.04,H+.003);g.lineTo(q.x,q.y);g.strokeStyle='#c3cbc0';g.lineWidth=.5;g.stroke();}
 if(p.engine){const q1=v(.13,0,H+.008),q2=v(.20,0,H+.08),q3=v(.29,0,H+.015);g.beginPath();g.moveTo(q1.x,q1.y);g.lineTo(q2.x,q2.y);g.lineTo(q3.x,q3.y);g.strokeStyle='#374d46';g.lineWidth=.8;g.stroke();}
}
