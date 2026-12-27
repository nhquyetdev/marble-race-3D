/* race.js - race flow, leaderboard, camera and the main loop */
let phase='menu',countT=0,spd=O.speed,paused=false,camMode=O.cam,sel=-1,winner=null,winShown=false,winT=0,raceEnd=null,snap=null,leaderId=-1,feedQ=[],lastFeed=0,ready=false;

/* ---------- graphics level ---------- */
function resize(){const w=innerWidth,h=innerHeight;renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,Q.dpr)*dprScale);renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<h?68:52;camera.updateProjectionMatrix()}
addEventListener('resize',resize);
function setQ(name,rebuild=true){const ch=name!==Qname;Qname=name;Q=QUAL[name];renderer.shadowMap.enabled=!!Q.shadow;sun.castShadow=!!Q.shadow;if(Q.shadow&&sun.shadow.mapSize.x!==Q.shadow){sun.shadow.mapSize.set(Q.shadow,Q.shadow);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}if(!Q.post)freePost();resize();
  if(ch&&rebuild&&TRK){for(const m of KEEP)if(m.isMaterial)m.needsUpdate=true;genKey=curKey();const keep=M;buildTrack(TRK);M=keep;buildMarbles();if(phase==='menu'){camSnap=true;if(ready)setTimeout(warmUp,300)}}paintGfx()}
const GKEY='marble-gfx2',LV=['low','mid','high','ultra'];let probe=null;
const phone=()=>matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<820;
function pickGfx(){dprScale=1;probe=null;if(O.gfx!=='auto'){setQ(O.gfx);return}let s=null;try{s=localStorage.getItem(GKEY)}catch(e){}
  if(QUAL[s]){setQ(s);return}const weak=(navigator.deviceMemory&&navigator.deviceMemory<=4)||(navigator.hardwareConcurrency||8)<=4;setQ(phone()?(weak?'low':'mid'):weak?'mid':'high');probe={t:-2.2,n:0,up:!phone()}}
/* Auto: climb to the best level while the menu is showing, step back down when it is not smooth */
let slowT=0,fastT=0,ftAvg=16;
function watchSpeed(ft){if(document.hidden||ft>250)return;ftAvg+=(ft-ftAvg)*.05;
  if(probe&&phase==='menu'){probe.t+=ft/1000;if(probe.t<0)return;probe.n++;if(probe.t<1.5)return;const a=probe.t*1000/probe.n,i=LV.indexOf(Qname),go=(q,up)=>{probe={t:-1.8,n:0,up};setQ(q)};
    if(a>21.5&&i>0){go(LV[i-1],false);return}if(a<18.3&&probe.up&&i<3){go(LV[i+1],true);return}probe=null;try{localStorage.setItem(GKEY,Qname)}catch(e){}return}
  // during a race only the resolution changes, that costs nothing to switch
  if(ftAvg>23){slowT+=ft;fastT=0;if(slowT>1300&&dprScale>.6){dprScale=Math.max(.6,dprScale*.85);slowT=0;ftAvg=16;resize()}}else{slowT=0;if(ftAvg<17.6&&dprScale<1){fastT+=ft;if(fastT>9000){dprScale=Math.min(1,dprScale*1.12);fastT=0;resize()}}}}
function applyTheme(){const R=O.theme==='room';if(R)setRoom();else setSky();sky.visible=true}
async function setTheme(){if(O.theme==='room'&&!ASSETS.turf_c){$('#loading').style.display='';$('#loading').style.opacity=1;try{await loadPack('room')}catch(e){O.theme='sky';save();SEGS.forEach(d=>d());showErr('The playroom files are missing (assets/room.js).');return}}
  applyTheme();genKey='';await waitTex();if(phase==='menu')regen();envFor();hideLoading()}
async function waitTex(){let n;do{n=texWait.length;await Promise.all(texWait)}while(n!==texWait.length)}
function envFor(){if(O.theme==='room'){buildRoomEnv();scene.environment=ENV.room}else{if(!ENV.sky)buildSkyEnv();scene.environment=ENV.sky}}
function hideLoading(){const l=$('#loading');l.style.opacity=0;setTimeout(()=>{l.style.display='none'},500)}

/* ---------- race flow ---------- */
function prepRace(){regen();const nl=namesList(),n=Math.min(100,Math.max(O.count,nl.length)),names=[];for(let i=0;i<n;i++)names.push(nl[i]||L().ball(i+1));
  initRace(TRK,names,{respawn:O.respawn,delay:O.delay,stun:O.stun,order:O.order,rv:O.rv==='off'?0:O.rv==='wild'?2:1});onEvt=evt;onTap=(m,s)=>Snd.tap(m,s);buildMarbles();placeMarbles(1)}
