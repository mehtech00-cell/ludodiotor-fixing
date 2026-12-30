import {PROPS_B64, SPR_B64, DICE_B64} from './assets.js?v=97';
import * as THREE from 'three';

// ===== Error Logger (show errors on screen) =====
const ERRORS = [];
window.addEventListener('error', (e) => {
  const msg = `[${new Date().toLocaleTimeString('fa')}] ${e.message}`;
  ERRORS.push(msg);
  console.error('CAPTURED:', msg);
  updateErrorDisplay();
});
window.addEventListener('unhandledrejection', (e) => {
  const msg = `[PROMISE] ${e.reason}`;
  ERRORS.push(msg);
  console.error('CAPTURED:', msg);
  updateErrorDisplay();
});
const origError = console.error;
console.error = function(...args) {
  const msg = `[${new Date().toLocaleTimeString('fa')}] ${args.join(' ')}`;
  ERRORS.push(msg);
  origError.apply(console, args);
  updateErrorDisplay();
};
function updateErrorDisplay() {
  const display = document.getElementById('errorDisplay');
  if(display) {
    display.textContent = ERRORS.slice(-10).join('\n');
    display.style.display = ERRORS.length > 0 ? 'block' : 'none';
  }
}
let HUMAN=3, VIEW=0, menuCam=false;   // VIEW: extra camera yaw so the human seat is always bottom-left
const PL=[
 {n:'سبز',armor:0x2d5a3d,trim:0x7a8a80,crest:0x30c070,col:0x2f9e5a,css:'#2f9e5a'},
 {n:'طلایی',armor:0xc9a23a,trim:0x3a3a44,crest:0x222222,col:0xd4a72c,css:'#d4a72c'},
 {n:'آبی',armor:0x3b5b8a,trim:0xaab4c0,crest:0x203050,col:0x3d6fb5,css:'#3d6fb5'},
 {n:'قرمز',armor:0xb23a2e,trim:0xcd8a3a,crest:0xe0b040,col:0xc0392b,css:'#c0392b'}];
const ZONE=[0x1f6b38,0xad6b14,0x1a479e,0x8c1f1a]; // zone colors from the blockout MTL

// ---------- renderer / camera (portrait phone only) ----------
// ---------- settings (gm_settings) + UI strings ----------
const T={rules:[{"title": "هدف", "body": "هر ۴ مهره‌ات رو یک دور کامل توی مسیر ۴۰ خونه‌ای بچرخون و داخل ستون رنگی خودت بنشون. اولین کسی که هر ۴ مهره‌اش توی ستون باشه برنده‌ست."}, {"title": "حرکت", "body": "با تاس حرکت می‌کنی. برای وارد کردن مهره به بازی باید ۶ بیاری. ۶ یعنی یک بار دیگه تاس بنداز. دو مهره نمی‌تونن توی یک خونه باشن و روی مهره‌ی خودت نمی‌تونی بنشینی."}, {"title": "نبرد", "body": "وقتی روی خونه‌ی مهره‌ی دشمن می‌رسی نبرد شروع می‌شه. ضربه‌ی تو = قدرت مهره + کارت حمله (اگه بزنی) − دفاع دشمن. اگه جون دشمن صفر بشه حذف می‌شه و خونه رو می‌گیری. وگرنه ضدحمله می‌زنه و مهره‌ی تو به خونه‌ی قبلی برمی‌گرده."}, {"title": "کارت‌ها", "body": "توی هر نوبت فقط یک کارت می‌تونی بزنی. کارت حمله فقط موقع نبرد کار می‌کنه و ضربه رو بیشتر می‌کنه. کارت دفاع روی یکی از مهره‌های خودت زره می‌ذاره. هر کارت بعد از استفاده چند نوبت کول‌داون داره (عدد روی کارت)."}, {"title": "جون", "body": "هر مهره جون داره (نوار بالای سرش). آسیب می‌مونه، فقط وقتی مهره به حیاط برگرده جونش کامل می‌شه."}, {"title": "ستون پایانی", "body": "توی ستون رنگی باید دقیق برسی و نمی‌تونی از روی مهره‌ی خودت بپری."}, {"title": "محافظت ورود", "body": "مهره‌ای که تازه وارد بازی شده تا آخر نوبت بعدی‌ت محافظت داره."}],sound:'صدا',music:'موسیقی',vib:'لرزش',qual:'کیفیت گرافیک',lang:'زبان',fa:'فارسی',on:'روشن',off:'خاموش',
  q:['کم','متوسط','زیاد'],clear:'پاک کردن اطلاعات ذخیره‌شده',clearAsk:'همه‌ی اطلاعات ذخیره‌شده پاک شود؟',
  slow:'اگه بازی کند بود، کیفیت گرافیک رو توی تنظیمات کم کن'};
const CFG={sound:true,music:true,vib:true,q:1};
try{const j=JSON.parse(localStorage.getItem('gm_settings')||'null'); if(j){for(const k of ['sound','music','vib'])if(typeof j[k]==='boolean')CFG[k]=j[k]; if([0,1,2].includes(j.q))CFG.q=j.q;} else if(localStorage.getItem('muted')==='1')CFG.sound=false;}catch(e){}
const saveS=()=>{try{localStorage.setItem('gm_settings',JSON.stringify(CFG));}catch(e){}};
const vib=ms=>{if(CFG.vib&&navigator.vibrate)try{navigator.vibrate(ms);}catch(e){}};
const renderer=new THREE.WebGLRenderer({antialias:true});
window.renderer = renderer;
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.shadowMap.enabled=true;
document.body.appendChild(renderer.domElement);
renderer.domElement.style.visibility='hidden';
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x2a2018);
scene.fog=new THREE.Fog(0x2a2018,30,60);
// ---------- reflections + tone mapping (gives metal/gem parts their shine; built in code, offline) ----------
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05;
{const pm=new THREE.PMREMGenerator(renderer), es=new THREE.Scene();
 es.background=new THREE.Color(0x8a7a66);
 const lg=(w,h,col,x,y,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:col,side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);es.add(m);};
 lg(6,4,0xfff4e0,0,6,4); lg(4,6,0xffffff,6,2,0); lg(4,6,0x9fc4ff,-6,2,0); lg(8,3,0x3a2a1a,0,-6,0);
 scene.environment=pm.fromScene(es,0.04).texture; pm.dispose();}
const camera=new THREE.PerspectiveCamera(38,1,0.1,100);
const D2R=Math.PI/180, CAM0={th:0,ph:Math.atan2(.75,.8),zr:1,tx:0,tz:0};   // pan offset (tx,tz) moves camera and look target together
const cam={...CAM0}, camT={...CAM0}; let Dfit=10, camMoving=true;
const LIM={th:40*D2R,ph0:28*D2R,ph1:72*D2R,z0:.45,z1:1};
function camClamp(s){
  s.th=Math.max(-LIM.th,Math.min(LIM.th,s.th)); s.ph=Math.max(LIM.ph0,Math.min(LIM.ph1,s.ph)); s.zr=Math.max(LIM.z0,Math.min(LIM.z1,s.zr));
  const pl=3.3*s.zr; s.tx=Math.max(-pl,Math.min(pl,s.tx)); s.tz=Math.max(-pl,Math.min(pl,s.tz)); return s;
}
function cameraPose(s,D,pos){ const c=Math.cos(s.ph); return pos.set(s.tx+D*Math.sin(s.th+VIEW)*c, D*Math.sin(s.ph), s.tz+D*Math.cos(s.th+VIEW)*c); }
const _lk=new THREE.Vector3();
function camPlace(){
  const D=Dfit*cam.zr*1.12; cameraPose(cam,D,camera.position); camera.lookAt(_lk.set(cam.tx,0,cam.tz+.3));
  scene.fog.near=D*1.4; scene.fog.far=D*3;
}
function camReset(){Object.assign(camT,CAM0);camMoving=true;}
function camDiff(a,b){return Math.abs(a.th-b.th)+Math.abs(a.ph-b.ph)+Math.abs(a.zr-b.zr)+Math.abs(a.tx-b.tx)+Math.abs(a.tz-b.tz);}
function applyQuality(){
  const q=CFG.q, pr=q===0?1:Math.min(devicePixelRatio,q===1?1.5:2), sm=q===2?1024:512;
  renderer.setPixelRatio(pr); renderer.shadowMap.enabled=q>0; sun.castShadow=q>0;
  if(sun.shadow.mapSize.x!==sm){sun.shadow.mapSize.set(sm,sm); if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}
  scene.traverse(o=>{if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.needsUpdate=true);}});
  resize();
}
function resize(){
  const w=innerWidth,h=innerHeight; renderer.setSize(w,h); camera.aspect=w/h; camera.updateProjectionMatrix();
  const tanV=Math.tan(THREE.MathUtils.degToRad(camera.fov/2)), tanH=tanV*camera.aspect;
  Dfit=Math.max(5.5/tanH,5.3/tanV); camPlace();
}
addEventListener('resize',resize); resize();
scene.add(new THREE.HemisphereLight(0xfff0d0,0x3a2a1a,1.0));
const sun=new THREE.DirectionalLight(0xffe2b0,1.2); sun.position.set(4,9,5); sun.castShadow=true;
sun.shadow.mapSize.set(512,512); Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:1,far:25}); scene.add(sun);
applyQuality();

// ---------- board data (traditional Iranian Mench layout: 11x11 grid, 40-cell track, 4-cell home lanes) ----------
const N=11, c=5, S=.85, TOP=.23*S;
const path=[[4,3],[4,2],[4,1],[4,0],[5,0],[6,0],[6,1],[6,2],[6,3],[6,4],[7,4],[8,4],[9,4],[10,4],[10,5],[10,6],[9,6],[8,6],[7,6],[6,6],[6,7],[6,8],[6,9],[6,10],[5,10],[4,10],[4,9],[4,8],[4,7],[4,6],[3,6],[2,6],[1,6],[0,6],[0,5],[0,4],[1,4],[2,4],[3,4],[4,4]];
const RING=path.length, LAST=RING-1, HOME0=RING, HN=4, FIN=RING+HN-1;   // 40 track cells (p=0..39), home lane p=40..43
const START=[35,5,15,25];       // green (0,4), gold (6,0), blue (10,6), red (4,10): start cell sits at the arm end
const HC=[[[1,5],[2,5],[3,5],[4,5]],[[5,1],[5,2],[5,3],[5,4]],[[9,5],[8,5],[7,5],[6,5]],[[5,9],[5,8],[5,7],[5,6]]];   // home lanes, outer cell first
const Q=[[1.5,1.5],[8.5,1.5],[8.5,8.5],[1.5,8.5]];   // yard centers (4x4 cells)
let MODE=1; try{MODE=+localStorage.getItem('safeMode2')||3;}catch(e){MODE=3;}   // 3 = no safe tiles + entry protection
const isSafe=i=>MODE===3?false:START.includes(i);
const W=(x,y)=>new THREE.Vector3((x-c)*S,TOP,(y-c)*S);
const BASE=Q.map(q=>[[-1,-1],[1,-1],[-1,1],[1,1]].map(o=>[q[0]+o[0],q[1]+o[1]]));   // spawn slots
function cellPos(pl,p,k){
  if(p<0){const q=BASE[pl][k];return W(q[0],q[1]);}
  if(p<=LAST){const cc=path[(START[pl]+p)%RING];return W(cc[0],cc[1]);}
  const h=HC[pl][p-HOME0];return W(h[0],h[1]);     // pieces finish INSIDE their colored lane
}

