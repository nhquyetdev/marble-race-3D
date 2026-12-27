/* marbles.js - up to 100 glass, stone and steel marbles drawn in one go.
   Every marble is traced as a perfect ball: light bends into the glass, meets the pattern inside and leaves on the far side. */
const MGL=`
flat varying vec4 vA;flat varying vec3 vC1,vC2;flat varying vec4 vG;flat varying vec3 vCe;flat varying mat3 vR;
uniform sampler2D uSkin;vec3 vCo,vUo,vLo,vP;float gFw;
vec3 gP,gT,gE,gQ,gTint,gI;vec4 gCol;float gRough,gMetal,gGlass,gSss,gTm,gVis;vec3 gS;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void put(inout vec4 a,vec3 c,float d,vec3 q,inout vec3 qa){float k=(1.-exp(-d))*(1.-a.a);a.rgb+=c*k;a.a+=k;qa+=q*k;}
void marble(){
 mat3 mI=transpose(mat3(viewMatrix))*vR;vCo=(cameraPosition-vCe)*mI*2.;vUo=vec3(0.,1.,0.)*mI;vLo=uSunD*mI;vP=(vWP-vCe)*mI*2.;
 gI=normalize(vP-vCo);float b=dot(vCo,gI),D=b*b-dot(vCo,vCo)+1.;gP=D>0.?normalize(vCo+gI*(-b-sqrt(D))):normalize(vP-gI*dot(vP,gI)*1.002);
 gT=refract(gI,gP,.6667);gTm=max(-2.*dot(gP,gT),.02);gE=normalize(gP+gT*gTm);gFw=length(fwidth(gP));
 float st=vA.x,sd=vA.y;gTint=vec3(1.);gCol=vec4(0.);gRough=.05;gMetal=0.;gGlass=0.;gSss=.45;gQ=gP;vec3 q2=normalize(gP+gT*.17);vec4 ac=vec4(0.);vec3 qa=vec3(0.);
 
 if(st<.5){ // cat's eye: twisted coloured vanes in clear glass (exact crossings, so no grain)
  gGlass=1.;gTint=mix(vec3(.94,.98,.97),vC1,.12);float n=3.+floor(fract(sd*7.31)*3.),tw=1.1+fract(sd*3.17)*1.5;float ds=gTm/float(MST),d0=0.,c0=0.;{float a=(atan(gP.y,gP.x)+gP.z*tw)*n;d0=length(gP.xy)*sin(a)/n;c0=cos(a);}
  for(int i=1;i<=MST;i++){vec3 q=gP+gT*(ds*float(i));float a=(atan(q.y,q.x)+q.z*tw)*n,d1=length(q.xy)*sin(a)/n,c1=cos(a);
   if(c0+c1>0.){float th=.050,dd=d1-d0,cv=abs(dd)>1e-4?abs((clamp(d1,-th,th)-clamp(d0,-th,th))/dd):step(abs(d1),th);vec3 qm=gP+gT*(ds*(float(i)-.5));float core=smoothstep(.17,.09,length(qm.xy))*smoothstep(.74,.60,abs(qm.z));cv=max(cv,core);if(cv>0.){float u=(atan(qm.y,qm.x)+qm.z*tw)*n*.15915494,R=length(vec3(qm.xy,qm.z*.90)),e=smoothstep(.83,.70,R);vec3 c=mod(floor(u+.5),2.)<.5?vC1:vC2;c=mix(mix(c,vC1,core),vec3(.80,.79,.74),smoothstep(.62,.78,R)*.5);put(ac,c,cv*e*ds*34.,qm,qa);}}
   d0=d1;c0=c1;}
  if(ac.a>.01)ac.rgb*=.70+.5*vn3(qa/ac.a*5.+sd*9.);
 }else if(st<1.5){ // ribbon core with fine white threads near the surface
  gGlass=1.;gTint=vec3(.95,.98,.98);float tw=2.+fract(sd*5.7)*1.4;vec4 hit=vec4(9.);{float B=dot(gP,gT),K=dot(gP,gP)-.7225,d=B*B-K;if(d>0.){d=sqrt(d);hit.x=-B-d;hit.w=-B+d;}vec3 k=vec3(2.38,2.38,1.09),o=gP*k,g=gT*k;float Aq=dot(g,g),Bq=dot(o,g),Kq=dot(o,o)-1.;d=Bq*Bq-Aq*Kq;if(d>0.){d=sqrt(d);hit.y=(-Bq-d)/Aq;hit.z=(-Bq+d)/Aq;}}
  for(int i=0;i<4;i++){float h=hit[i];if(h>8.)continue;vec3 q=gP+gT*h;float a=atan(q.y,q.x);if(i==0||i==3){float u=(a+q.z*tw*.8)*.15915494*14.,w=length(q.xy)*.449,d=abs(fract(u)-.5)*w,px=gFw*.6+.004;put(ac,vec3(.88,.88,.85),smoothstep(.016+px,.016-px*.3,d)*step(.43,fract(u/7.))*3.,q,qa);}
   else{float u=(a+q.z*tw)*.15915494*6.,f=fract(u),k=mod(floor(u),3.),px=gFw*1.4+.02;put(ac,(k<.5?vC1:k<1.5?vC2:vec3(.80,.79,.74)),smoothstep(0.,px,f-.10)*smoothstep(0.,px,.94-f)*4.,q,qa);}}
 }else if(st<2.5){ // corkscrew: opaque glass with a spiral of two colours
  float a=atan(q2.y,q2.x)*.15915494+q2.z*(.75+fract(sd*2.3)*.5)*(fract(sd*9.1)<.5?1.:-1.)+.035*vn3(q2*3.+sd*9.);float f=fract(a),w=.012+gFw*.35;float w1=.34+.12*fract(sd*4.4);
  float A=smoothstep(0.,w,f)*smoothstep(w1+w,w1,f),B=smoothstep(w1,w1+w,f)*smoothstep(w1+.20+w,w1+.20,f);vec3 c=mix(vec3(.80,.78,.72),vC1,A);c=mix(c,vC2,B);c*=.93+.14*vn3(vec3(q2.xy*rot2(q2.z*4.),q2.z)*9.);gCol=vec4(c,1.);
 }else if(st<3.5){ // peppermint panels
  float a=atan(q2.y,q2.x)*.15915494+q2.z*.16,n=4.,f=fract(a*n),w=.02+gFw*n*.2/max(length(q2.xy),.08);float A=smoothstep(0.,w,f)*smoothstep(.5+w,.5,f);vec3 c=mix(vec3(.82,.80,.75),vC1,A);c=mix(c,vC2,smoothstep(.945,.96,abs(q2.z)));c*=.95+.10*vn3(q2*7.);gCol=vec4(c,1.);
 }else if(st<4.5){ // night glass: nebula and copper sparkles
  vec3 c=vec3(0.);for(int i=0;i<3;i++){vec3 q=gP+gT*gTm*(.08+.24*float(i));float n=vn3(q*2.3+sd*17.)*.6+vn3(q*5.1+sd*7.)*.4;c+=mix(vC1,vC2,smoothstep(.35,.7,vn3(q*1.9+sd*31.)))*pow(smoothstep(.42,.85,n),1.6)*(.75-.2*float(i));
    vec3 g=q*15.,ic=floor(g),fc=fract(g)-.5;float h=h13(ic+sd*91.);c+=vec3(1.,.86,.62)*step(.83,h)*smoothstep(.20,.03,length(fc))*(.4+1.6*pow(h13(ic*1.7+floor(vUo*6.)),3.));}
  gCol=vec4(vC1*.035+c*.85,1.);gSss=.15;
 }else if(st<5.5){ // banded agate
  float w=vn3(q2*2.1+sd*13.)*1.2+vn3(q2*4.6+sd*5.)*.5+vn3(q2*11.+sd)*.12,f=q2.z*1.25+w*1.05,s=sin(f*13.),t=sin(f*31.+1.);vec3 dk=vC1*vC1*.55,c=mix(dk,vC1,smoothstep(-.8,.5,s));c=mix(c,vec3(.93,.90,.84),smoothstep(.45,.95,s)*.85);c=mix(c,vC2,smoothstep(.65,.98,t)*.45*smoothstep(.09,.03,gFw));gCol=vec4(c,1.);gSss=.55;gRough=.07;
 }else if(st<6.5){ // onionskin: stretched flecks under clear glass
  vec3 q=normalize(gP+gT*.26);float fw=gFw*1.1,a=q.z*2.0;q.xy=q.xy*rot2(a);float n=vn3(vec3(q.xy*4.2,q.z*1.5)+sd*11.),m=vn3(vec3(q.xy*8.5,q.z*2.4)+sd*3.),w1=.035+fw*3.2,w2=.035+fw*6.5;vec3 c=mix(vC1,vC2,smoothstep(.52-w1,.52+w1,n));c=mix(c,vec3(.84,.82,.77),smoothstep(.63-w2,.63+w2,m)*smoothstep(.16,.05,fw));c=mix(c,vC1*.35,smoothstep(.33+w2,.33-w2,m)*.7);gCol=vec4(c,1.);gSss=.6;
 }else if(st<7.5){ // coloured clear glass with air bubbles
  gGlass=1.;gTint=pow(mix(vec3(1.),vC1,.86),vec3(gTm*.62));for(int i=0;i<7;i++){float fi=float(i)+sd*37.;vec3 bc=(vec3(h13(vec3(fi,1.3,2.1)),h13(vec3(fi,7.7,3.1)),h13(vec3(fi,2.9,9.4)))-.5)*1.15;float br=.035+.075*h13(vec3(fi,5.5,1.7));vec3 o=gP-bc;float bb=dot(o,gT),dd=dot(o,o)-bb*bb;if(bb<0.&&dd<br*br){float e=sqrt(dd)/br;put(ac,mix(vec3(.90),gTint*.12,smoothstep(.55,.97,e)),mix(.35,2.2,smoothstep(.45,1.,e)),bc,qa);}}
 }else if(st<8.5){ // steel, brass, copper
  float n=vn3(q2*3.+sd*7.),s=smoothstep(.80,.95,vn3(vec3(gP.x*2.,gP.y*60.,gP.z*2.)+sd))+smoothstep(.82,.95,vn3(vec3(gP.x*55.,gP.y*3.,gP.z*3.)+sd*3.));gMetal=1.;gCol=vec4(mix(vec3(.90,.89,.87),vC1*1.15,.66)*(.94+.08*n),1.);gRough=.10+.10*n+.16*s;
 }else if(st<9.5){ // pearl
  float n=vn3(q2*2.2+sd*5.)*.65+vn3(q2*5.+sd*3.)*.35,f=1.-abs(dot(gP,gI));vec3 ba=mix(vC1,vec3(.94,.92,.88),.42+.25*n),ir=.5+.5*cos(6.2831*(vec3(0.,.33,.67)+f*1.05+n*.7));gCol=vec4(mix(ba,ba*(.45+1.25*ir),.42),1.);gSss=.75;gRough=.11;
 }else{ // flag or photo printed under the glass, readable from both sides
  vec3 q=q2.z<0.?vec3(-q2.x,q2.y,-q2.z):q2;float lon=atan(q.x,q.z),lat=asin(clamp(q.y,-1.,1.)),ph=vA.w;vec2 uv=vec2(ph>.5?lon/2.0944:lon/3.14159,lat/2.0944)+.5;float ins=step(0.,uv.y)*step(uv.y,1.)*step(0.,uv.x)*step(uv.x,1.);
  float ce=vA.z,lod=log2(max(gFw*150.,1.));vec2 cu=(vec2(mod(ce,10.),9.-floor(ce*.1+.001))+clamp(uv,.012,.988))*.1;vec3 c=textureLod(uSkin,cu,min(lod,3.)).rgb;float ed=ph>.5?max(abs(uv.x-.5),abs(uv.y-.5)):abs(uv.y-.5);vec3 cap=mix(vec3(.93,.92,.89),vC1,smoothstep(.535,.545,ed));gCol=vec4(mix(cap,c,ins),1.);gSss=.35;
 }
 if(gGlass>.5){gCol=ac;gQ=ac.a>.01?qa/ac.a:gP;}
}`;
const MCOMP=`
 {vec3 upV=normalize(vR*vUo);vec3 ambU=getIBLIrradiance(upV)*.3183,amb=iblIrradiance*.3183;float dUp=dot(gP,vUo);
  vec3 deck=vG.rgb*(uSunC*.3183*max(uSunD.y,0.)*(.35+.65*gVis)+ambU);
  float ao=mix(1.,.30+.70*smoothstep(-1.,.35,dUp),vG.a);amb=mix(amb,deck,smoothstep(.2,-1.,dUp)*vG.a*.85)*ao;vec3 col;
  if(gGlass>.5){vec3 O=refract(gT,-gE,1.5);if(dot(O,O)<.01)O=reflect(gT,-gE);
   vec3 Ov=normalize(vR*O);vec3 bg=textureCubeUV(envMap,inverseTransformDirection(Ov,viewMatrix),.04).rgb*envMapIntensity;float dn=dot(O,vUo);bg=mix(bg,deck*(.75+.5*smoothstep(-.1,-.9,dn)),smoothstep(.16,-.12,dn)*vG.a);
   float ca=max(dot(gE,-vLo),0.);bg+=gS*(pow(ca,5.)*.10+pow(ca,26.)*.45);
   float wl=.5+.5*dot(gQ,vLo);col=gCol.rgb*.88*(gS*.3183*(.28+.95*wl*wl)+mix(amb,ambU,.5))+(1.-gCol.a)*gTint*bg;}
  else{float nl=dot(gP,vLo),w=mix(max(nl,0.),pow(clamp((nl+.45)/1.45,0.,1.),1.4),gSss);col=gCol.rgb*(1.-gMetal)*(gS*.3183*w+amb+gS*gSss*.05*pow(max(-nl,0.),2.));}
  reflectedLight.directDiffuse=vec3(0.);reflectedLight.indirectDiffuse=col;reflectedLight.indirectSpecular*=mix(1.,.55+.45*smoothstep(-.9,.1,dUp),vG.a);}`;