let gridC=null;
function showGrid(){prepRace();const S=TRK.paths[0].S,s=S[8];gridC={ix:s.x+s.ux*.5,iy:s.y+s.uy*.5,iz:s.z+s.uz*.5,tx:s.tx,ty:s.ty,tz:s.tz};
  phase='grid';sel=-1;camMode='free';cam.yaw=Math.atan2(Math.sin(s.h),Math.cos(s.h))+.55;cam.pitch=.42;cam.dist=innerWidth<720?19:13;camSnap=true;
  $('#menu').hidden=true;$('#hud').hidden=true;$('#win').hidden=true;$('#gridBar').hidden=false;gateM.position.y=.35;rankCache=ranking();rankCache.forEach((m,k)=>rankPos.set(m.i,k))}
const SWP=['x','y','z','px','py','pz','sx','sy','sz','progress','bestP','lastY','slot','tx','ty','tz','rx','ry','rz','ux','uy','uz','lat'];
function swapPos(a,b){for(const k of SWP){const t=a[k];a[k]=b[k];b[k]=t}}
function shuffleGrid(){for(let i=M.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));if(i!==j)swapPos(M[i],M[j])}sel=-1}
$('#lineup').addEventListener('click',showGrid);
$('#gShuf').addEventListener('click',shuffleGrid);
$('#gGo').addEventListener('click',()=>startRace(true));
$('#gBack').addEventListener('click',()=>toMenu());
function startRace(fromGrid){Snd.start();clearTimeout(winT);
  const keep=fromGrid===true&&phase==='grid'&&M.length;cam.anchor=null;$('#gridBar').hidden=true;if(!keep)prepRace();
  rankCache=ranking();rankPos=new Map(rankCache.map((m,k)=>[m.i,k]));winner=null;winShown=false;raceEnd=null;snap=null;sel=-1;leaderId=-1;camMode=O.cam;spd=O.speed;paused=false;feedQ=[];paintSpd();paintCam();
  $('#menu').hidden=true;$('#hud').hidden=false;$('#win').hidden=true;$('#feed').innerHTML='';$('#code').textContent=L().mcode(O.seed);$('#tm').textContent=fmt(0);$('#pause').textContent=L().pause;
  try{history.replaceState(null,'','#'+shareCode())}catch(e){}
  gateM.position.y=.35;phase='count';countT=4.2;lastCount=5;camSnap=true;setLb(innerWidth>720&&innerHeight>480);FIRST=false;Portal.start()}