// ---------- animated sea + sand island (code-built; replaces the flat backdrop image) ----------
const HAZE=0x9fdcec, WU={t:{value:0}};
scene.background=new THREE.Color(HAZE); scene.fog=new THREE.Fog(HAZE,40,90);
{
  const seg=CFG.q===0?32:64;
  const g=new THREE.PlaneGeometry(160,160,seg,seg); g.rotateX(-Math.PI/2);
  const m=new THREE.ShaderMaterial({uniforms:{t:WU.t},transparent:false,
    vertexShader:'uniform float t;varying vec3 vp;void main(){vec3 p=position;p.y+=sin(p.x*.9+t*1.3)*.05+sin(p.z*1.1+t*1.7)*.04+sin((p.x+p.z)*.5+t*.8)*.06;vp=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
    fragmentShader:'uniform float t;varying vec3 vp;void main(){float d=length(vp.xz);vec3 shallow=vec3(.22,.9,.88),deep=vec3(.04,.43,.76),haze=vec3(.62,.86,.93);vec3 col=mix(shallow,deep,smoothstep(9.,26.,d));float w=sin(vp.x*2.2+t*1.5)*sin(vp.z*2.6-t*1.2);col+=.08*smoothstep(.55,1.,w);float f=smoothstep(10.6,9.6,d)*smoothstep(8.5,9.6,d)*(.5+.5*sin(d*6.-t*2.));col=mix(col,vec3(1.),f*.35);col=mix(col,haze,smoothstep(40.,75.,d));gl_FragColor=vec4(col,1.);}'});
  const sea=new THREE.Mesh(g,m); sea.position.y=-.45; scene.add(sea);
  // irregular island: polar grid, grass inside, sand south, rocky elsewhere
  const nz=a=>Math.sin(a*3+1.3)*.9+Math.sin(a*5+.4)*.6+Math.sin(a*8+2.1)*.35;
  const RING=14,SEG=72,pos=[],col=[],idx=[],C=THREE.Color;
  const cG=new C(0x4fa83a),cG2=new C(0x2f7d2a),cS=new C(0xecd9a0),cR=new C(0x7a6552),cR2=new C(0x5d4c3d);
  for(let k=0;k<=RING;k++)for(let j=0;j<SEG;j++){
    const th=j/SEG*Math.PI*2,u=k/RING,R=8.6+nz(th)*.8;
    const sand=Math.max(0,Math.sin(th-Math.PI/2+.0)*-1+.0); // south side (th~3pi/2 => z>0 depends on axes)
    const beach=Math.max(0,Math.cos(th-1.1)); // beach sector
    let y=0,c=cG;
    if(u>.72){const e=(u-.72)/.28;
      if(beach>.35){y=-.05-e*.5;c=cS.clone().lerp(cG,Math.max(0,1-e*3));}
      else{const b=Math.max(0,Math.sin(th*7+k)*.5+.5);y=.12*(1-e)*b+(-e*e*.9);c=(b>.5?cR:cR2).clone().lerp(cG2,Math.max(0,.9-e*1.5));}}
    else c=cG.clone().lerp(cG2,.5+.5*Math.sin(th*5+u*7)*Math.cos(th*3-u*4));
    pos.push(Math.cos(th)*u*R,y,Math.sin(th)*u*R);col.push(c.r,c.g,c.b);}
  for(let k=0;k<RING;k++)for(let j=0;j<SEG;j++){const a0=k*SEG+j,a1=k*SEG+(j+1)%SEG,b0=a0+SEG,b1=a1+SEG;idx.push(a0,b0,a1,a1,b0,b1);}
  const ig=new THREE.BufferGeometry();ig.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));ig.setAttribute('color',new THREE.Float32BufferAttribute(col,3));ig.setIndex(idx);ig.computeVertexNormals();
  const isl=new THREE.Mesh(ig,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true,side:THREE.DoubleSide}));
  isl.position.y=-.03; isl.receiveShadow=true; scene.add(isl);
  // white foam ring along the real island edge (static, cheap)
  {const fp=[],fi=[],FS=72;const fm=new THREE.MeshBasicMaterial({color:0xf4fbff,transparent:true,opacity:.55,depthWrite:false,side:THREE.DoubleSide});
    for(let j=0;j<=FS;j++){const th=j/FS*Math.PI*2,R=8.6+nz(th)*.8;
      const r0=R*.98,r1=R*1.1;fp.push(Math.cos(th)*r0,-.38,Math.sin(th)*r0,Math.cos(th)*r1,-.38,Math.sin(th)*r1);
      if(j<FS){const b=j*2;fi.push(b,b+2,b+1,b+1,b+2,b+3);}}
    const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(fp,3));fg.setIndex(fi);
    scene.add(new THREE.Mesh(fg,fm));}
  // scattered palms and rocks around the board (code built, low-poly)
  const trunkM=new THREE.MeshStandardMaterial({color:0x8a5a34,flatShading:true}),leafM=new THREE.MeshStandardMaterial({color:0x2f9a3a,flatShading:true}),rockM=new THREE.MeshStandardMaterial({color:0x7a6552,flatShading:true});
  const palm=(x,z,h)=>{const t=new THREE.Mesh(new THREE.CylinderGeometry(.09,.14,h,5),trunkM);t.position.set(x,h/2-.2,z);t.rotation.z=(Math.random()-.5)*.2;scene.add(t);
    for(let i=0;i<5;i++){const l=new THREE.Mesh(new THREE.ConeGeometry(.55,.12,4),leafM);l.position.set(x,h-.1,z);l.rotation.set(.5,i*1.26,0);l.rotation.order='YXZ';l.position.x+=Math.cos(i*1.26)*.3;l.position.z+=Math.sin(i*1.26)*.3;l.rotation.z=Math.PI/2-.4;l.rotation.y=i*1.26;scene.add(l);}};
  const rock=(x,z,r)=>{const m=new THREE.Mesh(new THREE.DodecahedronGeometry(r,0),rockM);m.position.set(x,r*.2,z);m.rotation.set(Math.random(),Math.random(),0);scene.add(m);};
  [[-7,-2],[-6.5,4],[6.8,-3],[7,3],[-3,7],[3,7.2],[5,-7],[-4,-6.8],[7.5,6],[-7.8,-6]].forEach(([x,z])=>palm(x,z,1.6+Math.random()*.6));
  [[-6,-5.5,.45],[6,-5.5,.4],[-7.5,2,.35],[7.6,1,.3],[2,7.8,.4],[-5,7.6,.45],[-8,-1,.3]].forEach(([x,z,r])=>rock(x,z,r));
  // waterfalls: two thin animated falls from the rocky rim (shader, cheap)
  const wfM=()=>new THREE.ShaderMaterial({uniforms:{t:WU.t},transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:'varying vec2 vu;void main(){vu=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform float t;varying vec2 vu;void main(){float w=sin(vu.x*18.+sin(vu.y*4.-t*3.)*.6)*.5+.5;float f=fract(vu.y*2.5-t*.9);float a=(.45+.35*w)*smoothstep(0.,.15,vu.x)*smoothstep(1.,.85,vu.x);gl_FragColor=vec4(.92,.98,1.,a*(.5+.5*f));}'});
  // three falls placed on visible cliff edges (explicit positions, face outward)
  [[-8.4,0.1,-2.5],[8.6,0.1,2.2],[-3.2,0.1,8.2]].forEach(([x,y,z])=>{
    const m=new THREE.Mesh(new THREE.PlaneGeometry(1.3,2.2,1,8),wfM());
    m.position.set(x,y,z);m.rotation.y=Math.atan2(x,z);scene.add(m);});
  // distant islands
  const fm=new THREE.MeshStandardMaterial({color:0x4a8f5a,roughness:1,flatShading:true});
  [[-38,-30,5,3],[42,-34,7,5],[-50,15,6,3],[30,48,5,2.5],[-20,52,4,2]].forEach(([x,z,r,h])=>{
    const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,7),fm);m.position.set(x,h/2-.6,z);scene.add(m);});
}

// ---------- board visuals (Gladiamench_Board_Blockout styling; sizes in cell units x S) ----------
const std=(col,r=.8,m=0)=>new THREE.MeshStandardMaterial({color:col,roughness:r,metalness:m});
let orb=null; const flamesAll=[];
function proceduralBoard(){
  const mDark=std(0x29303b,.8,.2), mGold=std(0xd19733,.4,.7), mPath=[std(0xab9e7a,.9),std(0x9c9070,.9)], mTeam=PL.map(p=>std(p.col,.6,.2));
  const box=(w,h,d,mat,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w*S,h*S,d*S),mat);m.position.set(x*S,y*S,z*S);m.receiveShadow=true;scene.add(m);return m;};
  box(N+1.15,.08,N+1.15,mGold,0,-.035,0); box(N+1,.1,N+1,std(0xe6dcc4,1),0,.05,0);
  const tileGeo=new THREE.BoxGeometry(.94*S,.13*S,.94*S);
  const tile=(gx,gy,mat)=>{const t=new THREE.Mesh(tileGeo,mat);t.position.set((gx-c)*S,.165*S,(gy-c)*S);t.receiveShadow=true;scene.add(t);};
  path.forEach(([x,y],i)=>{const sp=START.indexOf(i);tile(x,y,sp>=0?mTeam[sp]:mPath[(x+y)%2]);});
  HC.forEach((cells,pl)=>cells.forEach(([x,y])=>tile(x,y,mTeam[pl])));
  tile(c,c,std(0x3373a6,.6,.2));                                           // decorative center cell
  Q.forEach((q,pl)=>{
    box(4-.06,.13,4-.06,std(ZONE[pl],.8),q[0]-c,.165,q[1]-c);              // yard
    BASE[pl].forEach(s=>box(.3,.1,.3,mGold,s[0]-c,.28,s[1]-c));            // spawn-slot studs
  });
}

// ---------- GLB board (embedded, parsed without external libraries so it works offline in the APK) ----------
function parseGLB(b64){
  const bin=Uint8Array.from(atob(b64),ch=>ch.charCodeAt(0)), dv=new DataView(bin.buffer);
  let off=12,json=null,base=0;
  while(off<bin.length){const len=dv.getUint32(off,true),type=dv.getUint32(off+4,true);
    if(type===0x4E4F534A)json=JSON.parse(new TextDecoder().decode(bin.subarray(off+8,off+8+len))); else if(type===0x004E4942)base=off+8;
    off+=8+len;}
  const TYPES={5126:Float32Array,5123:Uint16Array,5125:Uint32Array,5121:Uint8Array}, COMP={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
  const read=ai=>{const a=json.accessors[ai],bv=json.bufferViews[a.bufferView],T=TYPES[a.componentType],o=base+(bv.byteOffset||0)+(a.byteOffset||0);
    return new T(bin.buffer.slice(o,o+a.count*COMP[a.type]*T.BYTES_PER_ELEMENT));};
  const readColor=ai=>{const a=json.accessors[ai],raw=read(ai),k=COMP[a.type],div=a.componentType===5121?255:a.componentType===5123?65535:1,out=new Float32Array(a.count*3);
    for(let i=0;i<a.count;i++){out[i*3]=raw[i*k]/div;out[i*3+1]=raw[i*k+1]/div;out[i*3+2]=raw[i*k+2]/div;}return out;};
  const mats=(json.materials||[]).map(m=>{const p=m.pbrMetallicRoughness||{},f=p.baseColorFactor||[1,1,1,1];return {c:f,m:p.metallicFactor??1,r:p.roughnessFactor??1,e:m.emissiveFactor||[0,0,0]};});
  const items=[];
  json.nodes.forEach(n=>{ if(n.mesh===undefined)return;
    json.meshes[n.mesh].primitives.forEach(p=>{
      items.push({name:n.name,t:n.translation||[0,0,0],sc:n.scale||[1,1,1],pos:read(p.attributes.POSITION),col:p.attributes.COLOR_0!==undefined?readColor(p.attributes.COLOR_0):null,nor:p.attributes.NORMAL!==undefined?read(p.attributes.NORMAL):null,idx:p.indices!==undefined?read(p.indices):null,mat:p.material});});});
  return {mats,items};
}
function matFactory(data){const cache={};return (i,vc)=>{const k=i+'_'+vc;if(!cache[k]){const m=data.mats[i]||data.mats[0];
  cache[k]=new THREE.MeshStandardMaterial({color:new THREE.Color(m.c[0],m.c[1],m.c[2]),metalness:m.m,roughness:m.r,emissive:new THREE.Color(m.e[0],m.e[1],m.e[2]),vertexColors:vc});}return cache[k];};}
function itemMesh(it,matOf){
  let geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(it.pos,3));
  if(it.col)geo.setAttribute('color',new THREE.BufferAttribute(it.col,3));
  if(it.nor)geo.setAttribute('normal',new THREE.BufferAttribute(it.nor,3));
  if(it.idx)geo.setIndex(new THREE.BufferAttribute(it.idx,1));
  if(!it.nor){geo=geo.toNonIndexed();geo.computeVertexNormals();}   // files have no normals: flat shading
  const m=new THREE.Mesh(geo,matOf(it.mat,!!it.col)); m.name=it.name;
  m.position.set(it.t[0],it.t[1],it.t[2]); m.scale.set(it.sc[0],it.sc[1],it.sc[2]); return m;
}
proceduralBoard();

// ---------- 3/4 colosseum around each yard (opening faces the board center; instanced, 1 draw call per material) ----------
function buildArenas(){
  const D=new THREE.Object3D(), y0=.2*S, SEG=40;
  const tiers=[[1.86,.2,.62,0xc9b48a],[1.64,.2,.38,0xb8a37a],[1.47,.12,.18,0xa8946c]];   // radius, thickness, height, color (cells)
  Q.forEach((q,pl)=>{
    const dir=Math.atan2(c-q[1],c-q[0]), cx=(q[0]-c)*S, cz=(q[1]-c)*S;
    const open=a=>Math.abs(Math.atan2(Math.sin(a-dir),Math.cos(a-dir)))<Math.PI/4;   // 90deg gap
    const segs=[];for(let i=0;i<SEG;i++){const a=i/SEG*Math.PI*2;if(!open(a))segs.push(a);}
    tiers.forEach(([r,t,h,col])=>{
      const im=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),std(col,.9),segs.length);
      segs.forEach((a,i)=>{D.position.set(cx+Math.cos(a)*r*S,y0+h*S/2,cz+Math.sin(a)*r*S);D.rotation.set(0,-a,0);D.scale.set(t*S,h*S,2*Math.PI*r/SEG*1.04*S);D.updateMatrix();im.setMatrixAt(i,D.matrix);});
      im.castShadow=im.receiveShadow=true;scene.add(im);
    });
    const band=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),std(PL[pl].col,.5,.2),segs.length);   // team-colored rim
    segs.forEach((a,i)=>{D.position.set(cx+Math.cos(a)*1.86*S,y0+.66*S,cz+Math.sin(a)*1.86*S);D.rotation.set(0,-a,0);D.scale.set(.24*S,.06*S,2*Math.PI*1.86/SEG*1.04*S);D.updateMatrix();band.setMatrixAt(i,D.matrix);});
    scene.add(band);
    const pil=std(0xd8c79c,.8);   // pillars at both ends of the opening + every 5th segment
    segs.forEach((a,i)=>{const n1=open(a-Math.PI*2/SEG),n2=open(a+Math.PI*2/SEG);if(i%5===0||n1!==n2){
      const p=new THREE.Mesh(new THREE.CylinderGeometry(.13*S,.15*S,.95*S,10),pil);p.position.set(cx+Math.cos(a)*1.86*S,y0+.475*S,cz+Math.sin(a)*1.86*S);p.castShadow=true;scene.add(p);}});
  });
}
buildArenas();

// ---------- decoration props (separate GLB, placed by mesh name in the platform margin) ----------
function addProps(){
  const data=parseGLB(PROPS_B64), mf=matFactory(data), T={};
  data.items.forEach(it=>{T[it.name]=itemMesh(it,mf);});
  const g=new THREE.Group(); g.scale.setScalar(S); scene.add(g);
  const put=(name,x,z,y=.1,cast=true)=>{const m=T[name].clone();m.position.set(x,y,z);m.castShadow=cast;g.add(m);if(name.endsWith('_flame'))flamesAll.push(m);return m;};
  const E=5.75;                                                   // platform margin (cell units)
  [[-E,-E],[E,-E],[-E,0],[E,0]].forEach(([x,z])=>put('prop_pillar',x,z));
  [[-E,E],[E,E],[-2.5,-E],[2.5,-E]].forEach(([x,z])=>{put('prop_brazier',x,z);put('prop_brazier_flame',x,z,.66,false);});
  put('prop_banner_green',-5.85,-3.5); put('prop_banner_gold',5.0,-3.5); put('prop_banner_blue',5.0,3.5); put('prop_banner_red',-5.85,3.5);
  put('prop_statue',0,-E);
  orb=put('prop_core_crystal',0,0,.25,false);                     // crystal on the (empty) center cell
}
try{ addProps(); }catch(e){ console.warn('props failed',e); }

// ---------- sprite pieces: painted gladiator (WebP), 4 team recolors, always facing the camera ----------
const SPR_ASPECT={gladiator:0.8125,engineer:0.9141,archer:0.6816,goblin:0.9277,dragon:0.7559,wizard:0.7148};
const CAM_ELEV=Math.atan2(.75,.8), sprTex=[], sprMat=[];     // plane is tilted by the camera elevation so it looks upright on screen
const TYPES={
 gladiator:{n:'گلادیاتور',ic:'⚔️',hp:4,power:5,ab:'ضربه‌ی سنگین: وقتی مهاجم است ۱ قدرت اضافه'},
 engineer:{n:'مهندس',ic:'🔧',hp:3,power:4,ab:'سنگر سریع: یک بار کارت دفاعی بدون کول‌داون. + کارت مین 💣'},
 archer:{n:'تیرانداز',ic:'🏹',hp:2,power:3,ab:'ضربه‌ی دور: وقتی مهاجم است ضدحمله ندارد'},
 goblin:{n:'گابلین',ic:'👺',hp:2,power:3,ab:'انفجار: با حذف شدن ۲ آسیب به قاتلش می‌زند'},
 dragon:{n:'سوار اژدها',ic:'🐉',hp:5,power:6,ab:'سخت‌جان: اولین آسیب هر دور صفر می‌شود'},
 wizard:{n:'جادوگر',ic:'🧙',hp:2,power:3,ab:'شفا: یک بار ۲ جون به مهره‌ی خودی می‌دهد ✨'}};