const marbleMat=new THREE.MeshStandardMaterial({color:'#fff',roughness:.05,metalness:0,envMapIntensity:1});
marbleMat.alphaToCoverage=true;marbleMat.fog=false;marbleMat.defines={...(marbleMat.defines||{}),MST:12};KEEP.add(marbleMat);
const skinCv=document.createElement('canvas');skinCv.width=skinCv.height=2040;const skinG=skinCv.getContext('2d');const skinTexA=new THREE.CanvasTexture(skinCv);skinTexA.colorSpace=THREE.SRGBColorSpace;KEEP.add(skinTexA);
const MU={uSkin:{value:skinTexA}};
marbleMat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,GU,MU);
  sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
   attribute vec4 iA,iG;attribute vec3 iC1,iC2;uniform vec3 uSunD;varying vec3 vWP;flat varying vec4 vA;flat varying vec3 vC1,vC2;flat varying vec4 vG;flat varying vec3 vCe;flat varying mat3 vR;`)
   .replace('#include <fog_vertex>',`mat3 mI=mat3(instanceMatrix);vCe=instanceMatrix[3].xyz;vWP=(instanceMatrix*vec4(transformed,1.)).xyz;vA=iA;vC1=iC1;vC2=iC2;vG=iG;vR=mat3(viewMatrix)*mI;`);
  let lb=THREE.ShaderChunk.lights_fragment_begin,ix=lb.indexOf('#if ( NUM_DIR_LIGHTS > 0 )');
  lb=lb.slice(0,ix)+lb.slice(ix).replace('vDirectionalShadowCoord[ i ]','gSC').replace('RE_Direct( directLight,','directLight.color*=winMask(vWP);gS=directLight.color;RE_Direct( directLight,');
  const lm=THREE.ShaderChunk.lights_fragment_maps.replace(/radiance \+= getIBLRadiance\( geometryViewDir, geometryNormal, material\.roughness \);/,`{vec3 rv=reflect(-geometryViewDir,geometryNormal);float rk=smoothstep(.10,-.35,dot(rv,normalize(vR*vUo)))*vG.a;vec3 dk=vG.rgb*(uSunC*.3183*max(uSunD.y,0.)*(.35+.65*gVis)+getIBLIrradiance(normalize(vR*vUo))*.3183);radiance+=mix(getIBLRadiance(geometryViewDir,geometryNormal,material.roughness),dk,rk);}`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;'+SKYGL+'mat2 rot2(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}\n#if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0\nuniform mat4 directionalShadowMatrix[NUM_DIR_LIGHT_SHADOWS];\n#endif\n'+MGL)
   .replace('#include <color_fragment>','marble();diffuseColor.rgb=gMetal>.5?gCol.rgb:vec3(0.);')
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=gRough;').replace('#include <metalnessmap_fragment>','float metalnessFactor=gMetal;')
   .replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vR*gP);vec3 nonPerturbedNormal=normal;').replace('#include <normal_fragment_maps>','')
   .replace('#include <lights_fragment_begin>',`gS=uSunC;gVis=1.;vec3 pS=vWP+uSunD*(.56-dot(vWP-vCe,uSunD));
     #if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
     vec4 gSC=directionalShadowMatrix[0]*vec4(pS,1.);
     #endif
     `+lb+'\ngVis=clamp(gS.g/max(uSunC.g,1e-3),0.,1.);').replace('#include <lights_fragment_maps>',lm)
   .replace('#include <aomap_fragment>',MCOMP)
   .replace('#include <tonemapping_fragment>','gl_FragColor.rgb=applyHaze(gl_FragColor.rgb,vWP,1.);\n#include <tonemapping_fragment>').replace('#include <fog_fragment>',`gl_FragColor.a=vA.w<-.5?.42:1.;
     #ifdef NO_MSAA
     if(vA.w<-.5&&ign(gl_FragCoord.xy)>.5)discard;
     #endif`)};