/* a new race is the natural place for a break; Portal decides whether one is due */
const nextRace=f=>Portal.between(f);
$('#go').addEventListener('click',()=>startRace());
$('#again').addEventListener('click',()=>nextRace(()=>startRace()));
$('#fresh').addEventListener('click',()=>nextRace(()=>{O.seed=newSeed();$('#seed').value=O.seed;save();startRace()}));
$('#opts').addEventListener('click',toMenu);$('#toMenu').addEventListener('click',toMenu);
$('#watch').addEventListener('click',()=>{$('#win').hidden=true;Portal.start()});
$('#copyRes').addEventListener('click',async()=>{const b=$('#copyRes'),txt=results().map((m,k)=>`${k+1}. ${m.name} - ${resStat(m)}`).join('\n');try{await navigator.clipboard.writeText(txt);b.textContent=L().resCopied}catch(e){b.textContent=L().copyFail}setTimeout(()=>b.textContent=L().copyRes,1800)});
function toMenu(){clearTimeout(winT);phase='menu';winner=null;Portal.stop();Snd.quiet();cam.anchor=null;$('#gridBar').hidden=true;$('#menu').hidden=false;$('#hud').hidden=true;$('#win').hidden=true;$('#count').hidden=true;$('#labels').innerHTML='';labs=[];M=[];buildMarbles();for(let i=0;i<stunP.length;i+=3)stunP[i+1]=-1e5;stunOn=true;flushStun();regen();camSnap=true}
const camSeg=$('#camSeg');function drawCamSeg(){camSeg.innerHTML=CAMS.map(([v])=>`<button type="button" data-v="${v}">${L().cams[v]}</button>`).join('');paintCam()}
function paintCam(){camSeg.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===camMode)))}
camSeg.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;setCam(b.dataset.v)});
function setCam(v){camMode=v;cam.anchor=null;if(v==='follow'&&sel<0){const r=ranking();sel=r[0]?r[0].i:-1}if(v==='free')initOrbit();paintCam()}
function paintNames(){const b=$('#nameBtn');b.textContent=L().allNames;b.setAttribute('aria-pressed',String(!!O.allNames))}
$('#nameBtn').addEventListener('click',()=>{O.allNames=!O.allNames;save();paintNames()});
function paintSpd(){$('#spd').textContent=spd+'x'}
$('#spd').addEventListener('click',()=>{spd=SPDS[(SPDS.indexOf(spd)+1)%SPDS.length];paintSpd()});
function setPause(p){if(paused===p||phase!=='race'&&phase!=='done')return;paused=p;$('#pause').textContent=paused?L().resume:L().pause;if(p)Portal.stop();else Portal.start()}
$('#pause').addEventListener('click',()=>setPause(!paused));
let lbOpen=false;function setLb(o){lbOpen=o;$('#lbT').setAttribute('aria-expanded',String(o));lbDirty=true}
$('#lbT').addEventListener('click',()=>setLb(!lbOpen));
$('#lbL').addEventListener('click',e=>{const li=e.target.closest('li[data-i]');if(!li)return;sel=+li.dataset.i;cam.anchor=null;camMode='follow';paintCam();lbDirty=true});
/* physical key positions, so WASD also works as ZQSD and on other layouts */
const KEYS=new Set(),MOVK={KeyW:'f',ArrowUp:'f',KeyS:'b',ArrowDown:'b',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r',KeyQ:'d',KeyE:'u',ShiftLeft:'x',ShiftRight:'x'};
addEventListener('keydown',e=>{if(phase==='menu'||(e.target&&e.target.matches&&e.target.matches('input,textarea'))||e.ctrlKey||e.metaKey||e.altKey)return;const k=MOVK[e.code];if(k){KEYS.add(k);if(e.code.startsWith('Arrow'))e.preventDefault()}
  const d=/^(Digit|Numpad)([1-4])$/.exec(e.code);if(d&&phase!=='grid')setCam(CAMS[+d[2]-1][0]);if(e.code==='Space'){e.preventDefault();setPause(!paused)}});
addEventListener('keyup',e=>{const k=MOVK[e.code];if(k)KEYS.delete(k)});addEventListener('blur',()=>KEYS.clear());
document.addEventListener('visibilitychange',()=>{if(document.hidden)Snd.hold(true);else{if(!Portal.busy)Snd.hold(false);last=0}});
function feed(txt){feedQ.push(txt);if(feedQ.length>6)feedQ.shift()}
function pumpFeed(){const now=performance.now();if(!feedQ.length||now-lastFeed<700)return;lastFeed=now;const el=$('#feed'),d=document.createElement('div');d.textContent=feedQ.shift();el.appendChild(d);while(el.children.length>(innerWidth<720||innerHeight<480?2:4))el.firstChild.remove();setTimeout(()=>d.remove(),4500)}
let rankCache=[],rankPos=new Map();
const near=(m,d)=>camera.position.distanceToSquared(tmpA.set(m.x,m.y,m.z))<d*d;
function evt(t,m){const r=rankPos.get(m.i)??99,imp=r<8||m.i===sel;
  if(t==='hit'){if(near(m,50))burst(m.x,m.y+.1,m.z,7,['#ffd9a0','#ffffff','#ffb060'],4.5);Snd.hit(m);return}
  if(t==='jump'){if(near(m,45))burst(m.x,m.y-.3,m.z,8,['#5affa8','#c8ffd9'],4);Snd.jump(m);return}
  if(t==='finish'){if(raceEnd)return;if(m.place<=3)burst(m.x,m.y+.4,m.z,34,['#ffd23f','#ff7a5a','#ffffff'],8);if(m.place===1){winner=m;winT=setTimeout(showWin,900);Snd.win();if(m.i===sel)Portal.happy()}else if(m.place<=5)Snd.beep(880,.12,'triangle',.07);if(m.place<=3||m.i===sel)feed(L().fFin(m.name,m.place));updWin()}
  else if(t==='fall'&&imp)feed(ROPT.respawn?L().fFall(m.name):L().fOut(m.name));
  else if(t==='stun'){Snd.hit(m,1);if(imp)feed(L().fStun(m.name))}}
function fmt(t){const c=Math.floor(t*10+1e-6),mm=Math.floor(c/600),s=(c%600)/10;return mm+':'+(s<10?'0':'')+s.toFixed(1)}
const results=()=>snap||ranking();
function showWin(){if(winShown||!winner||phase==='menu'||phase==='grid')return;winShown=true;drawWinBall(winner.i);$('#wName').textContent=winner.name;$('#wTime').textContent=winner.ftime?L().wTime(fmt(winner.ftime)):'';updWin();$('#win').hidden=false;confetti();Portal.stop()}
function resStat(m){const t=L();return m.st===FIN&&!raceEnd?fmt(m.ftime):m.st===OUT?t.out:t.pct(Math.max(0,Math.round(Math.min(100,(m.progress-14)/(TRK.finishD-14)*100))))}
function updWin(){if(!winner)return;const r=results().filter(m=>m!==winner);
  $('#wList').innerHTML=r.map((m,k)=>`<li><span class="r">${k+2}</span><span class="d" style="${dotBg(m.i)}"></span><span class="n">${esc(m.name)}</span><span class="t">${resStat(m)}</span></li>`).join('')}
/* time is up or everyone fell: freeze the standings so the result can not change afterwards */
function endNoFinish(msg){snap=ranking().map(m=>({...m}));winner=snap[0];raceEnd=msg;phase='done';showWin();$('#wTime').textContent=msg}
/* the winner's own marble, drawn by the game */
function drawWinBall(i){const cv=$('#wBall'),g=cv.getContext('2d'),S=cv.width;g.clearRect(0,0,S,S);if(!MB)return;let rt=null;try{const s=new THREE.Scene();s.environment=scene.environment;const l=new THREE.DirectionalLight(sun.color,sun.intensity);l.position.copy(SUN);s.add(l);const src=MB.geometry,geo=new THREE.SphereGeometry(RAD,64,40);for(const k of['iA','iG','iC1','iC2']){const a=src.attributes[k],n=a.itemSize;geo.setAttribute(k,new THREE.InstancedBufferAttribute(a.array.slice(i*n,i*n+n),n))}geo.attributes.iG.array[3]=0;geo.attributes.iA.array[3]=Math.max(0,geo.attributes.iA.array[3]);
    const im=new THREE.InstancedMesh(geo,marbleMat,1),q=mSkin[i]?new THREE.Quaternion().setFromEuler(new THREE.Euler(.12,.25,0)):M[i].q;const c=new THREE.PerspectiveCamera(26,1,.1,50);const vd=new V3(-.55,.42,.72).normalize();c.position.copy(vd.multiplyScalar(2.45));c.lookAt(0,0,0);if(mSkin[i])q.premultiply(new THREE.Quaternion().setFromUnitVectors(new V3(0,0,1),new V3(-.55,.3,.72).normalize()));im.setMatrixAt(0,new THREE.Matrix4().makeRotationFromQuaternion(q));im.frustumCulled=false;s.add(im);
    rt=new THREE.WebGLRenderTarget(S*2,S*2,{type:THREE.HalfFloatType,samples:Q.msaa});const ca=new THREE.Color(),oa=renderer.getClearAlpha();renderer.getClearColor(ca);renderer.setClearColor(0,0);const se=renderer.shadowMap.enabled;renderer.setRenderTarget(rt);renderer.clear();renderer.render(s,c);renderer.setRenderTarget(null);renderer.setClearColor(ca,oa);
    const W=S*2,b=new Uint16Array(W*W*4);renderer.readRenderTargetPixels(rt,0,0,W,W,b);const id=g.createImageData(S,S),ex=renderer.toneMappingExposure,h=THREE.DataUtils.fromHalfFloat,tm=x=>{x*=ex;return Math.pow(Math.min(1,Math.max(0,(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14))),1/2.2)*255};
    for(let y=0;y<S;y++)for(let x=0;x<S;x++){let r=0,gg=0,bb=0,a=0;for(let v=0;v<2;v++)for(let u=0;u<2;u++){const o=((W-1-(y*2+v))*W+x*2+u)*4,al=b[o+3]?Math.min(1,h(b[o+3])):0;if(al>0){r+=tm(h(b[o]));gg+=tm(h(b[o+1]));bb+=tm(h(b[o+2]));a+=1}}const o=(y*S+x)*4;if(a){id.data[o]=r/a;id.data[o+1]=gg/a;id.data[o+2]=bb/a;id.data[o+3]=a/4*255}}g.putImageData(id,0,0);geo.dispose();im.dispose()}
  catch(e){const r=g.createRadialGradient(S*.36,S*.3,4,S/2,S/2,S/2);r.addColorStop(0,'#fff');r.addColorStop(.3,colors[i]);r.addColorStop(1,'#111');g.fillStyle=r;g.beginPath();g.arc(S/2,S/2,S/2-2,0,6.29);g.fill()}finally{if(rt)rt.dispose()}}

/* ---------- leaderboard ---------- */
let lbDirty=true,lbT=0;
function drawLb(){const r=rankCache,n=lbOpen?r.length:(innerWidth<720||innerHeight<480?3:6),si=r.findIndex(m=>m.i===sel);let h=r.slice(0,n).map((m,k)=>row(m,k)).join('');if(si>=n&&!lbOpen)h+=`<li class="gap">...</li>`+row(r[si],si);
  $('#lbL').innerHTML=h;const c=s=>M.filter(m=>m.st===s).length,fin=c(FIN),t=L();$('#lbN').textContent=fin?t.finN(fin,M.length):(lbOpen?t.collapse:t.all);const fall=c(FALLEN),out=c(OUT);$('#alive').textContent=t.marbles(M.length)+(fall?', '+t.falling(fall):'')+(out?', '+t.outN(out):'')}
function row(m,k){let s='',c='';const now=simT,t=L();if(m.st===FIN){s=k===0?t.sChamp:fmt(m.ftime);c='ok'}else if(m.st===OUT){s=t.sOut;c='bad'}else if(m.st===FALLEN){s=t.sFall(Math.max(0,Math.ceil(m.respAt-now)));c='bad'}else if(now<m.stunUntil){s=t.sStun;c='stun'}else s=Math.max(0,Math.round(Math.min(100,(m.progress-14)/(TRK.finishD-14)*100)))+'%';
  return `<li data-i="${m.i}" class="${m.i===sel?'sel ':''}${m.st===FALLEN||m.st===OUT?'fall':''}"><span class="r">${k+1}</span><span class="d" style="${dotBg(m.i)}"></span><span class="n">${esc(m.name)}</span><span class="s ${c}">${s}</span></li>`}

/* ---------- minimap ---------- */
let miniBase=null,mini={};
function buildMini(tr){const W=280,pad=20,sx=tr.maxX-tr.minX,sz=tr.maxZ-tr.minZ,sc=(W-2*pad)/Math.max(sx,sz,1);mini={sc,ox:pad+((W-2*pad)-sx*sc)/2,oz:pad+((W-2*pad)-sz*sc)/2,tr};
  const c=document.createElement('canvas');c.width=c.height=W;const g=c.getContext('2d');g.lineCap='round';g.lineJoin='round';for(const [lw,st] of[[9,'rgba(0,0,0,.45)'],[5,'rgba(243,241,234,.62)']])for(const P of tr.paths){g.strokeStyle=st;g.lineWidth=lw;g.beginPath();P.S.forEach((s,j)=>{const [x,y]=mp(s.x,s.z);j?g.lineTo(x,y):g.moveTo(x,y)});g.stroke()}
  const f=tr.paths[tr.fin.p].S[tr.fin.j],[fx,fy]=mp(f.x,f.z);g.fillStyle='#111';g.fillRect(fx-8,fy-8,16,16);g.fillStyle='#fff';g.fillRect(fx-7,fy-7,7,7);g.fillRect(fx,fy,7,7);miniBase=c}
function mp(x,z){return[mini.ox+(mini.tr.maxX-x)*mini.sc,mini.oz+(z-mini.tr.minZ)*mini.sc]}
const mctx=$('#mini').getContext('2d');
function drawMini(){if(!miniBase)return;mctx.clearRect(0,0,280,280);mctx.drawImage(miniBase,0,0);for(let k=rankCache.length-1;k>=0;k--){const m=rankCache[k];if(m.st===FALLEN||m.st===OUT)continue;const [x,y]=mp(m.x,m.z),big=k===0||m.i===sel;mctx.fillStyle=colors[m.i];mctx.beginPath();mctx.arc(x,y,big?9:5,0,6.29);mctx.fill();if(big){mctx.strokeStyle=m.i===sel?'#f2b430':'#fff';mctx.lineWidth=3;mctx.stroke()}}}

/* ---------- name tags ---------- */
let labs=[];const _v=new V3();
function drawLabels(){let show=[];if(phase==='menu')return;const on=m=>m.st!==FALLEN&&m.st!==OUT;if(phase==='grid'||O.allNames)show=(phase==='grid'?M:rankCache).filter(on);else{show=rankCache.filter(on).slice(0,3);if(sel>=0&&M[sel]&&!show.includes(M[sel])&&on(M[sel]))show.push(M[sel])}
  while(labs.length<show.length){const d=document.createElement('div');d.className='lab3';$('#labels').appendChild(d);labs.push(d)}const W=innerWidth,H=innerHeight;
  labs.forEach((d,k)=>{const m=show[k];if(!m){d.style.display='none';return}_v.set(m.ix,m.iy+.72,m.iz).project(camera);if(_v.z>1||_v.x<-1.1||_v.x>1.1||_v.y<-1.1||_v.y>1.1){d.style.display='none';return}d.style.display='';
    const rk=phase==='grid'?m.slot+1:rankPos.get(m.i)+1,t=`<b>${rk}</b>${esc(m.name)}`;if(d._t!==t){d.innerHTML=t;d._t=t}d.classList.toggle('me',m.i===sel);d.classList.toggle('sm',phase==='grid'||O.allNames);d.style.transform=`translate(${((_v.x*.5+.5)*W).toFixed(1)}px,${((-_v.y*.5+.5)*H).toFixed(1)}px) translate(-50%,-100%)`})}
/* small floating arrow over the leader and the marble you follow */
const arrowTex=c=>ctex(64,64,g=>{g.fillStyle=c;g.strokeStyle='rgba(0,0,0,.55)';g.lineWidth=5;g.lineJoin='round';g.beginPath();g.moveTo(12,14);g.lineTo(52,14);g.lineTo(32,48);g.closePath();g.stroke();g.fill()});
const mark=c=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:arrowTex(c),depthTest:false,fog:false}));s.material.color.setScalar(1.6);s.scale.set(.42,.42,1);s.renderOrder=6;s.visible=false;scene.add(s);return s};
const leadMark=mark('#f2b430'),selMark=mark('#ff5a48');