const TYPE_IDS=Object.keys(TYPES);
const _lm={}; function labelMat(t){ if(!_lm[t]){const cv=document.createElement('canvas');cv.width=cv.height=64;const g=cv.getContext('2d');g.fillStyle='#000a';g.beginPath();g.arc(32,32,30,0,7);g.fill();g.font='36px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(TYPES[t].ic,32,35);_lm[t]=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthWrite:false});} return _lm[t]; }      // TEST VALUES. hp:1,power:1 = classic one-hit capture. Real roster comes later.
function updateHp(o){
  if(!o.hpFill)return; const r=Math.max(0,o.hp)/o.maxhp, vis=o.p>=0&&o.p<=LAST;
  o.hpFill.visible=o.hpBg.visible=vis; o.hpFill.scale.x=Math.max(.001,r); const c=o.hpFill.material.color;   // neon green (full) → yellow → orange (low)
  if(r>=.5){const t=(r-.5)*2;c.setRGB(1-.78*t,1,.2-.12*t);}else{const t=r*2;c.setRGB(1,.5+.5*t,.05+.15*t);}
}
const _tm={}, _tintSkip={};
function teamHue(pl){ if(_tintSkip[pl]==null){const c=new THREE.Color(PL[pl].col),o={h:0,s:0,l:0};c.getHSL(o);_tintSkip[pl]=o.h; } return _tintSkip[pl]; }
// the sprites are painted in the red-team palette; every team gets its own hue-shifted copy
function recolorSprite(pl,img){
  const w=img.naturalWidth,h=img.naturalHeight,cv=document.createElement('canvas');cv.width=w;cv.height=h;
  const g=cv.getContext('2d');g.drawImage(img,0,0);const id=g.getImageData(0,0,w,h),d=id.data,th=teamHue(pl)*360;
  for(let i=0;i<d.length;i+=4){const r=d[i]/255,gg=d[i+1]/255,b=d[i+2]/255;const mx=Math.max(r,gg,b),mn=Math.min(r,gg,b),c=mx-mn;if(c<.001)continue;const l=(mx+mn)/2,s=c/(1-Math.abs(2*l-1)+1e-6);if(s<.12)continue;let hh;if(mx===r)hh=((gg-b)/c)%6;else if(mx===gg)hh=(b-r)/c+2;else hh=(r-gg)/c+4;hh=(hh*60+360)%360;if(!(hh<47||hh>324))continue;hh=th/60;const q=l<.5?l*(1+s):l+s-l*s,p=2*l-q;const f=n=>{n=(n+6)%6;const k=Math.max(0,Math.min(n,4-n,1));return Math.round((p+(q-p)*k)*255);};d[i]=f(hh+2);d[i+1]=f(hh);d[i+2]=f(hh-2);}
  g.putImageData(id,0,0);const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=4;return tx;
}
function typeMat(t,pl){
  if(pl==null)pl=HUMAN; const k=t+'|'+pl;
  if(!_tm[k]){
    const tx=new THREE.TextureLoader().load('data:image/webp;base64,'+SPR_B64[t]);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=4;
    const mat=new THREE.MeshBasicMaterial({map:tx,transparent:true,alphaTest:.05,depthWrite:false});_tm[k]=mat;
    const H=teamHue(pl)*360; if(H<18||H>312)return mat;   // red team keeps the original painting
    const img=new Image(); img.onload=()=>{try{mat.map=recolorSprite(pl,img);mat.needsUpdate=true;}catch(e){}};
    img.src='data:image/webp;base64,'+SPR_B64[t];
  }
  return _tm[k];
}
function spriteModel(pl){
  try{
    const grp=new THREE.Group();
    const base=new THREE.Mesh(new THREE.CylinderGeometry(.27,.3,.05,16),std(PL[pl].col,.5,.4));base.position.y=.025;grp.add(base);
    const counter=new THREE.Group();counter.position.y=.045;grp.add(counter);   // cancels the piece's yaw so the sprite never turns edge-on
    const tilt=new THREE.Group();tilt.rotation.x=-CAM_ELEV;counter.add(tilt);
    const Hh=1.05, plane=new THREE.Mesh(new THREE.PlaneGeometry(Hh*SPR_ASPECT.gladiator,Hh),typeMat('gladiator',pl));
    plane.position.y=Hh/2;tilt.add(plane);
    const hpBg=new THREE.Mesh(new THREE.PlaneGeometry(.62,.14),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.85,depthWrite:false}));
    hpBg.position.set(0,Hh+.1,.001);tilt.add(hpBg);
    const fg=new THREE.PlaneGeometry(.56,.1);fg.translate(.28,0,0);
    const hpFill=new THREE.Mesh(fg,new THREE.MeshBasicMaterial({color:0x39ff14,depthWrite:false,toneMapped:false}));hpFill.position.set(-.28,Hh+.1,.002);tilt.add(hpFill);
    const lab=new THREE.Mesh(new THREE.PlaneGeometry(.3,.3),labelMat('gladiator'));lab.position.set(-.42,Hh+.1,.003);lab.renderOrder=5;tilt.add(lab);grp.userData.label=lab;
    grp.userData.hpFill=hpFill;grp.userData.hpBg=hpBg;
    grp.userData.counter=counter;grp.userData.tilt=tilt;grp.userData.plane=plane;return grp;
  }catch(e){console.warn('sprite piece failed, falling back',e);return null;}
}

// ---------- gladiator piece ----------
function makeGladiator(pc,pl){
  const sm=spriteModel(pl); if(sm)return sm;
  const outer=new THREE.Group(), g=new THREE.Group(); outer.add(g); g.scale.set(.7,1.15,.7);
  const mA=new THREE.MeshStandardMaterial({color:pc.col,roughness:.45,metalness:.3,emissive:pc.col,emissiveIntensity:.22}), mT=std(pc.trim,.35,.8), mS=std(0xd9a77a), mC=std(pc.crest);
  const add=(geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;g.add(m);return m;};
  add(new THREE.CylinderGeometry(.36,.4,.08,16),std(pc.col,.5,.5),0,.04,0);
  add(new THREE.CylinderGeometry(.2,.28,.5,12),mA,0,.33,0);
  add(new THREE.CylinderGeometry(.29,.29,.06,12),mT,0,.5,0);
  add(new THREE.SphereGeometry(.16,10,8),mT,-.25,.56,0).scale.set(1,.7,1);
  add(new THREE.SphereGeometry(.16,10,8),mT,.25,.56,0).scale.set(1,.7,1);
  add(new THREE.SphereGeometry(.14,12,10),mS,0,.72,0);
  add(new THREE.SphereGeometry(.17,12,10,0,Math.PI*2,0,Math.PI*.6),mT,0,.75,0);
  add(new THREE.BoxGeometry(.05,.14,.34),mC,0,.93,0);
  const sh=add(new THREE.CylinderGeometry(.2,.2,.05,14),mA,-.34,.38,.08);sh.rotation.z=Math.PI/2;sh.rotation.y=.3;
  const blade=add(new THREE.BoxGeometry(.05,.5,.03),std(0xdde3ea,.2,1),.28,.78,.1);blade.rotation.x=.3;
  outer.scale.setScalar(1.0);
  return outer;
}
const ringGeo=new THREE.TorusGeometry(.42,.05,8,24), ringMat=new THREE.MeshBasicMaterial({color:0xffe27a});
const pieces=PL.map((pc,pl)=>[0,1,2,3].map(k=>{
  const mesh=makeGladiator(pc,pl);
  const ring=new THREE.Mesh(ringGeo,ringMat); ring.rotation.x=Math.PI/2; ring.position.y=.12; ring.visible=false; mesh.add(ring);
  const hit=new THREE.Mesh(new THREE.CylinderGeometry(.75,.75,1.8,8),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));
  hit.position.y=.7; hit.userData={pl,k}; mesh.add(hit);
  const aura=new THREE.Mesh(new THREE.SphereGeometry(.5,12,10),new THREE.MeshBasicMaterial({color:0x66ccff,transparent:true,opacity:.28,depthWrite:false}));aura.position.y=.5;aura.visible=false;mesh.add(aura);
  scene.add(mesh); return {p:-1,mesh,ring,hit,moving:false,aura,type:'gladiator',used:false,guard:false,label:mesh.userData.label,hp:TYPES.gladiator.hp,maxhp:TYPES.gladiator.hp,power:TYPES.gladiator.power,hpFill:mesh.userData.hpFill,hpBg:mesh.userData.hpBg};
}));
function setType(o,t){const T=TYPES[t];o.type=t;o.hp=o.maxhp=T.hp;o.power=T.power;o.used=false;o.guard=false;o.revealed=true;const pm=o.mesh&&o.mesh.userData.plane;if(pm){const A=SPR_ASPECT[t],H=1.05;pm.geometry.dispose();pm.geometry=new THREE.PlaneGeometry(H*A,H);pm.material=typeMat(t,ownerOf(o));}if(o.label){o.label.material=labelMat(t);o.label.visible=true;}}
// hidden until the piece's first action; then its type stays visible
function reveal(o){ if(!o||o.revealed||!o.label)return; o.revealed=true; o.label.material=labelMat(o.type); o.label.visible=true; }
const hasType=(pl,t)=>pieces[pl].some(o=>o.type===t);
const hits=pieces.flat().map(o=>o.hit);

let SEATS=[0,1,2,3], DIFF=1, inMatch=false;
const badges=PL.map(p=>{const d=document.createElement('div');d.className='badge';d.style.borderColor=p.css;document.body.appendChild(d);return d;});
function placeBadges(){camera.updateMatrixWorld();Q.forEach((q,i)=>{const v=W(q[0],q[1]).project(camera);badges[i].style.left=(v.x+1)/2*innerWidth+'px';badges[i].style.top=(1-v.y)/2*innerHeight+'px';});}
function updateBadges(){pieces.forEach((arr,i)=>{const n=arr.filter(o=>o.p<0).length;badges[i].innerHTML='<div><span style="font-size:15px">⚔</span><br>'+n+'</div>';badges[i].style.opacity=n?1:.35;badges[i].style.display='none';});}
addEventListener('resize',placeBadges);
function layout(){
  pieces.flat().forEach(updateHp);
  const groups={};
  pieces.forEach((arr,pl)=>arr.forEach((o,k)=>{ if(o.moving)return; o.mesh.visible=inMatch&&SEATS.includes(pl); const v=cellPos(pl,o.p,k); const key=v.x.toFixed(2)+','+v.z.toFixed(2); (groups[key]=groups[key]||[]).push([o,v]); }));
  const off=[[0,0],[-.16,-.12],[.16,.12],[-.16,.12]];
  Object.values(groups).forEach(g=>g.forEach(([o,v],i)=>{
    const n=g.length>1?off[i%4]:[0,0]; o.mesh.position.set(v.x+n[0],v.y,v.z+n[1]);
    o.mesh.rotation.y=0;
  }));
  updateBadges();
}
layout(); placeBadges();

// ---------- tween helpers ----------
const tweens=[]; let gen=0, paused=false; const pend=[];   // gen: bumped on every match reset; stale async turns simply never resume
const sleep=ms=>new Promise(r=>{const g0=gen;setTimeout(function f(){if(g0!==gen)return;if(paused){pend.push(f);return;}r();},ms);});
const later=(fn,ms)=>sleep(ms).then(fn);
const tween=(ms,fn)=>new Promise(res=>tweens.push({s:performance.now(),ms,fn,res}));
async function hop(mesh,a,b,ms,h){
  mesh.rotation.y=Math.atan2(b.x-a.x,b.z-a.z);
  await tween(ms,t=>{mesh.position.lerpVectors(a,b,t);mesh.position.y=a.y+Math.sin(Math.PI*t)*h;});
}

// ---------- 3D dice (below the board) ----------
const DP={1:[[.5,.5]],2:[[.28,.28],[.72,.72]],3:[[.28,.28],[.5,.5],[.72,.72]],4:[[.28,.28],[.72,.28],[.28,.72],[.72,.72]],5:[[.28,.28],[.72,.28],[.5,.5],[.28,.72],[.72,.72]],6:[[.28,.25],[.28,.5],[.28,.75],[.72,.25],[.72,.5],[.72,.75]]};
function faceMat(n){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
  g.fillStyle='#f1e6cf';g.fillRect(0,0,128,128);g.strokeStyle='#b8923a';g.lineWidth=8;g.strokeRect(4,4,120,120);
  g.fillStyle=n===1?'#b23a2e':'#2b2e36';DP[n].forEach(([x,y])=>{g.beginPath();g.arc(x*128,y*128,n===1?17:12,0,7);g.fill();});
  return new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(c),roughness:.5});}
const DPOS=new THREE.Vector3(0,.52,6.75);
// die body = Aurelia.glb (gold ring + sapphire gems); falls back to plain box if the GLB fails
let diceMesh;
try{
  const dd=parseGLB(DICE_B64), dm=matFactory(dd);
  diceMesh=new THREE.Group();
  dd.items.forEach(it=>diceMesh.add(itemMesh(it,dm)));
  diceMesh.scale.setScalar(.94/0.958);                 // Aurelia bbox ±0.479 -> ~0.94 wide
}catch(e){ console.warn('dice glb failed',e); diceMesh=new THREE.Mesh(new THREE.BoxGeometry(.9,.9,.9),[3,4,1,6,2,5].map(faceMat)); }
diceMesh.position.copy(DPOS); scene.add(diceMesh);
// result number is shown on a sprite above the die (the GLB has no numbered faces)
const diceLblC=document.createElement('canvas'); diceLblC.width=diceLblC.height=128;
const diceLblT=new THREE.CanvasTexture(diceLblC);
const diceLbl=new THREE.Sprite(new THREE.SpriteMaterial({map:diceLblT,transparent:true,depthTest:false}));
diceLbl.scale.set(.7,.7,1); diceLbl.visible=false; // scene.add(diceLbl);
function setDiceLabel(n){
  const g=diceLblC.getContext('2d'); g.clearRect(0,0,128,128);
  g.fillStyle='rgba(20,14,8,.85)'; g.beginPath(); g.arc(64,64,58,0,7); g.fill();
  g.strokeStyle='#e8c46a'; g.lineWidth=6; g.stroke();
  g.fillStyle='#f6e7b8'; g.font='bold 80px sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(String(n),64,70);
  diceLblT.needsUpdate=true; // diceLbl.visible=true;
}
const plate=new THREE.Mesh(new THREE.CylinderGeometry(.85,.9,.08,24),std(0x2b2e36,.5,.4)); plate.position.set(0,.04,DPOS.z); scene.add(plate);
// Aurelia.glb pip layout (measured from mesh): +Y=5, -Y=2, +Z=3, -Z=4, +X=1, -X=6
const FACE_N={5:[0,1,0],2:[0,-1,0],3:[0,0,1],4:[0,0,-1],1:[1,0,0],6:[-1,0,0]};
const FACE_Q={};for(const k in FACE_N)FACE_Q[k]=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...FACE_N[k]),new THREE.Vector3(0,1,0));
// ---------- sound (synth beeps, no files) ----------
let AC=null, muted=!CFG.sound;
function beep(f,d=.12,type='square',v=.08,slide=0){
  if(muted)return; try{
    AC=AC||new (window.AudioContext||window.webkitAudioContext)();
    const o=AC.createOscillator(), g=AC.createGain(), t=AC.currentTime;
    o.type=type; o.frequency.setValueAtTime(f,t); if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,f+slide),t+d);
    g.gain.setValueAtTime(v,t); g.gain.exponentialRampToValueAtTime(.0001,t+d);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t+d);
  }catch(e){}
}
const SFX={
  roll:()=>{beep(180,.08,'triangle',.1);setTimeout(()=>beep(140,.08,'triangle',.1),90);},
  step:()=>beep(520,.05,'sine',.05),
  hit:()=>beep(160,.18,'sawtooth',.1,-100),
  boom:()=>beep(90,.35,'sawtooth',.15,-60),
  out:()=>beep(300,.3,'triangle',.08,-200),
  win:()=>[523,659,784,1046].forEach((f,i)=>setTimeout(()=>beep(f,.2,'triangle',.1),i*130))
};
const muBtn=document.getElementById('mu'); muBtn.textContent=muted?'🔇':'🔊';
muBtn.onclick=()=>{CFG.sound=muted;muted=!muted;saveS();muBtn.textContent=muted?'🔇':'🔊';if(typeof drawSettings==='function')drawSettings();};
document.getElementById('st').onclick=()=>document.getElementById('pnl').classList.toggle('open');

