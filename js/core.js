/* core.js - track generator and marble physics. No graphics in here.
   Same code + same options always builds the same track, so do not reorder the random calls. */
const RAD=0.5,G=22,DT=1/120,CS=6,MAXV=30,STUNV=11,BOOST=38,KICK=6;
const RACE=1,FIN=2,FALLEN=3,GHOST=4,OUT=5;
function hashStr(s){let h=2166136261>>>0;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const gkey=(x,z)=>(Math.floor(x/CS)+30000)*65536+(Math.floor(z/CS)+30000);
function inHole(H,lat){if(!H)return false;for(const h of H)if(lat>h[0]&&lat<h[1])return true;return false}

function genTrack(seed,opt){
  const rnd=mulberry(hashStr(String(seed).toUpperCase()));
  const R=(a,b)=>a+(b-a)*rnd(),RI=(a,b)=>Math.floor(R(a,b+1)),ch=p=>rnd()<p,lerp=(a,b,t)=>a+(b-a)*t;
  const paths=[],feats=[],cps=[],spine=[],doors=[],falls=[];const X=opt.xrng?1:0;const W=3.4;let cur;
  const st={x:0,y:0,z:0,h:0,w:6.2,d:0};let SEC='start',SI=0;
  const np=kind=>{cur={S:[],kind};paths.push(cur)};
  const pi=()=>paths.length-1;
  function push(o){if(o.w!=null)st.w=o.w;
    const s={x:st.x,y:st.y,z:st.z,h:st.h,dh:o.dh||0,w:st.w,rl:o.rl!==undefined?o.rl:true,rr:o.rr!==undefined?o.rr:true,rh:o.rh||0.9,holes:o.holes||null,goo:o.goo||null,split:o.split||null,type:o.type||'n',sec:SEC,si:SI,d:st.d,wind:o.wind||0,tag:o.tag||null};
    cur.S.push(s);spine.push({x:s.x,y:s.y,z:s.z,h:s.h,d:s.d});return s}
  function adv(dh,sl){st.h+=dh;st.x+=Math.sin(st.h);st.z+=Math.cos(st.h);st.y-=sl;st.d+=1}
  function run(n,sl,f){for(let i=0;i<n;i++){const o=f?f(i,n)||{}:{};push(o);adv(o.dh||0,o.sl!=null?o.sl:sl)}}
  function rails(){const q=rnd();if(q<.6)return{rl:true,rr:true};if(q<.72)return{rl:false,rr:false};return q<.86?{rl:true,rr:false}:{rl:false,rr:true}}
  function turnA(){const d=st.h>.55?-1:st.h<-.55?1:(ch(.5)?1:-1);let A=R(.6,1.6)*d;const lim=1.25;const tg=Math.max(-lim,Math.min(lim,st.h+A));A=tg-st.h;if(Math.abs(A)<.3)A=-(Math.sign(st.h)||1)*.6;return A}
  let lastCp=-999;
  function connector(n,target=W){const w0=st.w;SEC='conn';run(n,R(.09,.13),(i,m)=>({w:lerp(w0,target,Math.min(1,(i+1)/Math.max(1,m-1))),rl:true,rr:true}));
    if(X&&n>=5&&ch(.45)){const j=cur.S.length-1-RI(1,n-2),lat=R(-1.5,1.5);feats.push(ch(.5)?{k:'block',p:pi(),j,lat,hl:.4,ht:.4,hu:.45,ang:R(0,.8)}:{k:'bump',p:pi(),j,lat,r:.45,h:1})}
    if(st.d-lastCp>=opt.cpEvery){const j=cur.S.length-1,s=cur.S[j];s.tag='cp';cps.push({p:pi(),j,d:s.d});lastCp=s.d}}
  const P={
    straight(){const n=RI(10,22),r=rails(),sl=R(.09,.15),dr=R(-.012,.012);run(n,sl,()=>({dh:dr,...r}))},
    curve(ice){const A=turnA(),rad=R(9,20),n=Math.max(8,Math.round(Math.abs(A)*rad)),dh=A/n;const outerR=dh>0;
      const inner=ch(.45),outer=true;run(n,R(.08,.13),()=>({dh,rl:outerR?inner:outer,rr:outerR?outer:inner,type:ice?'ice':'n'}))},
    slalom(){const n=RI(36,52),k=ch(.5)?1:2,A=R(.35,.6),r={rl:true,rr:true};run(n,R(.09,.13),i=>({dh:A*(2*Math.PI*k/n)*Math.cos(2*Math.PI*k*i/n),...r}))},
    holes(){const n=RI(28,42),w=3.6,w0=st.w,H=new Array(n).fill(null);let gap=false;const k=RI(2,4);
      for(let q=0;q<k;q++){const s=RI(4,n-6);let a,b,L=RI(2,3);const side=RI(0,2);
        if(side===0){a=-9;b=-w+R(1.3,2)}else if(side===1){const c=R(-.8,.8),hw=R(.6,1);a=c-hw;b=c+hw}else{a=w-R(1.3,2);b=9}
        for(let j=s;j<s+L&&j<n-2;j++)(H[j]=H[j]||[]).push([a,b])}
      run(n,R(.1,.14),i=>({w:i<4?lerp(w0,w,(i+1)/4):w,holes:H[i]}))},
    drop(){const ramp=ch(.5);run(6,.1);if(ramp)run(4,0,()=>({sl:-.15,type:'ramp'}));
      const g=ramp?R(3,5):R(1.5,3),dy=R(4,8),back=-1.5;st.x+=Math.sin(st.h)*back;st.z+=Math.cos(st.h)*back;st.y-=dy;st.d+=g;
      np('land');run(14,.1,i=>({w:4.4,rh:1.4,tag:i===0?'land':null}))},
    pegs(){const w0=st.w,W2=R(5,6.2);run(6,.1,i=>({w:lerp(w0,W2,(i+1)/6)}));const n=RI(18,26),base=cur.S.length;run(n,.12,()=>({w:W2}));
      const bumps=[];for(let b=RI(1,2);b>0;b--){const bb={k:'bump',p:pi(),j:base+RI(3,n-4),lat:R(-W2+1.6,W2-1.6),r:R(.6,.9),h:1.2};bumps.push(bb);feats.push(bb)}
      for(let row=1;row<n-1;row+=2){const off=(row>>1)%2?1:0;for(let lat=-W2+1+off;lat<=W2-.9;lat+=2){if(!ch(X?.85:.72))continue;
        if(bumps.some(b=>Math.hypot(b.j-(base+row),b.lat-lat)<b.r+1))continue;feats.push({k:'peg',p:pi(),j:base+row,lat,r:.22,h:1.1})}}
      run(6,.1,i=>({w:lerp(W2,W,(i+1)/6)}))},
    sweep(){const w0=st.w,n=RI(18,24),base=cur.S.length;run(n,.1,i=>({w:lerp(w0,3.6,Math.min(1,(i+1)/4))}));
      const mk=j=>{feats.push({k:'sweep',p:pi(),j,lat:0,L:3.3,om:R(1.3,2.4)*(1+.4*X)*(ch(.5)?1:-1),ph:R(0,6.28)});feats.push({k:'peg',p:pi(),j,lat:0,r:.45,h:1.2,hub:1})};
      if(ch(.4)){mk(base+5);mk(base+n-5)}else mk(base+(n>>1))},
    ice(){if(ch(.55))P.curve(true);else{const r=ch(.7)?{rl:true,rr:true}:rails();run(RI(18,26),R(.09,.12),()=>({type:'ice',...r}))}},
    boost(){const n=RI(20,30),dr=ch(.5)?R(-.02,.02):0;run(n,.1,i=>({dh:dr,type:(i%8>=2&&i%8<=4)?'boost':'n'}))},
    wind(){const n=RI(26,36),w0=st.w,s=ch(.5)?1:-1,str=R(4,6.5)*s,down=ch(.6),up=ch(.6);
      run(n,.1,i=>({w:i<4?lerp(w0,3.2,(i+1)/4):3.2,type:'wind',wind:i>2&&i<n-2?str:0,rl:s>0?up:down,rr:s>0?down:up}))},
    bridge(){const w0=st.w;run(6,.08,i=>({w:lerp(w0,1.7,(i+1)/6)}));run(RI(18,28),.07,i=>({w:1.7,rl:false,rr:false,dh:.01*Math.sin(i*.4)}));run(5,.1,i=>({w:lerp(1.7,W,(i+1)/5),rl:false,rr:false}))},
    hammer(){const w0=st.w,n=RI(24,32),base=cur.S.length,r=rails();
      run(n,.1,i=>({w:i<4?lerp(w0,3.4,(i+1)/4):3.4,...(i>=4&&i<n-3?r:{rl:true,rr:true})}));
      const k=RI(1,3)+X;for(let q=0;q<k;q++)feats.push({k:'hammer',p:pi(),j:base+Math.round(k===1?n/2:6+(n-12)*q/(k-1)),lat:0,w:3.4,H:4.3,Lh:3.6,hr:.65,A:R(.85,1.1),om:R(1.5,2.2)*(1+.25*X),ph:R(0,6.28)})},
    piston(){const w0=st.w,W2=3.4,n=RI(26,34),base=cur.S.length,k=RI(3,5),ps=[];
      for(let q=0;q<k;q++)ps.push({j:base+6+Math.round((n-12)*q/(k-1)),sg:q%2?1:-1,oo:ch(.5)});
      run(n,.1,i=>{const j=base+i;let rl=true,rr=true;for(const p of ps){if(Math.abs(p.j-j)<=1){if(p.sg<0)rl=false;else rr=false}else if(p.oo&&Math.abs(p.j-j)<=3){if(p.sg<0)rr=false;else rl=false}}
        return{w:i<4?lerp(w0,W2,(i+1)/4):W2,rl,rr}});
      for(const p of ps)feats.push({k:'piston',p:pi(),j:p.j,lat:0,sg:p.sg,w:W2,ext:R(2.3,2.9)*(1+.08*X),per:R(1.8,2.6)*(1-.25*X),ph:R(0,3)})},
    gate(){const w0=st.w,W2=3.6,n=RI(18,26),base=cur.S.length;run(n,.1,i=>({w:i<4?lerp(w0,W2,(i+1)/4):W2,rl:true,rr:true}));
      const k=ch(.4)?2:1;for(let q=0;q<k;q++)feats.push({k:'gate',p:pi(),j:base+(k===1?n>>1:7+q*(n-14)),lat:0,w:W2,gap:R(2.1,2.6)-.2*X,om:R(.8,1.3)*(1+.3*X),ph:R(0,6.28)})},
    paddle(){const w0=st.w,W2=3.2,n=RI(18,26),base=cur.S.length;run(n,.1,i=>({w:i<4?lerp(w0,W2,(i+1)/4):W2,rl:true,rr:true}));
      const k=ch(.45)?2:1,s0=ch(.5)?1:-1;for(let q=0;q<k;q++){const sg=q?-s0:s0,a=sg<0?-W2-.1:-W2*.1,b=sg<0?W2*.1:W2+.1;
        feats.push({k:'paddle',p:pi(),j:base+(k===1?n>>1:7+q*(n-14)),lat:0,w:W2,a,b,H:1.8,L:1.55,nb:ch(.5)?3:4,om:R(1.2,1.8)*(1+.3*X)*(ch(.6)?-1:1),ph:R(0,6.28)})}},
    bumpers(){const w0=st.w,W2=R(5,6),n=RI(22,28),q0=rnd(),rl=q0<.7||q0<.85,rr=q0<.7||q0>=.85;run(6,.1,i=>({w:lerp(w0,W2,(i+1)/6)}));const base=cur.S.length;run(n,.12,()=>({w:W2,rl,rr}));
      const B=[];for(let t=0;t<60&&B.length<RI(5,8)+2*X;t++){const b={k:'bump',p:pi(),j:base+RI(3,n-4),lat:R(-W2+1.4,W2-1.4),r:R(.7,1),h:1.1,kick:7.5+1.5*X,big:1};
        if(B.some(o=>Math.hypot(o.j-b.j,o.lat-b.lat)<o.r+b.r+1.4))continue;B.push(b);feats.push(b)}
      run(6,.1,i=>({w:lerp(W2,W,(i+1)/6)}))},
    doors(){const w0=st.w,W2=3.4,n=RI(28,38),base=cur.S.length;run(n,.1,i=>({w:i<4?lerp(w0,W2,(i+1)/4):W2,rl:true,rr:true}));
      const S=cur.S;let j=base+6;while(j<base+n-7){const L=RI(3,4),t=RI(0,2),a=t===0?-W2:t===1?-1.2:.3,b=t===0?-.3:t===1?1.2:W2;
        doors.push({p:pi(),j0:j,L,a,b,per:R(2.6,3.6),ph:R(0,4),of:X?.45:.34,hinge:t===2?b:a});for(let q=0;q<L;q++)S[j+q].door=doors.length-1;j+=L+RI(2,4)}},
    goo(){const w0=st.w,n=RI(26,36),r=rails(),G2=new Array(n).fill(null);
      for(let q=RI(2,4);q>0;q--){const s=RI(4,n-9),L=RI(5,9),sd=RI(0,2),a=sd===0?-9:sd===1?-1.1:R(.2,.8),b=sd===0?R(-.8,-.2):sd===1?1.1:9;for(let j=s;j<s+L&&j<n;j++)(G2[j]=G2[j]||[]).push([a,b])}
      run(n,R(.11,.14),i=>({w:i<4?lerp(w0,3.6,(i+1)/4):3.6,goo:G2[i],...r}))},
    cannon(){const w0=st.w,W2=3.4,n=RI(24,32),base=cur.S.length,k=RI(2,3)+X,cs=[];for(let q=0;q<k;q++)cs.push({j:base+6+Math.round((n-12)*q/Math.max(1,k-1)),sg:q%2?1:-1});
      run(n,.1,i=>{const j=base+i;let rl=true,rr=true;for(const c of cs)if(Math.abs(c.j-j)<=1)rl=rr=false;return{w:i<4?lerp(w0,W2,(i+1)/4):W2,rl,rr}});
      for(const c of cs)feats.push({k:'cannon',p:pi(),j:c.j,lat:0,sg:c.sg,w:W2,vb:R(9,12),per:R(2,3)*(1-.3*X),ph:R(0,3),br:.5})},
    spinners(){const w0=st.w,W2=3.6,n=RI(18,24),base=cur.S.length;run(n,.1,i=>({w:i<4?lerp(w0,W2,(i+1)/4):W2,rl:true,rr:true}));
      const rows=ch(.5)?2:1;for(let r=0;r<rows;r++){const j=base+(rows===1?n>>1:7+r*(n-14)),cnt=ch(.5)?2:3,L=cnt===2?1.45:1.05;
        for(let q=0;q<cnt;q++){const lat=cnt===2?(q?1.8:-1.8):(q-1)*2.35;feats.push({k:'sweep',p:pi(),j,lat,L,om:R(2.4,3.4)*(q%2?1:-1),ph:R(0,6.28),small:1});feats.push({k:'peg',p:pi(),j,lat,r:.3,h:1.1,hub:1})}}},
    plats(){const w0=st.w,W2=3.4;run(6,.1,i=>({w:lerp(w0,W2,(i+1)/6),rl:true,rr:true}));const k=ch(.5)?2:1;
      for(let q=0;q<k;q++){const base=cur.S.length,Lg=RI(3,4);run(Lg,.08,()=>({w:W2,holes:[[-9,9]],rl:false,rr:false,type:'gap'}));
        feats.push({k:'plat',p:pi(),j:base+(Lg>>1),lat:0,w:W2,Lg,toff:Lg/2-(Lg>>1),pw:R(4.2,4.8),om:R(.9,1.4),ph:R(0,6.28)});run(RI(6,9),.1,()=>({w:W2,rl:true,rr:true}))}},
    jumps(){const w0=st.w,W2=3.4,k=ch(.5)?2:1;run(5,.1,i=>({w:lerp(w0,W2,(i+1)/5),rl:true,rr:true}));
      for(let q=0;q<k;q++){run(2,.1,()=>({w:W2,type:'jump',rl:true,rr:true}));run(RI(14,18),.12,()=>({w:W2,rl:true,rr:true,rh:1.3}))}},
    flippers(){const w0=st.w,W2=4.2,n=RI(20,26),base=cur.S.length;run(n,.11,i=>({w:i<4?lerp(w0,W2,(i+1)/4):W2,rl:true,rr:true}));
      const rows=ch(.45)?2:1;for(let r=0;r<rows;r++){const j=base+(rows===1?n>>1:7+r*(n-14)),per=R(1.4,2.2)*(1-.3*X),ph=R(0,2);
        for(const sg of[-1,1])feats.push({k:'flip',p:pi(),j,lat:sg*(W2-.35),sg,Lf:2,per,ph:ph+(sg>0?per*.5:0),r0:.6,r1:-.35})}},
    falls(){const w0=st.w,W2=2.8;run(4,.12,i=>({w:lerp(w0,W2,(i+1)/4),rl:true,rr:true}));run(RI(16,22),.17,()=>({w:W2,type:'water',rl:true,rr:true,rh:1.1}));
      const lip={p:pi(),j:cur.S.length-1},dy=R(5,8),back=-1.5;st.x+=Math.sin(st.h)*back;st.z+=Math.cos(st.h)*back;st.y-=dy;st.d+=2;
      np('land');run(18,.1,i=>({w:4.4,rh:1.4,type:i<7?'water':'n',tag:i===0?'land':null}));falls.push({lip,land:{p:pi(),j:0},dy})},
    discs(){const w0=st.w,W2=4.6,n=RI(22,30),base=cur.S.length;run(n,.1,i=>({w:i<4?lerp(w0,W2,(i+1)/4):W2,rl:true,rr:true}));
      const k=ch(.4)?2:1;for(let q=0;q<k;q++)feats.push({k:'disc',p:pi(),j:base+(k===1?n>>1:8+q*(n-16)),lat:0,R:R(2.4,3.2),om:R(1.6,2.6)*(1+.4*X)*(ch(.5)?1:-1)})},
    twister(){const w0=st.w,W2=4.4,n=RI(24,30),base=cur.S.length;run(n,.1,i=>({w:i<4?lerp(w0,W2,(i+1)/4):W2,rl:true,rr:true}));
      feats.push({k:'tornado',p:pi(),j:base+(n>>1),lat:0,Rt:2.8+.4*X,A:R(1,2.2)*(1+.3*X),om:R(.5,.9),ph:R(0,6.28),w:W2})},
    popups(){const w0=st.w,W2=3.6,n=RI(22,28),base=cur.S.length;run(n,.1,i=>({w:i<4?lerp(w0,W2,(i+1)/4):W2,rl:true,rr:true}));
      const rows=RI(2,3);for(let r=0;r<rows;r++){const j=base+6+r*Math.floor((n-12)/Math.max(1,rows-1)),off=r%2?1.2:0;for(let lat=-2.4+off;lat<=2.41;lat+=2.4)feats.push({k:'pop',p:pi(),j,lat,per:R(1.6,2.6)*(1-.3*X),ph:R(0,3),hs:.45})}},
    scatter(){const w0=st.w,W2=4.6,n=RI(26,34);run(5,.1,i=>({w:lerp(w0,W2,(i+1)/5),rl:true,rr:true}));const base=cur.S.length;run(n,.11,()=>({w:W2,rl:true,rr:true}));
      const items=[],cnt=RI(6,9);for(let t=0;items.length<cnt&&t<90;t++){const j=base+RI(3,n-4),lat=R(-W2+1.1,W2-1.1),q=rnd();let it;
        if(q<.3)it={k:'cross',j,lat,rad:R(1,1.35)};else if(q<.65)it={k:'block',j,lat,rad:R(.8,1.7),ht:.3,ang:R(-.8,.8)};else if(q<.85)it={k:'block',j,lat,rad:.38,ht:.38,ang:R(0,.8)};else it={k:'bump',j,lat,rad:.6};
        if(it.k==='block'&&Math.abs(lat)+it.rad>W2-1.4)continue;if(items.some(o=>Math.hypot(o.j-j,o.lat-lat)<o.rad+it.rad+1.45))continue;items.push(it)}
      for(const it of items){if(it.k==='cross'){const om=R(1.6,3)*(ch(.5)?1:-1),ph=R(0,6.28);for(const q of[0,1.5708])feats.push({k:'sweep',p:pi(),j:it.j,lat:it.lat,L:it.rad,om,ph:ph+q,small:1,cross:1});feats.push({k:'peg',p:pi(),j:it.j,lat:it.lat,r:.3,h:1.1,hub:1})}
        else if(it.k==='block')feats.push({k:'block',p:pi(),j:it.j,lat:it.lat,hl:it.rad,ht:it.ht,hu:.45,ang:it.ang});else feats.push({k:'bump',p:pi(),j:it.j,lat:it.lat,r:.6,h:1.1})}
      run(5,.1,i=>({w:lerp(W2,W,(i+1)/5)}))},
    helix(){const turns=ch(.6)?1:2,rad=R(7.5,9.5),d=ch(.5)?1:-1,n=Math.round(2*Math.PI*rad*turns),dh=d*2*Math.PI*turns/n,w0=st.w;
      run(n,.13,i=>({dh,w:i<4?lerp(w0,3.2,(i+1)/4):3.2,rh:1.3}))},
    fork(){const ln=ch(.3)?3:2,wl=R(2.2,2.8),gap=R(1.4,2.2),H2=ln===2?2*wl+gap/2:3*wl+gap,w0=st.w,SP={id:SI+'f'+cur.S.length,lanes:ln===2?[-(wl+gap/2),wl+gap/2]:[-(2*wl+gap),0,2*wl+gap]};
      run(12,.1,i=>({w:lerp(w0,H2,Math.min(1,(i+1)/7)),split:SP}));const js=cur.S.length-1,sL=cur.S[js];
      if(ln===2)feats.push({k:'bump',p:pi(),j:js,lat:0,r:.7,h:1.3});else for(const l of[-(wl+gap/2),wl+gap/2])feats.push({k:'bump',p:pi(),j:js,lat:l,r:.6,h:1.3});
      const n=RI(38,56),A=R(-.5,.5),C=[];let c={x:sL.x,y:sL.y,z:sL.z,h:sL.h,d:sL.d};
      for(let i=0;i<n;i++){C.push({...c});const dh=A*Math.PI/(2*n)*Math.sin(Math.PI*i/n);c.h+=dh;c.x+=Math.sin(c.h);c.z+=Math.cos(c.h);c.y-=.1;c.d+=1}
      for(let i=1;i<n;i++)spine.push(C[i]);
      const bases=ln===2?[-(wl+gap/2),wl+gap/2]:[-(2*wl+gap),0,2*wl+gap];
      const pool=['plain','plain'];if(opt.holes)pool.push('holes','holes');if(opt.boost)pool.push('boost');if(opt.pegs)pool.push('pegs');if(opt.ice)pool.push('ice');if(opt.sweep)pool.push('sweep');if(opt.goo)pool.push('goo');
      bases.forEach((base,li)=>{const sg=Math.sign(base),bulge=sg?R(0,5):0,dip=R(0,Math.min(3,.1*n/Math.PI*.8)),ft=pool[Math.floor(rnd()*pool.length)];
        np('lane');const H=new Array(n).fill(null);
        const GG=new Array(n).fill(null);if(ft==='goo'){for(let q=RI(1,2);q>0;q--){const s=RI(5,n-12),L=RI(5,8),hh=ch(.5)?[-9,R(-.6,.2)]:[R(-.2,.6),9];for(let j=s;j<s+L;j++)(GG[j]=GG[j]||[]).push(hh)}}
        if(ft==='holes'){for(let q=RI(2,4);q>0;q--){const s=RI(6,n-8),L=RI(2,3),t=RI(0,2);const hh=t===0?[-9,-wl+R(.8,1.2)]:t===1?[wl-R(.8,1.2),9]:[-9,9];for(let j=s;j<s+(t===2?1:L);j++)(H[j]=H[j]||[]).push(hh)}}
        let oR=ch(.85),iR=ch(.5);if(!oR&&!iR)oR=true;if(ft==='boost')oR=iR=true;
        for(let i=0;i<n;i++){const t=i/(n-1),o=base+sg*bulge*Math.sin(Math.PI*t),hh=-dip*Math.sin(Math.PI*t),cc=C[i],rx=-Math.cos(cc.h),rz=Math.sin(cc.h);
          const edge=i<3||i>n-4;let rl,rr;if(sg<0){rl=oR;rr=edge?false:iR}else if(sg>0){rr=oR;rl=edge?false:iR}else{rl=edge?false:iR;rr=edge?false:ch(.3)}
          let type='n';if(ft==='boost'&&i%8>=2&&i%8<=4)type='boost';if(ft==='ice'&&i>2&&i<n-3){type='ice';rl=rr=true}if((ft==='pegs'||ft==='goo'||ft==='sweep')&&i>2&&i<n-3)rl=rr=true;
          cur.S.push({x:cc.x+rx*o,y:cc.y+hh,z:cc.z+rz*o,h:cc.h,dh:0,w:wl,rl,rr,rh:.9,holes:H[i],goo:GG[i],type,sec:'fork',si:SI,d:cc.d,wind:0,tag:null})}
        if(ft==='pegs')for(let i=6;i<n-6;i+=4)if(ch(.6))feats.push({k:'peg',p:pi(),j:i,lat:R(-wl+.6,wl-.6),r:.22,h:1.1});
        if(ft==='sweep'){feats.push({k:'sweep',p:pi(),j:n>>1,lat:0,L:wl*.9,om:R(1.4,2.4)*(ch(.5)?1:-1),ph:R(0,6.28)});feats.push({k:'peg',p:pi(),j:n>>1,lat:0,r:.45,h:1.2,hub:1})}
      });
      const e=C[n-1];st.x=e.x;st.y=e.y;st.z=e.z;st.h=e.h;st.d=e.d;st.w=H2;np('main');
      const sp=spine.length;run(10,.1,i=>({w:lerp(H2,W,i/9)}));spine.splice(sp,1)}
  };
  np('main');
  run(16,.1,i=>({w:6.2,rh:1.2,type:'start',tag:i===12?'gate':null}));
  cps.push({p:0,j:14,d:14});lastCp=14;connector(12);
  const H=opt.haz||{};const list=[['straight',2],['curve',3],['slalom',1.4],['holes',2,'holes'],['drop',1.5,'drops'],['pegs',1.5,'pegs'],['sweep',1.5,'sweep'],['ice',1.2,'ice'],['boost',1.2,'boost'],['wind',1,'wind'],['bridge',1,'bridge'],['helix',.7,'helix'],['fork',2.2,'forks'],['hammer',1.4,'hammer'],['piston',1.3,'piston'],['gate',1,'gate'],['paddle',1.1,'paddle'],['bumpers',1.1,'bumpers'],['doors',1.2,'doors'],['goo',1,'goo'],['cannon',1.2,'cannon'],['spinners',1.1,'spinners'],['plats',.9,'plats'],['jumps',1,'jumps'],['flippers',1.1,'flippers'],['falls',1,'falls'],['discs',1,'discs'],['twister',.9,'twister'],['popups',1.1,'popups']];if(X)list.push(['scatter',2.4]);
  let last=null,hx=0,since=0;
  opt.holes=H.holes;opt.boost=H.boost;opt.pegs=H.pegs;opt.ice=H.ice;opt.sweep=H.sweep;opt.goo=H.goo;
  while(st.d<opt.len){
    const c=list.filter(p=>(!p[2]||H[p[2]])&&p[0]!==last&&!(p[0]==='helix'&&hx>=2));
    let tot=0;for(const p of c)tot+=p[1]*(p[0]==='fork'&&since>3?2:1);let q=rnd()*tot,k=c[0][0];
    for(const p of c){q-=p[1]*(p[0]==='fork'&&since>3?2:1);if(q<=0){k=p[0];break}}
    if(k==='helix')hx++;since=k==='fork'?0:since+1;SEC=k;SI++;P[k]();connector(RI(4,8));last=k}
  SEC='finish';SI++;run(16,.08,i=>({w:3.8,tag:i===11?'finish':null}));
  const fin={p:pi(),j:cur.S.length-5};
  run(4,.05,i=>({w:lerp(3.8,6.5,(i+1)/4),rh:1.5}));
  run(14,.03,()=>({w:6.5,rh:1.5,type:'basin'}));
  const eb=cur.S.length;run(10,0,()=>({w:6.5,rh:1.5,sl:-.25,type:'basin'}));
  for(let lat=-6.1;lat<=6.1;lat+=.85)feats.push({k:'peg',p:pi(),j:cur.S.length-1,lat,r:.42,h:1.6,wall:1});
  // frames
  let minY=1e9,maxY=-1e9,minX=1e9,maxX=-1e9,minZ=1e9,maxZ=-1e9;
  for(const P2 of paths){const S=P2.S,n=S.length;
    for(let j=0;j<n;j++){const a=S[Math.max(0,j-1)],b=S[Math.min(n-1,j+1)];let tx=b.x-a.x,ty=b.y-a.y,tz=b.z-a.z;const l=Math.hypot(tx,ty,tz)||1;tx/=l;ty/=l;tz/=l;
      let hx=-tz,hz=tx;const hl=Math.hypot(hx,hz)||1;hx/=hl;hz/=hl;const u0x=-tx*ty,u0y=tx*tx+tz*tz,u0z=-tz*ty;const ul=Math.hypot(u0x,u0y,u0z)||1;
      let sdh=0,cn=0;for(let q=-3;q<=3;q++){const s=S[j+q];if(s){sdh+=s.dh;cn++}}const bk=Math.max(-.45,Math.min(.45,sdh/cn*3)),cb=Math.cos(bk),sb=Math.sin(bk);
      const rx=hx*cb+u0x/ul*sb,ry=u0y/ul*sb,rz=hz*cb+u0z/ul*sb;
      const s=S[j];s.tx=tx;s.ty=ty;s.tz=tz;s.rx=rx;s.ry=ry;s.rz=rz;s.ux=ry*tz-rz*ty;s.uy=rz*tx-rx*tz;s.uz=rx*ty-ry*tx;
      minY=Math.min(minY,s.y);maxY=Math.max(maxY,s.y);minX=Math.min(minX,s.x);maxX=Math.max(maxX,s.x);minZ=Math.min(minZ,s.z);maxZ=Math.max(maxZ,s.z)}}
  const grid=new Map(),ogrid=new Map();
  const ins=(g,x0,x1,z0,z1,v)=>{for(let ix=Math.floor(x0/CS);ix<=Math.floor(x1/CS);ix++)for(let iz=Math.floor(z0/CS);iz<=Math.floor(z1/CS);iz++){const k=(ix+30000)*65536+(iz+30000);let a=g.get(k);if(!a)g.set(k,a=[]);a.push(v)}};
  paths.forEach((P2,p)=>{const S=P2.S;for(let j=0;j<S.length-1;j++){const a=S[j],b=S[j+1],pd=Math.max(a.w,b.w)+1.6;
    ins(grid,Math.min(a.x,b.x)-pd,Math.max(a.x,b.x)+pd,Math.min(a.z,b.z)-pd,Math.max(a.z,b.z)+pd,{a,b,p,j})}});
  const obs=feats.map(f=>{const s=paths[f.p].S[f.j];const o={...f,ux:s.ux,uy:s.uy,uz:s.uz,rx:s.rx,ry:s.ry,rz:s.rz,tx:s.tx,ty:s.ty,tz:s.tz,
    x:s.x+s.rx*f.lat,y:s.y+s.ry*f.lat,z:s.z+s.rz*f.lat};
    if(f.ang){const cs=Math.cos(f.ang),sn=Math.sin(f.ang),tx=o.tx,ty=o.ty,tz=o.tz,rx=o.rx,ry=o.ry,rz=o.rz;o.tx=tx*cs+rx*sn;o.ty=ty*cs+ry*sn;o.tz=tz*cs+rz*sn;o.rx=rx*cs-tx*sn;o.ry=ry*cs-ty*sn;o.rz=rz*cs-tz*sn}
    if(f.k==='sweep'){const l=f.lat||0;o.x=s.x+s.rx*l+s.ux*.45;o.y=s.y+s.ry*l+s.uy*.45;o.z=s.z+s.rz*l+s.uz*.45}
    const rr=({sweep:f.L,hammer:f.Lh+1,piston:f.w+f.ext,gate:f.w,paddle:f.L+.5,cannon:f.w+2,plat:f.w+f.Lg,flip:f.Lf+.3,disc:f.R,block:f.hl+.3,tornado:f.Rt+f.A+.5,pop:.8}[f.k]??f.r)+1.2;ins(ogrid,o.x-rr,o.x+rr,o.z-rr,o.z+rr,o);return o});
  const fs=paths[fin.p].S[fin.j];
  return{seed,paths,cps,obs,doors,falls,grid,ogrid,spine,finishD:fs.d,fin,minY,maxY,minX,maxX,minZ,maxZ,len:fs.d};
}

function doorOpen(d,t){return mod1((t+d.ph)/d.per)<d.of}
function mod1(x){return x-Math.floor(x)}
function doorAt(a,lat){if(!(a.door>=0))return false;const d=TR.doors[a.door];return lat>d.a&&lat<d.b&&doorOpen(d,simT)}
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
function pistE(o,t){const f=mod1((t+o.ph)/o.per);return f<.12?smooth(f/.12):f<.35?1:f<.6?1-smooth((f-.35)/.25):0}
function gateG(o,t){return(o.w-o.gap/2-.15)*Math.sin(o.om*t+o.ph)}
function hamTh(o,t){return o.A*Math.sin(o.om*t+o.ph)}
function cannonLat(o,t){const f=mod1((t+o.ph)/o.per)*o.per,D=2*(o.w+1.6);if(f*o.vb>D)return null;return o.sg*(o.w+1.6)-o.sg*o.vb*f}
function platC(o,t){return(o.w-o.pw/2)*Math.sin(o.om*t+o.ph)}
function flipTh(o,t){const f=mod1((t+o.ph)/o.per),e=f<.06?smooth(f/.06):f<.2?1:f<.45?1-smooth((f-.2)/.25):0;return o.r0+(o.r1-o.r0)*e}
function popE(o,t){const f=mod1((t+o.ph)/o.per);return f<.07?smooth(f/.07):f<.3?1:f<.45?1-smooth((f-.3)/.15):0}
function twLat(o,t){return o.A*Math.sin(o.om*t+o.ph)}
function scatterV(m,nx,ny,nz,k){let ax=Math.random()-.5,ay=Math.random()-.5,az=Math.random()-.5;const d=ax*nx+ay*ny+az*nz;ax-=nx*d;ay-=ny*d;az-=nz*d;const l=Math.hypot(ax,ay,az)||1;m.vx+=ax/l*k;m.vy+=ay/l*k;m.vz+=az/l*k}
function hitEvt(m){if(simT-(m.lastHit||0)>.25){m.lastHit=simT;onEvt('hit',m)}}
function resp(m,nx,ny,nz,vx,vy,vz,e){const vn=(m.vx-vx)*nx+(m.vy-vy)*ny+(m.vz-vz)*nz;if(vn>=0)return;const v=m.rv||0;e=Math.max(0,e*(m.bnc||1)*(1+(Math.random()-.5)*.35*v));m.vx-=nx*vn*(1+e);m.vy-=ny*vn*(1+e);m.vz-=nz*vn*(1+e);if(v)scatterV(m,nx,ny,nz,-vn*.09*v);
  if(-vn>4)hitEvt(m);if(ROPT.stun&&-vn>9&&simT>m.stunUntil&&m.st!==FIN){m.stunUntil=simT+.8;m.stuns++;onEvt('stun',m)}}
function boxHit(m,o,cx,cy,cz,hT,hR,hU,vx,vy,vz,e){const dx=m.x-cx,dy=m.y-cy,dz=m.z-cz,lt=dx*o.tx+dy*o.ty+dz*o.tz,lr=dx*o.rx+dy*o.ry+dz*o.rz,lu=dx*o.ux+dy*o.uy+dz*o.uz;
  if(lt>hT+RAD||lt<-hT-RAD||lr>hR+RAD||lr<-hR-RAD||lu>hU+RAD||lu<-hU-RAD)return;
  let nt=lt-Math.max(-hT,Math.min(hT,lt)),nr=lr-Math.max(-hR,Math.min(hR,lr)),nu=lu-Math.max(-hU,Math.min(hU,lu)),d=Math.hypot(nt,nr,nu),pen;
  if(d>1e-6){if(d>=RAD)return;pen=RAD-d;nt/=d;nr/=d;nu/=d}
  else{const pt=hT-Math.abs(lt),pr=hR-Math.abs(lr),pu=hU-Math.abs(lu);nt=nr=nu=0;if(pr<=pt&&pr<=pu){nr=lr<0?-1:1;pen=pr+RAD}else if(pt<=pu){nt=lt<0?-1:1;pen=pt+RAD}else{nu=lu<0?-1:1;pen=pu+RAD}}
  const nx=o.tx*nt+o.rx*nr+o.ux*nu,ny=o.ty*nt+o.ry*nr+o.uy*nu,nz=o.tz*nt+o.rz*nr+o.uz*nu;m.x+=nx*pen;m.y+=ny*pen;m.z+=nz*pen;resp(m,nx,ny,nz,vx,vy,vz,e)}
function traits(rv){const v=rv===0?0:rv===2?1.8:1,q=()=>(Math.random()-.5)*v;return{mass:1+q()*.5,bnc:1+q()*.7,drag:1+q()*.7,grip:1+q()*.6,rv:v}}
let TR=null,M=[],simT=0,raceT0=0,finCount=0,ROPT={respawn:true,delay:3,stun:true},onEvt=()=>{},onTap=null;
function initRace(tr,names,opt){TR=tr;ROPT=opt;simT=0;raceT0=0;finCount=0;M=[];
  const S=tr.paths[0].S,n=names.length,ord=[...Array(n).keys()];if(opt.order!=='list')for(let i=n-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[ord[i],ord[j]]=[ord[j],ord[i]]}
  for(let k=0;k<n;k++){const row=Math.floor(k/10),col=k%10,per=Math.min(10,n-row*10),s=S[Math.max(1,11-row)],lat=(col-(per-1)/2)*1.15+(Math.random()-.5)*.08;
    const i=ord[k];M[i]={i,slot:k,name:names[i],x:s.x+s.rx*lat+s.ux*RAD,y:s.y+s.ry*lat+s.uy*RAD,z:s.z+s.rz*lat+s.uz*RAD,vx:0,vy:0,vz:0,st:RACE,contact:true,air:0,lastY:s.y,
      progress:s.d,bestP:s.d,bestT:0,cp:0,stunUntil:0,respAt:0,ghostUntil:0,place:0,ftime:0,stk:0,kick:0,falls:0,stuns:0,
      ...traits(opt.rv),jit:0,tx:s.tx,ty:s.ty,tz:s.tz,rx:s.rx,ry:s.ry,rz:s.rz,ux:s.ux,uy:s.uy,uz:s.uz,sx:s.x+s.rx*lat,sy:s.y+s.ry*lat,sz:s.z+s.rz*lat,surf:'start',wind:0,h:0,lat,dw:s.w,sk:null};const m=M[i];m.px=m.ix=m.x;m.py=m.iy=m.y;m.pz=m.iz=m.z}
}
function fall(m,quick){if(m.st===FIN){const f=TR.fin,s=TR.paths[f.p].S[Math.min(TR.paths[f.p].S.length-1,f.j+8)];m.x=m.px=s.x+s.ux;m.y=m.py=s.y+s.uy;m.z=m.pz=s.z+s.uz;m.vx=m.vy=m.vz=0;m.air=0;m.lastY=m.y;return}
  if(ROPT.respawn){m.st=FALLEN;m.respAt=simT+(quick?.4:ROPT.delay);m.falls++}else m.st=OUT;onEvt('fall',m)}
function respawn(m){const c=TR.cps[m.cp],s=TR.paths[c.p].S[c.j],lat=(Math.random()*2-1)*Math.max(0,s.w-.9);
  m.x=s.x+s.rx*lat+s.ux*1.1;m.y=s.y+s.ry*lat+s.uy*1.1;m.z=s.z+s.rz*lat+s.uz*1.1;m.vx=s.tx*3;m.vy=s.ty*3;m.vz=s.tz*3;
  m.st=GHOST;m.ghostUntil=simT+1.5;m.progress=s.d;m.bestP=s.d;m.bestT=simT;m.air=0;m.lastY=m.y;m.px=m.x;m.py=m.y;m.pz=m.z;m.sk=null;m.stunUntil=0;m.stk=0;m.kick=0;m.tx=s.tx;m.ty=s.ty;m.tz=s.tz;onEvt('respawn',m)}
function trackCollide(m){m.contact=false;const cell=TR.grid.get(gkey(m.x,m.z));if(!cell)return;let bh=9;
  for(const sg of cell){const a=sg.a,b=sg.b,abx=b.x-a.x,aby=b.y-a.y,abz=b.z-a.z,L2=abx*abx+aby*aby+abz*abz;
    const t=((m.x-a.x)*abx+(m.y-a.y)*aby+(m.z-a.z)*abz)/L2;if(t<-.15||t>1.15)continue;const tc=t<0?0:t>1?1:t;
    const cx=a.x+abx*tc,cy=a.y+aby*tc,cz=a.z+abz*tc;
    let rx=a.rx+(b.rx-a.rx)*tc,ry=a.ry+(b.ry-a.ry)*tc,rz=a.rz+(b.rz-a.rz)*tc,ux=a.ux+(b.ux-a.ux)*tc,uy=a.uy+(b.uy-a.uy)*tc,uz=a.uz+(b.uz-a.uz)*tc;
    let l=Math.hypot(rx,ry,rz);rx/=l;ry/=l;rz/=l;l=Math.hypot(ux,uy,uz);ux/=l;uy/=l;uz/=l;
    const w=a.w+(b.w-a.w)*tc,dx=m.x-cx,dy=m.y-cy,dz=m.z-cz,lat=dx*rx+dy*ry+dz*rz,h=dx*ux+dy*uy+dz*uz;
    if(h<-.7||h>2.4)continue;const al=Math.abs(lat),sgn=lat<0?-1:1;
    if(al<=w){if(h<RAD&&h>-.6&&!inHole(a.holes,lat)&&!doorAt(a,lat)){const pen=RAD-h;m.x+=ux*pen;m.y+=uy*pen;m.z+=uz*pen;
        const vn=m.vx*ux+m.vy*uy+m.vz*uz;if(vn<0){const imp=-vn,e=imp>3?.25*(m.bnc||1):0;m.vx-=ux*vn*(1+e);m.vy-=uy*vn*(1+e);m.vz-=uz*vn*(1+e);
          if(ROPT.stun&&imp>STUNV&&m.air>.3&&simT>m.stunUntil&&m.st!==FIN&&a.type!=='water'){m.stunUntil=simT+Math.min(3,1.1+(imp-STUNV)*.2);m.stuns++;onEvt('stun',m)}}
        m.contact=true;const ah=Math.abs(h);if(ah<bh){bh=ah;m.tx=a.tx;m.ty=a.ty;m.tz=a.tz;m.rx=rx;m.ry=ry;m.rz=rz;m.ux=ux;m.uy=uy;m.uz=uz;
          m.sx=m.x-ux*RAD;m.sy=m.y-uy*RAD;m.sz=m.z-uz*RAD;m.cprog=a.d+(b.d-a.d)*tc;m.surf=a.type;m.pth=sg.p;m.lat=lat;m.dw=w;m.split=a.split;m.wind=a.wind;m.goo=!!a.goo&&inHole(a.goo,lat)}}}
    else if(al<w+RAD&&h<RAD&&h>-RAD&&!(sgn<0?a.rl:a.rr)){const ex=cx+rx*sgn*w,ey=cy+ry*sgn*w,ez=cz+rz*sgn*w;let qx=m.x-ex,qy=m.y-ey,qz=m.z-ez;
      const tl=Math.sqrt(L2),tx=abx/tl,ty=aby/tl,tz=abz/tl,qt=qx*tx+qy*ty+qz*tz;qx-=tx*qt;qy-=ty*qt;qz-=tz*qt;const d=Math.hypot(qx,qy,qz);
      if(d<RAD&&d>1e-6){const nx=qx/d,ny=qy/d,nz=qz/d,pen=RAD-d;m.x+=nx*pen;m.y+=ny*pen;m.z+=nz*pen;const vn=m.vx*nx+m.vy*ny+m.vz*nz;if(vn<0){m.vx-=nx*vn;m.vy-=ny*vn;m.vz-=nz*vn}}}
    if((sgn<0?a.rl:a.rr)&&al>w-RAD&&al<w+.2&&h<a.rh+.25&&h>-.5){const pen=al-(w-RAD);m.x-=rx*sgn*pen;m.y-=ry*sgn*pen;m.z-=rz*sgn*pen;
      const vl=(m.vx*rx+m.vy*ry+m.vz*rz)*sgn;if(vl>0){const k=vl*1.35*sgn;m.vx-=rx*k;m.vy-=ry*k;m.vz-=rz*k}}}
}
function obstCollide(m){const cell=TR.ogrid.get(gkey(m.x,m.z));if(!cell)return;
  for(const o of cell){const dx=m.x-o.x,dy=m.y-o.y,dz=m.z-o.z;
    if(o.k==='hammer'){const a=o.om*simT+o.ph,th=o.A*Math.sin(a),c=Math.cos(th),s=Math.sin(th),
        hx=o.x+o.ux*o.H+(o.rx*s-o.ux*c)*o.Lh,hy=o.y+o.uy*o.H+(o.ry*s-o.uy*c)*o.Lh,hz=o.z+o.uz*o.H+(o.rz*s-o.uz*c)*o.Lh;
      let nx=m.x-hx,ny=m.y-hy,nz=m.z-hz;const d=Math.hypot(nx,ny,nz),rr=o.hr+RAD;if(d>=rr||d<1e-6)continue;nx/=d;ny/=d;nz/=d;m.x+=nx*(rr-d);m.y+=ny*(rr-d);m.z+=nz*(rr-d);
      const w=o.A*o.om*Math.cos(a)*o.Lh;resp(m,nx,ny,nz,(o.rx*c+o.ux*s)*w,(o.ry*c+o.uy*s)*w,(o.rz*c+o.uz*s)*w,.9);o.hit=simT;continue}
    if(o.k==='piston'){const e=pistE(o,simT),ed=(pistE(o,simT+.004)-e)/.004,hl=(o.ext+.4)/2,c=o.sg*(o.w+hl-o.ext*e),v=-o.sg*o.ext*ed;
      boxHit(m,o,o.x+o.rx*c+o.ux*.55,o.y+o.ry*c+o.uy*.55,o.z+o.rz*c+o.uz*.55,.8,hl,.55,o.rx*v,o.ry*v,o.rz*v,.5);continue}
    if(o.k==='gate'){const g=gateG(o,simT),gv=gateG(o,simT+.004),v=(gv-g)/.004,lo=-o.w-.25,hi=o.w+.25,g0=g-o.gap/2,g1=g+o.gap/2;
      for(const [p,q] of[[lo,g0],[g1,hi]]){if(q-p<.05)continue;const c=(p+q)/2;boxHit(m,o,o.x+o.rx*c+o.ux*.45,o.y+o.ry*c+o.uy*.45,o.z+o.rz*c+o.uz*.45,.15,(q-p)/2,.45,o.rx*v,o.ry*v,o.rz*v,.3)}continue}
    if(o.k==='cannon'){const l=cannonLat(o,simT);if(l===null)continue;const bx=o.x+o.rx*l+o.ux*.55,by=o.y+o.ry*l+o.uy*.55,bz=o.z+o.rz*l+o.uz*.55;
      let nx=m.x-bx,ny=m.y-by,nz=m.z-bz;const d=Math.hypot(nx,ny,nz),rr=o.br+RAD;if(d>=rr||d<1e-6)continue;nx/=d;ny/=d;nz/=d;m.x+=nx*(rr-d);m.y+=ny*(rr-d);m.z+=nz*(rr-d);
      const v=-o.sg*o.vb;resp(m,nx,ny,nz,o.rx*v,o.ry*v,o.rz*v,.6);continue}
    if(o.k==='plat'){const c=platC(o,simT),v=(platC(o,simT+.004)-c)/.004,cx=o.x+o.tx*o.toff+o.rx*c-o.ux*.15,cy=o.y+o.ty*o.toff+o.ry*c-o.uy*.15,cz=o.z+o.tz*o.toff+o.rz*c-o.uz*.15;
      boxHit(m,o,cx,cy,cz,o.Lg/2+.35,o.pw/2,.15,o.rx*v,o.ry*v,o.rz*v,0);continue}
    if(o.k==='block'){boxHit(m,o,o.x+o.ux*o.hu,o.y+o.uy*o.hu,o.z+o.uz*o.hu,o.ht,o.hl,o.hu,0,0,0,.4);continue}
    if(o.k==='flip'){const th=flipTh(o,simT),om=(flipTh(o,simT+.003)-th)/.003,cs=Math.cos(th),sn=Math.sin(th),
        ex=-o.sg*o.rx*cs+o.tx*sn,ey=-o.sg*o.ry*cs+o.ty*sn,ez=-o.sg*o.rz*cs+o.tz*sn,px=o.x+o.ux*.42,py=o.y+o.uy*.42,pz=o.z+o.uz*.42;
      let s=(m.x-px)*ex+(m.y-py)*ey+(m.z-pz)*ez;if(s<0)s=0;if(s>o.Lf)s=o.Lf;const qx=px+ex*s,qy=py+ey*s,qz=pz+ez*s;let nx=m.x-qx,ny=m.y-qy,nz=m.z-qz;const d=Math.hypot(nx,ny,nz),rr=.24+RAD;
      if(d>=rr||d<1e-6)continue;nx/=d;ny/=d;nz/=d;m.x+=nx*(rr-d);m.y+=ny*(rr-d);m.z+=nz*(rr-d);
      const fx=o.sg*o.rx*sn+o.tx*cs,fy=o.sg*o.ry*sn+o.ty*cs,fz=o.sg*o.rz*sn+o.tz*cs,vs=Math.max(-14,Math.min(14,om*s));resp(m,nx,ny,nz,fx*vs,fy*vs,fz*vs,.55);if(Math.abs(om)>3)o.hit=simT;continue}
    if(o.k==='disc'){const h=dx*o.ux+dy*o.uy+dz*o.uz;if(h<.2||h>.95||!m.contact)continue;const qx=dx-o.ux*h,qy=dy-o.uy*h,qz=dz-o.uz*h;if(qx*qx+qy*qy+qz*qz>o.R*o.R)continue;
      const vx=o.om*(o.uy*qz-o.uz*qy),vy=o.om*(o.uz*qx-o.ux*qz),vz=o.om*(o.ux*qy-o.uy*qx),k=Math.min(1,2.6*DT);let rx=m.vx-vx,ry=m.vy-vy,rz=m.vz-vz;const rn=rx*o.ux+ry*o.uy+rz*o.uz;rx-=o.ux*rn;ry-=o.uy*rn;rz-=o.uz*rn;
      m.vx-=rx*k;m.vy-=ry*k;m.vz-=rz*k;continue}
    if(o.k==='tornado'){const l=twLat(o,simT),cx=o.x+o.rx*l,cy=o.y+o.ry*l,cz=o.z+o.rz*l,ex=m.x-cx,ey=m.y-cy,ez=m.z-cz,h=ex*o.ux+ey*o.uy+ez*o.uz;if(h<-.5||h>5)continue;
      const qx=ex-o.ux*h,qy=ey-o.uy*h,qz=ez-o.uz*h,rho=Math.hypot(qx,qy,qz);if(rho>o.Rt||rho<1e-4)continue;const f=1-rho/o.Rt,ix=-qx/rho,iy=-qy/rho,iz=-qz/rho,
        tx=o.uy*qz-o.uz*qy,ty=o.uz*qx-o.ux*qz,tz=o.ux*qy-o.uy*qx,tl=Math.hypot(tx,ty,tz)||1,T1=16*f*DT/tl*rho,I1=7*f*DT,U1=rho<1.1&&h<3.2?34*DT:0;
      m.vx+=tx/tl*16*f*DT+ix*I1+o.ux*U1;m.vy+=ty/tl*16*f*DT+iy*I1+o.uy*U1;m.vz+=tz/tl*16*f*DT+iz*I1+o.uz*U1;continue}
    if(o.k==='pop'){const e=popE(o,simT),v=(popE(o,simT+.003)-e)/.003*.92,top=-.02+.92*e;if(top<.05)continue;
      boxHit(m,o,o.x+o.ux*(top-o.hs),o.y+o.uy*(top-o.hs),o.z+o.uz*(top-o.hs),o.hs,o.hs,o.hs,o.ux*v,o.uy*v,o.uz*v,0);continue}
    if(o.k==='paddle'){const dl=dx*o.rx+dy*o.ry+dz*o.rz;if(dl>o.b+.1||dl<o.a-.1)continue;const pt0=dx*o.tx+dy*o.ty+dz*o.tz,pu0=dx*o.ux+dy*o.uy+dz*o.uz-o.H;
      if(pt0*pt0+pu0*pu0>(o.L+RAD+.2)**2)continue;
      for(let b=0;b<o.nb;b++){const ph=o.ph+o.om*simT+b*6.2832/o.nb,sn=Math.sin(ph),cs=Math.cos(ph);let s=pt0*sn-pu0*cs;if(s<0)s=0;if(s>o.L)s=o.L;
        const pt=pt0-sn*s,pu=pu0+cs*s,d=Math.hypot(pt,pu),rr=.1+RAD;if(d>=rr||d<1e-6)continue;const nt=pt/d,nu=pu/d,nx=o.tx*nt+o.ux*nu,ny=o.ty*nt+o.uy*nu,nz=o.tz*nt+o.uz*nu;
        m.x+=nx*(rr-d);m.y+=ny*(rr-d);m.z+=nz*(rr-d);const vs=o.om*s;resp(m,nx,ny,nz,(o.tx*cs+o.ux*sn)*vs,(o.ty*cs+o.uy*sn)*vs,(o.tz*cs+o.uz*sn)*vs,.4);
        const fs=(o.a+o.b)>0?-1:1,vl=(m.vx*o.rx+m.vy*o.ry+m.vz*o.rz)*fs;if(vl<1.8){const k=(1.8-vl)*fs;m.vx+=o.rx*k;m.vy+=o.ry*k;m.vz+=o.rz*k}}continue}
    if(o.k==='sweep'){if(dx*dx+dy*dy+dz*dz>(o.L+1.2)**2)continue;const th=o.ph+o.om*simT,c=Math.cos(th),s=Math.sin(th);
      const ex=o.rx*c+o.tx*s,ey=o.ry*c+o.ty*s,ez=o.rz*c+o.tz*s;let al=dx*ex+dy*ey+dz*ez;if(al>o.L)al=o.L;if(al<-o.L)al=-o.L;
      const qx=o.x+ex*al,qy=o.y+ey*al,qz=o.z+ez*al;let nx=m.x-qx,ny=m.y-qy,nz=m.z-qz;const d=Math.hypot(nx,ny,nz),rr=.28+RAD;if(d>=rr||d<1e-6)continue;
      nx/=d;ny/=d;nz/=d;m.x+=nx*(rr-d);m.y+=ny*(rr-d);m.z+=nz*(rr-d);
      const fx=o.tx*c-o.rx*s,fy=o.ty*c-o.ry*s,fz=o.tz*c-o.rz*s,va=o.om*al,vax=fx*va,vay=fy*va,vaz=fz*va;
      const vn=(m.vx-vax)*nx+(m.vy-vay)*ny+(m.vz-vaz)*nz;if(vn<0){const k=1+.5*(m.bnc||1)*(1+(Math.random()-.5)*.35*(m.rv||0));m.vx-=nx*vn*k;m.vy-=ny*vn*k;m.vz-=nz*vn*k;
        if(ROPT.stun&&-vn>9&&simT>m.stunUntil&&m.st!==FIN){m.stunUntil=simT+.8;m.stuns++;onEvt('stun',m)}}
      continue}
    const al=dx*o.ux+dy*o.uy+dz*o.uz;if(al<-RAD||al>o.h+RAD)continue;const qx=dx-o.ux*al,qy=dy-o.uy*al,qz=dz-o.uz*al,d2=qx*qx+qy*qy+qz*qz,rr=o.r+RAD;
    if(d2>=rr*rr||d2<1e-8)continue;const d=Math.sqrt(d2),nx=qx/d,ny=qy/d,nz=qz/d;m.x+=nx*(rr-d);m.y+=ny*(rr-d);m.z+=nz*(rr-d);
    const vn=m.vx*nx+m.vy*ny+m.vz*nz;if(vn<0){const v=m.rv||0,e=(o.k==='bump'?(o.big?.5:.9):o.wall?.2:.55)*(m.bnc||1)*(1+(Math.random()-.5)*.35*v);m.vx-=nx*vn*(1+e);m.vy-=ny*vn*(1+e);m.vz-=nz*vn*(1+e);if(v)scatterV(m,nx,ny,nz,-vn*.09*v);
      if(o.k==='bump'&&m.vx*m.vx+m.vy*m.vy+m.vz*m.vz<196){const K=o.kick||KICK,nt=nx*o.tx+ny*o.ty+nz*o.tz;let kx=nx,ky=ny,kz=nz;if(nt<0){kx-=o.tx*nt;ky-=o.ty*nt;kz-=o.tz*nt;const kl=Math.hypot(kx,ky,kz)||1;kx/=kl;ky/=kl;kz/=kl}m.vx+=kx*K;m.vy+=ky*K;m.vz+=kz*K;o.hit=simT;if(-vn>2)hitEvt(m)}}}
}
function step(){const dt=DT;simT+=dt;
  for(const m of M){m.px=m.x;m.py=m.y;m.pz=m.z;
    if(m.st===FALLEN){if(simT>=m.respAt)respawn(m);continue}if(m.st===OUT)continue;
    if(m.st===GHOST&&simT>m.ghostUntil)m.st=RACE;
    m.vy-=G*dt;if(simT<m.stunUntil){const k=Math.max(0,1-3.5*dt);m.vx*=k;m.vz*=k}
    const sp=Math.hypot(m.vx,m.vy,m.vz);if(sp>MAXV){const k=MAXV/sp;m.vx*=k;m.vy*=k;m.vz*=k}
    m.x+=m.vx*dt;m.y+=m.vy*dt;m.z+=m.vz*dt;trackCollide(m);obstCollide(m);
    if(m.contact){m.air=0;m.lastY=m.y;m.progress=m.cprog;const ty=m.surf,dr=(ty==='ice'?.05:ty==='basin'?1.4:m.goo?1.5:ty==='water'?.8:.13)*(ty==='basin'?1:m.drag||1),k=1-dr*dt;m.vx*=k;m.vy*=k;m.vz*=k;{const vl=(m.vx*m.rx+m.vy*m.ry+m.vz*m.rz)*(ty==='ice'?.3:.9)*(m.grip||1)*dt;m.vx-=m.rx*vl;m.vy-=m.ry*vl;m.vz-=m.rz*vl}
      if(m.rv){m.jit=m.jit*.97+(Math.random()-.5)*.5*m.rv;const g=m.jit*dt;m.vx+=m.rx*g;m.vy+=m.ry*g;m.vz+=m.rz*g}
      if(m.split&&m.st!==FIN){const sp=m.split;if(m.sk!==sp.id){m.sk=sp.id;m.tgt=sp.lanes[Math.floor(Math.random()*sp.lanes.length)]}const vl=m.vx*m.rx+m.vy*m.ry+m.vz*m.rz,ac=Math.max(-20,Math.min(20,(m.tgt-m.lat)*9-vl*4))*dt;m.vx+=m.rx*ac;m.vy+=m.ry*ac;m.vz+=m.rz*ac}
      if(ty==='boost'){m.vx+=m.tx*BOOST*dt;m.vy+=m.ty*BOOST*dt;m.vz+=m.tz*BOOST*dt}
      if(ty==='water'){const g=3*dt,wl=Math.sin(simT*3.1+m.i*1.7)*3.2*dt;m.vx+=m.tx*g+m.rx*wl;m.vy+=m.ty*g+m.ry*wl;m.vz+=m.tz*g+m.rz*wl}
      if(ty==='jump'&&simT>(m.jt||0)+.6){m.jt=simT;const vu=m.vx*m.ux+m.vy*m.uy+m.vz*m.uz,ad=Math.max(0,9-vu);m.vx+=m.ux*ad+m.tx*1.5;m.vy+=m.uy*ad+m.ty*1.5;m.vz+=m.uz*ad+m.tz*1.5;m.contact=false;onEvt('jump',m)}
      if(m.wind){const g=m.wind*Math.sin(simT*1.4+m.progress*.12)*dt;m.vx+=m.rx*g;m.vy+=m.ry*g;m.vz+=m.rz*g}
      if(m.st===RACE||m.st===GHOST){if(m.progress>=TR.finishD){m.st=FIN;m.place=++finCount;m.ftime=simT-raceT0;onEvt('finish',m)}
        while(m.cp+1<TR.cps.length&&m.progress>=TR.cps[m.cp+1].d)m.cp++}
      const s2=Math.hypot(m.vx,m.vy,m.vz);if(s2<.6&&m.st!==FIN){m.stk+=dt;if(m.stk>2.5){m.stk=0;m.kick++;
          if(m.kick>3&&ROPT.respawn){fall(m,true);continue}const kk=m.kick%3,ft=kk===1?5:kk===2?-4:0,fl=(Math.random()<.5?-1:1)*(kk===1?2:6),fu=kk===0?3:2;m.vx+=m.tx*ft+m.rx*fl+m.ux*fu;m.vy+=m.ty*ft+m.ry*fl+m.uy*fu;m.vz+=m.tz*ft+m.rz*fl+m.uz*fu}}
      else if(s2>2){m.stk=0;m.kick=0}}
    else m.air+=dt;
    if(m.st===RACE){if(m.progress>m.bestP+3){m.bestP=m.progress;m.bestT=simT}else if(simT-m.bestT>20&&simT-raceT0>5){fall(m,true);continue}}
    if((m.air>.5&&m.y<m.lastY-14)||m.y<TR.minY-30)fall(m)}
  for(let i=0;i<M.length;i++){const a=M[i];if(a.st!==RACE&&a.st!==FIN)continue;
    for(let j=i+1;j<M.length;j++){const b=M[j];if(b.st!==RACE&&b.st!==FIN)continue;const dx=b.x-a.x;if(dx>1||dx<-1)continue;const dz=b.z-a.z;if(dz>1||dz<-1)continue;const dy=b.y-a.y;if(dy>1||dy<-1)continue;
      const d2=dx*dx+dy*dy+dz*dz;if(d2>=1||d2<1e-9)continue;const d=Math.sqrt(d2),nx=dx/d,ny=dy/d,nz=dz/d,pn=(1-d)/2;
      const ma=a.mass||1,mb=b.mass||1,ia=1/ma,ib=1/mb,fa=ia/(ia+ib)*2,fb=ib/(ia+ib)*2;a.x-=nx*pn*fa;a.y-=ny*pn*fa;a.z-=nz*pn*fa;b.x+=nx*pn*fb;b.y+=ny*pn*fb;b.z+=nz*pn*fb;const rel=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny+(b.vz-a.vz)*nz;
      if(rel<0){if(rel<-1.6&&onTap)onTap(a,-rel);const e=.5*((a.bnc||1)+(b.bnc||1))/2,im=-(1+e)*rel/(ia+ib);a.vx-=nx*im*ia;a.vy-=ny*im*ia;a.vz-=nz*im*ia;b.vx+=nx*im*ib;b.vy+=ny*im*ib;b.vz+=nz*im*ib}}}
}
function ranking(){return M.slice().sort((a,b)=>{const fa=a.st===FIN,fb=b.st===FIN;if(fa&&fb)return a.place-b.place;if(fa)return -1;if(fb)return 1;
  const oa=a.st===OUT,ob=b.st===OUT;if(oa!==ob)return oa?1:-1;return b.progress-a.progress})}