/* ---------- camera ---------- */
const cam={pos:new V3(0,20,-20),look:new V3(),dir:new V3(0,0,1),yaw:0,pitch:.5,dist:12};let camSnap=true,menuT=0,lastCount=5;
function initOrbit(){const t=camTargetM();if(!t)return;const d=new V3().subVectors(cam.pos,new V3(t.ix,t.iy,t.iz));cam.dist=Math.min(40,Math.max(3,d.length()));cam.yaw=Math.atan2(d.x,d.z);cam.pitch=Math.asin(Math.max(-.2,Math.min(.95,d.y/cam.dist)))}
function camTargetM(){if(!M.length)return null;if(camMode==='free'&&cam.anchor)return cam.anchor;if(phase==='grid'&&gridC)return gridC;if(winShown&&winner&&!$('#win').hidden)return M[winner.i]||winner;if((camMode==='follow'||camMode==='free')&&sel>=0&&M[sel])return M[sel];return rankCache.find(m=>m.st===RACE||m.st===GHOST)||rankCache[0]}
function spineAt(t){const sp=TRK.spine,f=mod(t,sp.length-1),i=Math.min(sp.length-2,Math.floor(f)),a=sp[i],b=sp[i+1],k=f-i;return{x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,z:a.z+(b.z-a.z)*k,h:a.h+(b.h-a.h)*k}}
let flyHinted=false;
function flyCam(dt){if(phase==='menu'||!M.length)return;const K=k=>KEYS.has(k)?1:0,fz=K('f')-K('b'),fx=K('r')-K('l'),fy=K('u')-K('d');if(!fx&&!fy&&!fz)return;
  if(camMode!=='free'){camMode='free';initOrbit();paintCam()}if(!cam.anchor){const t=camTargetM();if(!t)return;cam.anchor={ix:t.ix,iy:t.iy,iz:t.iz,tx:t.tx||0,ty:0,tz:t.tz||1}}if(!flyHinted){flyHinted=true;feed(L().flyHint)}
  const sp=(10+cam.dist*.9)*(K('x')?2.6:1)*dt,sy=Math.sin(cam.yaw),cy=Math.cos(cam.yaw),A=cam.anchor;A.ix+=(-sy*fz+cy*fx)*sp;A.iz+=(-cy*fz-sy*fx)*sp;A.iy+=fy*sp}