function rollDice(n){
  setDiceLabel(n);
  const qf=FACE_Q[n].clone();
  qf.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.random()*Math.PI*2));
  const axis=new THREE.Vector3(Math.random()-.5,Math.random()+.3,Math.random()-.5).normalize();
  const spin=Math.PI*(5+Math.random()*2), qs=new THREE.Quaternion();
  return tween(900,t=>{
    qs.setFromAxisAngle(axis,spin*(1-t)*(1-t));
    diceMesh.quaternion.copy(qs).multiply(qf);
    diceMesh.position.set(DPOS.x,DPOS.y+Math.abs(Math.sin(t*Math.PI*2.5))*1.0*(1-t),DPOS.z);
    diceLbl.position.set(DPOS.x,DPOS.y+1.25,DPOS.z);
  });
}
const Y_AXIS=new THREE.Vector3(0,1,0);

// ---------- game logic ----------
// Data-driven cards: attack power = bonus damage on your hit, defense power = armor (damage reduction); dur/cd = owner's turn actions
const CARDS=[
 {id:'club',n:'چماق',ic:'🏏',type:'atk',range:0,cd:0,power:1},
 {id:'jav',n:'نیزه',ic:'🔱',type:'atk',range:1,cd:1,power:2},
 {id:'bow',n:'کمان',ic:'🏹',type:'atk',range:2,cd:2,power:3},
 {id:'shield',n:'سپر',ic:'🛡️',type:'def',dur:3,cd:5,power:2},
 {id:'trench',n:'سنگر',ic:'🕳️',type:'def',dur:2,cd:4,power:1},
 {id:'shelter',n:'پناهگاه',ic:'⛺',type:'def',dur:1,cd:2,power:3},
 {id:'mine',n:'مین',ic:'💣',type:'sp',need:'engineer',cd:3,power:1},
 {id:'heal',n:'شفا',ic:'✨',type:'sp',need:'wizard',cd:0,power:2}];
const mines=[];
const cards=PL.map(()=>CARDS.map(()=>({cd:0})));
let effects=[], cur=HUMAN, roll=0, phase='roll', ctx=null;
const $=id=>document.getElementById(id), dice=$('dice'), skip=$('skip');
const msg=t=>$('msg').textContent=t;

// Debug logger
const dbgLog = [];
function log(text) {
  // Debug logging disabled
}
window.onerror = (msg, url, line, col, error) => {
  console.error(`ERROR: ${msg} at ${line}:${col}`);
};
const drawChips=()=>{$('chips').innerHTML=PL.map((p,i)=>`<div class="chip" id="c${i}" style="border-color:${p.css}">${p.n}${i===HUMAN?' (تو)':''}</div>`).join('');}; drawChips();
$('cards').innerHTML=CARDS.map((c,i)=>`<button class="card ${c.type}" id="k${i}" disabled><span>${c.ic}</span><small>${c.n}</small><small>${c.type==='atk'?'⚔':c.type==='def'?'🛡':'✦'}${c.power}</small><i></i></button>`).join('');
const ringRed=new THREE.MeshBasicMaterial({color:0xff4030});
const clearRings=()=>pieces.flat().forEach(o=>{o.pickable=false;o.ring.visible=false;o.ring.material=ringMat;});
const cellIdx=(pl,o)=>(START[pl]+o.p)%RING;
const onMain=o=>o.p>=0&&o.p<=LAST;
const defended=o=>effects.some(e=>pieces[e.pl][e.k]===o);
const defPower=o=>Math.max(0,...effects.filter(e=>pieces[e.pl][e.k]===o).map(e=>e.power));
const eligible=o=>o.p>=0&&o.p<=LAST&&!defended(o);
const ownerOf=q=>pieces.findIndex(a=>a.includes(q));
const dist=(a,b)=>{const d=Math.abs(a-b)%RING;return Math.min(d,RING-d);};
function targetsFor(pl,k,range){
  const ia=cellIdx(pl,pieces[pl][k]), r=[];
  pieces.forEach((arr,e)=>{ if(e===pl)return; arr.forEach(q=>{ if(onMain(q)){const iq=cellIdx(e,q); if(!isSafe(iq)&&dist(ia,iq)<=range)r.push(q);} }); });
  return r;
}
function enemiesAt(pl,idx){ return targetsFor0(pl,idx); }
function targetsFor0(pl,idx){const r=[];pieces.forEach((arr,e)=>{if(e===pl)return;arr.forEach(q=>{if(onMain(q)&&cellIdx(e,q)===idx)r.push(q);});});return r;}
const healer=pl=>pieces[pl].find(o=>o.type==='wizard'&&!o.used);
const healTargets=pl=>pieces[pl].filter(o=>onMain(o)&&o.hp<o.maxhp);
function mineSpot(pl,o){   // cell right ahead of the engineer, must be empty of mines/pieces
  if(!onMain(o)||mines.filter(m=>m.pl===pl).length>=2)return -1;
  const idx=cellIdx(pl,o);   // the engineer's own cell
  if(mines.some(m=>m.idx===idx))return -1;
  return idx;
}
function hurt(o,d){ if(d>0)vib(20); if(d>0&&o.type==='dragon'&&!o.guard){o.guard=true;floatText(o.mesh.position,'🐉 0','#66ccff');return 0;} return d; }
async function boom(g,victim){   // goblin explosion on its killer
  const d=hurt(victim,2); victim.hp-=d; updateHp(victim); burst(victim.mesh.position,0xff7020); floatText(victim.mesh.position,'💥-'+d,'#ff6a4d');
  msg('انفجار گابلین!'+(d?' ← '+d+' آسیب':' ← خنثی شد')); await sleep(700);
  if(victim.hp<=0){msg('مهره‌ی '+PL[ownerOf(victim)].n+' منفجر شد!');await eliminate(victim);}
}
async function useSpecial(pl,c,target){
  if(c.id==='mine'){
    const o=pieces[pl][ctx.k], idx=mineSpot(pl,o), cc=path[idx], pos=W(cc[0],cc[1]);
    const m=new THREE.Group(); const b=new THREE.Mesh(new THREE.CylinderGeometry(.22,.25,.08,14),std(0x222222,.6,.5)); b.position.y=.04; m.add(b);
    const r=new THREE.Mesh(new THREE.SphereGeometry(.09,10,8),new THREE.MeshBasicMaterial({color:0xff3020})); r.position.y=.12; m.add(r);
    m.position.copy(pos); m.visible=(pl===HUMAN); scene.add(m); mines.push({pl,idx,mesh:m});
    msg(PL[pl].n+': مین کار گذاشته شد 💣'+(pl===HUMAN?'':' (پنهان)')); await sleep(600);
  }else{
    const w=healer(pl); w.used=true; target.hp=Math.min(target.maxhp,target.hp+c.power); updateHp(target);
    burst(target.mesh.position,0x66ff99); floatText(target.mesh.position,'+'+c.power,'#66ff99'); msg(PL[pl].n+': شفا ✨'); await sleep(650);
  }
}
function usable(pl,i){
  const c=CARDS[i]; if(cards[pl][i].cd>0||!ctx||ctx.pl!==pl)return false;
  if(c.type==='atk')return !!ctx.combat;
  if(c.id==='mine'){const o=pieces[pl][ctx.k];return o.type==='engineer'&&mineSpot(pl,o)>=0;}
  if(c.id==='heal')return !!healer(pl)&&healTargets(pl).length>0;
  return pieces[pl].some(eligible);
}
function renderCards(){CARDS.forEach((c,i)=>{const b=$('k'+i);b.style.display=(c.type==='sp'&&!hasType(HUMAN,c.need))?'none':'';b.disabled=!(phase==='act'&&usable(HUMAN,i));b.querySelector('i').textContent=cards[HUMAN][i].cd>0?cards[HUMAN][i].cd:'';});}

// sparks
const sparks=[], sparkGeo=new THREE.SphereGeometry(.05,6,4);
function burst(p,color){for(let i=0;i<12;i++){const m=new THREE.Mesh(sparkGeo,new THREE.MeshBasicMaterial({color,transparent:true}));m.position.copy(p).y+=.6;
  const a=Math.random()*6.28,sp=1.2+Math.random()*1.8;sparks.push({m,v:new THREE.Vector3(Math.cos(a)*sp,1.5+Math.random()*2,Math.sin(a)*sp),life:0});scene.add(m);}}

function floatText(pos,text,color){const v=pos.clone();v.y+=1.2;camera.updateMatrixWorld();v.project(camera);
  const d=document.createElement('div');d.className='ft';d.textContent=text;d.style.color=color;d.style.left=(v.x+1)/2*innerWidth+'px';d.style.top=(1-v.y)/2*innerHeight+'px';document.body.appendChild(d);setTimeout(()=>d.remove(),980);}
const legal=pl=>[0,1,2,3].filter(k=>{const p=pieces[pl][k].p;if(p===-1)return roll===6&&!pieces[pl].some(q=>q.p===0);const np=p+roll; if(np>FIN)return false;
  for(let t=Math.max(p+1,HOME0);t<=np;t++) if(pieces[pl].some(q=>q.p===t))return false;   // no jumping over / landing on own piece in the home lane
  if(np<=LAST&&pieces[pl].some((q,j)=>j!==k&&q.p===np))return false;   // a cell holds one piece: never land on your own piece
  return true;});
