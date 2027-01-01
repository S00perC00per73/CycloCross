// Dunes, pine woods and stone walls: scenery that only some courses use.
import * as T from './three.module.js';
import{vn,fbm,ss,lerp}from'./sim.js';
const V3=T.Vector3,dum=new T.Object3D;
const flatN=m=>{m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};return m};
const geo=(p,n,x={})=>{const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));if(n)g.setAttribute('normal',new T.Float32BufferAttribute(n,3));else g.computeVertexNormals();for(const k in x)g.setAttribute(k,new T.Float32BufferAttribute(x[k],k==='uv'?2:3));return g};
/* ---------- pines: a tall bare trunk with flat sprays of needles on top ---------- */
let PG=null,PM=null;const R=Math.random;
export function pines(){if(PG)return[PG,PM];
 const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');x.fillStyle='#6b4a36';x.fillRect(0,0,88,512);for(let i=0;i<420;i++){x.fillStyle=['#8a5f44','#4a3428','#9a6a48','#5a4234'][i%4];x.globalAlpha=.6;x.fillRect(R()*80,R()*512,3+R()*9,8+R()*26)}x.globalAlpha=1;
 x.save();x.beginPath();x.rect(96,0,416,512);x.clip();x.strokeStyle='#4a3626';x.lineCap='round';const tw=[];for(let i=0;i<9;i++){const a=-Math.PI*(.06+.88*i/8),L=150+R()*85;x.lineWidth=5;x.beginPath();x.moveTo(304,330);const X=304+Math.cos(a)*L*.92,Y=330+Math.sin(a)*L*1.15;x.quadraticCurveTo(304+Math.cos(a)*L*.5,330+Math.sin(a)*L*.4,X,Y);x.stroke();for(let k=3;k<11;k++)tw.push([lerp(304,X,k/10)+(R()-.5)*46,lerp(330,Y,k/10)+(R()-.5)*46])}for(let i=0;i<26;i++)tw.push([150+R()*308,250+R()*190]);
 for(const[a,b]of tw){const h=88+R()*32,l=13+R()*15;for(let i=0;i<46;i++){const t=R()*6.283,q=16+R()*21;x.strokeStyle=`hsl(${h},${26+R()*16}%,${l+R()*11-(Math.sin(t)>0?6:0)}%)`;x.lineWidth=1.5+R()*1.4;x.beginPath();x.moveTo(a,b);x.lineTo(a+Math.cos(t)*q,b+Math.sin(t)*q*.8);x.stroke()}}x.restore();
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;PM=flatN(new T.MeshStandardMaterial({map:t,alphaTest:.33,color:0x9aa08c,side:2,roughness:.95}));
 PG=[0,1,2].map(v=>{const p=[],n=[],u=[],H=[10.5,12.5,8.5][v],q=(P,N,U)=>{for(const i of[0,1,2,0,2,3]){p.push(...P[i]);n.push(...N[i]);u.push(...U[i])}},bx=y=>Math.sin(y*.22+v*2)*.22,rr=y=>lerp(.19,.05,y/H);
  for(let j=0;j<5;j++)for(let i=0;i<6;i++){const y0=j*H/5-(j?0:.5),y1=(j+1)*H/5,f=(k,y)=>{const a=k/6*6.2832;return[Math.cos(a)*rr(y)+bx(y),y,Math.sin(a)*rr(y)]},g=k=>{const a=k/6*6.2832;return[Math.cos(a),0,Math.sin(a)]};q([f(i,y0),f(i+1,y0),f(i+1,y1),f(i,y1)],[g(i),g(i+1),g(i+1),g(i)],[[i/6*.16,j/5],[(i+1)/6*.16,j/5],[(i+1)/6*.16,(j+1)/5],[i/6*.16,(j+1)/5]])}
  const base=H*[.5,.58,.34][v];for(let i=0;i<30;i++){const k=i/29,y=lerp(base,H,k),a=i*2.4+v,w=lerp(1.75,.75,k)*(.8+R()*.5),o=lerp(1.35,.1,k)*(.5+R()*.6),cx=bx(y)+Math.cos(a)*o,cz=Math.sin(a)*o,b=a+Math.PI/2+(R()-.5)*1.2,ti=.35+R()*.75,ux=Math.cos(b),uz=Math.sin(b),vx=Math.cos(a)*Math.sin(ti),vy=Math.cos(ti),vz=Math.sin(a)*Math.sin(ti);
   const P=(s,t)=>[cx+ux*s*w+vx*t*w,y+vy*t*w,cz+uz*s*w+vz*t*w],N=r=>{const m=new V3((r[0]-bx(y))*1.3,(r[1]-lerp(base,H,.35))*.35+.5,r[2]*1.3).normalize();return[m.x,m.y,m.z]},Q=[P(-1,-.55),P(1,-.55),P(1,1),P(-1,1)];q(Q,Q.map(N),[[.195,.02],[.995,.02],[.995,.98],[.195,.98]])}
  return geo(p,n,{uv:u})});return[PG,PM]}