const _d=new V3(),_l=new V3(),_f=new V3(),_tp=new V3();
function updCam(dt){flyCam(dt);const desired=_d,look=_l;let kp=1-Math.exp(-3.2*dt),kl=1-Math.exp(-5.5*dt);
  if(phase==='menu'||!M.length){menuT+=dt*7;const p=spineAt(menuT),q=spineAt(menuT+12),fx=Math.sin(p.h),fz=Math.cos(p.h),sw=Math.sin(menuT*.021);desired.set(p.x-fx*9+Math.cos(p.h)*(6+3*sw),p.y+4.6+1.8*Math.sin(menuT*.013),p.z-fz*9-Math.sin(p.h)*(6+3*sw));look.set(q.x,q.y+.4,q.z);kp=1-Math.exp(-1.5*dt);kl=1-Math.exp(-2*dt)}
  else{const m=camTargetM();if(!m)return;const tp=_tp.set(m.ix,m.iy,m.iz),fh=_f.set(m.tx,0,m.tz);if(fh.lengthSq()<.01)fh.set(0,0,1);fh.normalize();cam.dir.lerp(fh,1-Math.exp(-1.6*dt)).normalize();const d=cam.dir;
    if(phase==='count'){ // sweep from the front of the grid round to the race position
      const s=TRK.paths[0].S[7],k=Math.min(1,Math.max(0,1-(countT-.5)/3.4)),e=k*k*(3-2*k);d.set(Math.sin(s.h),0,Math.cos(s.h));const a=s.h+Math.PI*(.12*(1-e)+e)+(1-e)*.42*(1-e),R=7.2+4.6*e;desired.set(s.x+Math.sin(a)*R,s.y+1.5+4.2*e,s.z+Math.cos(a)*R);look.set(s.x+d.x*2.6*e,s.y+.4+.2*e,s.z+d.z*2.6*e);kp=kl=1-Math.exp(-7*dt)}
    else if(camMode==='free'){desired.set(tp.x+Math.sin(cam.yaw)*Math.cos(cam.pitch)*cam.dist,tp.y+Math.sin(cam.pitch)*cam.dist,tp.z+Math.cos(cam.yaw)*Math.cos(cam.pitch)*cam.dist);look.copy(tp);kp=1-Math.exp(-8*dt);kl=1-Math.exp(-9*dt)}
    else if(camMode==='over'){const racing=rankCache.filter(q=>q.st===RACE||q.st===GHOST),md=racing[Math.floor(racing.length*.6)]||m,spr=Math.min(60,Math.hypot(m.ix-md.ix,m.iy-md.iy,m.iz-md.iz));look.set((m.ix+md.ix)/2,(m.iy+md.iy)/2,(m.iz+md.iz)/2);desired.set(look.x-d.x*(11+spr*.55),look.y+15+spr*.6,look.z-d.z*(11+spr*.55))}
    else{const fo=camMode==='follow',far=fo?6.6:9.2,hh=fo?3.0:4.4;desired.set(tp.x-d.x*far,tp.y+hh,tp.z-d.z*far);look.set(tp.x+d.x*2.6,tp.y+.1,tp.z+d.z*2.6)}}
  if(camSnap){cam.pos.copy(desired);cam.look.copy(look);camSnap=false}else{cam.pos.lerp(desired,kp);cam.look.lerp(look,kl)}camera.position.copy(cam.pos);camera.lookAt(cam.look)}
