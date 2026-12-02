// Track Drop: deterministic, single-player rules. Browser and tests use this exact module.
export const meta = { game: 'Track Drop · Gornergrat', minPlayers: 1, maxPlayers: 1 };
const D = [[1,0],[0,1],[-1,0],[0,-1]];
function board(level,seed) {
  let z=(seed+level*7919)>>>0; const rocks=[];
  for(let y=1;y<5;y++)for(let x=1;x<6;x++){ z=(z*1664525+1013904223)>>>0; if(z%13<(level>2?3:2) && !((x===3&&y===3)||(x===2&&y===2)||(x===4&&y===4)))rocks.push([x,y]); }
  return {rocks,pickups:[[3,3],[2,2],[4,4]],path:[{x:0,y:6,dir:0,entry:2},{x:1,y:6,dir:0,entry:2}],head:0,grace:0,builds:0,ready:false,goal:[6,0]};
}
export function setup(players) {
  return {owner:players[0]||'local',phase:'ready',mode:'journey',seed:3100,level:0,score:0,lives:3,passengers:0,total:0,time:0,brake:0,freeze:0,event:0,eventKind:'',...board(0,3100)};
}
function next(s){const p=s.path[s.path.length-1],d=D[p.dir];return {x:p.x+d[0],y:p.y+d[1],dir:p.dir};}
function fail(error){return {ok:false,error};}
export function validateAction(s,p,a){
 if(!s||p!==s.owner)return fail('Diese Fahrt gehört einem anderen Spieler.');
 if(!a||typeof a!=='object')return fail('Ungültige Eingabe.');
 if(a.type==='start')return s.phase==='ready'&&['journey','daily','practice'].includes(a.mode)&&Number.isInteger(a.seed)&&a.seed>=0&&a.seed<2147483647?{ok:true}:fail('Fahrt nicht verfügbar.');
 if(a.type==='tick')return s.phase==='playing'&&Number.isFinite(a.dt)&&a.dt>0&&a.dt<=0.05?{ok:true}:fail('Ungültiger Zeitschritt.');
 if(a.type==='pause')return s.phase==='playing'?{ok:true}:fail('Keine Fahrt aktiv.');
 if(a.type==='resume')return s.phase==='paused'?{ok:true}:fail('Keine Pause aktiv.');
 if(s.phase!=='playing')return fail('Starte zuerst die Fahrt.');
 if(a.type==='finish')return s.total>0||s.ready?{ok:true}:fail('Fahre zuerst ein Stück.');
 if(a.type==='next')return s.ready&&s.level<4?{ok:true}:fail('Station noch nicht erreicht.');
 if(a.type==='brake')return s.brake===0&&!s.ready&&s.mode!=='practice'?{ok:true}:fail('Bremse lädt noch.');
 if(a.type==='undo')return s.path.length>2&&s.head<s.path.length-2.2&&!s.ready?{ok:true}:fail('Der Zug ist schon zu nah.');
 if(a.type!=='place'||![-1,0,1].includes(a.turn))return fail('Wähle ein Gleis.');
 if(s.ready)return fail('Station erreicht.');
 if(s.path.length-s.head>7)return fail('Maximal sechs Gleise vorausbauen.');
 const n=next(s);
 if(a.x!==n.x||a.y!==n.y)return fail('Setze das Gleis ins goldene Feld.');
 if(n.x<0||n.x>6||n.y<0||n.y>6)return fail('Hier endet das Baufeld. Nutze Rückbau.');
 if(s.rocks.some(v=>v[0]===n.x&&v[1]===n.y))return fail('Felsen im Weg. Nutze Rückbau.');
 if(s.path.some(v=>v.x===n.x&&v.y===n.y))return fail('Hier liegt bereits dein Gleis.');
 const dir=(n.dir+a.turn+4)%4,d=D[dir],tx=n.x+d[0],ty=n.y+d[1];
 if(!(n.x===6&&n.y===0)&&(tx<0||tx>6||ty<0||ty>6||s.rocks.some(v=>v[0]===tx&&v[1]===ty)||s.path.some(v=>v.x===tx&&v.y===ty)))return fail('Diese Richtung ist versperrt. Wähle ein anderes Gleis.');
 return {ok:true};
}
export function applyAction(s,p,a){
 if(a.type==='finish')return {...s,phase:'over',completed:s.ready&&s.level===4};
 if(a.type==='start')return {...setup([p]),mode:a.mode,seed:a.seed,phase:'playing',...board(0,a.seed)};
 if(a.type==='pause')return {...s,phase:'paused'};
 if(a.type==='resume')return {...s,phase:'playing'};
 if(a.type==='next')return {...s,level:s.level+1,brake:0,freeze:0,...board(s.level+1,s.seed),event:s.event+1,eventKind:'next'};
 if(a.type==='brake')return {...s,freeze:4,brake:24,event:s.event+1,eventKind:'brake'};
 if(a.type==='undo')return {...s,path:s.path.slice(0,-1),event:s.event+1,eventKind:'undo'};
 if(a.type==='place'){
  const n=next(s),path=[...s.path,{x:n.x,y:n.y,entry:(n.dir+2)%4,dir:(n.dir+a.turn+4)%4}];
  return {...s,path,builds:s.builds+1,grace:0,event:s.event+1,eventKind:'place'};
 }
 if(a.type!=='tick'||s.ready)return s;
 const dt=a.dt, speed=Math.min(1.15,0.37+s.level*0.075),active=s.builds>=2;
 let t={...s,time:s.time+dt,brake:Math.max(0,s.brake-dt),freeze:Math.max(0,s.freeze-dt)};
 if(!active||s.freeze>0||s.mode==='practice'&&s.path.length-s.head<2.1)return t;
 let head=s.head+dt*speed;
 if(head>=s.path.length-0.5){
  head=s.path.length-0.5;t.grace+=dt;
  if(t.grace>1.35){t.lives--;t.grace=0;t.freeze=2.2;t.event++;t.eventKind='miss';if(t.lives<=0)t.phase='over';}
 }
 const before=Math.floor(s.head),after=Math.floor(head);
 if(after>before){
  const tile=s.path[after];if(tile){t.total++;t.score+=20+s.level*5;
   if(s.pickups.some(v=>v[0]===tile.x&&v[1]===tile.y)){t.passengers+=3;t.score+=150;t.pickups=s.pickups.filter(v=>v[0]!==tile.x||v[1]!==tile.y);t.event++;t.eventKind='pickup';}
   if(tile.x===6&&tile.y===0){t.ready=true;t.score+=300+s.level*100;t.lives=Math.min(3,t.lives+1);t.event++;t.eventKind='station';}
  }
 }
 return {...t,head};
}
export function isGameOver(s){return s.phase==='over'?{over:true,winner:s.owner,score:s.score}:{over:false};}
export function viewFor(s,p){return {...s,canPlay:s.owner===p};}
