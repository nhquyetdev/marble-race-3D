/* ui.js - options, flags and photos, saved setups */
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LENS={short:380,mid:650,long:1000,xl:1500};
const HAZ=['forks','holes','drops','ice','boost','wind','pegs','sweep','bridge','helix','hammer','piston','gate','paddle','bumpers','doors','goo','cannon','spinners','plats','jumps','flippers','falls','discs','twister','popups'].map(k=>[k]);
const SPDS=[.5,1,2,3];
const CAMS=['lead','follow','over','free'].map(k=>[k]);
const DEF={lang:'en',names:'',count:50,len:'mid',seed:'',respawn:true,delay:3,stun:true,haz:Object.fromEntries(HAZ.map(h=>[h[0],true])),speed:1,cam:'lead',sound:true,gfx:'auto',order:'rand',theme:'sky',xrng:false,rv:'normal',allNames:false,v2:1};
const KEY='dua-bi-3d-v1';let FIRST=true;
function load(){try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&typeof s==='object'){FIRST=false;if(!s.v2)delete s.gfx;return{...DEF,...s,v2:1,haz:{...DEF.haz,...(s.haz||{})}}}}catch(e){}return JSON.parse(JSON.stringify(DEF))}
let O=load();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(O))}catch(e){}};
const CODE='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newSeed=()=>Array.from({length:6},()=>CODE[Math.floor(Math.random()*CODE.length)]).join('');
const L=()=>T[O.lang]||T.en;
const cleanSeed=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9-]/g,'').slice(0,16);
/* A shared track is CODE.length.traps(.x), so whoever opens it gets the very same track.
   Old links that hold only the code still work. */
const LK=Object.keys(LENS);
function shareCode(){let b=0;HAZ.forEach((h,i)=>{if(O.haz[h[0]])b|=1<<i});return O.seed+'.'+O.len[0]+'.'+(b>>>0).toString(16)+(O.xrng?'.x':'')}
function readShare(s){const p=String(s||'').trim().split('.'),c=cleanSeed(p[0]);if(!c)return false;O.seed=c;if(p.length>=3){const l=LK.find(k=>k[0]===p[1].toLowerCase());if(l)O.len=l;const b=parseInt(p[2],16);if(b>=0)HAZ.forEach((h,i)=>{O.haz[h[0]]=!!(b&(1<<i))});O.xrng=(p[3]||'').toLowerCase()==='x'}return true}
readShare(location.hash.slice(1));if(!O.seed)O.seed=newSeed();if(!T[O.lang])O.lang='en';if(!['sky','room'].includes(O.theme))O.theme='sky';if(!['auto','ultra','high','mid','low'].includes(O.gfx))O.gfx='auto';if(!LENS[O.len])O.len='mid';