marbleMat.customProgramCacheKey=()=>'marble'+marbleMat.defines.MST+(marbleMat.defines.NO_MSAA||'');

/* light focused through the glass + soft contact shadow, one small decal per marble */
const decMat=new THREE.ShaderMaterial({uniforms:GU,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
  vertexShader:`attribute vec3 iT;attribute vec4 iK;uniform vec3 uSunD;uniform vec4 uFogP;flat varying float vMk;`+WINGL+`varying vec2 vQ;flat varying vec3 vT;flat varying vec4 vK;flat varying vec3 vS;
   void main(){mat3 m=mat3(instanceMatrix);vS=uSunD*m*2.;vec2 h=-vS.xz/max(length(vS.xz),1e-3);vQ=position.xz*3.+h*1.1;vT=iT;vK=iK;vMk=winMask(instanceMatrix[3].xyz);gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(vQ.x,.035,vQ.y,1.);}`,
  fragmentShader:`uniform vec3 uSunC;flat varying float vMk;varying vec2 vQ;flat varying vec3 vT;flat varying vec4 vK;flat varying vec3 vS;
   void main(){if(abs(vK.z+vQ.x*.5)>vK.w)discard;float d2=dot(vQ,vQ),ao=pow(1.+d2*1.15,-1.5)*smoothstep(9.,3.,d2)*.86;
    vec2 sd=-vS.xz/max(length(vS.xz),1e-3);float ds=min(length(vS.xz)/max(vS.y,.2),2.3);vec2 r=vQ-sd*ds*.93;float a=dot(r,sd),b=dot(r,vec2(-sd.y,sd.x));float c=exp(-(a*a/.20+b*b/.055))+.30*exp(-(a*a/.62+b*b/.26));
    vec3 col=vT*uSunC*max(vS.y,0.)*c*.17*vK.x*vMk;gl_FragColor=vec4(col*vK.y,ao*vK.y*(1.-.6*min(c,1.)*vK.x));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`});
