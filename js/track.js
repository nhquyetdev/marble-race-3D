/* track.js - builds the 3D track from the generator's data: deck, frame, rails, towers and every trap */
const PP=(s,lat,h=0)=>[s.x+s.rx*lat+s.ux*h,s.y+s.ry*lat+s.uy*h,s.z+s.rz*lat+s.uz*h];
const mod=(a,n)=>((a%n)+n)%n;
/* growing vertex buffer; quads follow the original corner order a,b,c,d */
class Buf{constructor(ex){this.p=[];this.n=[];this.c=[];this.u=[];this.ex=ex;this.e=[]}
  tri3(P,N,c,U,E){for(const i of[0,1,2,1,3,2]){this.p.push(P[i][0],P[i][1],P[i][2]);this.n.push(N[i][0],N[i][1],N[i][2]);if(c)this.c.push(c.r,c.g,c.b);this.u.push(U[i][0],U[i][1]);if(E)this.e.push(...E[i])}}
  geo(){const g=new THREE.BufferGeometry(),f=(k,a,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));f('position',this.p,3);f('normal',this.n,3);f('uv',this.u,2);if(this.c.length)f('color',this.c,3);if(this.e.length)f('aX',this.e,this.ex);return g}}
const nU=s=>[s.ux,s.uy,s.uz],nD=s=>[-s.ux,-s.uy,-s.uz],nR=(s,k)=>[s.rx*k,s.ry*k,s.rz*k],nT=(s,k)=>[s.tx*k,s.ty*k,s.tz*k];

