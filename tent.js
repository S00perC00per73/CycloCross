// Beer tents: a marquee with a bar, standing tables, people with beers, and techno made by the game itself. The brewery is invented.
import*as T from'./three.module.js';
import{crowdMat}from'./look.js';
const V3=T.Vector3,std=(c,r=.7,x={})=>new T.MeshStandardMaterial({color:c,roughness:r,...x});
const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
let MT;const mats=()=>MT??={roof:std(0xffffff,.75,{side:2,map:cv(256,64,x=>{for(let i=0;i<8;i++){x.fillStyle=i%2?'#e9e5da':'#c9a227';x.fillRect(i*32,0,32,64)}})}),cloth:std(0xe4e0d4,.8,{side:2}),pole:std(0xb9bdc0,.4,{metalness:.5}),wood:std(0x7d5a36,.8),dark:std(0x17181a,.6),crate:std(0xc9a227,.6),keg:std(0xb0b4b8,.3,{metalness:.7}),
 sign:std(0xffffff,.6,{side:2,map:cv(1024,128,x=>{x.fillStyle='#143524';x.fillRect(0,0,1024,128);x.fillStyle='#f3d36b';x.textAlign='center';x.textBaseline='middle';x.font='800 92px system-ui,sans-serif';x.fillText('SCHUIMEGEM',400,68);x.font='700 58px system-ui,sans-serif';x.fillStyle='#fff';x.fillText('Bier',860,70)})})};
export function tents({C,W,pt,rnd,FG,wind,cheer,built=[]}){const out=[],v=new V3,M=mats();let last=-1e9;
 for(let s=40;s<C.LEN-20;s+=6){if(s-last<650||C.crowd(s)<.55||C.deck(s)>0||Math.abs(C.at(s).k)>.05||Math.abs(C.at(s).g)>.10)continue;
  for(const sd of rnd()<.5?[1,-1]:[-1,1]){const q=C.SEC[C.secAt(s)],hw=C.half(s);if(C.pitZone(s,14)||q.wall||q.houses||q.castle||q.surface==='steps')continue;
   // only on open, fairly level ground, clear of every other part of the lap
   const ok=[[-4,5],[4,5],[-4,11.5],[4,11.5],[0,8]].map(([a,o])=>{const p=pt(s+a,sd*(hw+o),0).clone();return C.near(p.x,p.z,null,0)>hw+o-1.6&&!(C.rail&&C.rail.off(p.x,p.z)<14)&&!built.some(b=>(b.x-p.x)**2+(b.z-p.z)**2<150)?p:null});if(ok.some(p=>!p))continue;const ys=ok.map(p=>p.y);if(Math.max(...ys)-Math.min(...ys)>1.9)continue;
   const g=new T.Group;pt(s,sd*(hw+8.9),0,g.position);const y0=Math.min(...ys)-g.position.y;g.rotation.y=C.at(s).h+(sd>0?-Math.PI/2:Math.PI/2);
   const add=(geo,m,x,y,z,ry=0,rx=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,0);o.castShadow=o.receiveShadow=true;g.add(o);return o};
   // local +z looks at the lane
   for(const x of[-3.4,0,3.4])for(const z of[-2.1,2.1])add(new T.CylinderGeometry(.045,.045,2.5-y0,8),M.pole,x,(2.5+y0)/2,z);
   for(const k of[-1,1]){const r=add(new T.PlaneGeometry(7,2.55),M.roof,0,3.14,k*1.10,0,k>0?-1.13:-Math.PI+1.13);r.rotation.set(k*1.13-Math.PI/2*k,0,0);r.rotation.x=k>0?-Math.PI/2+.42:-Math.PI/2-.42}
   for(const x of[-3.45,3.45])add(new T.PlaneGeometry(4.3,2.3-y0),M.cloth,x,(2.3+y0)/2+.15,0,Math.PI/2);add(new T.PlaneGeometry(6.9,2.3-y0),M.cloth,0,(2.3+y0)/2+.15,-2.13);add(new T.PlaneGeometry(6.9,.62),M.sign,0,2.44,2.24);
   add(new T.BoxGeometry(4.6,1.08,.55),M.wood,0,.54,-.15);add(new T.BoxGeometry(4.8,.05,.72),M.dark,0,1.1,-.15);for(const x of[-.9,-.5,.8]){add(new T.CylinderGeometry(.03,.03,.34,8),M.keg,x,1.28,-.2);add(new T.BoxGeometry(.05,.16,.05),M.dark,x,1.5,-.17)}
   for(const[x,y]of[[2.5,.15],[2.5,.45],[2.95,.15],[-2.6,.15]])add(new T.BoxGeometry(.4,.28,.3),M.crate,x,y,-1.5);for(const x of[-1.9,-1.4])add(new T.CylinderGeometry(.2,.2,.58,14),M.keg,x,.3,-1.5);
   // the sound system
   for(const x of[-3.0,3.0]){add(new T.BoxGeometry(.62,1.3,.5),M.dark,x,.65,2.5);for(const[y,r]of[[.42,.23],[.92,.15]]){const c=add(new T.CylinderGeometry(r,r*.75,.05,18),M.pole,x,y,2.76);c.rotation.x=Math.PI/2}}
   const lift=(x,z)=>{const p=g.localToWorld(v.set(x,0,z));return C.hill(p.x,p.z)-g.position.y};g.updateMatrixWorld();
   const folk=[],table=(x,z,n)=>{const y=lift(x,z);add(new T.CylinderGeometry(.34,.34,.04,18),M.cloth,x,y+1.08,z);add(new T.CylinderGeometry(.03,.05,1.08,8),M.pole,x,y+.54,z);const a0=rnd()*6;for(let i=0;i<n;i++){const a=a0+i/n*6.283+rnd()*.4,r=.72+rnd()*.18;folk.push([x+Math.sin(a)*r,z+Math.cos(a)*r,a+Math.PI])}for(let i=0;i<3;i++){const c=add(new T.CylinderGeometry(.036,.028,.11,8),M.crate,x+(rnd()-.5)*.4,y+1.155,z+(rnd()-.5)*.4);c.castShadow=false}};
   table(-1.9,3.4,5);table(1.7,3.2,4);table(.0,1.35,4);folk.push([-1.2,.75,Math.PI],[1.4,.75,Math.PI+.3],[.2,-.85,0],[-1.3,-.8,.1]);
   const bm=mats.bm??=crowdMat(wind,cheer,1),by={};folk.forEach(f=>(by[[1,3,4,5,7][Math.floor(rnd()*5)]]??=[]).push(f));const d=new T.Object3D;for(const k in by)for(const lo of[0,1]){const m=new T.InstancedMesh(FG[lo][k],bm,by[k].length);by[k].forEach(([x,z,a],i)=>{d.position.set(x,z<2.2&&Math.abs(x)<3?Math.max(0,lift(x,z)):lift(x,z),z);d.rotation.set(0,a,0);d.scale.setScalar(.93+rnd()*.13);d.updateMatrix();m.setMatrixAt(i,d.matrix)});m.receiveShadow=true;m.castShadow=!lo;m.frustumCulled=false;m.userData.lo=lo;g.add(m)}
   W.add(g);out.push({s,sd,x:g.position.x,z:g.position.z,g,p:g.position});last=s;break}}
 return out}