let MB=null,DC=null,colors=[],mSkin=[];
const hsl=(h,s,l)=>new THREE.Color().setHSL((((h%360)+360)%360)/360,s,l,THREE.SRGBColorSpace);
function mcol(i){const h=(i*137.508)%360,s=.66+.16*((i*7)%5)/4,l=(h>40&&h<200?.37:.45)+.05*((i*3)%4)/3;return{h,c:`hsl(${h.toFixed(1)} ${(s*100)|0}% ${(l*100)|0}%)`,c1:hsl(h,s,l),c2:[hsl(h+178,.62,.44),hsl(h+38,.74,.50),hsl(46,.26,.84),hsl(h+120,.55,.38),hsl(h-42,.66,.42)][(i*3+((i/10)|0))%5]}}
/* same mix of kinds for every race; neighbours never share a kind */
const KINDS=[0,2,7,5,1,3,8,6,0,4,9,2,1,7,5,0,6,3,4,1];
const GLASSY=k=>k===0||k===1||k===7;
function buildMarbles(){if(MB){scene.remove(MB,DC);MB.geometry.dispose();MB.dispose();DC.geometry.dispose();DC.dispose()}MB=DC=null;colors=[];mSkin=[];const n=M.length;if(!n)return;
  const g=new THREE.SphereGeometry(RAD,Q.seg[0],Q.seg[1]),A=new Float32Array(n*4),G=new Float32Array(n*4),c1=new Float32Array(n*3),c2=new Float32Array(n*3),K=new Float32Array(n*4);
  marbleMat.defines.MST=Q.march;if(Q.msaa)delete marbleMat.defines.NO_MSAA;else marbleMat.defines.NO_MSAA=1;marbleMat.needsUpdate=true;
  skinG.clearRect(0,0,2040,2040);let any=false;
  M.forEach((m,i)=>{const cc=mcol(i),k=KINDS[i%KINDS.length];colors[i]=cc.c;const sk=hasSkin(i);if(sk){drawSkinCell(i,cc);any=true}mSkin[i]=sk;A.set([sk?10:k,(i*.61803)%1,i,sk&&SK[i].t==='img'?1:0],i*4);c1.set([cc.c1.r,cc.c1.g,cc.c1.b],i*3);c2.set([cc.c2.r,cc.c2.g,cc.c2.b],i*3);
    const gl=!sk&&GLASSY(k)?1:0;K.set([gl,1,0,9],i*4);m.q=new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random()*6,Math.random()*6,Math.random()*6));if(sk)m.q.setFromEuler(new THREE.Euler(-.25,Math.PI+(Math.random()-.5)*.5,0))});
  if(any)skinTexA.needsUpdate=true;
  g.setAttribute('iA',new THREE.InstancedBufferAttribute(A,4));g.setAttribute('iG',new THREE.InstancedBufferAttribute(G,4).setUsage(THREE.DynamicDrawUsage));g.setAttribute('iC1',new THREE.InstancedBufferAttribute(c1,3));g.setAttribute('iC2',new THREE.InstancedBufferAttribute(c2,3));
  MB=new THREE.InstancedMesh(g,marbleMat,n);MB.instanceMatrix.setUsage(THREE.DynamicDrawUsage);MB.frustumCulled=false;MB.castShadow=true;MB.receiveShadow=true;scene.add(MB);
  const dg=new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2);dg.setAttribute('iT',new THREE.InstancedBufferAttribute(c1.slice(),3));dg.setAttribute('iK',new THREE.InstancedBufferAttribute(K,4).setUsage(THREE.DynamicDrawUsage));
  DC=new THREE.InstancedMesh(dg,decMat,n);DC.instanceMatrix.setUsage(THREE.DynamicDrawUsage);DC.frustumCulled=false;DC.renderOrder=1;scene.add(DC)}