/* ---------- tall beeches grown close together: a straight bare trunk, and a small crown of upright branches ---------- */
let BG=null;
// three grades: 0 close up, 1 middle distance, 2 far off. Far ones have fewer but slightly thicker branches, so they stay whole
export function beeches(g=0){BG??=[];if(BG[g])return BG[g];let sd=19;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
 return BG[g]=[0,1,2,3].map(v=>{sd=19+v*977;const p=[],n=[],ix=[],H=[21,24,18.5,22.5][v];
  const limb=(P,R,k)=>{let u=null;P.forEach((c,i)=>{const d=new V3().subVectors(P[Math.min(P.length-1,i+1)],P[Math.max(0,i-1)]).normalize(),a=Math.abs(d.y)<.95?new V3(0,1,0):new V3(1,0,0),x=new V3().crossVectors(d,a).normalize(),y=new V3().crossVectors(d,x),b=p.length/3;for(let j=0;j<k;j++){const t=j/k*6.2832,N=x.clone().multiplyScalar(Math.cos(t)).addScaledVector(y,Math.sin(t));p.push(c.x+N.x*R[i],c.y+N.y*R[i],c.z+N.z*R[i]);n.push(N.x,N.y,N.z)}if(u!==null)for(let j=0;j<k;j++){const q=(j+1)%k;ix.push(u+j,u+q,b+j,b+j,u+q,b+q)}u=b})};
  const bend=[r()*6.28,.25+r()*.35],tr=t=>new V3(Math.cos(bend[0])*bend[1]*Math.sin(t*2.6),t*H-.4,Math.sin(bend[0])*bend[1]*Math.sin(t*3.1)),T0=.20+.05*r(),rad=t=>T0*(1-t*.86)*(1+.55*Math.exp(-t*H*1.5)),K=g?[0,.06,.35,.7,1]:[0,.02,.06,.2,.4,.6,.8,1];limb(K.map(tr),K.map(t=>rad(t)+g*.012),[9,5,3][g]);
  const grow=(o,dir,L,R,lv)=>{const m=4,P=[o],d=dir.clone();for(let i=1;i<=m;i++){d.y+=.10;d.x+=(r()-.5)*.22;d.z+=(r()-.5)*.22;d.normalize();P.push(P[i-1].clone().addScaledVector(d,L/m))}{const S=g?[P[0],P[2],P[4]]:P;limb(S,S.map((_,i)=>(R+g*.008)*(1-i/(S.length-1)*.8)),lv||g?3:4)}if(lv<2-g*.5&&lv<[2,1,1][g])for(let i=0,c=lv?3:5;i<c-(g>1?2:0);i++){const t=1+Math.floor(r()*m),q=d.clone().add(new V3((r()-.5)*1.5,r()*.5,(r()-.5)*1.5)).normalize();grow(P[t],q,L*(.35+r()*.25),R*.42,lv+1)}};
  const B=15;for(let i=0;i<B;i++){const t=lerp(.50,.96,i/(B-1)),a=i*2.4+v,up=.75+t*.9;grow(tr(t),new V3(Math.cos(a),up,Math.sin(a)).normalize(),lerp(6.2,2.2,(t-.5)*2)*(.8+r()*.4),rad(t)*.42,0)}
  return geo(p,n).setIndex(ix)})}