/* ---------- flags and photos on marbles ---------- */
const SKKEY='dua-bi-3d-skins';let SK={};try{const v=JSON.parse(localStorage.getItem(SKKEY)||'{}');if(v&&typeof v==='object')SK=v}catch(e){}
function saveSK(){try{localStorage.setItem(SKKEY,JSON.stringify(SK));return true}catch(e){$('#skinNote').textContent=L().skFull;return false}}
const FCODES=Object.keys(FLAGS);
const FEXTRA={en:{'GB-ENG':'England','GB-SCT':'Scotland','GB-WLS':'Wales','GB-NIR':'Northern Ireland','ES-CT':'Catalonia','BQ-BO':'Bonaire','BQ-SA':'Saba','BQ-SE':'Sint Eustatius'},vi:{'GB-ENG':'Anh','GB-SCT':'Scotland','GB-WLS':'Xứ Wales','GB-NIR':'Bắc Ireland','ES-CT':'Catalonia','BQ-BO':'Bonaire','BQ-SA':'Saba','BQ-SE':'Sint Eustatius'}};
let DN=null,DNl='';
function cname(c){const x=(FEXTRA[O.lang]||FEXTRA.en)[c];if(x)return x;try{if(DNl!==O.lang){DN=new Intl.DisplayNames([O.lang==='vi'?'vi':'en'],{type:'region'});DNl=O.lang}return DN.of(c)||c}catch(e){return c}}
const flagURL=c=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(FLAGS[c]||'');
const IMG=new Map();
function getImg(src){let p=IMG.get(src);if(!p){p=new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=rej;im.src=src});IMG.set(src,p)}return p}
const FTH=new Map();
function flagThumb(c,cb){if(FTH.has(c))return FTH.get(c);FTH.set(c,null);getImg(flagURL(c)).then(im=>{try{const cv=document.createElement('canvas');cv.width=48;cv.height=32;cv.getContext('2d').drawImage(im,0,0,48,32);FTH.set(c,cv.toDataURL('image/png'))}catch(e){}if(cb)cb()}).catch(()=>{});return null}
const hasSkin=i=>{const s=SK[i];return!!s&&((s.t==='img'&&!!s.d)||(s.t==='flag'&&!!FLAGS[s.c]))};
function skThumb(i,cb){if(!hasSkin(i))return null;const s=SK[i];return s.t==='img'?(s.th||null):flagThumb(s.c,cb)}
const safeUrl=u=>u&&/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(u)?u:null;
function dotBg(i,c){c=c||colors[i]||mcol(i).c;const th=safeUrl(skThumb(i,()=>{lbDirty=true;queueSkins()}));return th?`background:${c} url(${th}) center/cover`:`background:${c}`}
async function readPhoto(file){const url=URL.createObjectURL(file);try{const im=await new Promise((res,rej)=>{const x=new Image();x.onload=()=>res(x);x.onerror=rej;x.src=url});
  const W=im.naturalWidth||im.width,H=im.naturalHeight||im.height,sz=Math.min(W,H),sx=(W-sz)/2,sy=(H-sz)/2;if(!sz)throw new Error('empty');
  const c=document.createElement('canvas');c.width=c.height=204;const g=c.getContext('2d');g.drawImage(im,sx,sy,sz,sz,0,0,204,204);
  const t=document.createElement('canvas');t.width=t.height=64;t.getContext('2d').drawImage(im,sx,sy,sz,sz,0,0,64,64);
  return{t:'img',d:c.toDataURL('image/jpeg',.82),th:t.toDataURL('image/jpeg',.8)}}finally{URL.revokeObjectURL(url)}}

/* every marble owns one square of a shared picture sheet (see marbles.js) */
let skinT2=0;
function drawSkinCell(i,cc){const s=SK[i],x=(i%10)*204,y=Math.floor(i/10)*204;skinG.fillStyle=cc.c;skinG.fillRect(x,y,204,204);
  getImg(s.t==='flag'?flagURL(s.c):s.d).then(im=>{try{const w=im.naturalWidth||im.width,h=im.naturalHeight||im.height;if(s.t==='img'){const two=w>h*1.6,z=Math.min(two?w/2:w,h);skinG.drawImage(im,two?0:(w-z)/2,(h-z)/2,z,z,x,y,204,204)}else skinG.drawImage(im,x,y,204,204)}catch(e){}clearTimeout(skinT2);skinT2=setTimeout(()=>{skinTexA.needsUpdate=true},20)}).catch(()=>{})}

/* ---------- options ---------- */
const SEGS=[];function segUI(el,items,get,set,lab){const draw=()=>{el.innerHTML=items.map(([v,l])=>`<button type="button" data-v="${v}">${lab?lab(v):l}</button>`).join('');paint()};
  const paint=()=>el.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===String(get()))));
  el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;set(b.dataset.v);paint()});draw();SEGS.push(draw);return paint}