/* ---------- deck materials ---------- */
let TM=null;
const DECK_F={vp:'attribute vec2 aX;varying vec2 vEd;',vm:'vEd=aX;',fp:'varying vec2 vEd;',
  fc:`{float mv=vn3(vec3(vWP.xz*.16,vWP.y*.05))*.6+vn3(vec3(vWP.xz*.55,1.))*.4;diffuseColor.rgb*=.84+.30*mv;float ed=min(vEd.x,vEd.y);float dirt=smoothstep(.42,.0,ed)*(.35+.65*vn3(vec3(vWP.xz*2.3,vWP.y)));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.50,.46,.42),dirt*.75);}`,
  fn:sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <aomap_fragment>','{float ea=mix(.45,1.,smoothstep(-.05,.62,min(vEd.x,vEd.y)));reflectedLight.indirectDiffuse*=ea;reflectedLight.indirectSpecular*=mix(ea,1.,.35);}')}};
function deckMats(){if(TM)return TM;const T=(n,o)=>tex(n,o),A=Q.aniso;
  const mk=(c,n,r,o={},x={})=>std({vertexColors:true,map:T(c,{srgb:true,aniso:A}),normalMap:T(n,{aniso:A}),roughnessMap:r?T(r,{aniso:4}):null,...o},{key:'deck'+(x.key||''),...DECK_F,...x});
  TM={panel:mk('court_c','court_n','court_r',{roughness:1,metalness:0,normalScale:new THREE.Vector2(.55,.55)}),
    wood:mk('wood_c','wood_n','wood_r',{roughness:1.0,metalness:0,normalScale:new THREE.Vector2(.9,.9)}),
    metal:mk('plate_c','plate_n','plate_r',{roughness:1,metalness:1,metalnessMap:T('plate_m'),envMapIntensity:1.05}),
    ice:mk('ice_c','ice_n','ice_r',{roughness:1,metalness:0,envMapIntensity:1.25,normalScale:new THREE.Vector2(.7,.7)},{key:'ice',fn:sh=>{DECK_F.fn(sh);sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>','{float fz=pow(1.-saturate(dot(geometryNormal,geometryViewDir)),4.);outgoingLight+=diffuseColor.rgb*vec3(.10,.22,.28)*uSunC.g*.045*(1.-fz);}\n#include <opaque_fragment>')}}),
    grip:mk('rubber_c','rubber_n',null,{roughness:.82,metalness:0})};
  return TM}
/* turf + ply for the playroom are swapped in by scene-room.js */
const PALS={teal:C('#1c6377'),clay:C('#9b4630'),slate:C('#3b5068'),green:C('#2f6d50'),line:C('#ece8dc'),yel:C('#e0a51c'),kerbR:C('#b5291f'),kerbW:C('#ebe7dd'),ice:C('#ffffff'),rub:C('#26282b'),black:C('#1a1b1d'),white:C('#efece4'),haz:C('#c9302a'),cp:C('#2c9a63'),start:C('#2f3d52'),basin:C('#8f8b83'),water:C('#24505c'),ramp:C('#8c2f45'),wind:C('#2c6f86'),land:C('#2f5a96'),lane:C('#24566a'),wood:C('#ffffff'),metal:C('#ffffff')};
const SECT=['teal','clay','teal','slate','teal','green'];
function mkey(S,j){const a=S[j];if(a.tag==='finish'||a.tag==='cp'||a.tag==='gate'||(S[j-1]&&S[j-1].tag==='finish'))return'panel';if(a.holes||[-2,-1,1,2].some(o=>S[j+o]&&S[j+o].holes))return a.type==='gap'?'metal':'panel';
  if(a.type==='ice')return'ice';if(a.type==='boost'||a.type==='jump')return'grip';const s=a.sec;
  if(s==='bridge')return'wood';if(s==='helix'||s==='piston'||s==='hammer'||s==='cannon'||s==='spinners'||s==='gate')return'metal';if((s==='straight'||s==='slalom'||s==='curve'||s==='doors'||s==='plats'||s==='jumps'||s==='wind')&&a.si%3===1)return'wood';return'panel'}
function toneOf(P,S,j){const a=S[j];switch(a.type){case'start':return PALS.start;case'basin':return PALS.basin;case'water':return PALS.water;case'ramp':return PALS.ramp;case'wind':return PALS.wind}if(P.kind==='land'&&j<14)return PALS.land;if(P.kind==='lane')return PALS.lane;return PALS[SECT[a.si%SECT.length]]}
function qcol(P,S,j,lat,w,key,band){const a=S[j],nh=a.holes||[-2,-1,1,2].some(o=>S[j+o]&&S[j+o].holes);
  if(a.tag==='finish'||(S[j-1]&&S[j-1].tag==='finish'))return (Math.floor((lat+w)/.62)+j)%2?PALS.black:PALS.white;
  if(a.tag==='cp')return PALS.cp;if(a.tag==='gate')return PALS.white;
  if(nh&&a.type!=='gap')return (Math.floor((lat+w)/.68)+j)%2?PALS.haz:PALS.white;
  if(key==='ice')return PALS.ice;if(key==='grip')return PALS.rub;
  if(band===2&&key!=='wood'&&key!=='metal'){if(a.type!=='basin'&&Math.abs(a.dh)>.01)return mod(Math.floor(a.d),2)?PALS.kerbW:PALS.kerbR;return a.door>=0?PALS.yel:PALS.line}
  if(band>0&&(key==='metal'||a.door>=0))return PALS.yel;
  if(key==='wood')return PALS.wood;if(key==='metal')return PALS.metal;return toneOf(P,S,j)}

/* ---------- shared part materials ---------- */
let PM=null;
function partMats(){if(PM)return PM;GU.uGrunge.value=tex('grunge');
  const mw=(o={})=>std({map:tex('wood_c',{srgb:true}),normalMap:tex('wood_n'),roughnessMap:tex('wood_r'),roughness:1,...o},{key:'w'});
  PM={steel:part('#9aa1a7',{m:.92,r:.36,w:.45,e:.6}),dark:part('#2c3238',{m:.5,r:.46,w:.6}),frame:part('#39434c',{m:.45,r:.5,w:.5,e:.4}),chrome:part('#e2e5e7',{m:1,r:.09,w:.18,chip:1}),haz:part('#dba20c',{c2:'#1b1c1e',f:1.15,r:.42,w:.7}),hazS:part('#dba20c',{c2:'#1b1c1e',f:2.4,r:.42,w:.6}),
    red:part('#b4232a',{c2:'#e9e4d8',f:.9,r:.38,w:.6}),redP:part('#b4232a',{r:.36,w:.6}),orange:part('#d25a17',{r:.4,w:.65}),blue:part('#22579b',{r:.4,w:.55}),white:part('#e6e2d8',{r:.42,w:.5}),yel:part('#dba20c',{r:.4,w:.55}),rubber:part('#1b1c1e',{r:.78,w:.25,chip:0}),
    rail:part('#c4342c',{r:.33,w:.35,m:.1}),fabric:part('#2a9a60',{r:.72,w:.15,chip:0,e:0}),iron:part('#34373b',{m:.82,r:.5,w:.4}),wood:mw(),woodD:mw({color:'#8d6b4d'}),
    led:new THREE.MeshBasicMaterial({color:new THREE.Color(7,2.3,.5)}),ledR:new THREE.MeshBasicMaterial({color:new THREE.Color(6,.5,.35)}),ledG:new THREE.MeshBasicMaterial({color:new THREE.Color(.6,5,1.6)}),ledW:new THREE.MeshBasicMaterial({color:new THREE.Color(4.5,4.2,3.6)})};
  for(const k in PM){KEEP.add(PM[k]);PM[k].userData.pk=k}return PM}
const matGlass=patch(new THREE.MeshStandardMaterial({color:'#cfe6e4',roughness:.05,metalness:0,transparent:true,opacity:.10,side:THREE.DoubleSide,depthWrite:false,envMapIntensity:1.1}),{key:'glass',vp:'attribute vec2 aX;varying vec2 vEd;',vm:'vEd=aX;',fp:'varying vec2 vEd;',
  fn:sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`float fr=.04+.96*pow(1.-saturate(abs(dot(geometryNormal,geometryViewDir))),5.);float ed=smoothstep(.030,.012,min(abs(fract(vEd.x*.5+.5)-.5)*2.,min(vEd.y,1.)));float al=clamp(opacity*.8+fr*.26+ed*.30,0.,1.);
    gl_FragColor=vec4(totalDiffuse*(opacity*.6+ed*.6)+totalSpecular*.34+ed*vec3(.04,.10,.085),al);`).replace('#include <premultiplied_alpha_fragment>','')}});
matGlass.blending=THREE.CustomBlending;matGlass.blendSrc=THREE.OneFactor;matGlass.blendDst=THREE.OneMinusSrcAlphaFactor;KEEP.add(matGlass);

/* ---------- geometry helpers ---------- */
const GC=new Map();const gc=(k,f)=>{let g=GC.get(k);if(!g)GC.set(k,g=f());return g};
const RB=(w,h,d,r=.035)=>gc('b'+[w,h,d,r].map(v=>v.toFixed(3)),()=>{r=Math.min(r,w*.45,h*.45,d*.45);return new THREE.RoundedBoxGeometry(w,h,d,Math.max(w,h,d)>1.6&&Math.min(w,h,d)>.5?2:1,r)});
const CY=(a,b,h,s=20,o=false)=>gc('c'+[a,b,h,s,o],()=>new THREE.CylinderGeometry(a,b,h,s,1,o));
/* turned part from [radius,height] points; a repeated point keeps the edge crisp */
const LA=(k,pts,s=28)=>gc('l'+k+s,()=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(Math.max(p[0],1e-4),p[1])),s));
/* box with wood boards at real scale */
function woodBox(w,h,d,ox=0){return gc('w'+[w,h,d,ox].map(v=>v.toFixed(3)),()=>{const g=new THREE.RoundedBoxGeometry(w,h,d,1,Math.min(.03,w*.4,h*.4,d*.4)),p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;for(let i=0;i<p.count;i++){const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i)),x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(ax>ay&&ax>az)u.setXY(i,z*.32+ox,y*.32+ox);else if(ay>az)u.setXY(i,x*.32+ox,z*.32+ox);else u.setXY(i,x*.32+ox,y*.32+ox)}return g})}
/* square lattice beam along +y, from 0 to len */
function lattice(len,w,step,t){const L=[],bx=(x0,y0,z0,x1,y1,z1,th)=>{const a=new V3(x0,y0,z0),b=new V3(x1,y1,z1),l=a.distanceTo(b),g=new THREE.BoxGeometry(th,l,th);g.translate(0,l/2,0);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0,1,0),b.clone().sub(a).normalize()));g.translate(x0,y0,z0);L.push(g)};const h=w/2,c=[[-h,-h],[h,-h],[h,h],[-h,h]];
  for(const [x,z] of c)bx(x,0,z,x,len,z,t);const n=Math.max(1,Math.round(len/step)),s=len/n;for(let i=0;i<n;i++)for(let k=0;k<4;k++){const a=c[k],b=c[(k+1)%4];if((i+k)%2)bx(a[0],i*s,a[1],b[0],(i+1)*s,b[1],t*.62);else bx(b[0],i*s,b[1],a[0],(i+1)*s,a[1],t*.62);if(i)bx(a[0],i*s,a[1],b[0],i*s,b[1],t*.55)}
  const g=THREE.mergeGeometries(L.map(q=>q.toNonIndexed()));L.forEach(q=>q.dispose());return g}
