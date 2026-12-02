const http=require('http'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const {chromium}=require('/usr/local/lib/node_modules/playwright');
const root=path.resolve(__dirname,'../public'),qa='/home/user/trackdrop-qa';fs.mkdirSync(qa,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.m4a':'audio/mp4','.mp3':'audio/mpeg','.ttf':'font/ttf'};
const server=http.createServer((req,res)=>{let p=path.join(root,new URL(req.url,'http://test').pathname);if(p===root+'/')p+='index.html';if(!p.startsWith(root+'/')){res.writeHead(403).end();return;}fs.readFile(p,(e,b)=>{res.writeHead(e?404:200,{'content-type':types[path.extname(p)]||'application/octet-stream'});res.end(e?'missing':b);});});
(async()=>{await new Promise(r=>server.listen(8092,'127.0.0.1',r));const b=await chromium.launch({headless:true,args:['--no-sandbox']});try{
 const results=[];
 for(const [w,h]of [[390,844],[320,568]]){
 const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:2,hasTouch:true,isMobile:true});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:8092/?debug=1');await p.locator('#enter').click();await p.locator('#play').click();await p.waitForTimeout(500);
 await p.evaluate(()=>{const s=window.trackDrop.state;const cells=[[0,6,0],[1,6,0],[2,6,0],[3,6,3],[3,5,0],[4,5,3],[4,4,3],[4,3,2],[3,3,3],[3,2,0],[4,2,3],[4,1,0],[5,1,0],[6,1,3],[6,0,3]];let entry=2;s.path=cells.map(([x,y,dir])=>{const t={x,y,entry,dir};entry=(dir+2)%4;return t});s.phase='paused';s.head=9.5;s.passengers=18;s.rocks=[];s.pickups=[];s.builds=10;document.querySelector('#debug').hidden=true;document.querySelector('#callout').classList.remove('show');});
 await p.waitForTimeout(100);await p.screenshot({path:qa+'/curve-'+w+'.jpg',quality:85});
 if(w===390){for(const head of [6.1,7.3,8.5,10.8]){await p.evaluate(x=>window.trackDrop.state.head=x,head);await p.waitForTimeout(50);const buf=await p.locator('#world').screenshot();fs.writeFileSync(qa+'/frame-'+head+'.png',buf);}}
 await p.evaluate(()=>{window.trackDrop.state.phase='playing';window.trackDrop.state.ready=false;});await p.locator('#pause').click();await p.locator('#modal-actions button').first().click();assert.equal(await p.evaluate(()=>window.trackDrop.state.phase),'playing');
 const perf=await p.evaluate(async()=>{const steps=[];let last=performance.now();for(let i=0;i<60;i++)await new Promise(r=>requestAnimationFrame(t=>{steps.push(t-last);last=t;r()}));steps.sort((a,b)=>a-b);return {median:steps[30],p95:steps[57]};});
 assert.equal(errors.length,0);results.push({viewport:[w,h],errors,perf});await p.close();}
 console.log(JSON.stringify(results));
 }finally{await b.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