function aiPick(pl,lg){
  let best=lg[0],bs=-1;
  for(const k of lg){
    const p=pieces[pl][k].p,np=p<0?0:p+roll; let s=np;
    if(np===FIN)s+=60; if(np>=HOME0)s+=45; if(p<0)s+=30;
    if(np<=LAST){const idx=(START[pl]+np)%RING; if(isSafe(idx))s+=8; else if(targetsFor0(pl,idx).length)s+=15;}
    if(DIFF===0)s=Math.random()*20; else if(DIFF===2&&np<=LAST&&targetsFor0(pl,(START[pl]+np)%RING).length)s+=25;
    s+=Math.random(); if(s>bs){bs=s;best=k;}
  }
  return best;
}
function tick(pl){
  cards[pl].forEach(c=>{if(c.cd>0)c.cd--;}); pieces[pl].forEach(o=>o.guard=false);
  effects.forEach(e=>{if(e.pl===pl)e.left--;});
  effects=effects.filter(e=>{if(e.left>0)return true;pieces[e.pl][e.k].aura.visible=false;return false;});
}
function startTurn(extra){
  if(cur===HUMAN&&!extra&&inMatch)MS.turns++;
  PL.forEach((_,i)=>$('c'+i).classList.toggle('on',i===cur)); phase='roll'; ctx=null; skip.disabled=true; renderCards();
  plate.material.color.setHex(PL[cur].col);
  if(cur===HUMAN){dice.disabled=false;dice.textContent='🎲 بنداز';msg(extra?'شش آوردی! دوباره تاس بنداز':'نوبت توئه، روی تاس بزن');}
  else{dice.disabled=true;msg('نوبت '+PL[cur].n);later(doRoll,900);}
}
let rollTries=0;   // extra rolls used this turn while no piece is on the board
function endTurn(extra){ tick(cur); if(!extra)cur=SEATS[(SEATS.indexOf(cur)+1)%SEATS.length]; rollTries=0; startTurn(extra); }
async function resolveShare(pl,k,fromP){   // a cell holds only one piece: if the defended enemy is still here, the mover is pushed back
  const o=pieces[pl][k]; if(!onMain(o))return;
  if(!targetsFor0(pl,cellIdx(pl,o)).length)return;
  msg('مدافع زنده موند، مهره‌ی '+PL[pl].n+' برگشت ↩'); o.moving=true; o.p=fromP; if(fromP<0)o.hp=o.maxhp;   // back in the yard = healed
  await hop(o.mesh,o.mesh.position.clone(),cellPos(pl,fromP,k),420,.7); o.moving=false; layout(); await sleep(250);
}
async function finishAction(){
  phase='busy'; skip.disabled=true; renderCards();
  if(ctx&&ctx.combat&&!ctx.fought)await fight(ctx.pl,ctx.k,0);          // no card played: base hit
  if(ctx&&ctx.combat)await resolveShare(ctx.pl,ctx.k,ctx.from);
  if(ctx&&ctx.entered&&MODE===3&&pieces[ctx.pl][ctx.k].p===0){effects.push({pl:ctx.pl,k:ctx.k,left:2,power:99});pieces[ctx.pl][ctx.k].aura.visible=true;}   // entry protection
  layout(); endTurn(roll===6);
}
async function doRoll(){
  if(phase!=='roll')return; phase='busy'; dice.disabled=true;
  roll=1+Math.random()*6|0; dice.textContent='🎲 ...'; SFX.roll(); await rollDice(roll); dice.textContent='🎲 '+roll;
  const lg=legal(cur);
  if(!lg.length&&!pieces[cur].some(q=>q.p>=0)&&rollTries<2){   // no piece on board: up to 3 rolls to get a 6
    rollTries++; msg(PL[cur].n+': شش نیومد، تاس دوباره ('+(3-rollTries)+' بار مانده)');await sleep(900);
    phase='roll'; if(cur===HUMAN){dice.disabled=false;dice.textContent='🎲 بنداز';}else later(doRoll,600); return;
  }
  if(!lg.length){msg(PL[cur].n+': حرکت مجاز ندارد');await sleep(900);return endTurn(false);}
  if(cur===HUMAN&&lg.length>1){phase='pick';lg.forEach(k=>{const o=pieces[cur][k];o.ring.visible=true;o.pickable=true;});msg('یک مهره‌ی چراغ‌دار را انتخاب کن');return;}
  await sleep(250); await doMove(cur,cur===HUMAN?lg[0]:aiPick(cur,lg));
}
async function eliminate(q){
  const tpl=ownerOf(q), tk=pieces[tpl].indexOf(q); if(tpl===HUMAN)MS.lost++; else MS.kills++; SFX.out(); vib(60);
  effects=effects.filter(e=>!(e.pl===tpl&&e.k===tk)); q.aura.visible=false; burst(q.mesh.position,0xffa030);
  q.moving=true; q.p=-1; q.hp=q.maxhp; await hop(q.mesh,q.mesh.position.clone(),cellPos(tpl,-1,tk),450,1.2); q.moving=false; layout();
}
async function doMove(pl,k){
  phase='busy'; const o=pieces[pl][k], from=o.p, to=from<0?0:from+roll; o.p=to; o.moving=true; if(from<0)reveal(o);   // type is shown from the moment it enters the board
  clearRings(); layout();
  if(from<0){o.mesh.visible=true;o.mesh.position.copy(cellPos(pl,-1,k));}
  if(from<0) await hop(o.mesh,o.mesh.position.clone(),cellPos(pl,0,k),320,.5);
  else for(let p=from+1;p<=to;p++){SFX.step(); await hop(o.mesh,o.mesh.position.clone(),cellPos(pl,p,k),150,.3);}
  o.moving=false; layout();
  if(pieces[pl].every(q=>q.p>=HOME0)){SFX.win();vib(120);msg('🏆 '+PL[pl].n+' برنده شد!');phase='over';dice.disabled=true;later(()=>showResult(pl),1500);return;}
  const mi=to<=LAST?mines.findIndex(m=>m.idx===cellIdx(pl,o)&&m.pl!==pl):-1;
  if(mi>=0){
    const m=mines.splice(mi,1)[0]; scene.remove(m.mesh); burst(o.mesh.position,0xff5020); SFX.boom();
    const d=hurt(o,1); o.hp-=d; updateHp(o); floatText(o.mesh.position,d?'💥-'+d:'🐉 0','#ff6a4d');
    msg('روی مین رفتی! 💥'+(d?' '+d+' آسیب':' ← خنثی شد')); await sleep(800);
    if(o.hp<=0){msg('مهره‌ی '+PL[pl].n+' منفجر شد!');await eliminate(o);}
    if(o.p<0){ctx={pl,k,combat:false,from,entered:false,def:null,fought:true};return finishAction();}
  }
  let combat=false, defender=null;       // landing (or entering) on a non-safe enemy cell starts a fight
  if(to<=LAST&&(from<0||!isSafe(cellIdx(pl,o)))){const here=targetsFor0(pl,cellIdx(pl,o)); if(here.length){combat=true;defender=here[0];}}
  ctx={pl,k,combat,from,entered:from<0,def:defender,fought:false};
  if(pl===HUMAN){
    if(!CARDS.some((_,i)=>usable(pl,i)))return finishAction();
    phase='act'; renderCards(); const c0=ctx;
    msg(combat?'تماس با دشمن! ۳ ثانیه وقت داری کارت بزنی':'۳ ثانیه وقت داری کارت دفاعی بزنی');
    cdShow(c0);
    later(()=>{if(ctx===c0&&!c0.skip&&(phase==='act'||phase==='target')){c0.skip=1;clearRings();phase='act';finishAction();}},3000); return;
  }
  await aiAct(pl);
}
const cdEl=document.createElement('div'); cdEl.id='cd'; cdEl.innerHTML='<b></b><u><i></i></u>'; document.body.appendChild(cdEl);
let cdTok=0;
function cdShow(c0){
  const tok=++cdTok; let left=3000; cdEl.style.display='flex';
  const step=()=>{
    if(tok!==cdTok)return;
    if(ctx!==c0||c0.skip||!(phase==='act'||phase==='target')||left<=0){cdEl.style.display='none';return;}
    if(!paused)left-=100;
    cdEl.firstChild.textContent=fa(Math.max(1,Math.ceil(left/1000))); cdEl.querySelector('i').style.width=Math.max(0,left/30)+'%'; cdEl.classList.toggle('lo',left<=1000);
    setTimeout(step,100);
  };
  step();
}
async function aiAct(pl){
  await sleep(450);
  const use=CARDS.map((c,i)=>i).filter(i=>usable(pl,i)), pick=a=>a[Math.random()*a.length|0];
  const atk=use.filter(i=>CARDS[i].type==='atk');
  if(ctx.combat&&atk.length)return applyCard(pl,atk.sort((a,b)=>CARDS[b].power-CARDS[a].power)[0],ctx.def);
  for(const i of use.filter(i=>CARDS[i].type==='sp')){
    if(CARDS[i].id==='heal'){const t=healTargets(pl).sort((a,b)=>a.hp/a.maxhp-b.hp/b.maxhp)[0]; if(t)return applyCard(pl,i,t);}
    else if(Math.random()<.6)return applyCard(pl,i,null);
  }
  const df=use.filter(i=>CARDS[i].type==='def');
  if(df.length&&Math.random()<(ctx.combat?.5:.3)){const cand=pieces[pl].filter(eligible);return applyCard(pl,pick(df),(ctx.combat&&cand.includes(pieces[pl][ctx.k]))?pieces[pl][ctx.k]:pick(cand));}
  finishAction();
}
async function fight(pl,k,bonus){   // persistent HP: hit, and if the defender survives it hits back
  const A=pieces[pl][k], D=ctx.def; ctx.fought=true; SFX.hit(); reveal(A);
  if(!D||!onMain(D))return;
  const b=D.mesh.position.clone(), a0=A.mesh.position.clone();
  await tween(240,t=>{A.mesh.position.y=a0.y+Math.sin(Math.PI*t)*.4;});
  const atkP=A.power+bonus+(A.type==='gladiator'?1:0), dmg=hurt(D,Math.max(0,atkP-defPower(D)));
  if(pl===HUMAN)MS.dmg+=dmg;
  D.hp-=dmg; updateHp(D); burst(b,dmg>0?0xffa030:0x66ccff); floatText(b,dmg>0?'-'+dmg:'🛡 0',dmg>0?'#ff6a4d':'#66ccff');
  msg(PL[pl].n+' ضربه زد ('+atkP+')'+(dmg>0?' ← '+dmg+' آسیب':' ← دفاع جلوی ضربه رو گرفت')); await sleep(700);
  if(D.hp<=0){msg('مهره‌ی '+PL[ownerOf(D)].n+' حذف شد!');if(D.type==='goblin')await boom(D,A); await eliminate(D);return;}   // attacker keeps the cell
  if(A.type==='archer')return;   // ranged attacker: no counter-attack
  const cdmg=hurt(A,Math.max(0,D.power-defPower(A)));
  A.hp-=cdmg; updateHp(A); burst(A.mesh.position,cdmg>0?0xff4030:0x66ccff); floatText(A.mesh.position,cdmg>0?'-'+cdmg:'🛡 0',cdmg>0?'#ff6a4d':'#66ccff');
  msg('ضدحمله‌ی '+PL[ownerOf(D)].n+(cdmg>0?': '+cdmg+' آسیب':': دفاع جلوش رو گرفت')); await sleep(700);
  if(A.hp<=0){msg('مهره‌ی '+PL[pl].n+' از پا افتاد!');if(A.type==='goblin')await boom(A,D); await eliminate(A);return;}
  if(D.hp>0&&onMain(D)&&A.hp===D.hp){msg('جون‌ها مساوی شد؛ مهره‌ی رسیده برنده‌ست!');await sleep(500);await eliminate(D);}   // tie: arriving piece wins
}
async function applyCard(pl,i,target){
  phase='busy'; skip.disabled=true; clearRings(); renderCards();
  if(ctx.k!=null)reveal(pieces[pl][ctx.k]);
  const c=CARDS[i]; cards[pl][i].cd=c.cd+1; if(pl===HUMAN)MS.cards++;
  if(c.type==='sp'){ await useSpecial(pl,c,target); return finishAction(); }
  if(c.type==='def'){const eng=pieces[pl].find(q=>q.type==='engineer'&&!q.used&&q.p>=0); if(eng){eng.used=true;cards[pl][i].cd=0;}}   // engineer: free re-use once
  if(c.type==='def'){
    const tpl=ownerOf(target), tk=pieces[tpl].indexOf(target);
    msg(PL[pl].n+': '+c.n+' (دفاع '+c.power+')');
    effects.push({pl:tpl,k:tk,left:c.dur+1,power:c.power}); target.aura.visible=true; burst(target.mesh.position,0x66ccff); await sleep(650);
  }else{
    msg(PL[pl].n+': '+c.n+' (+'+c.power+' ضربه)');
    await fight(ctx.pl,ctx.k,c.power);
  }
  finishAction();
}
CARDS.forEach((c,i)=>{$('k'+i).onclick=()=>{
  if(phase!=='act'||!usable(HUMAN,i))return;
  if(c.type==='atk')return applyCard(HUMAN,i,ctx.def);
  if(c.id==='mine')return applyCard(HUMAN,i,null);
  const opts=c.id==='heal'?healTargets(HUMAN):pieces[HUMAN].filter(eligible);
  if(opts.length===1)return applyCard(HUMAN,i,opts[0]);
  phase='target'; ctx.sel={i,opts}; opts.forEach(o=>{o.ring.material=ringMat;o.ring.visible=true;});
  CARDS.forEach((_,j)=>$('k'+j).disabled=true); msg('مهره‌ی مورد نظر را انتخاب کن (رد شو = انصراف)');
};});
skip.onclick=()=>{
  if(phase==='target'){clearRings();phase='act';renderCards();msg('کارت دیگه‌ای انتخاب کن یا رد شو');return;}
  if(phase==='act'&&ctx&&ctx.pl===HUMAN)finishAction();
};
dice.onclick=()=>{ if(cur===HUMAN&&phase==='roll')doRoll(); };
$('rs').onclick=()=>{if(inMatch)showPause();};
const MODE_NAMES=['','همه‌ی خونه‌ها امن','فقط خونه‌ی شروع امن','بدون خونه‌ی امن + محافظت ورود'];
$('sm').textContent='🏁 '+MODE; $('ver').textContent='v9.8';
$('sm').onclick=()=>{try{localStorage.setItem('safeMode2',MODE%3+1);}catch(e){} location.reload();};

const ray=new THREE.Raycaster(), ndc=new THREE.Vector2();
function screenPick(e,cands){   // nearest candidate to the touch, measured on screen along each piece's body (feet -> head)
  const rect=renderer.domElement.getBoundingClientRect(), px=e.clientX-rect.left, py=e.clientY-rect.top; let best=null,bd=1e9;
  cands.forEach(o=>{
    const p=o.mesh.position, v0=new THREE.Vector3(p.x,p.y,p.z).project(camera), v1=new THREE.Vector3(p.x,p.y+1.0,p.z).project(camera);
    const ax=(v0.x+1)/2*rect.width, ay=(1-v0.y)/2*rect.height, bx=(v1.x+1)/2*rect.width, by=(1-v1.y)/2*rect.height;
    const dx=bx-ax, dy=by-ay, t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy||1)));
    const d=Math.hypot(px-(ax+t*dx),py-(ay+t*dy)); if(d<bd){bd=d;best=o;}
  });
  return bd<60?best:null;
}
function skipAct(){ if(!ctx||ctx.skip||ctx.pl!==HUMAN)return; ctx.skip=1; cdTok++; cdEl.style.display='none'; clearRings(); phase='act'; finishAction(); }
function tapAt(e){
  if(phase==='act'&&ctx&&ctx.pl===HUMAN){skipAct();return;}

  if(!(phase==='pick'||phase==='target'||(phase==='roll'&&cur===HUMAN)))return;
  if(phase==='roll'){ndc.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);ray.setFromCamera(ndc,camera);if(ray.intersectObject(diceMesh).length)doRoll();return;}
  const o=screenPick(e,phase==='pick'?pieces[HUMAN].filter(q=>q.pickable):ctx.sel.opts); if(!o){if(phase==='target')skipAct();return;}
  if(phase==='pick')doMove(HUMAN,pieces[HUMAN].indexOf(o));
  else{const i=ctx.sel.i;clearRings();applyCard(HUMAN,i,o);}
}
const ptrs=new Map(); let gest=null, lastTap={t:0,x:0,y:0};
const cv=renderer.domElement;
const pinchDist=()=>{const [a,b]=[...ptrs.values()];return Math.hypot(a.x-b.x,a.y-b.y)||1;};
const pinchMid=()=>{const [a,b]=[...ptrs.values()];return {x:(a.x+b.x)/2,y:(a.y+b.y)/2};};
const camBlocked=()=>!!document.getElementById('sel');
function camPan(dx,dy){   // screen px -> ground plane, relative to current yaw
  const k=2*Dfit*camT.zr*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))/innerHeight, sn=Math.sin(camT.th+VIEW), cs=Math.cos(camT.th+VIEW);
  camT.tx-=(cs*dx+sn*dy)*k; camT.tz-=(-sn*dx+cs*dy)*k;
}
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('pointerdown',e=>{
  if(camBlocked())return;
  try{cv.setPointerCapture(e.pointerId);}catch(_){}
  ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,t:performance.now(),moved:0,btn:e.button,e});
  if(ptrs.size>=2){gest={multi:true,d:pinchDist(),zr:camT.zr,m:pinchMid()};}
  else gest={multi:false};
});
cv.addEventListener('pointermove',e=>{
  const p=ptrs.get(e.pointerId); if(!p||!gest)return;
  const dx=e.clientX-p.x, dy=e.clientY-p.y; p.x=e.clientX; p.y=e.clientY; p.moved=Math.hypot(p.x-p.sx,p.y-p.sy);
  if(ptrs.size===2){
    camT.zr=gest.zr*gest.d/pinchDist(); const m=pinchMid(); camPan(m.x-gest.m.x,m.y-gest.m.y); gest.m=m;
    camClamp(camT); camMoving=true;
  } else if(ptrs.size===1&&p.moved>=10){
    if(p.btn===2)camPan(dx,dy); else {camT.th-=dx*.25*D2R; camT.ph+=dy*.25*D2R;}
    camClamp(camT); camMoving=true;
  }
});
cv.addEventListener('wheel',e=>{if(camBlocked())return;e.preventDefault();camT.zr*=Math.exp(e.deltaY*.001);camClamp(camT);camMoving=true;},{passive:false});
const ptrEnd=e=>{
  const p=ptrs.get(e.pointerId); if(!p)return;
  const wasTap=e.type==='pointerup'&&!gest.multi&&ptrs.size===1&&p.btn!==2&&p.moved<10&&performance.now()-p.t<350;
  ptrs.delete(e.pointerId); if(!ptrs.size)gest=null;
  if(!wasTap)return;
  const now=performance.now();
  if(now-lastTap.t<300&&Math.hypot(p.x-lastTap.x,p.y-lastTap.y)<30){lastTap.t=0;camReset();return;}
  lastTap={t:now,x:p.x,y:p.y}; tapAt(p.e);
};
cv.addEventListener('pointerup',ptrEnd);
cv.addEventListener('pointercancel',ptrEnd);
cv.addEventListener('lostpointercapture',e=>{if(ptrs.has(e.pointerId)){ptrs.delete(e.pointerId);if(!ptrs.size)gest=null;}});
// reset button + one-time hint
const rc=document.createElement('button');rc.id='rc';rc.textContent='🎯';rc.setAttribute('aria-label','بازنشانی دوربین');rc.style.cssText='position:fixed;top:92px;left:8px;width:40px;height:40px;border-radius:50%;border:1px solid #e8c875;background:#000a;color:#fff;font-size:18px;display:none;z-index:6';
rc.onclick=camReset; document.body.appendChild(rc);
function camHint(){let seen=0;try{seen=localStorage.getItem('gm_camHint');localStorage.setItem('gm_camHint','1');}catch(_){}
  if(seen)return; const h=document.createElement('div');h.textContent='با دو انگشت زوم کن، با یه انگشت دوربین رو بچرخون';
  h.style.cssText='position:fixed;top:30%;left:10%;right:10%;text-align:center;background:#000c;color:#e8c875;padding:10px;border-radius:10px;z-index:9;pointer-events:none';
  document.body.appendChild(h);setTimeout(()=>h.remove(),4000);}