/* ---------- dunes: marram grass in tufts ---------- */
let MG=null,MM=null,HM=null;
export function marram({C,W,pt,rnd,people}){if(!C.SEC.some(q=>q.dune||q.heath))return;
 if(!MG){const p=[],n=[],c=[];for(let i=0;i<30;i++){const a=R()*6.283,l=.35+R()*.45,b=.10+R()*.32,x=Math.cos(a)*.10*R(),z=Math.sin(a)*.10*R(),X=Math.cos(a),Z=Math.sin(a),w=.011,k=R(),m=[x+X*b*.4,l*.62,z+Z*b*.4],t=[x+X*b,l*(.95-b*.5),z+Z*b],L=[x-Z*w,0,z+X*w],Q=[x+Z*w,0,z-X*w],M1=[m[0]-Z*w*.8,m[1],m[2]+X*w*.8],M2=[m[0]+Z*w*.8,m[1],m[2]-X*w*.8];for(const[v,f]of[[L,.45],[Q,.45],[M2,.9],[L,.45],[M2,.9],[M1,.9],[M1,.9],[M2,.9],[t,1.25]]){p.push(...v);n.push(X*.35,.93,Z*.35);c.push(lerp(.20,.42,k)*f,lerp(.24,.35,k)*f,lerp(.09,.16,k)*f)}}MG=geo(p,n,{color:c});MM=flatN(new T.MeshStandardMaterial({vertexColors:true,side:2,roughness:.85}));HM=MM.clone();HM.onBeforeCompile=MM.onBeforeCompile;HM.color.set(0xb58078)}
 const bins={},v=new V3;for(let s=0;s<C.LEN;s+=.16){const he=C.heath(s),u=Math.max(Math.min(1,C.dune(s)),he*1.5),ht=he>.3;if(u<.1)continue;for(const sd of[-1,1]){if(rnd()>u*.62)continue;const hw=C.half(s),d=sd*(hw+.75+rnd()**1.5*11);pt(s,d,0,v);if(fbm(v.x*.16,v.z*.16)<-.25||C.near(v.x,v.z,null,0)<hw+.6||C.pitZone(s,2)&&sd>0)continue;(bins[Math.floor(s/22)+'_'+sd+(ht?'h':'')]??=[]).push([v.x,v.y-.04,v.z])}}
 for(const k in bins){const l=bins[k],ht=k.endsWith('h'),m=new T.InstancedMesh(MG,ht?HM:MM,l.length);l.forEach(([x,y,z],i)=>{dum.position.set(x,y,z);dum.rotation.set(0,rnd()*6.28,0);dum.scale.setScalar(.7+rnd()*.75);if(ht){dum.scale.y*=.5;dum.scale.x*=1.25;dum.scale.z*=1.25}dum.updateMatrix();m.setMatrixAt(i,dum.matrix)});m.computeBoundingSphere();m.userData={c:m.boundingSphere.center.clone(),n:l.length,tuft:1};m.receiveShadow=true;W.add(m);people.push(m)}}
// how sandy the open ground is near a dune
export const duneAt=(C,s,d,x,z)=>{const u=C.dune(s);if(u<.02)return 0;const e=Math.abs(d)-C.half(s);return ss(.25,.6,u*(1.15-ss(3,16*Math.max(1,u),e))+.32*fbm(x*.16,z*.16))};
export const landKeep=()=>[MG,...(PG||[]),...(BG||[]).flat()].filter(Boolean);
/* ---------- a hilltop fortress: stone walls beside the lane, ramparts and a château ---------- */
let SM=null;
export const stoneSkin=(t,n)=>{SM=new T.MeshStandardMaterial({map:t,normalMap:n,normalScale:new T.Vector2(1.3,1.3),color:0xffffff,roughness:.93,side:2})};
export const stoneMat=()=>{if(SM)return SM;const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');x.fillStyle='#5d574c';x.fillRect(0,0,512,512);for(let j=0;j<12;j++){let a=-(j%2)*30-R()*20;const y=j*42.67;while(a<512){const w=46+R()*58,l=43+R()*17;x.fillStyle=`hsl(${32+R()*14},${9+R()*8}%,${l}%)`;x.fillRect(a+2,y+2,w-4,38.5);x.fillStyle='rgba(0,0,0,.10)';x.fillRect(a+2,y+34,w-4,6);for(let k=0;k<9;k++){x.fillStyle=R()<.5?'rgba(40,34,26,.16)':'rgba(235,228,210,.13)';x.fillRect(a+4+R()*(w-14),y+4+R()*30,4+R()*12,2+R()*5)}a+=w}}
 for(let k=0;k<46;k++){const X=R()*512,g=x.createLinearGradient(0,0,0,200);g.addColorStop(0,'rgba(38,44,24,.34)');g.addColorStop(1,'rgba(38,44,24,0)');x.fillStyle=g;x.fillRect(X,0,6+R()*26,60+R()*200)}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return SM=new T.MeshStandardMaterial({map:t,roughness:.92,side:2})};