function basisQ(s){const r=new V3(s.rx,s.ry,s.rz),u=new V3(s.ux,s.uy,s.uz),z=new V3().crossVectors(r,u);return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(r,u,z))}
function disposeG(g){g.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)o.geometry.dispose();if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{if(KEEP.has(m))return;for(const k of['map','emissiveMap'])if(m[k]&&!KEEP.has(m[k]))m[k].dispose();m.dispose()})}})}
const UPV=new V3(0,1,0);
function inst(geom,mat,list,fn){if(!list.length)return null;const im=new THREE.InstancedMesh(geom,mat,list.length),m4=new THREE.Matrix4();list.forEach((it,i)=>{fn(it,m4,i);im.setMatrixAt(i,m4)});im.frustumCulled=false;return im}
/* static parts are welded into one mesh per material: hundreds of parts, a handful of draw calls */
const WELD=new Map();
function weld(root){root.updateMatrixWorld(true);const B=new Map(),rm=[];root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!o.userData.st||Array.isArray(o.material))return;let k=o.material;const id=k.uuid+(o.castShadow?1:0);if(!B.has(id))B.set(id,{m:k,cs:o.castShadow,l:[]});B.get(id).l.push(o);rm.push(o)});
  for(const {m,cs,l} of B.values()){const gs=l.map(o=>{let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);if(!g.attributes.uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
      if(m.userData.pk){const e=o.matrixWorld.elements,sx=Math.hypot(e[0],e[1],e[2]),sy=Math.hypot(e[4],e[5],e[6]),sz=Math.hypot(e[8],e[9],e[10]),p=g.attributes.position.clone(),n=g.attributes.normal.clone();for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)*sx+(l.indexOf(o)%7)*.37,p.getY(i)*sy,p.getZ(i)*sz);g.setAttribute('aOP',p);g.setAttribute('aON',n)}
      g.applyMatrix4(o.matrixWorld);return g});
    const g=THREE.mergeGeometries(gs);gs.forEach(x=>x.dispose());if(!g)continue;let wm=m;if(m.userData.pk&&m.isMeshStandardMaterial&&!m.map){wm=WELD.get(m);if(!wm){wm=m.clone();const b=m.onBeforeCompile;wm.onBeforeCompile=sh=>{b(sh);sh.vertexShader=sh.vertexShader.replace('varying vec3 vOPos,vONor;','attribute vec3 aOP,aON;varying vec3 vOPos,vONor;').replace('vOPos=position*sc;vONor=normal/sc;','vOPos=aOP;vONor=aON;')};const ck=m.customProgramCacheKey();wm.customProgramCacheKey=()=>ck+'W';KEEP.add(wm);WELD.set(m,wm)}}
    const me=new THREE.Mesh(g,wm);me.castShadow=cs;me.receiveShadow=true;root.add(me)}
  rm.forEach(o=>o.parent.remove(o))}