const perf={t0:0,s:0,n:0,shown:false};
function toast(t){const h=document.createElement('div');h.className='toast';h.textContent=t;document.body.appendChild(h);setTimeout(()=>h.remove(),5000);}
let last=performance.now();
renderer.setAnimationLoop(now=>{
  const raw=now-last, dt=Math.min(raw/1000,.05); last=now; if(paused)tweens.forEach(t=>t.s+=raw); if(orb)orb.rotation.y+=dt*.8; if(CFG.q>0)flamesAll.forEach((f,i)=>{f.scale.y=1+.12*Math.sin(now/90+i*2);});
  if(perf.t0&&!paused&&inMatch){ if(raw<1000){perf.s+=raw;perf.n++;} if(now-perf.t0>5000){ if(perf.n&&perf.s/perf.n>40&&CFG.q>0&&!perf.shown){perf.shown=true;toast(T.slow);} perf.t0=0; } }
  for(let i=tweens.length-1;i>=0;i--){const t=tweens[i],u=Math.min((now-t.s)/t.ms,1);t.fn(u);if(u>=1){tweens.splice(i,1);t.res();}}
  for(let i=sparks.length-1;i>=0;i--){const q=sparks[i];q.life+=dt;q.v.y-=9*dt;q.m.position.addScaledVector(q.v,dt);q.m.material.opacity=Math.max(0,1-q.life/.6);
    if(q.life>.6){scene.remove(q.m);q.m.material.dispose();sparks.splice(i,1);}}
  if(phase==='roll'&&cur===HUMAN&&!tweens.length)diceMesh.rotateOnWorldAxis(Y_AXIS,.015);
  const pulse=1+.15*Math.sin(now/150);
  if(camMoving){const k=1-Math.exp(-dt*12);
    for(const f of ['th','ph','zr','tx','tz'])cam[f]+=(camT[f]-cam[f])*k;
    if(camDiff(cam,camT)<1e-4){Object.assign(cam,camT);camMoving=false;}
    camPlace(); camera.updateMatrixWorld(); placeBadges(); rc.style.display=camDiff(camT,CAM0)>1e-3?'block':'none';}
  pieces.flat().forEach(o=>{const u=o.mesh.userData,cn=u.counter;if(cn){cn.rotation.y=cam.th+VIEW-o.mesh.rotation.y;u.tilt.rotation.x=-cam.ph;}if(o.ring.visible)o.ring.scale.setScalar(pulse);});
  WU.t.value=now/1000;
  renderer.render(scene,camera);
});
// ---------- pre-game piece selection (4 of 6, unique per player) ----------
function showSelect(){
  let picks=['gladiator','engineer','archer','wizard'];
  const sel=document.createElement('div'); sel.id='sel'; document.body.appendChild(sel);
  const draw=()=>{
    sel.innerHTML='<h2>۴ مهره‌ات را انتخاب کن (بدون تکرار)</h2><div id="slots">'+[0,1,2,3].map(i=>'<button class="slot" data-s="'+i+'">'+(picks[i]?TYPES[picks[i]].ic:'+')+'</button>').join('')+'</div>'
      +'<div id="tl">'+TYPE_IDS.map(t=>{const T=TYPES[t];const used=picks.includes(t);return '<button class="tp" data-t="'+t+'"'+(used?' disabled style="opacity:.35"':'')+'><b>'+T.ic+' '+T.n+'</b><br>❤ '+T.hp+' · ⚔ '+T.power+'<br>'+T.ab+'</button>';}).join('')+'</div>'
      +'<button id="go"'+(picks.length<4?' disabled':'')+'>شروع بازی</button>';
    sel.querySelectorAll('.slot').forEach(b=>b.onclick=()=>{picks.splice(+b.dataset.s,1);draw();});
    sel.querySelectorAll('.tp').forEach(b=>b.onclick=()=>{if(picks.length<4&&!picks.includes(b.dataset.t)){picks.push(b.dataset.t);draw();}});
    sel.querySelector('#go').onclick=()=>{
      MYPICKS=picks.slice(); pieces[HUMAN].forEach((o,k)=>setType(o,picks[k]));
      PL.forEach((_,pl)=>{if(pl!==HUMAN&&SEATS.includes(pl)){const ids=TYPE_IDS.slice().sort(()=>Math.random()-.5);pieces[pl].forEach((o,k)=>setType(o,ids[k]));}});
      sel.remove(); beginMatch();
    };
  };
  draw();
}
let MYPICKS=null;

// ---------- screens + match lifecycle (P1) ----------
const MS={turns:0,kills:0,lost:0,dmg:0,cards:0};
const fa=n=>String(n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
let LS={played:0,won:0};
try{const j=JSON.parse(localStorage.getItem('gm_stats'));if(j&&typeof j.played==='number')LS={played:j.played|0,won:j.won|0};}catch(e){}
const GL=window.GMLeague; let PROF=GL?GL.loadProfile():null;
function drawProf(){
  if(!PROF)return;
  const r=GL.rankInfo(PROF.cups);
  const name=$('mName');if(name)name.textContent=PROF.name||'بازیکن';
  const lg=$('mLeague');if(lg)lg.textContent='🏆 '+r.label+' — '+fa(PROF.cups);
  const co=$('mCoins');if(co)co.textContent='🪙 '+fa(PROF.coins);
}
let dbgRank=0; // موقت: تست صفحهٔ جایزه
function humanRank(w){if(dbgRank)return w===HUMAN?1:dbgRank;const sc=s=>pieces[s].reduce((a,o)=>a+Math.max(o.p,-1),0);const m=sc(HUMAN);let r=1;SEATS.forEach(s=>{if(s!==HUMAN&&(s===w||sc(s)>m))r++;});return w===HUMAN?1:Math.max(2,r);}
// 🧪 دکمهٔ موقت تست: با هر زدن، بازی را با رتبهٔ ۱،۲،۳،۴ تمام می‌کند
let dbgIdx=-1;
function dbgFinish(){
  if(!inMatch)return;
  dbgIdx=(dbgIdx+1)%SEATS.length;
  const order=[HUMAN,...SEATS.filter(s=>s!==HUMAN)];
  const w=order[dbgIdx]; dbgRank=dbgIdx+1;
  phase='over'; dice.disabled=true; clearRings&&clearRings();
  SFX.win&&SFX.win();
  toast('🧪 تست: رتبهٔ '+fa(dbgRank));
  showResult(w);
  dbgRank=0;
}
function drawLS(){drawProf();const e=$('mStats');if(e)e.textContent='بازی‌ها: '+fa(LS.played)+' — برد: '+fa(LS.won);}
const SCR={}; document.querySelectorAll('.screen').forEach(s=>SCR[s.id.slice(2)]=s);
let curScr=null;
function showScreen(n){
  Object.entries(SCR).forEach(([k,s])=>{ if(k===n){s.style.display='flex';void s.offsetWidth;s.classList.add('on');} else if(s.classList.contains('on')){s.classList.remove('on');setTimeout(()=>{if(!s.classList.contains('on'))s.style.display='none';},220);} });
  curScr=n; document.body.classList.toggle('playing',n===null);
  // Enable/disable canvas pointer events and visibility based on screen
  const r = window.renderer || renderer;
  if(r && r.domElement){
    const inGame = (n === null || n === 'pause');
    r.domElement.style.pointerEvents = inGame ? 'auto' : 'none';
    r.domElement.style.visibility = inGame ? 'visible' : 'hidden';
    r.domElement.style.zIndex = inGame ? '100' : '-1';
  }
  // Add history state for back button navigation
  if(n && n !== 'menu'){
    history.pushState({screen: n}, '', '#'+n);
  }
}
function resetMatch(){menuCam=false;
  Object.assign(MS,{turns:0,kills:0,lost:0,dmg:0,cards:0});
  gen++; paused=false; pend.length=0; tweens.length=0; inMatch=false;
  mines.splice(0).forEach(m=>scene.remove(m.mesh)); effects=[]; ctx=null; roll=0; rollTries=0; phase='roll';
  cards.forEach(a=>a.forEach(c=>c.cd=0));
  pieces.flat().forEach(o=>{o.p=-1;o.moving=false;o.aura.visible=false;o.ring.visible=false;o.guard=false;o.used=false;o.hp=o.maxhp;});
  sparks.splice(0).forEach(q=>scene.remove(q.m)); document.querySelectorAll('.ft').forEach(e=>e.remove());
  clearRings(); layout();
}
function beginMatch(){
  inMatch=true; cur=HUMAN; showScreen(null);
  PL.forEach((_,i)=>{$('c'+i).style.display=SEATS.includes(i)?'':'none';});
  layout(); camReset(); Object.assign(cam,CAM0); camPlace(); camHint(); perf.t0=performance.now(); perf.s=perf.n=0; startTurn(false);
}
function showPause(){ paused=true; showScreen('pause'); $('pq').style.display='none'; $('pqa').style.display=''; }
function resume(){ showScreen(null); paused=false; pend.splice(0).forEach(f=>f()); }
function countUp(el,to,delay,dur){
  const t0=performance.now()+(delay||0);
  const fmt=v=>fa((v>0?'+':'')+(v<0?'−':'')+Math.abs(v));
  (function step(t){ t=t||performance.now();
    if(t<t0){requestAnimationFrame(step);return;}
    const k=Math.min(1,(t-t0)/(dur||600)), e=1-Math.pow(1-k,3);
    el.textContent=fmt(Math.round(to*e));
    if(k<1)requestAnimationFrame(step);
  })();
}
function popEl(el){ if(!el)return; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
function showResult(w){
  if(!inMatch)return; inMatch=false; const me=w===HUMAN;
  const rank=humanRank(w);
  $('rt').textContent=me?'🏆 پیروز شدی!':'شکست خوردی';
  $('rd').textContent=me?'همه‌ی مهره‌هات به مقصد رسیدند.':PL[w].n+' برنده شد. رتبه‌ات: '+fa(rank)+' از '+fa(SEATS.length);
  LS.played++; if(me)LS.won++; try{localStorage.setItem('gm_stats',JSON.stringify(LS));}catch(e){} drawLS();
  $('rst').innerHTML=[['نوبت‌های تو',MS.turns],['مهره‌های حذف‌شده‌ی دشمن',MS.kills],['مهره‌های ازدست‌رفته‌ی تو',MS.lost],['آسیبی که زدی',MS.dmg],['کارت‌های استفاده‌شده',MS.cards]].map(r=>'<div><span>'+r[0]+'</span><b>'+fa(r[1])+'</b></div>').join('');
  let dCup=0,dCoin=0,ri=null,pr=false,pd=false;
  try{if(GL&&PROF){const r=GL.applyResult(PROF,{players:SEATS.length,rank,turns:MS.turns,oppLeague:DIFF*2});PROF=r.profile;GL.saveProfile(PROF);dCup=r.delta;dCoin=GL.coinDelta({rank,oppLeague:DIFF*2});ri=GL.rankInfo(PROF.cups);pr=r.promoted;pd=r.demoted;drawProf();}}catch(e){}
  $('rwCup').classList.toggle('neg',dCup<0);
  $('rwCoin').classList.toggle('zero',dCoin===0);
  countUp($('rCup'),dCup,250,650); countUp($('rCoin'),dCoin,600,650);
  popEl($('rwCup')); setTimeout(()=>popEl($('rwCoin')),450);
  $('rLg').innerHTML=ri?('🏆 '+ri.label+' — '+fa((PROF&&PROF.cups)||0)+' کاپ'+(pr?'<br><span class="up">⬆ صعود به '+ri.label+'!</span>':'')+(pd?'<br><span class="dn">⬇ سقوط به '+ri.label+'</span>':'')):'';
  const bar=$('rBarFill'); if(bar){ bar.style.width='0%';
    if(ri&&GL){ const pct=ri.tier>=18?100:Math.max(0,Math.min(100,Math.round((ri.cupsInTier/GL.TIER_SIZE)*100)));
      setTimeout(()=>{bar.style.width=pct+'%';},90); } }
  if(pr) setTimeout(()=>toast('⬆ به '+ri.label+' صعود کردی!'),1300);
  showScreen('result');
}
function measureMenuElements(){
  const els={'mLeagueBtn':$('mLeagueBtn'),'mHelpBtn':$('mHelpBtn'),'mAchievBtn':$('mAchievBtn'),'mTrainBtn':$('mTrainBtn')};
  const dbg=document.getElementById('dbgMeasure')||document.createElement('div');
  dbg.id='dbgMeasure';
  dbg.style.cssText='position:fixed;top:120px;left:10px;right:10px;background:rgba(0,0,0,0.8);color:#0f0;font-family:monospace;font-size:11px;padding:8px;z-index:999;border:2px solid #0f0;max-height:300px;overflow-y:auto';
  let html='<b style="color:#ff0">📏 Menu Element Sizes:</b><br>';
  for(const [name,el] of Object.entries(els)){
    if(!el) continue;
    const r=el.getBoundingClientRect();
    html+=`<b>${name}</b>: <br>  W=${Math.round(r.width)} H=${Math.round(r.height)} | L=${Math.round(r.left)} T=${Math.round(r.top)}<br>`;
  }
  dbg.innerHTML=html+'<small style="color:#0aa">Tap to close</small>';
  document.body.appendChild(dbg);
  window._dbgMeasurOpen=true;
  setTimeout(()=>dbg.onclick=()=>{ dbg.remove(); window._dbgMeasurOpen=false; },100);
}
function toMenu(){ resetMatch(); showScreen('menu'); if(window.setMenuPage)setMenuPage(2); if(!window._dbgMeasurOpen)measureMenuElements(); updateMenuArenaIcon(); }
let setupSel={n:4,d:1,c:3};
function drawSetup(){
  document.querySelectorAll('#s-setup [data-n]').forEach(b=>b.classList.toggle('sel',+b.dataset.n===setupSel.n));
  document.querySelectorAll('#s-setup [data-d]').forEach(b=>b.classList.toggle('sel',+b.dataset.d===setupSel.d));
  document.querySelectorAll('#s-setup [data-c]').forEach(b=>b.classList.toggle('sel',+b.dataset.c===setupSel.c));
}
document.querySelectorAll('#s-setup [data-c]').forEach(b=>b.onclick=()=>{setupSel.c=+b.dataset.c;drawSetup();});
document.querySelectorAll('#s-setup [data-n]').forEach(b=>b.onclick=()=>{setupSel.n=+b.dataset.n;drawSetup();});
document.querySelectorAll('#s-setup [data-d]').forEach(b=>b.onclick=()=>{setupSel.d=+b.dataset.d;drawSetup();});
const SEAT_SETS={2:[1,3],3:[0,1,3],4:[0,1,2,3]};
$('mPlay').onclick=()=>{resetMatch();drawSetup();showScreen('setup');};

/* ---- منوی ۵ خانه‌ای: اسلایدر صفحه‌ها ---- */
(function(){
  const sl=$('mSlider'), bar=$('mNavBar'), menu=$('s-menu');
  if(!sl||!bar||!menu) return;
  const tiles=[...bar.querySelectorAll('.mNavTile')];
  let pg=2;
  function setMenuPage(i){
    pg=Math.max(0,Math.min(tiles.length-1,i));
    sl.style.setProperty('--pg',pg);
    menu.classList.toggle('onMain',pg===2);
    menu.dataset.pg = pg;
    tiles.forEach((t,k)=>t.classList.toggle('on',k===pg));
  }
  tiles.forEach(t=>t.addEventListener('click',()=>setMenuPage(+t.dataset.pg)));
  let sx=0,sy=0,sw=false;
  const end=(x,y)=>{ if(!sw) return; sw=false;
    const dx=x-sx, dy=y-sy;
    if(Math.abs(dx)<40||Math.abs(dx)<Math.abs(dy)*1.2) return;
    setMenuPage(pg + (dx>0 ? 1 : -1));
  };
  menu.addEventListener('touchstart',e=>{const t=e.touches[0];sx=t.clientX;sy=t.clientY;sw=true;},{passive:true});
  menu.addEventListener('touchend',e=>{const t=e.changedTouches[0];end(t.clientX,t.clientY);},{passive:true});
  menu.addEventListener('pointerdown',e=>{ if(e.pointerType==='touch')return; sx=e.clientX; sy=e.clientY; sw=true; });
  menu.addEventListener('pointerup',e=>{ if(e.pointerType==='touch')return; end(e.clientX,e.clientY); });
  window.setMenuPage=setMenuPage;
  setMenuPage(2);
})();
let rulesBack='menu';
function openRules(from){ rulesBack=from||'menu'; $('rlBox').innerHTML=T.rules.map((r,i)=>'<h3>'+fa(i+1)+'. '+r.title+'</h3><p>'+r.body+'</p>').join(''); showScreen('rules'); }
// Tap on empty space of a screen returns to the menu.
// Cards fill the whole screen, so the old check (e.target === section/list) never fired.
function bindTapBack(secId, ignoreSelector){
  const sec = $(secId);
  if(!sec || sec._tapBackBound) return;
  sec._tapBackBound = true;
  let sx = 0, sy = 0;
  sec.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; });
  sec.addEventListener('click', e => {
    if(Math.abs(e.clientX - sx) > 14 || Math.abs(e.clientY - sy) > 14) return; // it was a scroll/drag
    if(ignoreSelector && e.target.closest(ignoreSelector)) return;
    showScreen('menu');
  });
}