const _m4=new THREE.Matrix4(),_q=new THREE.Quaternion(),_a=new V3(),_u=new V3(),_r=new V3(),_t=new V3(),_one=new V3(1,1,1),_zero=new THREE.Matrix4().makeScale(0,0,0);
const tmpA=new V3();
/* deck colour under a marble, used for the light it picks up from below */
const DECKC={start:[.20,.18,.30],ice:[.42,.66,.76],goo:[.30,.10,.42],boost:[.10,.09,.08],jump:[.06,.10,.07],water:[.12,.30,.38],basin:[.34,.33,.31]};let deckBase=[.10,.20,.24];
function placeMarbles(al){for(const m of M){m.ix=m.px+(m.x-m.px)*al;m.iy=m.py+(m.y-m.py)*al;m.iz=m.pz+(m.z-m.pz)*al}}
function syncMarbles(sdt,show=true){if(!MB)return;const iA=MB.geometry.attributes.iA,iG=MB.geometry.attributes.iG,iK=DC.geometry.attributes.iK;let da=false;
  M.forEach((m,i)=>{const hide=!show||m.st===FALLEN||m.st===OUT;if(hide){MB.setMatrixAt(i,_zero);DC.setMatrixAt(i,_zero);stunFx(m,i,false);return}
    const sp=Math.hypot(m.vx,m.vy,m.vz);if(sp>.05&&sdt>0){_u.set(m.ux,m.uy,m.uz);_a.set(m.vx,m.vy,m.vz).cross(_u).multiplyScalar(-1);const l=_a.length();if(l>1e-4){_q.setFromAxisAngle(_a.divideScalar(l),sp*sdt/RAD);m.q.premultiply(_q).normalize()}}
    _m4.compose(_a.set(m.ix,m.iy,m.iz),m.q,_one);MB.setMatrixAt(i,_m4);
    const gh=m.st===GHOST,w=gh?-1:(mSkin[i]&&SK[i]&&SK[i].t==='img'?1:0);if(iA.array[i*4+3]!==w){iA.array[i*4+3]=w;da=true}
    const dc=m.goo?DECKC.goo:DECKC[m.surf]||deckBase,k=m.contact?1:0,o=i*4,G=iG.array;for(let c=0;c<3;c++)G[o+c]+=(dc[c]-G[o+c])*.2;G[o+3]+=(k-G[o+3])*.35;
    if(m.contact){_r.set(m.rx,m.ry,m.rz);_u.set(m.ux,m.uy,m.uz);_t.crossVectors(_r,_u).negate();_m4.makeBasis(_r,_u,_t);const e=_m4.elements;for(let c=0;c<11;c++)if(c%4<3)e[c]*=RAD;_m4.setPosition(m.ix-m.ux*RAD,m.iy-m.uy*RAD,m.iz-m.uz*RAD);DC.setMatrixAt(i,_m4);iK.array[o+1]=gh?.4:1;iK.array[o+2]=m.lat;iK.array[o+3]=m.dw||9}else DC.setMatrixAt(i,_zero);
    stunFx(m,i,simT<m.stunUntil)});
  MB.instanceMatrix.needsUpdate=DC.instanceMatrix.needsUpdate=true;iG.needsUpdate=iK.needsUpdate=true;if(da)iA.needsUpdate=true}