/* add(mesh) shortcuts: S = static (welded), D = moving */
function mesh(g,m,x=0,y=0,z=0,cs=true){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=cs;o.receiveShadow=true;return o}
const stat=o=>{o.userData.st=1;return o};

/* ---------- signs ---------- */
function signTex(kind,txt){return ctex(1024,192,(g,w,h)=>{const f='"Barlow Condensed","Arial Narrow",sans-serif';
  if(kind==='finish'){g.fillStyle='#141517';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=32)for(let y=0;y<h;y+=32)if(((x+y)/32)%2===0){g.fillStyle='#ece8de';if(x<200||x>=w-200)g.fillRect(x,y,32,32)}}
  else if(kind==='start'){const r=g.createLinearGradient(0,0,w,0);r.addColorStop(0,'#1a2f63');r.addColorStop(.5,'#24499c');r.addColorStop(1,'#1a2f63');g.fillStyle=r;g.fillRect(0,0,w,h);g.fillStyle='#e8453c';for(const s of[0,1]){g.save();if(s){g.translate(w,0);g.scale(-1,1)}for(let k=0;k<3;k++){g.beginPath();const x=30+k*54;g.moveTo(x,0);g.lineTo(x+30,0);g.lineTo(x+90,h);g.lineTo(x+60,h);g.fill()}g.restore()}}
  else{g.fillStyle='#1d7d4b';g.fillRect(0,0,w,h);g.fillStyle='rgba(255,255,255,.14)';g.fillRect(0,0,w,14);g.fillRect(0,h-14,w,14)}
  g.fillStyle='#fbf8f0';g.font=`italic 700 ${kind==='cp'?104:138}px ${f}`;g.textAlign='center';g.textBaseline='middle';g.fillText(txt,w/2,h/2+8,w*(kind==='finish'?.56:.72))})}