const WO=3.75; // how far a wall stands outside the fence, leaving room for the crowd
export const wallOn=(C,s,sd)=>{const w=C.SEC[C.secAt(s)].wall;return w&&(w[0]==='both'||(w[0]==='left')===(sd>0))?w[1]:0};
export function walls({C,W,pt}){if(!C.SEC.some(q=>q.wall))return;const p=[],u=[],v=new V3,q=(a,b,c,d,U)=>{for(const i of[0,1,2,0,2,3]){p.push(...[a,b,c,d][i]);u.push(...U[i])}};
 const st=2,P=(s,sd,o)=>{const a=C.at(s),d=sd*(C.half(s)+WO+o);return[a.x+Math.cos(a.h)*d,0,a.z-Math.sin(a.h)*d]},okay=(s,sd)=>{const h=wallOn(C,s,sd);if(!h||C.pitZone(s,4)&&sd>0||C.deck(s)>.1)return 0;const a=P(s,sd,.4);return C.near(a[0],a[2],null,0,2)>C.half(s)+WO-.6?h:0};
 for(const sd of[-1,1]){let was=0;for(let s=0;s<C.LEN;s+=st){const h=okay(s,sd),h1=okay(s+st,sd);if(!h||!h1){was=0;continue}
   const y=C.at(s).y,y1=C.at(s+st).y,lo=(s,o)=>pt(s,sd*(C.half(s)+WO+o),-1.2,v).y,F=(s,o,Y)=>{const a=P(s,sd,o);a[1]=Y;return a},U=(s,Y)=>[s/3.4,Y/3.4],t=y+h,t1=y1+h1,b=lo(s,0),b1=lo(s+st,0);
   q(F(s,0,b),F(s+st,0,b1),F(s+st,0,t1),F(s,0,t),[U(s,b),U(s+st,b1),U(s+st,t1),U(s,t)]);
   q(F(s,.75,b-3),F(s+st,.75,b1-3),F(s+st,.75,t1),F(s,.75,t),[U(s,b-3),U(s+st,b1-3),U(s+st,t1),U(s,t)]);
   // cap stones stand proud of the wall
   for(const[o0,o1,z0,z1]of[[-.12,-.12,0,.24],[-.12,.87,.24,.24],[-.12,0,0,0]])q(F(s,o0,t+z0),F(s+st,o0,t1+z0),F(s+st,o1,t1+z1),F(s,o1,t+z1),[[s/3.4,.1],[(s+st)/3.4,.1],[(s+st)/3.4,.16],[s/3.4,.16]]);
   // buttresses, and an end face where a wall starts
   if(!was||Math.floor(s/st)%6===0)for(const e of[s+.1,s+.9])q(F(e,-.35,b),F(e,.4,b),F(e,.4,t-.3),F(e,0,t-.3),[[0,b/3.4],[.2,b/3.4],[.2,t/3.4],[0,t/3.4]]);
   if(Math.floor(s/st)%6===0)q(F(s+.1,-.35,b),F(s+.9,-.35,b),F(s+.9,0,t-.3),F(s+.1,0,t-.3),[[0,b/3.4],[.24,b/3.4],[.24,t/3.4],[0,t/3.4]]);
   was=1}}
 if(!p.length)return;const m=new T.Mesh(geo(p,0,{uv:u}),stoneMat());m.receiveShadow=true;W.add(m)}