$('#names').value=O.names;$('#nCount').value=O.count;$('#seed').value=O.seed;$('#resp').checked=O.respawn;$('#delay').value=O.delay;$('#stun').checked=O.stun;$('#snd').checked=O.sound;
const paintLen=segUI($('#lenSeg'),LK.map(k=>[k]),()=>O.len,v=>{O.len=v;save();queueGen()},v=>L().len[v]);
segUI($('#spdSeg'),SPDS.map(s=>[s,s+'x']),()=>O.speed,v=>{O.speed=+v;save();spd=O.speed;paintSpd()});
segUI($('#camSeg0'),CAMS,()=>O.cam,v=>{O.cam=v;save()},v=>L().cams[v]);
segUI($('#rvSeg'),[['off'],['normal'],['wild']],()=>O.rv,v=>{O.rv=v;save()},v=>L().rvV[v]);
segUI($('#themeSeg'),[['sky'],['room']],()=>O.theme,v=>{if(v===O.theme)return;O.theme=v;save();setTheme()},v=>L().themeV[v]);
$('#xrng').checked=!!O.xrng;$('#xrng').addEventListener('change',e=>{O.xrng=e.target.checked;save();queueGen()});
segUI($('#ordSeg'),[['rand'],['list']],()=>O.order,v=>{O.order=v;save()},v=>L().ordV[v]);
segUI($('#gfxSeg'),[['auto'],['ultra'],['high'],['mid'],['low']],()=>O.gfx,v=>{O.gfx=v;save();pickGfx()},v=>L().gfxV[v]);
$('#hzAll').addEventListener('click',()=>{HAZ.forEach(h=>O.haz[h[0]]=true);save();drawHaz();queueGen()});
$('#hzNone').addEventListener('click',()=>{HAZ.forEach(h=>O.haz[h[0]]=false);save();drawHaz();queueGen()});
segUI($('#langSeg'),[['en','EN'],['vi','VI']],()=>O.lang,v=>{O.lang=v;save();applyLang();genKey='';if(phase==='menu')regen()});
function drawHaz(){$('#hazBox').innerHTML=HAZ.map(([k])=>`<label class="chip"><input type="checkbox" data-k="${k}" ${O.haz[k]?'checked':''}>${L().hz[k]}</label>`).join('')}drawHaz();
$('#hazBox').addEventListener('change',e=>{const k=e.target.dataset.k;if(!k)return;O.haz[k]=e.target.checked;save();queueGen()});
function namesList(){return O.names.split(/\r?\n/).map(s=>s.trim().slice(0,60)).filter(Boolean).slice(0,100)}
function paintOpts(){const nl=namesList(),n=Math.min(100,Math.max(O.count,nl.length));$('#nCountV').textContent=n;
  const t=L();$('#namesInfo').textContent=nl.length?(nl.length>=O.count?t.nAll(nl.length):t.nSome(nl.length,n-nl.length)):t.nNone(n);
  $('#delayV').textContent=t.sec(O.delay);$('#delayBox').style.opacity=O.respawn?1:.4;$('#delay').disabled=!O.respawn;
  $('#respNote').textContent=O.respawn?t.respOn:t.respOff;paintGfx();queueSkins()}
function paintGfx(){$('#gfxNote').textContent=O.gfx==='auto'?L().gfxA(L().gfxV[Qname]):''}
function applyLang(){const t=L();document.documentElement.lang=O.lang;document.title=t.title;document.querySelectorAll('[data-i]').forEach(el=>{const v=t[el.dataset.i];if(typeof v==='string'){if(el.dataset.i==='h1')el.innerHTML=v;else el.textContent=v}});
  $('#names').placeholder=t.namesPh;$('#setName').placeholder=t.setNamePh;$('#setCode').placeholder=t.codePh;drawSets();$('#flagQ').placeholder=t.searchC;FL=null;SEGS.forEach(d=>d());drawHaz();paintOpts();if(typeof camSeg!=='undefined')drawCamSeg();$('#pause').textContent=paused?t.resume:t.pause;paintNames();lbDirty=true}
let skTarget=-1,skinT=0,FL=null,FLl='';
function nMarbles(){return Math.min(100,Math.max(O.count,namesList().length))}
function queueSkins(){clearTimeout(skinT);skinT=setTimeout(drawSkins,60)}
function drawSkins(){const t=L(),nl=namesList(),n=nMarbles();let h='';for(let i=0;i<n;i++){const s=hasSkin(i)?SK[i]:null;
    h+=`<div class="sk" data-i="${i}"><span class="pv" style="${dotBg(i,mcol(i).c)}"></span><span class="nm">${esc(nl[i]||t.ball(i+1))}${s&&s.t==='flag'?' <small>'+esc(cname(s.c))+'</small>':''}</span><button type="button" data-a="flag">${t.flag}</button><button type="button" data-a="photo">${t.photo}</button><button type="button" data-a="clr"${s?'':' disabled'}>${t.remove}</button></div>`}
  $('#skinList').innerHTML=h;const k=[...Array(n).keys()].filter(hasSkin).length;$('#skinCount').textContent=k?t.skN(k):''}
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();
function drawFlags(){if(!FL||FLl!==O.lang){FL=FCODES.map(c=>({c,n:cname(c)})).map(f=>({...f,k:norm(f.n)})).sort((a,b)=>a.n.localeCompare(b.n,O.lang));FLl=O.lang}
  const q=norm($('#flagQ').value.trim()),list=q?FL.filter(f=>f.k.includes(q)||f.c.toLowerCase()===q):FL;
  $('#flagGrid').innerHTML=list.map(f=>`<button type="button" data-c="${f.c}"><img alt="" src="${flagURL(f.c)}" loading="lazy" width="54" height="36">${esc(f.n)}</button>`).join('')}