const ptrs=new Map();let pinch0=0,dragMoved=0;
canvas.addEventListener('pointerdown',e=>{ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});dragMoved=0;if(ptrs.size===2){const [a,b]=[...ptrs.values()];pinch0=Math.hypot(a.x-b.x,a.y-b.y)}try{canvas.setPointerCapture(e.pointerId)}catch(x){}});
canvas.addEventListener('pointermove',e=>{const p=ptrs.get(e.pointerId);if(!p||phase==='menu')return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;dragMoved+=Math.abs(dx)+Math.abs(dy);
  if(ptrs.size===2){const [a,b]=[...ptrs.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch0){if(camMode!=='free'){camMode='free';initOrbit();paintCam()}cam.dist=Math.min(60,Math.max(2.2,cam.dist*pinch0/Math.max(d,1)))}pinch0=d;return}
  if(dragMoved>8){if(camMode!=='free'){camMode='free';initOrbit();paintCam()}cam.yaw-=dx*.008;cam.pitch=Math.min(1.35,Math.max(-.15,cam.pitch+dy*.006))}});
const endP=e=>{const tap=ptrs.size===1&&dragMoved<8;ptrs.delete(e.pointerId);if(ptrs.size<2)pinch0=0;if(tap&&phase!=='menu'&&e.type==='pointerup')pick(e)};
canvas.addEventListener('pointerup',endP);canvas.addEventListener('pointercancel',endP);
canvas.addEventListener('wheel',e=>{if(phase==='menu')return;e.preventDefault();if(camMode!=='free'){camMode='free';initOrbit();paintCam()}cam.dist=Math.min(60,Math.max(2.2,cam.dist*(1+Math.sign(e.deltaY)*.1)))},{passive:false});
function pick(e){const r=canvas.getBoundingClientRect(),i=pickMarble((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1,28/r.height*Math.tan(camera.fov*Math.PI/360)*2);
  if(phase==='grid'){if(i<0)return;if(sel<0||sel===i){sel=sel===i?-1:i}else{swapPos(M[sel],M[i]);sel=-1;Snd.beep(880,.08,'triangle',.06)}return}if(i>=0){sel=i;cam.anchor=null;camMode='follow';paintCam();lbDirty=true}}

/* ---------- confetti ---------- */
const cf=$('#confetti'),cfx=cf.getContext('2d');let parts=[],cfOn=false;
function confetti(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;cf.width=innerWidth;cf.height=innerHeight;parts=[];const cols=['#e5392c','#f2b430','#f3f1ea','#2a5ea8','#58c98a'];for(let i=0;i<200;i++){const s=i%2?1:-1;parts.push({x:innerWidth/2-s*innerWidth*.52,y:innerHeight*.72,vx:s*(5+Math.random()*13),vy:-Math.random()*17-7,r:Math.random()*6.28,vr:(Math.random()-.5)*.34,t:Math.random()*6.28,c:cols[i%cols.length],s:5+Math.random()*6})}cfOn=true}
function stepConf(dt){if(!cfOn)return;const f=Math.min(3,dt*60);cfx.clearRect(0,0,cf.width,cf.height);let alive=0;for(const p of parts){p.vy+=.33*f;p.vx*=Math.pow(.985,f);p.vy*=Math.pow(.985,f);p.x+=p.vx*f;p.y+=p.vy*f;p.r+=p.vr*f;p.t+=.13*f;if(p.y<cf.height+20){alive++;const c=Math.cos(p.t);cfx.save();cfx.translate(p.x,p.y);cfx.rotate(p.r);cfx.fillStyle=p.c;cfx.globalAlpha=.65+.35*Math.abs(c);cfx.fillRect(-p.s/2,-p.s*.3*c,p.s,p.s*.6*c);cfx.restore()}}if(!alive){cfOn=false;cfx.clearRect(0,0,cf.width,cf.height)}}

/* ---------- main loop ---------- */
let acc=0,last=0,uiT=0;
function frame(now){requestAnimationFrame(frame);if(!ready)return;if(!last)last=now;const raw=now-last,fdt=Math.min(.1,Math.max(0,raw/1000));last=now;tick(fdt,now);watchSpeed(raw)}
function tick(fdt,now){let sdt=0;if(Portal.busy)fdt=0;
  if(phase==='count'){countT-=fdt;const n=Math.ceil(countT-.2);if(n!==lastCount&&n>=0&&n<=3){lastCount=n;const el=$('#count');el.hidden=true;void el.offsetWidth;el.hidden=false;el.textContent=n>0?n:L().go2;if(n>0)Snd.beep(520,.16,'square',.05);else Snd.go()}
    if(countT<=.2){phase='race';raceT0=simT;acc=0;setTimeout(()=>{if(phase!=='count')$('#count').hidden=true},800)}}
  if(phase!=='menu'&&M.length&&phase!=='grid'){rankCache=ranking();rankCache.forEach((m,k)=>rankPos.set(m.i,k))}
  if(phase==='race'||phase==='done'){if(gateM.position.y<4.4)gateM.position.y=Math.min(4.4,gateM.position.y+fdt*7);gateM.visible=gateM.position.y<4.3;
    if(!paused){acc+=Math.min(fdt,.05)*spd;let n=0;while(acc>=DT&&n<20){step();acc-=DT;n++;sdt+=DT}if(n>=20)acc=0}
    const lead=rankCache.find(m=>m.st===RACE||m.st===GHOST);if(lead&&lead.i!==leaderId&&phase==='race'&&simT-raceT0>3){if(leaderId>=0)feed(L().fLead(lead.name));leaderId=lead.i}else if(lead&&leaderId<0)leaderId=lead.i;
    if(phase==='race'){const active=M.some(m=>m.st===RACE||m.st===GHOST||m.st===FALLEN);if(!active){phase='done';if(!finCount)endNoFinish(L().noFin)}else if(simT-raceT0>480&&!finCount)endNoFinish(L().timeUp);$('#tm').textContent=fmt(simT-raceT0)}}
  let t=simT;if(phase==='menu'){simT+=fdt;t=simT}else if(phase==='race'||phase==='done'){t=Math.max(0,simT-DT+acc);placeMarbles(Math.min(1,acc/DT))}else placeMarbles(1);
  if(phase!=='menu')syncMarbles(sdt);flushStun();const adt=paused?0:fdt*(phase==='race'||phase==='done'?spd:1);animTrack(adt,t);stepSparks(adt);
  if(phase!=='menu'&&rankCache.length){const l=rankCache.find(m=>m.st===RACE||m.st===GHOST)||rankCache[0];leadMark.visible=!!l&&l.st!==FALLEN&&phase!=='count'&&phase!=='grid';if(l)leadMark.position.set(l.ix,l.iy+.92+Math.sin(now/220)*.05,l.iz);const s=M[sel];selMark.visible=!!s&&(s!==l||phase==='grid')&&s.st!==FALLEN&&s.st!==OUT;if(s)selMark.position.set(s.ix,s.iy+.92,s.iz)}else leadMark.visible=selMark.visible=false;
  updCam(fdt);aimSun(cam.look,camMode==='over'&&phase!=='menu'?46:phase==='menu'?32:24);sky.position.copy(camera.position);
  renderFrame(now,Math.max(3,camera.position.distanceTo(cam.look)));
  if(phase!=='menu'){drawLabels();uiT+=fdt;if(uiT>.25||lbDirty){uiT=0;lbDirty=false;drawLb();drawMini();if(winShown&&!snap&&!$('#win').hidden)updWin()}pumpFeed();Snd.roll(paused||Portal.busy)}
  stepConf(fdt)}

(async()=>{try{if(O.theme==='room')await loadPack('room').catch(()=>{O.theme='sky'});if(O.theme==='sky'||!ASSETS.pano_c)await loadPack('sky');$('#loadT').textContent=L().loading;
  drawCamSeg();pickGfx();applyLang();applyTheme();deckMats();partMats();await Promise.race([document.fonts?Promise.all([document.fonts.load('italic 700 60px "Barlow Condensed"'),document.fonts.load('700 20px "Barlow Condensed"')]).catch(()=>{}):0,new Promise(r=>setTimeout(r,2500))]);
  regen();await waitTex();envFor();window.__ok=1;ready=true;hideLoading();Portal.loaded();setTimeout(warmUp,400)}catch(e){console.error(e);showErr('The game could not start: '+e.message)}})();
requestAnimationFrame(frame);