/* ---------- techno: eight bars at 130, written here and rendered once ---------- */
export const BPM=130;
export async function techno(rate=44100){const beat=60/BPM,bar=4*beat,L=8*bar,ac=new OfflineAudioContext(2,Math.ceil((L*2)*rate),rate),out=ac.createDynamicsCompressor();out.threshold.value=-12;out.ratio.value=5;out.connect(ac.destination);
 const nb=ac.createBuffer(1,rate,rate),nd=nb.getChannelData(0);let sd=1;for(let i=0;i<nd.length;i++){sd=sd*16807%2147483647;nd[i]=sd/1073741823-1}
 const env=(t,a,d)=>{const g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a,t+.004);g.gain.exponentialRampToValueAtTime(.0008,t+d);return g};
 const duck=ac.createGain();duck.connect(out);
 const kick=t=>{const o=ac.createOscillator(),g=env(t,.95,.34);o.frequency.setValueAtTime(165,t);o.frequency.exponentialRampToValueAtTime(47,t+.09);o.connect(g).connect(out);o.start(t);o.stop(t+.36);duck.gain.setValueAtTime(.25,t);duck.gain.linearRampToValueAtTime(1,t+beat*.62)};
 const noise=(t,a,d,type,f,q=.8)=>{const s=ac.createBufferSource(),l=ac.createBiquadFilter(),g=env(t,a,d);s.buffer=nb;l.type=type;l.frequency.value=f;l.Q.value=q;s.connect(l).connect(g).connect(duck);s.start(t,(t*7)%.5);s.stop(t+d+.02)};
 const hz=n=>440*2**((n-69)/12),saw=(t,n,a,d,f0,f1,q,type='sawtooth',pan=0)=>{const o=ac.createOscillator(),l=ac.createBiquadFilter(),g=env(t,a,d),p=ac.createStereoPanner();o.type=type;o.frequency.value=hz(n);l.type='lowpass';l.Q.value=q;l.frequency.setValueAtTime(f0,t);l.frequency.exponentialRampToValueAtTime(f1,t+d);p.pan.value=pan;o.connect(l).connect(g).connect(p).connect(duck);o.start(t);o.stop(t+d+.02)};
 // a rolling bass in F minor, off-beat hats, a clap, a dubby chord with echoes, and a squelchy line in the second half
 const acid=[53,53,65,53,56,53,63,60,53,53,68,53,65,53,56,51];
 for(let b=0;b<16;b++){const t0=b*bar,k=b%8;for(let i=0;i<4;i++){kick(t0+i*beat);noise(t0+(i+.5)*beat,.20,.09,'highpass',8200);if(i%2)noise(t0+i*beat,.30,.16,'bandpass',1700,.9)}
  for(let i=0;i<16;i++){const t=t0+i*beat/4;if(i%4)saw(t,k===7&&i>11?32:k>=4&&k<6?25:29,.40,.15,420,90,5);if(i%2)noise(t,.05,.035,'highpass',9800);if(k>=4)saw(t,acid[i],.085,.13,500+1900*Math.abs(Math.sin((k-4+i/16)*.8)),260,13,'sawtooth',.25)}
  if(k%2===0)for(const[e,a]of[[0,.10],[.75,.06],[1.5,.036],[2.25,.02]])for(const n of k===4?[49,53,56,60]:[53,56,60,63])saw(t0+beat*(1.5+e),n,a,.30,1500*(1-e*.2),300,2,'sawtooth',e%1.5?.5:-.5)}
 const r=await ac.startRendering(),n=Math.round(L*rate),o=new AudioBuffer({numberOfChannels:2,length:n,sampleRate:rate});for(let c=0;c<2;c++)o.copyToChannel(r.getChannelData(c).subarray(n,n*2),c);return o}