// two landmarks, each placed on open ground near a named section
export function castles({C,W,built}){for(const q of C.SEC)if(q.castle){const[kind,r]=q.castle,s=(q.s+q.e)/2,a=C.at(s);let best=null;for(let o=r+9;o<150&&!best;o+=4)for(const sd of[1,-1]){const x=a.x+Math.cos(a.h)*sd*o,z=a.z-Math.sin(a.h)*sd*o;if(C.near(x,z,null,0,Math.ceil(r/8)+1)>r+5){best={x,z,yaw:a.h+(sd>0?-Math.PI/2:Math.PI/2)};break}}if(!best)continue;
  const g=new T.Group,base=Math.max(C.hill(best.x,best.z),kind==='citadel'?a.y-3:a.y-1),slate=new T.MeshStandardMaterial({color:0x343a44,roughness:.6}),dark=new T.MeshStandardMaterial({color:0x14181d,roughness:.3}),trim=new T.MeshStandardMaterial({color:0xb9ad94,roughness:.8});
  const add=(gm,m,x,y,z,ry=0)=>{if(m===stoneMat()){const P=gm.attributes.position,N=gm.attributes.normal,U=gm.attributes.uv;for(let i=0;i<P.count;i++){const nx=Math.abs(N.getX(i)),nz=Math.abs(N.getZ(i));U.setXY(i,(nx>nz?P.getZ(i):P.getX(i))/4.2,(P.getY(i)+(nx+nz<.4?P.getZ(i):0))/4.2)}}const o=new T.Mesh(gm,m);o.position.set(x,y,z);o.rotation.y=ry;g.add(o);return o};
  const roof=(w,h,d,x,y,z)=>{const c=new T.CylinderGeometry(.42,1,1,4,1);c.rotateY(Math.PI/4);const o=add(c,slate,x,y+h/2,z);o.scale.set(w/1.414,h,d/1.414);return o},tower=(x,z,R,h,rh)=>{add(new T.CylinderGeometry(R,R*1.04,h+10,16),stoneMat(),x,h/2-5,z);add(new T.CylinderGeometry(R*1.12,R*1.05,.6,16),trim,x,h-.1,z);if(rh)add(new T.ConeGeometry(R*1.22,rh,16),slate,x,h+rh/2+.2,z)};
  const win=(x,y,z,w=1.1,h=1.9)=>{add(new T.BoxGeometry(w+.4,h+.4,.14),trim,x,y,z);add(new T.BoxGeometry(w,h,.2),dark,x,y,z)};
  if(kind==='chateau'){ // front faces +z, towards the lane
   add(new T.BoxGeometry(30,24,13),stoneMat(),0,2,0);roof(31.5,7,14.5,0,14,0);for(const x of[-10,10]){add(new T.BoxGeometry(8,27,4),stoneMat(),x,3.5,7);roof(8.8,6,8,x,17,5.5)}tower(-16,6,3,19,9);tower(16,6,3,19,9);tower(4.6,-5,2.2,25,8);
   for(let f=0;f<3;f++){for(let i=-2;i<=2;i++)if(f||i)win(i*2.6,2.6+f*3.9,6.55);for(const x of[-10,10])for(const e of[-1.8,1.8])win(x+e,2.6+f*3.9,9.05)}win(0,1.7,6.6,2.2,3.4);for(const x of[-6,0,6]){add(new T.BoxGeometry(2,2.6,1.6),trim,x,15.4,5.4);add(new T.BoxGeometry(1.2,1.6,1.7),dark,x,15.4,5.4)}for(const x of[-13,-3,8])add(new T.BoxGeometry(1.3,5,1.3),stoneMat(),x,20,-1)}
  else{ // ramparts with battlements, round corner towers and a keep
   const L=r*1.05,H=9;for(const[x,z,ry]of[[0,L/2,0],[0,-L/2,0],[L/2,0,Math.PI/2],[-L/2,0,Math.PI/2]]){add(new T.BoxGeometry(L,H+12,2.4),stoneMat(),x,H/2-6,z,ry);for(let i=0;i<L/2.6;i++){const t=-L/2+1.3+i*2.6;add(new T.BoxGeometry(1.4,1.3,2.5),stoneMat(),x+(ry?0:t),H+.6,z+(ry?t:0),ry)}}
   for(const x of[-1,1])for(const z of[-1,1])tower(x*L/2,z*L/2,3.4,H+4,z*x>0?6:0);add(new T.BoxGeometry(11,28,11),stoneMat(),-3,8,-3);roof(12,6,12,-3,22,-3);for(const y of[8,13,18])for(const x of[-5,-1])win(x,y,2.6,.8,1.6)}
  g.position.set(best.x,base,best.z);g.rotation.y=best.yaw;g.updateMatrixWorld();
  // join the pieces so each landmark costs only a few draws
  const by=new Map;g.traverse(o=>{if(!o.isMesh)return;const e=(o.geometry.index?o.geometry.toNonIndexed():o.geometry).applyMatrix4(o.matrixWorld);by.has(o.material)?by.get(o.material).push(e):by.set(o.material,[e])});for(const[m,l]of by){const A=k=>l.flatMap(e=>Array.from(e.attributes[k].array));W.add(new T.Mesh(geo(A('position'),A('normal'),{uv:A('uv')}),m))}
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)built.push({x:best.x+i*r*.4,z:best.z+j*r*.4})}}