// Scroll a list so the item belonging to the user's cups range is shown.
function revealItem(list, el){
  if(!list || !el) return;
  let tries = 0;
  const go = () => {
    if(!list.clientHeight && ++tries < 30){ requestAnimationFrame(go); return; }
    try { el.scrollIntoView({block:'start', behavior:'instant'}); } catch(e){ try{ el.scrollIntoView(); }catch(_){} }
  };
  requestAnimationFrame(go);
}

function showLeagues(){
  if(!window.profile) window.profile = { cups: 0, coins: 0, played: 0, wins: 0, best: 0 };
  const userCups = window.profile.cups || 0;
  const userTier = GL.rankInfo(userCups).tier;
  let html = '';
  
  for(let t = 0; t < 19; t++){
    const rank = GL.rankInfo(t * 300);
    const isLocked = t > userTier;
    const isCurrent = t === userTier;
    const tierCups = t === 18 ? '5400+' : (t * 300) + ' - ' + ((t + 1) * 300 - 1);
    const icon = rank.leagueIndex === 6 ? '⭐' : ['🥉','🥈','🥇'][2 - (rank.division - 1)] || '🏆';
    
    html += `<div class="lgTier${isCurrent ? ' current' : ''}${isLocked ? ' locked' : ''}">
      ${isCurrent ? '<div class="lgTierCurrent">📍</div>' : isLocked ? '<div class="lgTierLocked">🔒</div>' : ''}
      <div class="lgTierIcon">${icon}</div>
      <div class="lgTierInfo">
        <div class="lgTierName">${rank.label}</div>
        <div class="lgTierDiv">${rank.leagueName}</div>
        <div class="lgTierCups">${tierCups}</div>
      </div>
    </div>`;
  }
  $('lgList').innerHTML = html;
  // empty space returns to menu, but tapping the tier icon does nothing
  bindTapBack('s-league', 'button,a,.lgTierIcon');
  // always open on the tier that matches the user's cups
  revealItem($('lgList'), document.querySelector('#lgList .lgTier.current') || document.querySelector('#lgList .lgTier'));
}

function showAchievements(){
  const achievements = [
    {id: 'first_win', name: 'اولین پیروزی', desc: 'اولین بازی رو ببر', icon: '⚔', locked: false},
    {id: 'ten_wins', name: '۱۰ پیروزی', desc: 'بازی‌های ۱۰ تاشو ببر', icon: '🎖', locked: true},
    {id: 'collector', name: 'جمع‌کننده', desc: '۵۰ کارت جمع کن', icon: '🃏', locked: true},
    {id: 'champion', name: 'قهرمان', desc: 'افسانه‌ای شو', icon: '👑', locked: true},
    {id: 'quick', name: 'سریع', desc: 'بازی رو در ۱۵ نوبت ببر', icon: '⚡', locked: true},
    {id: 'perfect', name: 'بی‌نقص', desc: 'تا نهایت بدون آسیب برو', icon: '✨', locked: true}
  ];
  
  let html = achievements.map(a => 
    `<div class="achCard${a.locked ? ' locked' : ''}">
      <div class="achIcon">${a.icon}</div>
      <div class="achName">${a.name}</div>
      <div class="achDesc">${a.desc}</div>
    </div>`
  ).join('');
  $('achList').innerHTML = html;
}
$('mHelpBtn').onclick=()=>openRules('menu');
$('mLeagueBtn').onclick=()=>{showLeagues();showScreen('league');};
$('mAchievBtn').onclick=()=>{showAchievements();showScreen('achiev');};
$('mTrainBtn').onclick=()=>showTutorial();

let selectedArena = 0; // Current selected arena ID

function showArenas(openAtCups){
  if(!window.profile) window.profile = { cups: 0, coins: 0, played: 0, wins: 0, best: 0 };
  const userCups = window.profile.cups || 0;
  const arenas = AR.getAllArenas();
  
  let html = '';
  arenas.forEach(arena => {
    const isLocked = !AR.isArenaUnlocked(userCups, arena.id);
    const isCurrent = arena.id === selectedArena;
    
    html += `<div class="arenaItem${isCurrent ? ' current' : ''}${isLocked ? ' locked' : ''}" data-arena="${arena.id}">
      ${isCurrent ? '<div class="arenaCurrent">📍</div>' : ''}
      ${isLocked ? '<div class="arenaLocked">🔒</div>' : ''}
      <div class="arenaIcon">${arena.icon}</div>
      <div class="arenaInfo">
        <div class="arenaName">${arena.displayName}</div>
        <div class="arenaCups">${isLocked ? '🏆 '+arena.cupsRequired+' جام نیاز' : '✓ باز شده'}</div>
      </div>
    </div>`;
  });
  
  $('arenaList').innerHTML = html;
  
  // Tapping an arena's icon/text selects it; tapping its empty area returns to the menu
  document.querySelectorAll('.arenaItem').forEach(item => {
    const arenaId = parseInt(item.dataset.arena);
    const locked = item.classList.contains('locked');
    item.onclick = (e) => {
      if(e.target.closest('.arenaIcon,.arenaInfo')){ if(!locked) selectArena(arenaId); return; }
      showScreen('menu');
    };
  });
  bindTapBack('s-arena', '.arenaItem,button,a');
  // when opening the screen, always show the arena that matches the user's cups
  if(openAtCups !== false){
    revealItem($('arenaList'), document.querySelector('#arenaList .arenaItem[data-arena="'+AR.getArenaInfo(userCups).id+'"]'));
  }
}

function selectArena(id){
  selectedArena = id;
  updateMenuArenaIcon();
  showArenas(false); // Refresh to update current marker
}

function updateMenuArenaIcon(){
  const arena = AR.getArenaById(selectedArena);
  const display = $('mCenter');
  display.innerHTML = arena.icon;
  display.style.display = 'flex';
  // Remove old listener and add new one
  display.onclick = (e) => {
    e.stopPropagation();
    showScreen('arena');
    showArenas();
  };
}

// Exit confirmation dialog
// Find the Capacitor App plugin (registered directly or via Plugins map)
function getCapApp(){
  try{
    if(window.Capacitor){
      if(window.Capacitor.Plugins && window.Capacitor.Plugins.App) return window.Capacitor.Plugins.App;
      if(typeof window.Capacitor.registerPlugin === 'function') return window.Capacitor.registerPlugin('App');
    }
  }catch(e){}
  return null;
}
function exitTheApp(){
  const A = getCapApp();
  if(A && A.exitApp){ try{ A.exitApp(); return; }catch(e){} }
  if(window.Android && window.Android.exitApp){ try{ window.Android.exitApp(); return; }catch(e){} }
  try{ window.close(); }catch(e){}
}
// Generic yes/no dialog. Returns the overlay element.
function confirmDialog(title, onYes, onNo){
  if(document.getElementById('cfmOv')) return document.getElementById('cfmOv');
  const overlay = document.createElement('div');
  overlay.id = 'cfmOv';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.8);display:flex;align-items:center;justify-content:center;z-index:10000;';
  const dialog = document.createElement('div');
  dialog.style.cssText = 'background:linear-gradient(135deg,#2a3f5f,#1a2535);padding:30px;border-radius:16px;box-shadow:0 8px 32px rgba(0,0,0,0.5);text-align:center;min-width:280px;max-width:90vw;direction:rtl;';
  dialog.innerHTML = '<p style="font-size:20px;color:#f7e7b8;margin:0 0 24px 0;font-weight:bold;">'+title+'</p>'+
    '<div style="display:flex;gap:12px;justify-content:center;">'+
    '<button id="cfmYes" style="padding:12px 24px;background:#d9534f;color:#fff;border:none;border-radius:8px;font-size:16px;cursor:pointer;font-weight:bold;font-family:inherit;">بله</button>'+
    '<button id="cfmNo" style="padding:12px 24px;background:#5cb85c;color:#fff;border:none;border-radius:8px;font-size:16px;cursor:pointer;font-weight:bold;font-family:inherit;">خیر</button>'+
    '</div>';
  overlay.appendChild(dialog);
  document.body.appendChild(overlay);
  const close=()=>{ if(overlay.parentNode) overlay.parentNode.removeChild(overlay); };
  dialog.querySelector('#cfmYes').onclick = (e)=>{ e.stopPropagation(); close(); if(onYes) onYes(); };
  dialog.querySelector('#cfmNo').onclick = (e)=>{ e.stopPropagation(); close(); if(onNo) onNo(); };
  overlay.onclick = (e)=>{ if(e.target === overlay){ close(); if(onNo) onNo(); } };
  return overlay;
}
function showExitConfirmation(){
  confirmDialog('می‌خواهید از بازی خارج شوید؟', exitTheApp);
}
function showGameExitConfirmation(){
  confirmDialog('آیا می‌خواهید از بازی خارج شوید؟', ()=>{ showScreen('menu'); });
}