/* three small lights circle a stunned marble */
const glowTex=ctex(64,64,g=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.18,'rgba(255,240,200,.85)');r.addColorStop(.5,'rgba(255,200,90,.22)');r.addColorStop(1,'rgba(255,170,40,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});KEEP.add(glowTex);
const stunG=new THREE.BufferGeometry(),stunP=new Float32Array(300*3).fill(-1e5);stunG.setAttribute('position',new THREE.BufferAttribute(stunP,3).setUsage(THREE.DynamicDrawUsage));
const stunPts=new THREE.Points(stunG,new THREE.PointsMaterial({map:glowTex,color:new THREE.Color(5,3.6,1.2),size:.42,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));stunPts.frustumCulled=false;scene.add(stunPts);
function stunFx(m,i,on){for(let k=0;k<3;k++){const o=(i*3+k)*3;if(on){const a=simT*6+k*2.094;stunP[o]=m.ix+Math.cos(a)*.62;stunP[o+1]=m.iy+.62+Math.sin(simT*9+k)*.06;stunP[o+2]=m.iz+Math.sin(a)*.62;stunOn=true}else if(stunP[o+1]>-1e4){stunP[o+1]=-1e5;stunOn=true}}}
let stunOn=false;function flushStun(){if(stunOn){stunG.attributes.position.needsUpdate=true;stunOn=false}}
/* which marble is under the pointer: exact ray against ball test */
const _ray=new THREE.Raycaster();
function pickMarble(nx,ny,slack){_ray.setFromCamera(new THREE.Vector2(nx,ny),camera);const o=_ray.ray.origin,d=_ray.ray.direction;let best=-1,bt=1e9;M.forEach((m,i)=>{if(m.st===FALLEN||m.st===OUT)return;const x=m.ix-o.x,y=m.iy-o.y,z=m.iz-o.z,t=x*d.x+y*d.y+z*d.z;if(t<0)return;const p2=x*x+y*y+z*z-t*t,r=RAD+slack*t;if(p2<r*r){const s=t+Math.max(0,Math.sqrt(Math.max(p2,0))-RAD)*30;if(s<bt){bt=s;best=i}}});return best}

/* build the marble shaders in the background while the menu is up */
function warmUp(){try{const g=new THREE.SphereGeometry(RAD,8,6),z=(n,k)=>g.setAttribute(k,new THREE.InstancedBufferAttribute(new Float32Array(n),n));z(4,'iA');z(4,'iG');z(3,'iC1');z(3,'iC2');z(3,'iT');z(4,'iK');marbleMat.defines.MST=Q.march;if(Q.msaa)delete marbleMat.defines.NO_MSAA;else marbleMat.defines.NO_MSAA=1;
  const a=new THREE.InstancedMesh(g,marbleMat,1),b=new THREE.InstancedMesh(g,decMat,1),r=new THREE.Group();a.receiveShadow=a.castShadow=true;r.add(a,b,new THREE.Mesh(g,gooMat),new THREE.Mesh(g,waterMat),new THREE.Mesh(g,twMat),new THREE.Mesh(g,fallMat),new THREE.Mesh(g,padMat));if(Q.post){renderer.getDrawingBufferSize(dbs);sizePost(dbs.x,dbs.y);renderer.setRenderTarget(POST.rt)}const p=renderer.compileAsync(r,camera,scene);renderer.setRenderTarget(null);return p.catch(()=>{}).then(()=>g.dispose())}catch(e){renderer.setRenderTarget(null)}}
