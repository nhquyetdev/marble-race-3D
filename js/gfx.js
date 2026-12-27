/* gfx.js - renderer, light, sky, materials and screen effects */
const $=s=>document.querySelector(s);
const V3=THREE.Vector3,C=k=>new THREE.Color(k);
const canvas=$('#c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:(window.devicePixelRatio||1)<2,powerPreference:'high-performance',stencil:false});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=true;
renderer.toneMapping=THREE.CustomToneMapping;
/* one film-like tone curve, used by both the direct path and the post path */
const TONE='vec3 toneFilm(vec3 x){x=mix(vec3(dot(x,vec3(.2126,.7152,.0722))),x,1.06);return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}\n';
THREE.ShaderChunk.tonemapping_pars_fragment=THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',TONE+'vec3 CustomToneMapping(vec3 color){return toneFilm(color*toneMappingExposure);}');
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(58,1,.1,1200);
const KEEP=new Set();

/* ---------- quality levels ---------- */
const QUAL={
  ultra:{dpr:2,   shadow:3072,post:1,ao:1,dof:1,march:20,seg:[56,36],decal:1,puffs:1,  props:1,  truss:1,aniso:16,msaa:4},
  high: {dpr:1.5, shadow:2048,post:1,ao:0,dof:0,march:15,seg:[44,28],decal:1,puffs:.7, props:.8, truss:1,aniso:8, msaa:4},
  mid:  {dpr:1.25,shadow:1536,post:0,ao:0,dof:0,march:10,seg:[32,20],decal:1,puffs:.5, props:.6, truss:1,aniso:4, msaa:0},
  low:  {dpr:1,   shadow:0,   post:0,ao:0,dof:0,march:5, seg:[28,18],decal:1,puffs:.3, props:.4, truss:0,aniso:2, msaa:0}};
/* no float render targets on this device: skip the screen effects instead of showing black */
if(!renderer.extensions.has('EXT_color_buffer_float')&&!renderer.extensions.has('EXT_color_buffer_half_float'))for(const k in QUAL)Object.assign(QUAL[k],{post:0,ao:0,dof:0,msaa:0});
let Q=QUAL.high,Qname='high',dprScale=1;

/* ---------- textures (packed in assets/*.js so the game also runs from a double-click) ---------- */
window.ASSETS=window.ASSETS||{};
const TEX={},texWait=[];
function tex(name,o={}){const key=name+(o.k||'');if(TEX[key])return TEX[key];const t=new THREE.Texture();t.wrapS=t.wrapT=o.clamp?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;if(o.wrapS)t.wrapS=o.wrapS;
  t.colorSpace=o.srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=Math.min(o.aniso||8,renderer.capabilities.getMaxAnisotropy());if(o.rep)t.repeat.set(o.rep[0],o.rep[1]);if(o.nomip){t.generateMipmaps=false;t.minFilter=THREE.LinearFilter}
  const im=new Image();im.src=ASSETS[name]||'';texWait.push(im.decode().then(()=>{t.image=im;t.needsUpdate=true}).catch(()=>console.warn('texture missing',name)));KEEP.add(t);return TEX[key]=t}
function ctex(w,h,draw,o={}){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=o.data?THREE.NoColorSpace:THREE.SRGBColorSpace;t.anisotropy=8;return t}
function f16tex(b64,w,h){const s=atob(b64),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);const t=new THREE.DataTexture(new Uint16Array(u.buffer),w,h,THREE.RGBAFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=THREE.RepeatWrapping;t.needsUpdate=true;KEEP.add(t);return t}
/* load one more asset pack on demand (the playroom is only fetched when it is picked) */
const packs={};function loadPack(name){return packs[name]||(packs[name]=new Promise((res,rej)=>{const s=document.createElement('script');s.src='assets/'+name+'.js';s.onload=res;s.onerror=()=>{delete packs[name];rej(new Error('pack '+name))};document.head.appendChild(s)}))}

/* ---------- uniforms shared by every material ---------- */
const SUN=new V3(.702,.454,.549).normalize();
const dummyTex=(()=>{const t=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);t.needsUpdate=true;KEEP.add(t);return t})();
const GU={uPanoC:{value:dummyTex},uPanoA:{value:dummyTex},uPanoL:{value:dummyTex},uLut:{value:dummyTex},uSunD:{value:SUN},uSunC:{value:new V3(1,1,1)},uFogP:{value:new THREE.Vector4(.0011,0,0,0)},uFogC:{value:new V3(1,1,1)},uTime:{value:0},uWin:{value:new THREE.Vector4(1,0,1,1)},uWinY:{value:new THREE.Vector4(0,1,1,.16)},uWinN:{value:0},uGrunge:{value:dummyTex}};
/* playroom: sunlight only reaches what a window lets through */
const WINGL=`uniform vec4 uWin,uWinY;uniform float uWinN;
float winMask(vec3 p){if(uWinN<.5||uFogP.w<.5)return 1.;float t=(uWin.x-p.x)/max(uSunD.x,.05);if(t<0.)return 1.;vec3 q=p+uSunD*t;float so=.35+t*.011,u=(q.z-uWin.y)/uWin.z,i=floor(u+.5),f=(u-i)*uWin.z,m=step(-.5,i)*step(i,uWinN-.5);
 m*=smoothstep(uWin.w+so,uWin.w-so,abs(f))*smoothstep(uWinY.x-so,uWinY.x+so,q.y)*smoothstep(uWinY.y+so,uWinY.y-so,q.y);float b=uWinY.z,h=(q.y-uWinY.x)/(uWinY.y-uWinY.x)*3.,k=abs(fract(h+.5)-.5)*(uWinY.y-uWinY.x)/3.;m*=smoothstep(b-so,b+so,abs(f)+so*.35)*smoothstep(b-so,b+so,k+so*.35);return mix(uWinY.w,1.,m);}
`;
const SKYGL=`
uniform sampler2D uPanoC,uPanoA,uPanoL,uLut;uniform vec4 uFogP;uniform vec3 uFogC,uSunD,uSunC;uniform float uTime;
vec3 skyLut(vec3 d){float e=asin(clamp(d.y,-1.,1.))*.63661977;float v=e<0.?-sqrt(-e/.35):sqrt(e);return texture(uLut,vec2(atan(d.x,d.z)*.15915494+.5,v*.5+.5)).rgb;}
vec3 skyCol(vec3 d,float lod){float el=asin(clamp(d.y,-1.,1.)),az=atan(d.x,d.z)*.15915494+.5;vec4 lo=textureLod(uPanoL,vec2(az,el*.31830989+.5),max(lod-3.,0.));vec3 c=lo.rgb;float a=lo.a;
 float k=smoothstep(-.7156,-.66,el)*step(el,.4189);if(k>0.){vec2 u=vec2(az,(el+.7330383)*.8681);c=mix(c,textureLod(uPanoC,u,lod).rgb,k);a=mix(a,textureLod(uPanoA,u,max(lod-2.,0.)).r,k);}
 c=pow(c,vec3(2.2))*3.3;return c/(1.+c*.07)+skyLut(d)*(1.-a);}
vec3 hazeCol(vec3 d){return uFogP.w>.5?uFogC:skyCol(d,2.5);}
vec3 applyHaze(vec3 c,vec3 wp,float mist){vec3 r=wp-cameraPosition;float L=length(r);float f=exp(-max(L-uFogP.y,0.)*uFogP.x)*mist;return f>.997?c:mix(hazeCol(r/L),c,f);}
`+WINGL+`
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
/* patch(material,{key,vp,vm,fp,fc,fn}) adds haze + extras to any built-in material */
function patch(m,o={}){m.fog=false;m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,GU,o.u||{});
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying float vMist;'+(o.vp||''))
    .replace('#include <fog_vertex>','{vec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvWP=(modelMatrix*wq).xyz;vMist=1.;'+(o.vm||'')+'}');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying float vMist;'+SKYGL+(o.fp||''))
    .replace('#include <tonemapping_fragment>','gl_FragColor.rgb=applyHaze(gl_FragColor.rgb,vWP,vMist);\n#include <tonemapping_fragment>').replace('#include <fog_fragment>','');
  {let lb=THREE.ShaderChunk.lights_fragment_begin,ix=lb.indexOf('#if ( NUM_DIR_LIGHTS > 0 )');lb=lb.slice(0,ix)+lb.slice(ix).replace('RE_Direct( directLight,','directLight.color*=winMask(vWP);RE_Direct( directLight,');sh.fragmentShader=sh.fragmentShader.replace('#include <lights_fragment_begin>',lb)}
  if(o.fc)sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+o.fc);
  if(o.fr)sh.fragmentShader=sh.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+o.fr);
  if(o.fm)sh.fragmentShader=sh.fragmentShader.replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+o.fm);
  if(o.fe)sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+o.fe);
  if(o.fn)o.fn(sh)};const k='mr'+(o.key||'');m.customProgramCacheKey=()=>k;return m}
const std=(p,o)=>{const m=patch(new THREE.MeshStandardMaterial(p),o);KEEP.add(m);return m};

/* ---------- painted / bare metal, rubber and plastic parts ----------
   Wear, scratches, dust and hazard stripes are worked out from the object's own shape,
   so boxes of any size get the right scale and chipped edges. */
const PART_V='varying vec3 vOPos,vONor;',PART_VM='vec3 sc=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));\n#ifdef USE_INSTANCING\nsc*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));\n#endif\nvOPos=position*sc;vONor=normal/sc;';
const PART_F=`varying vec3 vOPos,vONor;uniform sampler2D uGrunge;uniform vec3 uCol2;uniform vec4 uPart;vec4 gPart;
vec4 partInfo(){vec3 n=normalize(vONor),a=abs(n);vec2 q=a.x>a.y&&a.x>a.z?vOPos.zy:a.y>a.z?vOPos.xz:vOPos.xy;vec3 g=texture(uGrunge,q*.31+vOPos.yz*.07).rgb;float e=1.-max(a.x,max(a.y,a.z));return vec4(g,e*uPart.z);}
float stripes(){vec3 n=normalize(vONor),a=abs(n);vec2 q=a.x>a.y&&a.x>a.z?vOPos.zy:a.y>a.z?vOPos.xz:vOPos.xy;float s=(q.x+q.y)*uPart.x,w=fwidth(s)*.75;float f=abs(fract(s)-.5);return smoothstep(.25-w,.25+w,f);}`;
/* uPart: x stripe frequency (0 = plain), y wear amount, z edge wear, w bare-metal look of the chips */
function part(col,o={}){return std({color:col,roughness:o.r!=null?o.r:.42,metalness:o.m||0,envMapIntensity:o.env||1,emissive:o.em||'#000000',emissiveIntensity:o.ei||1,side:o.side||THREE.FrontSide,flatShading:!!o.flat},{key:'part'+(o.key||''),vp:PART_V+(o.vp||''),vm:PART_VM+(o.vm||''),fp:PART_F,
  u:{uCol2:{value:C(o.c2||col)},uPart:{value:new THREE.Vector4(o.f||0,o.w!=null?o.w:.55,o.e!=null?o.e:1,o.chip!=null?o.chip:1)}},
  fc:`gPart=partInfo();if(uPart.x>0.)diffuseColor.rgb=mix(diffuseColor.rgb,uCol2,stripes());
    float chip=clamp(smoothstep(.62,.95,gPart.g+gPart.a*1.6*(.35+gPart.r))*uPart.y*1.5,0.,1.);
    diffuseColor.rgb*=.90+.20*gPart.r;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.44,.42,.39),gPart.b*uPart.y*.20);
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb*.45,vec3(.56,.55,.53),uPart.w),chip);`,
  fr:`roughnessFactor=clamp(roughnessFactor+(gPart.r-.5)*.34*uPart.y+gPart.b*.22*uPart.y,.04,1.);roughnessFactor=mix(roughnessFactor,.34,chip*uPart.w);`,
  fm:`metalnessFactor=mix(metalnessFactor,.9,chip*uPart.w);`,fn:o.fn})}

/* ---------- sky dome, sun and image based light ---------- */
const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false,uniforms:{...GU,uDisc:{value:1},uGain:{value:1}},
  vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader:'varying vec3 vD;uniform float uDisc,uGain;'+SKYGL+`void main(){vec3 d=normalize(vD);vec3 c=uFogP.w>.5?uFogC:skyCol(d,0.);
    if(uFogP.w<.5){float s=max(dot(d,uSunD),0.);c+=uSunC*uDisc*(smoothstep(.99988,.99996,s)*16.+pow(s,1800.)*.55+pow(s,160.)*.055+pow(s,18.)*.012);}
    gl_FragColor=vec4(c*uGain,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`});
const sky=new THREE.Mesh(new THREE.SphereGeometry(10,48,24),skyMat);sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky);
const sun=new THREE.DirectionalLight(0xffffff,1);sun.castShadow=true;{const sh=sun.shadow;sh.mapSize.set(2048,2048);sh.bias=-.0004;sh.normalBias=.035;const c=sh.camera;c.near=1;c.far=230;c.left=c.bottom=-28;c.right=c.top=28}
scene.add(sun,sun.target);
const ENV={sky:null,room:null};
const pmrem=new THREE.PMREMGenerator(renderer);
function buildSkyEnv(gain=1.35){skyMat.uniforms.uDisc.value=0;skyMat.uniforms.uGain.value=gain;const s=new THREE.Scene(),m=new THREE.Mesh(new THREE.SphereGeometry(10,48,24),skyMat);m.frustumCulled=false;s.add(m);const tm=renderer.toneMapping;renderer.toneMapping=THREE.NoToneMapping;const r=pmrem.fromScene(s,0,.1,50);renderer.toneMapping=tm;skyMat.uniforms.uDisc.value=1;skyMat.uniforms.uGain.value=1;if(ENV.sky)ENV.sky.dispose();ENV.sky=r.texture}
/* keep the shadow frustum glued to whole shadow-map texels, otherwise shadow edges crawl while the camera moves */
const shR=new V3(),shU=new V3(),shP=new V3();
function aimSun(focus,ext){if(!sun.castShadow)return;const sc=sun.shadow.camera;if(sc.right!==ext){sc.left=sc.bottom=-ext;sc.right=sc.top=ext;sc.updateProjectionMatrix()}
  const D=sun.userData.dir||SUN;shR.set(0,1,0).cross(D).normalize();shU.crossVectors(D,shR);const tx=2*ext/sun.shadow.mapSize.x;const a=Math.round(focus.dot(shR)/tx)*tx,b=Math.round(focus.dot(shU)/tx)*tx,c=focus.dot(D);
  shP.set(0,0,0).addScaledVector(shR,a).addScaledVector(shU,b).addScaledVector(D,c);sun.target.position.copy(shP);sun.position.copy(shP).addScaledVector(D,110);sun.target.updateMatrixWorld();sun.updateMatrixWorld()}

/* ---------- screen effects: HDR target -> glow -> film grade ---------- */
const POST={on:false,w:0,h:0};
const fsTri=new THREE.BufferGeometry();fsTri.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
const fsCam=new THREE.Camera(),fsMesh=new THREE.Mesh(fsTri,null);fsMesh.frustumCulled=false;const fsScene=new THREE.Scene();fsScene.add(fsMesh);
const fsMat=(fs,u)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 vUv;'+fs,depthTest:false,depthWrite:false,toneMapped:false});
const mDown=fsMat('uniform sampler2D t;uniform vec2 px;uniform float first;vec3 s(vec2 o){vec3 c=texture(t,vUv+o*px).rgb;if(first>.5){c=min(c,vec3(24.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(1.5,4.5,l)/(1.+l*.04);}return c;}void main(){vec3 c=s(vec2(0.))*.25+(s(vec2(1.,1.))+s(vec2(-1.,1.))+s(vec2(1.,-1.))+s(vec2(-1.,-1.)))*.125+(s(vec2(2.,0.))+s(vec2(-2.,0.))+s(vec2(0.,2.))+s(vec2(0.,-2.)))*.0625;gl_FragColor=vec4(c,1.);}',{t:{value:null},px:{value:new THREE.Vector2()},first:{value:0}});
const mUp=fsMat('uniform sampler2D t,b;uniform vec2 px;uniform float k;void main(){vec3 c=texture(t,vUv).rgb*4.;c+=(texture(t,vUv+vec2(px.x,0.)).rgb+texture(t,vUv-vec2(px.x,0.)).rgb+texture(t,vUv+vec2(0.,px.y)).rgb+texture(t,vUv-vec2(0.,px.y)).rgb)*2.;c+=texture(t,vUv+px).rgb+texture(t,vUv-px).rgb+texture(t,vUv+vec2(px.x,-px.y)).rgb+texture(t,vUv+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(c/16.*k+texture(b,vUv).rgb,1.);}',{t:{value:null},b:{value:null},px:{value:new THREE.Vector2()},k:{value:.8}});
const DEPTHGL='uniform sampler2D tDepth;uniform vec4 cam;float lz(vec2 u){float d=texture(tDepth,u).x;return cam.x*cam.y/(cam.y-d*(cam.y-cam.x));}';
/* contact shading from depth only, half size */
const mAO=fsMat(DEPTHGL+`uniform vec2 px;uniform vec2 tanF;vec3 P(vec2 u){float z=lz(u);return vec3((u*2.-1.)*tanF*z,z);}
  float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
  void main(){vec3 p=P(vUv);if(p.z>90.){gl_FragColor=vec4(1.);return;}vec3 r=P(vUv+vec2(px.x,0.)),l=P(vUv-vec2(px.x,0.)),t=P(vUv+vec2(0.,px.y)),b=P(vUv-vec2(0.,px.y));vec3 dx=abs(r.z-p.z)<abs(l.z-p.z)?r-p:p-l,dy=abs(t.z-p.z)<abs(b.z-p.z)?t-p:p-b;vec3 n=normalize(cross(dy,dx));
   float R=.95,sr=min(R/p.z/tanF.y*.5,.16),o=0.,a0=ign(gl_FragCoord.xy)*6.2832;for(int i=0;i<14;i++){float fi=(float(i)+.5)/14.,a=a0+float(i)*2.39996;vec2 q=vUv+vec2(cos(a)*tanF.y/tanF.x,sin(a))*sr*sqrt(fi);vec3 v=P(q)-p;float d2=dot(v,v),vn=dot(v,n);o+=max(vn-.015*p.z*.1,0.)/(d2+.02)*smoothstep(R*R,0.,d2);}
   float ao=clamp(1.-o*.34,0.,1.);gl_FragColor=vec4(mix(ao,1.,smoothstep(45.,90.,p.z)),p.z,0.,1.);}`,{tDepth:{value:null},cam:{value:new THREE.Vector4()},px:{value:new THREE.Vector2()},tanF:{value:new THREE.Vector2()}});
const mAOb=fsMat('uniform sampler2D t;uniform vec2 px;void main(){vec4 c=texture(t,vUv);float s=0.,w=0.;for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec4 q=texture(t,vUv+(vec2(x,y)+.5)*px);float k=exp(-abs(q.y-c.y)*3./(1.+c.y*.05));s+=q.x*k;w+=k;}gl_FragColor=vec4(s/max(w,1e-3),c.y,0.,1.);}',{t:{value:null},px:{value:new THREE.Vector2()}});
/* lens blur: far scenery melts a little, like a real camera focused on the marbles */
const mDof=fsMat(DEPTHGL+`uniform sampler2D t;uniform vec2 px;uniform vec3 foc;float coc(float z){float c=(z-foc.x)/z;c=sign(c)*max(abs(c)-.42,0.)*1.7;return clamp(c*foc.y,-foc.z,foc.z);}
  void main(){float z=lz(vUv),c=coc(z);vec3 s=min(texture(t,vUv).rgb,vec3(30.));float w=1.,m=abs(c);for(int i=0;i<30;i++){float fi=sqrt((float(i)+.5)/30.),a=float(i)*2.39996;vec2 q=vUv+vec2(cos(a),sin(a))*fi*foc.z*px;float zq=lz(q),cq=abs(coc(zq));if(zq>z)cq=min(cq,abs(c)*1.6);float k=smoothstep(fi*foc.z-.6,fi*foc.z+.6,cq);s+=min(texture(t,q).rgb,vec3(30.))*k;w+=k;m=max(m,cq*k);}gl_FragColor=vec4(s/w,clamp(m/2.,0.,1.));}`,{t:{value:null},tDepth:{value:null},cam:{value:new THREE.Vector4()},px:{value:new THREE.Vector2()},foc:{value:new V3(12,9,6)}});
const mOut=fsMat(TONE+`uniform sampler2D t,b,o,d;uniform vec4 k;uniform vec3 ex;uniform vec2 res;float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec3 c=texture(t,vUv).rgb;if(k.z>.5){vec4 q=texture(d,vUv);c=mix(c,q.rgb,q.a);}if(k.y>.5){float a=texture(o,vUv).x;c*=mix(vec3(1.),vec3(a)*vec3(1.,1.01,1.03),.9);}c+=texture(b,vUv).rgb*k.x;vec2 v=vUv-.5;v.x*=res.x/res.y*.75;c*=1.-smoothstep(.30,1.05,length(v))*k.w;
   c=toneFilm(c*ex.x);c=pow(c,vec3(1./2.2));c+=(hs(gl_FragCoord.xy+ex.y*61.)-.5)*ex.z;gl_FragColor=vec4(c,1.);}`,{t:{value:null},b:{value:null},o:{value:dummyTex},d:{value:dummyTex},k:{value:new THREE.Vector4(.05,0,0,.32)},ex:{value:new V3(.5,0,.012)},res:{value:new THREE.Vector2(1,1)}});
function freePost(){for(const k of['rt','aoA','aoB','dof'])if(POST[k]){if(POST[k].depthTexture)POST[k].depthTexture.dispose();POST[k].dispose();POST[k]=null}(POST.mips||[]).forEach(r=>r.dispose());(POST.ups||[]).forEach(r=>r.dispose());POST.mips=[];POST.ups=[];POST.w=0}
function sizePost(w,h){if(POST.w===w&&POST.h===h&&POST.q===Qname)return;freePost();POST.w=w;POST.h=h;POST.q=Qname;const o={type:THREE.HalfFloatType,depthBuffer:true,samples:Q.msaa};POST.rt=new THREE.WebGLRenderTarget(w,h,o);if(Q.ao||Q.dof){POST.rt.depthTexture=new THREE.DepthTexture(w,h,THREE.UnsignedIntType)}
  const mk=(a,b)=>new THREE.WebGLRenderTarget(Math.max(2,a|0),Math.max(2,b|0),{type:THREE.HalfFloatType,depthBuffer:false});POST.mips=[];POST.ups=[];for(let i=1;i<=5;i++){POST.mips.push(mk(w>>i,h>>i));if(i<5)POST.ups.push(mk(w>>i,h>>i))}
  if(Q.ao){POST.aoA=mk(w>>1,h>>1);POST.aoB=mk(w>>1,h>>1)}if(Q.dof)POST.dof=mk(w>>1,h>>1)}
function pass(m,rt){fsMesh.material=m;renderer.setRenderTarget(rt);renderer.render(fsScene,fsCam)}
const dbs=new THREE.Vector2();
function renderFrame(now,focusDist){if(!Q.post){renderer.setRenderTarget(null);renderer.render(scene,camera);return}
  renderer.getDrawingBufferSize(dbs);sizePost(dbs.x,dbs.y);const P=POST;renderer.setRenderTarget(P.rt);renderer.render(scene,camera);
  const au=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;
  const cz=mAO.uniforms.cam.value.set(camera.near,camera.far,0,0);const tf=Math.tan(camera.fov*Math.PI/360);
  if(Q.ao){mAO.uniforms.tDepth.value=P.rt.depthTexture;mAO.uniforms.px.value.set(1/P.w,1/P.h);mAO.uniforms.tanF.value.set(tf*camera.aspect,tf);pass(mAO,P.aoA);mAOb.uniforms.t.value=P.aoA.texture;mAOb.uniforms.px.value.set(1/P.aoA.width,1/P.aoA.height);pass(mAOb,P.aoB)}
  if(Q.dof){mDof.uniforms.t.value=P.rt.texture;mDof.uniforms.tDepth.value=P.rt.depthTexture;mDof.uniforms.cam.value.copy(cz);const mx=P.h/1080*4.6;mDof.uniforms.foc.value.set(focusDist||12,mx*1.15,mx);mDof.uniforms.px.value.set(1/P.w,1/P.h);pass(mDof,P.dof)}
  let src=P.rt.texture,sw=P.w,sh=P.h;P.mips.forEach((r,i)=>{mDown.uniforms.t.value=src;mDown.uniforms.px.value.set(1/sw,1/sh);mDown.uniforms.first.value=i?0:1;pass(mDown,r);src=r.texture;sw=r.width;sh=r.height});
  for(let i=3;i>=0;i--){mUp.uniforms.t.value=src;mUp.uniforms.b.value=P.mips[i].texture;mUp.uniforms.px.value.set(1/sw,1/sh);pass(mUp,P.ups[i]);src=P.ups[i].texture;sw=P.ups[i].width;sh=P.ups[i].height}
  const u=mOut.uniforms;u.t.value=P.rt.texture;u.b.value=src;u.o.value=Q.ao?P.aoB.texture:dummyTex;u.d.value=Q.dof?P.dof.texture:dummyTex;u.k.value.set(.10,Q.ao,Q.dof,.30);u.ex.value.set(renderer.toneMappingExposure,(now*.001)%7,.014);u.res.value.set(P.w,P.h);pass(mOut,null);renderer.shadowMap.autoUpdate=au}