function gantry(s,kind,txt,hgt){const P=partMats(),g=new THREE.Group(),w=s.w+.62;g.position.set(s.x,s.y,s.z);g.quaternion.copy(basisQ(s));
  const col=gc('lat'+hgt.toFixed(2),()=>lattice(hgt+.42,.42,.55,.055)),bm=gc('latb'+w.toFixed(2),()=>lattice(2*w+.42,.42,.55,.055));
  for(const sg of[-1,1]){g.add(stat(mesh(col,P.steel,sg*w,0,0)));g.add(stat(mesh(RB(.72,.10,.72,.02),P.dark,sg*w,.05,0)))}
  const b=mesh(bm,P.steel,w+.21,hgt+.21,0);b.rotation.z=Math.PI/2;g.add(stat(b));
  const bw=Math.min(2*w-.3,8.2),bh=bw*192/1024,t=signTex(kind,txt);const fm=patch(new THREE.MeshStandardMaterial({map:t,emissiveMap:t,emissive:'#ffffff',emissiveIntensity:.55,roughness:.5}),{key:'sign'});
  g.add(stat(mesh(RB(bw+.16,bh+.16,.14,.04),P.dark,0,hgt+.52+bh/2,0)));for(const z of[.075,-.075]){const p=mesh(new THREE.PlaneGeometry(bw,bh),fm,0,hgt+.52+bh/2,z,false);if(z<0)p.rotation.y=Math.PI;g.add(p)}
  for(const x of[-.36,-.12,.12,.36]){const l=mesh(RB(.30,.16,.22,.04),P.dark,x*2*w,hgt-.10,.12);l.rotation.x=.5;g.add(stat(l));const e=mesh(new THREE.PlaneGeometry(.22,.10),P.ledW,x*2*w,hgt-.15,.245,false);e.rotation.x=.5;g.add(stat(e))}return g}
/* air-filled checkpoint arch, as at road races */
let cpMats=[];
function airArch(s,n){const P=partMats(),g=new THREE.Group(),w=s.w+.66,H=5.5,R=.33;g.position.set(s.x,s.y,s.z);g.quaternion.copy(basisQ(s));const c=new THREE.CurvePath(),k=.95,L=(a,b)=>new THREE.LineCurve3(new V3(...a),new V3(...b)),Bz=(a,b,d)=>new THREE.QuadraticBezierCurve3(new V3(...a),new V3(...b),new V3(...d));
  c.add(L([-w,0,0],[-w,H-k,0]));c.add(Bz([-w,H-k,0],[-w,H,0],[-w+k,H,0]));c.add(L([-w+k,H,0],[w-k,H,0]));c.add(Bz([w-k,H,0],[w,H,0],[w,H-k,0]));c.add(L([w,H-k,0],[w,0,0]));
  const N=132,rs=18,geo=new THREE.TubeGeometry(c,N,R,rs,false),p=geo.attributes.position,nr=geo.attributes.normal;for(let i=0;i<=N;i++){const d=Math.abs(((i/N*9)%1)-.5)*2,sq=1-.10*Math.pow(d,10);for(let j=0;j<=rs;j++){const q=i*(rs+1)+j,m=1-sq;p.setXYZ(q,p.getX(q)-nr.getX(q)*R*m,p.getY(q)-nr.getY(q)*R*m,p.getZ(q)-nr.getZ(q)*R*m)}}geo.computeVertexNormals();
  g.add(stat(mesh(geo,P.fabric)));for(const sg of[-1,1])g.add(stat(mesh(CY(.42,.46,.12,18),P.dark,sg*w,.06,0)));
  const t=signTex('cp',L_().cpN(n)),bw=Math.min(2*w-1.6,4.6),fm=patch(new THREE.MeshStandardMaterial({map:t,emissiveMap:t,emissive:'#ffffff',emissiveIntensity:.35,roughness:.7}),{key:'sign'});for(const z of[R+.015,-R-.015]){const q=mesh(new THREE.PlaneGeometry(bw,bw*192/1024*.62),fm,0,H,z,false);if(z<0)q.rotation.y=Math.PI;g.add(q)}return g}
const L_=()=>L();