// Tutorial system
const tutorialSteps = [
  {title: 'خوش آمدید', text: 'به بازی گلادیامنچ خوش آمدید! این آموزش به شما کمک می‌کنه تا با قوانین بازی آشنا بشید.'},
  {title: 'هدف بازی', text: 'هدف شما رساندن 4 مهره از 6 مهره‌ی خودتون به خانه‌ی پایانیه. اولین کسی که این کار رو انجام بده برنده میشه!'},
  {title: 'تاس و حرکت', text: 'با زدن تاس عددی بین 1 تا 6 بدست میارید. مهره‌هایی که می‌تونن حرکت کنن روشن می‌شن. روی اونا کلیک کنید تا حرکت کنن.'},
  {title: 'انواع مهره‌ها', text: 'شش نوع مهره دارید: جنگجو (حمله)، محافظ (دفاع)، جادوگر (شفا)، مهندس (مین)، و دو نوع دیگه. هر کدوم توانایی خاصی دارن.'},
  {title: 'کارت‌های ویژه', text: 'با رساندن مهره‌ها کارت‌های حمله و دفاع می‌گیرید که می‌تونید در لحظات مهم استفاده کنید. موفق باشید!'}
];
let tutStep = 0;
function showTutorial() {
  tutStep = 0;
  updateTutorial();
  showScreen('tutorial');
}
function updateTutorial() {
  const step = tutorialSteps[tutStep];
  $('tutText').innerHTML = `<h3>${step.title}</h3><p>${step.text}</p>`;
  $('tutStep').textContent = `${tutStep + 1} / ${tutorialSteps.length}`;
  $('tutPrev').disabled = tutStep === 0;
  $('tutNext').disabled = tutStep === tutorialSteps.length - 1;
  $('tutNext').textContent = tutStep === tutorialSteps.length - 1 ? '✓' : '▶';
}
$('tutPrev').onclick = () => { if(tutStep > 0) { tutStep--; updateTutorial(); } };
$('tutNext').onclick = () => {
  if(tutStep < tutorialSteps.length - 1) {
    tutStep++;
    updateTutorial();
  } else {
    showScreen('menu');
  }
};
$('pRules').onclick=()=>openRules('pause');
$('rlBack').onclick=()=>showScreen(rulesBack);
drawLS();
function firstRun(){ let seen=false; try{seen=localStorage.getItem('gm_firstRun');}catch(e){} if(seen)return; try{localStorage.setItem('gm_firstRun','1');}catch(e){} $('frm').style.display='flex'; }
$('frSee').onclick=()=>{$('frm').style.display='none';openRules('menu');};
$('frGo').onclick=()=>{$('frm').style.display='none';};
let setBack='menu';
function drawSettings(){
  const box=$('setBox'); if(!box)return; box.innerHTML='';
  const row=(label,node)=>{const r=document.createElement('div');r.className='srow';const l=document.createElement('span');l.textContent=label;r.append(l,node);box.appendChild(r);};
  const tog=k=>{const b=document.createElement('button');b.className='tg'+(CFG[k]?' sel':'');b.textContent=CFG[k]?T.on:T.off;b.onclick=()=>{ if(k==='sound'){muBtn.onclick();return;} CFG[k]=!CFG[k];saveS();drawSettings(); if(k==='vib')vib(30);};return b;};
  row(T.sound,tog('sound')); row(T.music,tog('music')); row(T.vib,tog('vib'));
  const sg=document.createElement('div');sg.className='seg';T.q.forEach((n,i)=>{const b=document.createElement('button');b.textContent=n;if(CFG.q===i)b.className='sel';b.onclick=()=>{CFG.q=i;saveS();applyQuality();drawSettings();};sg.appendChild(b);});
  row(T.qual,sg);
  const lb=document.createElement('button');lb.className='tg';lb.disabled=true;lb.textContent=T.fa;row(T.lang,lb);
  const eb=document.createElement('button');eb.className='danger';eb.textContent='🚪 خروج از بازی';eb.onclick=()=>showExitConfirmation();box.appendChild(eb);
  const cb=document.createElement('button');cb.className='danger';cb.textContent=T.clear;cb.onclick=()=>{if(!confirm(T.clearAsk))return;try{Object.keys(localStorage).filter(k=>k.startsWith('gm_')).forEach(k=>localStorage.removeItem(k));}catch(e){} location.reload();};box.appendChild(cb);
}
function openSettings(from){setBack=from;drawSettings();showScreen('settings');}
$('mSetBtn').onclick=()=>openSettings('menu');
$('pSet').onclick=()=>openSettings('pause');
$('dbgEnd').onclick=dbgFinish;
$('suGo').onclick=()=>{const c=setupSel.c;HUMAN=c;VIEW=(3-c)*90*D2R;DPOS.set(6.75*Math.sin(VIEW),.52,6.75*Math.cos(VIEW));diceMesh.position.copy(DPOS);plate.position.set(DPOS.x,.04,DPOS.z);SEATS=(setupSel.n===2?[c,(c+2)%4]:setupSel.n===3?[c,(c+1)%4,(c+3)%4]:[0,1,2,3]).sort((a,b)=>a-b);drawChips();DIFF=setupSel.d;resetMatch();showScreen('sel');showSelect();};
$('pResume').onclick=resume;
$('pQuit').onclick=()=>{$('pqa').style.display='none';$('pq').style.display='';};
$('pNo').onclick=()=>{$('pq').style.display='none';$('pqa').style.display='';};
$('pYes').onclick=toMenu;
$('rAgain').onclick=()=>{resetMatch();drawSetup();showScreen('setup');};
$('rMenu').onclick=toMenu;
// splash: wait for textures (>=1.4s, hard cap 4s)
{
  PL.forEach((_,p)=>TYPE_IDS.forEach(t=>{try{typeMat(t,p);}catch(e){}}));
  const t0=performance.now(); let done=false;
  const BRAND={name:'MehTech',studioLogo:'brand/logo_mehtech.webp',showStudioSplash:true};
  const stL=$('stLogo'); stL.src=BRAND.studioLogo; stL.alt=BRAND.name; stL.style.transition='opacity .3s'; stL.style.opacity=1;
  let skip=false; SCR.splash.onclick=()=>{skip=true;};
  if(!BRAND.showStudioSplash)skip=true;
  const toMenu2=()=>{
    try{
      renderer.domElement.style.visibility='visible';
      // Insert canvas into body as fixed overlay
      if(renderer.domElement.parentElement !== document.body){
        document.body.appendChild(renderer.domElement);
        renderer.domElement.style.position='fixed';
        renderer.domElement.style.top='0';
        renderer.domElement.style.left='0';
        renderer.domElement.style.width=innerWidth+'px';
        renderer.domElement.style.height=innerHeight+'px';
        renderer.domElement.style.pointerEvents='none';
        renderer.domElement.style.zIndex='-1';
      }
      // Set camera for menu view
      menuCam = true;
      showScreen('menu');
      const _v=$('ver'); if(_v)_v.style.display='block';
      updateMenuArenaIcon();
      firstRun();
    }catch(e){
      console.error('toMenu2 ERROR: ' + e.message);
      console.error(e);
    }
  };
  const go=()=>{if(done)return;done=true;window.GMCAL=false;showScreen('title');let m=false;const nx=()=>{if(m||window.GMCAL)return;m=true;toMenu2();};SCR.title.onclick=nx;const gm=[...document.querySelectorAll('.gm')];gm.forEach(g=>g.classList.remove('on'));gm.forEach((g,i)=>setTimeout(()=>g.classList.add('on'),500+i*450));const delay=500+gm.length*450+600;setTimeout(nx,delay);};
  let loaded=false; THREE.DefaultLoadingManager.onLoad=()=>{loaded=true;};
  let fin=false;const done2=()=>{fin=true;};
  const chk=()=>{ if(done||fin)return; const el=performance.now()-t0; if(skip&&loaded&&el>300||(loaded&&el>1200)||el>4000){stL.style.opacity=0;setTimeout(go,skip?0:300);done2();} else setTimeout(chk,100); };
  setTimeout(()=>{loaded=loaded||true;},1500);   // fallback if no loader events fire
  inMatch=false; layout(); showScreen('splash'); chk();
}

// ---- title gem calibration: long-press the logo (0.7s), drag squares onto gems, read numbers ----
(function(){
  const wrap=document.getElementById('tiWrap'); if(!wrap)return;
  const gms=[...wrap.querySelectorAll('.gm')], out=document.createElement('div'); out.id='calOut'; document.body.appendChild(out);
  let cal=false, size=5.6, lp=null;
  const f=v=>(Math.round(v*10)/10);
  function show(){out.innerHTML='L: '+gms.map(g=>f(parseFloat(g.style.left))).join(' / ')+'<br>T: '+gms.map(g=>f(parseFloat(g.style.top||getComputedStyle(g).top)/wrap.clientHeight*100)).join(' / ')+'<br>W: '+f(size)+' <button id="cm">-</button><button id="cp">+</button>';
    out.querySelector('#cm').onclick=e=>{e.stopPropagation();setSize(size-.2)};out.querySelector('#cp').onclick=e=>{e.stopPropagation();setSize(size+.2)};}
  function setSize(s){size=s;gms.forEach(g=>g.style.width=s+'%');show();}
  function enter(){cal=true;window.GMCAL=true;out.style.display='block';gms.forEach(g=>{g.classList.remove('on');g.classList.add('cal');g.style.top=(parseFloat(getComputedStyle(g).top)/wrap.clientHeight*100)+'%';});show();}
  function exit(){cal=false;window.GMCAL=false;out.style.display='none';gms.forEach(g=>{g.classList.remove('cal');g.classList.add('on');});}
  const cb=document.createElement('button');cb.textContent='CAL';cb.style.cssText='position:absolute;top:10px;left:10px;z-index:50;padding:8px 14px;font-size:16px;opacity:.7';
  cb.onclick=e=>{e.stopPropagation();e.preventDefault();if(!cal)enter();else exit();};cb.addEventListener('pointerdown',e=>e.stopPropagation());
  document.getElementById('s-title').appendChild(cb);
  wrap.addEventListener('pointerdown',e=>{if(cal)return;lp=setTimeout(enter,700);});
  ['pointerup','pointercancel','pointermove'].forEach(t=>wrap.addEventListener(t,()=>{clearTimeout(lp);}));
  document.addEventListener('click',e=>{if(cal && curScr==='title'){e.stopPropagation();e.preventDefault();}},true);
  // Global click logger removed to reduce console noise
  // Reset calibration when leaving title screen
  const observer = new MutationObserver(()=>{
    const titleVisible = document.getElementById('s-title').classList.contains('active');
    cb.style.display = titleVisible ? 'block' : 'none';
    if(!titleVisible && cal) exit();
  });
  observer.observe(document.getElementById('s-title'), {attributes: true, attributeFilter: ['class']});
  gms.forEach(g=>{
    g.addEventListener('pointerdown',e=>{if(!cal)return;g.setPointerCapture(e.pointerId);g._d=1;e.stopPropagation();});
    g.addEventListener('pointermove',e=>{if(!g._d)return;const r=wrap.getBoundingClientRect();g.style.left=((e.clientX-r.left)/r.width*100)+'%';g.style.top=((e.clientY-r.top)/r.height*100)+'%';show();});
    g.addEventListener('pointerup',()=>{g._d=0;});
  });
})();

// Android back button handler
(function(){
  let busy=false;
  function handleBack(){
    // dialog already open: ignore repeated presses
    if(document.getElementById('cfmOv')) return;
    const scr = curScr;
    if(scr === 'splash' || scr === 'title'){ return; }          // just ignore
    if(scr === 'menu'){ showExitConfirmation(); return; }        // ask before leaving
    if(scr === 'pause'){ try{ resume(); }catch(e){} return; }    // back = resume the game
    if(scr === null || scr === 'game' || scr === 'setup'){ showGameExitConfirmation(); return; }
    // any other screen (settings, league, arena, rules, help...): go back
    if(scr === 'settings' && setBack === 'pause'){ showScreen('pause'); return; }
    showScreen('menu');
  }
  window.__gmHandleBack = handleBack;

  // Capacitor native back button
  const A = getCapApp();
  if(A && A.addListener){
    A.addListener('backButton', ()=>{ handleBack(); });
  }

  // History guard: keep one extra entry so the WebView back button never
  // closes the activity; it always lands here and we handle it ourselves.
  try{
    history.pushState({gmGuard:1}, '');
  }catch(e){}
  window.addEventListener('popstate', ()=>{
    try{ history.pushState({gmGuard:1}, ''); }catch(e){}
    if(busy) return;
    busy = true;
    setTimeout(()=>{ busy = false; }, 50);
    handleBack();
  });
})();

// ===== Arena System Module =====
const AR = (function(){
  'use strict';

  const ARENAS = [
    { id: 0, name: 'جزیره بهشتی', nameEn: 'Paradise Island', cupsRequired: 0, icon: '🏝', league: 'bronze' },
    { id: 1, name: 'ساحل طلایی', nameEn: 'Golden Coast', cupsRequired: 900, icon: '🏖', league: 'silver' },
    { id: 2, name: 'جنگل افسانه', nameEn: 'Mystic Forest', cupsRequired: 1800, icon: '🌳', league: 'gold' },
    { id: 3, name: 'کوه آتشفشان', nameEn: 'Volcano Peak', cupsRequired: 2700, icon: '🌋', league: 'diamond' },
    { id: 4, name: 'صحرای طوفانی', nameEn: 'Storm Desert', cupsRequired: 3600, icon: '🏜', league: 'platinum' },
    { id: 5, name: 'دریاچه یخی', nameEn: 'Frozen Lake', cupsRequired: 4500, icon: '🧊', league: 'legend' },
    { id: 6, name: 'قلمرو اساطیر', nameEn: 'Legendary Realm', cupsRequired: 5400, icon: '👑', league: 'myth' }
  ];

  let LANGUAGE = 'fa';

  function setLanguage(lang) {
    LANGUAGE = lang === 'en' ? 'en' : 'fa';
  }

  function getArenaInfo(cups) {
    let current = ARENAS[0];
    for (let i = ARENAS.length - 1; i >= 0; i--) {
      if (cups >= ARENAS[i].cupsRequired) {
        current = ARENAS[i];
        break;
      }
    }
    return {
      ...current,
      displayName: LANGUAGE === 'en' ? current.nameEn : current.name
    };
  }

  function getArenaById(id) {
    if (id < 0 || id >= ARENAS.length) return ARENAS[0];
    const arena = ARENAS[id];
    return {
      ...arena,
      displayName: LANGUAGE === 'en' ? arena.nameEn : arena.name
    };
  }

  function getAllArenas() {
    return ARENAS.map(a => ({
      ...a,
      displayName: LANGUAGE === 'en' ? a.nameEn : a.name
    }));
  }

  function isArenaUnlocked(userCups, arenaId) {
    if (arenaId < 0 || arenaId >= ARENAS.length) return false;
    return userCups >= ARENAS[arenaId].cupsRequired;
  }

  return {
    setLanguage,
    getArenaInfo,
    getArenaById,
    getAllArenas,
    isArenaUnlocked,
    ARENAS
  };
})();

/* ---- Menu theme engine v105 ---- */
(function(){
  const menu=document.getElementById('s-menu');
  if(!menu) return;
  const PAGES=['event','deck','main','shop','army'];
  const THEMES={def:{label:'پیش\u200cفرض',file:'default'},yalda:{label:'یلدا',file:'yalda'},christmas:{label:'کریسمس',file:'christmas'},nowruz:{label:'نوروز',file:'nowruz'}};
  const USED={};
  const KEY='gm_menu_theme';
  function tryBg(el,a,b){
    if(!el) return;
    const im=new Image();
    im.onload=()=>{ if(USED[el.id]!==a) return; el.style.setProperty('--bg','url("'+a+'")'); };
    im.onerror=()=>{ if(b) tryBg(el,a===b?null:b,b===a?null:b); else if(USED[el.id]===a){ USED[el.id]=null; el.style.removeProperty('--bg'); } };
    if(!b) USED[el.id]=a;
    im.src=a;
  }
  function setPageBg(p,file){
    const el=document.getElementById('pg-'+p);
    if(!el) return;
    const first='brand/bg/'+file+'-'+p+'.webp';
    const fallback='brand/bg/'+file+'.webp';
    const im=new Image();
    im.onload=()=>{ el.style.setProperty('--bg','url("'+first+'")'); };
    im.onerror=()=>{
      const im2=new Image();
      im2.onload=()=>{ el.style.setProperty('--bg','url("'+fallback+'")'); };
      im2.onerror=()=>{ el.style.removeProperty('--bg'); };
      im2.src=fallback;
    };
    im.src=first;
  }
  function applyMenuTheme(name,save){
    if(!THEMES[name]) name='def';
    menu.dataset.theme=name;
    const file=THEMES[name].file;
    PAGES.forEach(p=>setPageBg(p,file));
    const btn=document.getElementById('mThemeBtn');
    if(btn){ btn.title='تم منو: '+THEMES[name].label; btn.textContent='🎨'; }
    if(save!==false){ try{ localStorage.setItem(KEY,name); }catch(e){} }
  }
  function autoTheme(){
    const d=new Date(), m=d.getMonth()+1, day=d.getDate();
    if(m===12&&day>=21) return 'yalda';
    if(m===12&&day>=20) return 'christmas';
    if((m===3&&day>=15)||(m===4&&day<=5)) return 'nowruz';
    return 'def';
  }
  const order=['def','yalda','christmas','nowruz'];
  const btn=document.getElementById('mThemeBtn');
  if(btn) btn.addEventListener('click',e=>{
    e.preventDefault(); e.stopPropagation();
    const cur=menu.dataset.theme||'def';
    const i=order.indexOf(cur);
    applyMenuTheme(order[(i+1)%order.length]);
  });
  let saved=null; try{ saved=localStorage.getItem(KEY); }catch(e){}
  applyMenuTheme(saved||autoTheme(),false);
  window.applyMenuTheme=applyMenuTheme;
})();