function openFlags(i){skTarget=i;$('#flagDlg').hidden=false;$('#flagQ').value='';drawFlags();setTimeout(()=>{try{$('#flagQ').focus()}catch(e){}},30)}
const closeFlags=()=>{$('#flagDlg').hidden=true};
$('#skinList').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const i=+b.closest('.sk').dataset.i,a=b.dataset.a;
  if(a==='flag')openFlags(i);else if(a==='photo'){skTarget=i;$('#skinFile').click()}else if(a==='clr'){delete SK[i];saveSK();drawSkins()}});
$('#skinFile').addEventListener('change',async e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(!f||skTarget<0)return;$('#skinNote').textContent='';try{SK[skTarget]=await readPhoto(f);saveSK()}catch(err){$('#skinNote').textContent=L().badImg}drawSkins()});
$('#skinFiles').addEventListener('change',async e=>{const fs=[...(e.target.files||[])];e.target.value='';const n=nMarbles();let i=0;$('#skinNote').textContent='';
  for(const f of fs){while(i<n&&SK[i]&&SK[i].t==='img')i++;if(i>=n)break;try{SK[i]=await readPhoto(f);i++}catch(err){$('#skinNote').textContent=L().badImg}}saveSK();drawSkins()});
$('#addPhotos').addEventListener('click',()=>$('#skinFiles').click());
$('#skinsClr').addEventListener('click',()=>{SK={};saveSK();$('#skinNote').textContent='';drawSkins()});
$('#flagsRnd').addEventListener('click',()=>{const n=nMarbles(),pool=FCODES.filter(c=>c.length===2&&!['AC','TA','IC','EU','UM','HM','BV','SJ','XK'].includes(c));
  for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}let k=0;for(let i=0;i<n;i++){if(SK[i]&&SK[i].t==='img')continue;SK[i]={t:'flag',c:pool[k++%pool.length]}}saveSK();drawSkins()});
$('#flagQ').addEventListener('input',drawFlags);
$('#flagGrid').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||skTarget<0)return;SK[skTarget]={t:'flag',c:b.dataset.c};saveSK();closeFlags();drawSkins()});
$('#flagX').addEventListener('click',closeFlags);$('#flagDlg').addEventListener('click',e=>{if(e.target.id==='flagDlg')closeFlags()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#flagDlg').hidden)closeFlags()});
/* ---------- saved setups ---------- */
const STKEY='dua-bi-3d-setups';
function loadSets(){try{const v=JSON.parse(localStorage.getItem(STKEY)||'[]');return Array.isArray(v)?v.filter(x=>x&&typeof x==='object'):[]}catch(e){return[]}}
function storeSets(v){try{localStorage.setItem(STKEY,JSON.stringify(v));return true}catch(e){$('#setNote').textContent=L().skFull;return false}}
function curSetup(){const n=nMarbles(),sk={};for(let i=0;i<n;i++)if(hasSkin(i))sk[i]=SK[i];return{v:1,app:'marble-race',names:O.names,count:O.count,skins:sk}}
function cleanSetup(x){if(!x||typeof x!=='object'||x.app!=='marble-race')return null;
  const names=String(x.names==null?'':x.names).split(/\r?\n/).slice(0,100).map(s=>s.slice(0,60)).join('\n'),count=Math.min(100,Math.max(2,Math.round(+x.count)||50)),sk={};
  if(x.skins&&typeof x.skins==='object')for(const [k,s] of Object.entries(x.skins)){const i=+k;if(!(i>=0&&i<100&&Number.isInteger(i))||!s||typeof s!=='object')continue;
    if(s.t==='flag'&&typeof s.c==='string'&&FLAGS[s.c])sk[i]={t:'flag',c:s.c};
    else if(s.t==='img'&&safeUrl(s.d)&&s.d.length<400000){const th=safeUrl(s.th)&&s.th.length<60000?s.th:null;sk[i]={t:'img',d:s.d,th}}}
  return{names,count,skins:sk}}
function applySetup(c){O.names=c.names;O.count=c.count;save();$('#names').value=O.names;$('#nCount').value=O.count;SK=c.skins;saveSK();paintOpts();drawSkins()}
function drawSets(){const t=L(),v=loadSets();$('#setList').innerHTML=v.map((s,k)=>`<div class="st" data-k="${k}"><span class="nm">${esc(String(s.title||'').slice(0,40))}<small> ${t.nMar(Math.min(100,Math.max(s.count|0,String(s.names||'').split(/\n/).filter(x=>x.trim()).length)))}</small></span><button type="button" data-a="load">${t.load}</button><button type="button" data-a="del">${t.del}</button></div>`).join('');
  $('#setCount').textContent=v.length?t.setN(v.length):''}
$('#setSave').addEventListener('click',()=>{const t=L(),title=($('#setName').value.trim()||new Date().toLocaleString(O.lang)).slice(0,40),v=loadSets().filter(s=>s.title!==title);
  v.unshift({...curSetup(),title});if(storeSets(v.slice(0,30))){$('#setNote').textContent=t.saved(title);$('#setName').value=''}drawSets()});
$('#setList').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const k=+b.closest('.st').dataset.k,v=loadSets(),s=v[k];if(!s)return;
  if(b.dataset.a==='load'){const c=cleanSetup(s);if(c){applySetup(c);$('#setNote').textContent=L().loaded(String(s.title||''))}}else{v.splice(k,1);storeSets(v);drawSets()}});
$('#setCopy').addEventListener('click',async()=>{const code=JSON.stringify(curSetup()),ta=$('#setCode');ta.value=code;try{await navigator.clipboard.writeText(code);$('#setNote').textContent=L().copiedCode}catch(e){ta.focus();ta.select();$('#setNote').textContent=L().copyFail}});
function importText(txt){let x=null;try{x=JSON.parse(String(txt).trim())}catch(e){}const c=cleanSetup(x);if(!c){$('#setNote').textContent=L().badCode;return}applySetup(c);$('#setNote').textContent=L().impOk(nMarbles())}
$('#setImpBtn').addEventListener('click',()=>importText($('#setCode').value));
$('#setFileBtn').addEventListener('click',()=>$('#setFile').click());
$('#setFile').addEventListener('change',async e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;if(f.size>8e6){$('#setNote').textContent=L().badCode;return}try{importText(await f.text())}catch(err){$('#setNote').textContent=L().badCode}});
$('#names').addEventListener('input',e=>{O.names=e.target.value;save();paintOpts()});
$('#nCount').addEventListener('input',e=>{O.count=+e.target.value;save();paintOpts()});
$('#delay').addEventListener('input',e=>{O.delay=+e.target.value;save();paintOpts()});
$('#resp').addEventListener('change',e=>{O.respawn=e.target.checked;save();paintOpts()});
$('#stun').addEventListener('change',e=>{O.stun=e.target.checked;save()});
$('#snd').addEventListener('change',e=>{O.sound=e.target.checked;save();if(typeof Snd!=='undefined')Snd.on(O.sound)});
/* the code box takes a plain code or a full shared code */
$('#seed').addEventListener('input',e=>{const v=e.target.value.replace(/^.*#/,'');if(v.includes('.')){if(readShare(v)){save();paintLen();drawHaz();$('#xrng').checked=!!O.xrng;queueGen()}return}const c=cleanSeed(v);if(c){O.seed=c;save();queueGen()}});
$('#seed').addEventListener('blur',e=>{e.target.value=O.seed});
$('#reseed').addEventListener('click',()=>{O.seed=newSeed();$('#seed').value=O.seed;save();queueGen()});
const shareText=()=>Portal.link(shareCode())||(Portal.active||location.protocol==='file:'?shareCode():location.href.split('#')[0].split('?')[0]+'#'+shareCode());
$('#copy').addEventListener('click',async()=>{const b=$('#copy');try{await navigator.clipboard.writeText(shareText());b.textContent=L().copied}catch(e){$('#seed').value=shareCode();$('#seed').select()}setTimeout(()=>b.textContent=L().copy,1500)});
let genTimer=0,genKey='';
function trackOpts(){return{len:LENS[O.len]||650,cpEvery:45,haz:{...O.haz},xrng:!!O.xrng}}
function curKey(){return shareCode()+'|'+O.theme+'|'+Qname+'|'+O.lang}
function regen(){const k=curKey();if(k===genKey&&TRK)return;genKey=k;TRK=genTrack(O.seed,trackOpts());TR=TRK;buildTrack(TRK);M=[];buildMarbles()}
function queueGen(){clearTimeout(genTimer);genTimer=setTimeout(()=>{if(phase==='menu')regen()},250)}
