// Streets, bridges, railway and the lamps. Night light is painted once into a small picture of the course seen from above,
// and every material looks its own spot up in it. That costs one texture read, however many lamps there are.
import * as T from './three.module.js';
import{clamp,lerp,ss}from'./sim.js';
const V3=T.Vector3,dum=new T.Object3D;
const U={nL:{value:null},nB:{value:new T.Vector4(0,0,1,1)},nA:{value:new T.Vector3}};
export const LIT={on:false,lamps:[],off(){this.lamps=[];U.nL.value?.dispose();U.nL.value=null}};
export function nightify(o){const l=o.material?Array.isArray(o.material)?o.material:[o.material]:[];for(const m of l){if(!m.isMeshStandardMaterial||m.userData.nt===LIT.on)continue;
 if(!m.userData.nt0){m.userData.nt0=1;const f=m.onBeforeCompile,k=f.toString();m.onBeforeCompile=(s,r)=>{f.call(m,s,r);if(!m.userData.nt)return;Object.assign(s.uniforms,U);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D nL;uniform vec4 nB;uniform vec3 nA;').replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   {vec3 wp=cameraPosition+(-vViewPosition)*mat3(viewMatrix);vec3 nl=nA+texture2D(nL,(wp.xz-nB.xy)*nB.zw).rgb;reflectedLight.directDiffuse*=nl;reflectedLight.directSpecular*=nl;reflectedLight.indirectDiffuse*=nl;reflectedLight.indirectSpecular*=nl;}`)};m.customProgramCacheKey=()=>k+(m.userData.nt?'N':'D')}
 m.userData.nt=LIT.on;m.needsUpdate=true}}
const merge=(list)=>{const p=[],n=[];for(const g0 of list){const g=g0.index?g0.toNonIndexed():g0;p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array)}const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));return g};
const std=(c,r=.7,x={})=>new T.MeshStandardMaterial({color:c,roughness:r,...x});
const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};

/* ---------- lamps ---------- */
const WARM=[1.25,.86,.48],COOL=[1.05,1.08,1.1];
export function makeLights({C,pt,W}){const L=[],add=(s,d,h,R,I,col,kind)=>{const p=pt(s,d,0);if(C.near(p.x,p.z,null,0)<1.6)return;L.push({x:p.x,y:p.y,z:p.z,h,R,I,col,kind,s,d,a:C.at(s).h})};
 let next=0,k=0;for(let s=0;s<C.LEN;s+=1){if(s<next)continue;const q=C.SEC[C.secAt(s)],l=C.light(s),hw=C.half(s),sd=k%2?1:-1;
  if(C.pitZone(s,2)&&sd>0){k++;continue}
  if(C.deck(s)>.1&&q.grade!==0){s+=1;continue}
  if(q.houses==='tight'){add(s,sd*(hw+.42),4.2,12,.75,WARM,'wall');next=s+23}
  else if(q.pave){add(s,sd*(hw+2.9),5.6,l<.4?16:17,l<.4?.7:.5+.65*l,WARM,'street');next=s+(l<.4?33:l<.7?30:19)}
  else if(l>=.65){add(s,sd*(hw+3.6),7.5,24,.45+.75*l,COOL,'flood');next=s+24}
  else if(l>.3){add(s,sd*(hw+1.9),4.6,14,.3+.7*l,WARM,'street');next=s+31}
  else{add(s,sd*(hw+1.8),4,16,.75,COOL,'work');next=s+34}k++}
 // lamps that stand at a mapped spot: tall masts by pitches and the sand
 for(const q of C.J.plan?.lamps||[]){const n=C.at(q.s||0);L.push({x:q.x,z:q.z,y:q.y??C.hill(q.x,q.z),h:q.h||14,R:q.R||34,I:q.I||1.2,col:q.warm?WARM:COOL,kind:'flood',s:0,d:1,a:q.a||0})}
 LIT.lamps=L;
 const xs=C.P.map(p=>p.x),zs=C.P.map(p=>p.z),x0=Math.min(...xs)-40,z0=Math.min(...zs)-40,w=Math.max(...xs)+40-x0,h=Math.max(...zs)+40-z0,N=1024,buf=new Float32Array(N*N*3);
 for(const q of L){const i0=Math.max(1,Math.floor((q.x-q.R-x0)/w*N)),i1=Math.min(N-2,Math.ceil((q.x+q.R-x0)/w*N)),j0=Math.max(1,Math.floor((q.z-q.R-z0)/h*N)),j1=Math.min(N-2,Math.ceil((q.z+q.R-z0)/h*N));for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const r2=((x0+(i+.5)/N*w-q.x)**2+(z0+(j+.5)/N*h-q.z)**2)/(q.R*q.R);if(r2<1){const v=q.I*(1-r2)**2*(.55+.45/(1+r2*6)),c=(j*N+i)*3;for(let e=0;e<3;e++)buf[c+e]+=v*q.col[e]}}}
 const out=new Uint16Array(N*N*4),one=T.DataUtils.toHalfFloat(1);for(let i=0;i<N*N;i++){for(let e=0;e<3;e++){const v=buf[i*3+e];out[i*4+e]=T.DataUtils.toHalfFloat(v>1?1+(1-Math.exp(1-v))*.5:v)}out[i*4+3]=one}
 LIT.off();LIT.lamps=L;const t=new T.DataTexture(out,N,N,T.RGBAFormat,T.HalfFloatType);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;U.nL.value=t;U.nB.value.set(x0,z0,1/w,1/h);U.nA.value.set(.075,.088,.120);
 // posts, heads and the glow around each lamp
 const post=new T.CylinderGeometry(.045,.07,1,7);post.translate(0,.5,0);const pm=new T.InstancedMesh(post,std(0x3b3f45,.5,{metalness:.5}),L.length),head=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:0xffffff}),L.length),gp=[],gc=[],gs=[],col=new T.Color;
 L.forEach((q,i)=>{const sd=Math.sign(q.d),big=q.kind==='flood',arm=q.kind==='street'?1.1:0,lx=q.x-Math.cos(q.a)*sd*arm,lz=q.z+Math.sin(q.a)*sd*arm;dum.rotation.set(0,q.a,0);dum.position.set(q.x,q.y-.5,q.z);dum.scale.set(big?1.7:1,q.h+.5,big?1.7:1);dum.updateMatrix();pm.setMatrixAt(i,dum.matrix);dum.position.set(lx,q.y+q.h,lz);dum.rotation.set(0,q.a,big?sd*.5:0,'YXZ');dum.scale.set(big?.12:arm?.5:.22,big?.5:.09,big?1.7:.22);dum.updateMatrix();head.setMatrixAt(i,dum.matrix);head.setColorAt(i,col.setRGB(q.col[0]*2.2,q.col[1]*2.2,q.col[2]*2.2));gp.push(lx,q.y+q.h-.05,lz);const g=big?.8:.6;gc.push(q.col[0]*g,q.col[1]*g,q.col[2]*g);gs.push(big?5.5:3.2)});
 // arms reaching over the road
 const S=L.filter(q=>q.kind==='street'),am=new T.InstancedMesh(new T.BoxGeometry(1.2,.05,.05),pm.material,Math.max(1,S.length));am.count=S.length;S.forEach((q,i)=>{const sd=Math.sign(q.d);dum.position.set(q.x-Math.cos(q.a)*sd*.55,q.y+q.h,q.z+Math.sin(q.a)*sd*.55);dum.rotation.set(0,q.a,0);dum.scale.setScalar(1);dum.updateMatrix();am.setMatrixAt(i,dum.matrix)});
 for(const m of[pm,head,am]){m.computeBoundingSphere();W.add(m)}
 // lit windows of the villages around, far off
 const cx=x0+w/2,cz=z0+h/2,{x0:gx,z0:gz}=C.grid;for(let i=0;i<420;i++){const a=(Math.floor(Math.random()*9)+Math.random()*.55)*.7,r=Math.max(w,h)*(.62+Math.random()*.5);gp.push(cx+Math.cos(a)*r,C.grid.ymin+2+Math.random()*7,cz+Math.sin(a)*r);const o=Math.random();gc.push(.9,.62+.2*o,.3+.35*o);gs.push(2.4+Math.random()*1.6)}
 const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(gp,3));g.setAttribute('c',new T.Float32BufferAttribute(gc,3));g.setAttribute('z',new T.Float32BufferAttribute(gs,1));
 const m=new T.ShaderMaterial({uniforms:{H:{value:600}},vertexShader:'uniform float H;attribute vec3 c;attribute float z;varying vec3 v;void main(){vec4 m=modelViewMatrix*vec4(position,1.);v=c*(1.-smoothstep(150.,900.,-m.z)*.6);gl_Position=projectionMatrix*m;gl_PointSize=clamp(z*H/-m.z,2.5,420.);}',fragmentShader:'varying vec3 v;void main(){float r=length(gl_PointCoord-.5)*2.;float a=max(0.,1.-r);gl_FragColor=vec4(v*(a*a*a*.55+smoothstep(.16,.02,r)*.9),1.);}',transparent:true,blending:T.AdditiveBlending,depthWrite:false});
 const pts=new T.Points(g,m);pts.frustumCulled=false;pts.renderOrder=3;pts.onBeforeRender=r=>{m.uniforms.H.value=r.domElement.height*.9};W.add(pts)}

/* ---------- houses ---------- */
let HT=null;
function houseTex(){if(HT)return HT;HT=[0,1,2,3].map(v=>{const brick=['#7a3f2e','#8c5a42','#b9b0a0','#6a3a30'][v],mort=['#9c7a68','#a98a76','#a59c8c','#8a6a5c'][v],win=[];
 const paint=(x,lit)=>{const R=(a,b,w,h,c)=>{x.fillStyle=c;x.fillRect(a,b,w,h)};if(!lit){for(const[X,Y,WW,H]of[[0,0,512,512],[512,0,512,256]]){R(X,Y,WW,H,mort);for(let j=0;j<H/8;j++)for(let i=-1;i<WW/18;i++){const a=X+i*18+(j%2)*9;const b=Math.max(X,a),e=Math.min(X+WW,a+16.5);if(e>b){x.globalAlpha=.75+.25*Math.random();R(b,Y+j*8,e-b,6.6,brick);x.globalAlpha=1}}}R(512,256,512,256,'#2e2a2b');for(let j=0;j<16;j++){R(512,256+j*16,512,3,'#1b191a');for(let i=0;i<32;i++)R(512+i*16+(j%2)*8,256+j*16,2,16,'#211e1f')}}else R(0,0,1024,512,'#000');
  const W2=(a,b,w,h,on,door)=>{if(!lit){R(a-7,b-9,w+14,h+16,door?'#4a4641':'#d5d0c4');R(a,b,w,h,door?['#23402f','#3a1d18','#1f2c44','#2a2a2a'][v]:'#1a222b');if(!door){R(a+w/2-2,b,4,h,'#d5d0c4');R(a,b+h*.33,w,3,'#d5d0c4')}else R(a+8,b+10,w-16,26,'#1a222b')}else if(on){const g=x.createLinearGradient(0,b,0,b+h);g.addColorStop(0,'#c98a3c');g.addColorStop(1,'#7a4a1c');x.fillStyle=g;if(door)x.fillRect(a+8,b+10,w-16,26);else{x.fillRect(a,b,w/2-2,h);x.fillRect(a+w/2+2,b,w/2-2,h);R(a,b+h*.33,w,3,'#000');x.fillStyle='rgba(0,0,0,.35)';x.fillRect(a,b,w*.16,h);x.fillRect(a+w*.84,b,w*.16,h)}}};
  // two floors: door and wide window below, two or three windows above
  const o=[[1,0,1,1],[0,1,0,1],[1,1,0,0],[0,0,1,0]][v];W2(v%2?390:52,300,72,206,o[3],1);W2(v%2?60:180,322,v%2?250:260,120,o[0]);if(v===2){W2(50,84,90,130,o[1]);W2(210,84,90,130,o[2]);W2(370,84,90,130,o[1])}else{W2(80,84,120,130,o[1]);W2(310,84,120,130,o[2])}};
 const st=Math.random;return new T.MeshStandardMaterial({map:canvas(1024,512,x=>paint(x,0)),emissiveMap:canvas(1024,512,x=>paint(x,1)),emissive:0xffffff,emissiveIntensity:1.15,roughness:.85})});return HT}
function houseGeo(w,h,dp,rf){const p=[],u=[],q=(a,b,c,d,U)=>{for(const i of[0,1,2,0,2,3]){p.push(...[a,b,c,d][i]);u.push(...[[U[0],U[1]],[U[2],U[1]],[U[2],U[3]],[U[0],U[3]]][i])}},x=w/2,B=-3; // front faces -z at z=0
 const F=[0,0,.5,1],K=[.5,.5,1,1],O=[.5,0,1,.5];q([x,0,0],[-x,0,0],[-x,h,0],[x,h,0],F);q([x,B,0],[-x,B,0],[-x,0,0],[x,0,0],[.5,.5,1,.75]);q([-x,B,dp],[x,B,dp],[x,h,dp],[-x,h,dp],K);q([-x,B,0],[-x,B,dp],[-x,h,dp],[-x,h,0],K);q([x,B,dp],[x,B,0],[x,h,0],[x,h,dp],K);
 const y=h+rf,e=.25;q([x,h-.12,-e],[-x,h-.12,-e],[-x,y,dp/2],[x,y,dp/2],O);q([-x,h-.12,dp+e],[x,h-.12,dp+e],[x,y,dp/2],[-x,y,dp/2],O);for(const s of[-1,1]){const a=[s*x,h,0],b=[s*x,h,dp],c=[s*x,y,dp/2];for(const v of s<0?[a,b,c]:[b,a,c]){p.push(...v);u.push(.75+(v[2]/dp-.5)*.4,.55+(v[1]-h)*.08)}}
 const c0=x*.55;const bx=(X,Y,Z,W,H,D)=>{q([X+W,Y,Z],[X,Y,Z],[X,Y+H,Z],[X+W,Y+H,Z],[.5,.5,.6,.65]);q([X,Y,Z],[X,Y,Z+D],[X,Y+H,Z+D],[X,Y+H,Z],[.5,.5,.6,.65]);q([X+W,Y,Z+D],[X+W,Y,Z],[X+W,Y+H,Z],[X+W,Y+H,Z+D],[.5,.5,.6,.65])};bx(c0,y-.7,dp/2-.3,.6,1.5,.6);
 const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.computeVertexNormals();return g}
export function village({C,W,pt,rnd}){const built=[],bins=[[],[],[],[]];if(!C.SEC.some(q=>q.houses))return built;const w=6.4,dp=8,v=new V3;
 for(const sd of[-1,1]){let s=2;while(s<C.LEN-4){const q=C.SEC[C.secAt(s)],h=q.houses;if(!h||h==='left'&&sd<0||h==='right'&&sd>0||C.deck(s)>.05||C.deck(s+6)>.05||C.deck(s-6)>.05){s+=2;continue}
   const hw=C.half(s),tight=h==='tight',d=sd*(hw+(tight?.55:4.1)),a=C.at(s);const ok=[[0,0],[-3.2,0],[3.2,0],[-3.2,dp],[3.2,dp],[0,dp/2]].every(([t,e])=>{const x=a.x+Math.cos(a.h)*(d+sd*e)+Math.sin(a.h)*t,z=a.z-Math.sin(a.h)*(d+sd*e)+Math.cos(a.h)*t;return C.near(x,z,null,0)>hw+(tight?.35:2.4)&&!(C.rail&&C.rail.off(x,z)<9)});
   if(!ok||!tight&&rnd()<.07){s+=2.4;continue}
   const y=Math.min(pt(s-3,d,0).y,pt(s+3,d,0).y),yaw=a.h+(sd>0?Math.PI/2:-Math.PI/2);pt(s,d,0,v);bins[Math.floor(rnd()*4)].push([v.x,y+.02,v.z,yaw,.92+rnd()*.22]);built.push({x:v.x+Math.cos(a.h)*sd*4,z:v.z-Math.sin(a.h)*sd*4});s+=w*(1-sd*0)+(rnd()<.12?1.6:.02)}}
 const M=houseTex(),c=new T.Color;for(const m of M)m.emissiveIntensity=LIT.on?1.15:.16;bins.forEach((l,i)=>{if(!l.length)return;const m=new T.InstancedMesh(houseGeo(w,5.5+i%3*.35,dp,2.3+i%2*.7),M[i],l.length);l.forEach(([x,y,z,a,k],j)=>{dum.position.set(x,y,z);dum.rotation.set(0,a,0);dum.scale.set(1,k,1);dum.updateMatrix();m.setMatrixAt(j,dum.matrix);m.setColorAt(j,c.setScalar(.75+.45*((j*7919)%13)/13))});m.computeBoundingSphere();W.add(m)});return built}

/* ---------- bridges, steps, and the railway they cross ---------- */
export function bridges({C,W,pt}){const mat=(l,s,w,z)=>{const a=C.at(s),b=C.at(s+w),h=C.half(s)+.13,q=(p,d,y)=>new V3(p.x+Math.cos(p.h)*d,p.y+y,p.z-Math.sin(p.h)*d);for(const[d,e,y,u]of[[-h,0,z-.03,z],[0,h,z,z-.03]])P(l,q(a,d,y),q(a,e,u),q(b,e,u),q(b,d,y))};const plank=[],deck=[],deck2=[],cloth=[],brick=[],rail=[],P=(l,...q)=>{for(const i of[0,1,2,0,2,3])l.push(q[i].x,q[i].y,q[i].z)},LEN=C.LEN,wood=std(0x6d5a44,.85),steel=std(0xb3b7bb,.4,{metalness:.5,side:2});
 // bridges and steps on scaffolding, clear of the ground
 scaffold({C,W,pt,mat,deck,deck2,P,steel});
 let i=0;while(i<C.SEC.length){const q=C.SEC[i];if(q.surface==='boards'&&C.up((q.s+q.e)/2)){i++;continue}if(q.surface!=='boards'){i++;continue}let e=q.e;while(C.SEC[i+1]?.surface==='boards')e=C.SEC[++i].e;i++;const flat=q.grade===0,out=flat?brick:cloth,H=(s,d)=>C.hill(pt(s,d,0).x,pt(s,d,0).z);
  for(let s=q.s-.6;s<e+.6;s+=1){for(const sd of[-1,1]){const d=sd*(C.half(s)+.12),a=pt(s,d,0),b=pt(s+1,d,0);const top=flat?1.0:.02,A=a.clone(),B=b.clone();const c0=C.at(s).y,c1=C.at(s+1).y;a.y=c0;b.y=c1;A.y=c0+top;B.y=c1+top;const a0=a.clone(),b0=b.clone();a0.y=Math.min(c0-.05,H(s,d*1.25)-.6);b0.y=Math.min(c1-.05,H(s+1,d*1.25)-.6);P(out,a0,b0,B,A);
    if(flat){const w=sd*.28,x=pt(s,d+w,0),y=pt(s+1,d+w,0);x.y=c0+top;y.y=c1+top;P(out,A,B,y,x);const x0=x.clone(),y0=y.clone();x0.y=a0.y;y0.y=b0.y;P(out,x0,y0,y,x)}
    else for(const[z0,z1]of[[.48,.53],[.98,1.04]]){const w=x=>{const v=x.clone();return v},u=w(a),v=w(b),u1=w(a),v1=w(b);u.y=c0+z0;v.y=c1+z0;u1.y=c0+z1;v1.y=c1+z1;P(rail,u,v,v1,u1)}
    if(!flat&&Math.round(s-q.s)%2===0){const m=new V3(a.x,c0,a.z);const n=pt(s+.05,d,0);const u=m.clone(),v=new V3(n.x,c0,n.z),v1=v.clone(),u1=m.clone();v1.y+=1.04;u1.y+=1.04;P(rail,u,v,v1,u1)}}
   if(flat)for(const z of[0,.25,.5,.75])mat(plank,s+z,.23,.085);else for(const z of[0,.5])mat(C.SEC[C.secAt(s)].carpet?deck2:deck,s+z,.485,.07)}}
 const put=(p,m)=>{if(!p.length)return;const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();const o=new T.Mesh(g,m);o.receiveShadow=true;W.add(o)};
 put(deck,std(new T.Color(C.J.deck||'#24508f'),.9,{side:2}));put(deck2,std(new T.Color(C.J.deck2||'#1b55c4'),.9,{side:2}));put(plank,std(0x7a6750,.8,{side:2}));put(cloth,std(new T.Color(C.J.cloth||'#1f4a9c'),.85,{side:2}));put(brick,std(0x7c4a3a,.9,{side:2}));put(rail,steel);
 // the steps
 for(const q of C.SEC)for(const f of q.surface==='steps'&&!(q.features||[]).some(f=>f.type==='stairs')?[{type:'stairs',at:0,length:q.length,rise:.16,count:Math.max(3,Math.round(q.length*Math.abs(q.grade)/16))}]:q.features||[])if(f.type==='stairs'){const n=f.count,t=f.length/n,g=new T.BoxGeometry(1,1,1),m=new T.InstancedMesh(g,std(new T.Color(C.J.deck||'#8f8c86'),.85),n),e=new T.InstancedMesh(g,std(new T.Color(C.J.deck?'#6e0f13':'#d9d2b8'),.8),n);for(let i=0;i<n;i++){const s=q.s+f.at+(i+.5)*t,p=pt(s,0,0),w=C.half(s)*2+.3;dum.rotation.set(0,C.at(s).h,0);dum.position.set(p.x,C.at(s).y+f.rise*.35-.5,p.z);dum.scale.set(w,1,t*1.02);dum.updateMatrix();m.setMatrixAt(i,dum.matrix);const u=pt(s-t*.42,0,0);dum.position.set(u.x,C.at(s).y+f.rise*.35-.018,u.z);dum.scale.set(w,.045,.05);dum.updateMatrix();e.setMatrixAt(i,dum.matrix)}for(const o of[m,e]){o.receiveShadow=true;o.computeBoundingSphere();W.add(o)}
  const r=[];for(const sd of[-1,1])for(let k=0;k<8;k++){const s=q.s+k*.9,d=sd*(C.half(s)+.1),a=pt(s,d,0),b=pt(s+.9,d,0);a.y=C.at(s).y;b.y=C.at(s+.9).y;for(const[z0,z1]of[[.9,.97]]){const u=a.clone(),v=b.clone(),v1=b.clone(),u1=a.clone();u.y+=z0;v.y+=z0;v1.y+=z1;u1.y+=z1;P(r,u,v,v1,u1)}if(C.up(s))continue;if(k%2===0){const v=pt(s+.05,d,0);v.y=a.y;const v1=v.clone(),u1=a.clone();v1.y+=.95;u1.y+=.95;P(r,a,v,v1,u1)}}put(r,steel)}}
// the scaffolding: poles and braces down to the ground, coloured cloth round it, and a clear way through for the lane underneath
function scaffold({C,W,pt,mat,deck,deck2,P,steel}){const cloth=[],green=[],sk=[],road=[],mesh=[],on=s=>C.up(s)&&C.up(s+1),v=new V3,side=(s,sd,o=.14)=>{const a=C.at(s),d=sd*(C.half(s)+o);return new V3(a.x+Math.cos(a.h)*d,a.y,a.z-Math.sin(a.h)*d)};
 const bar=(a,b,r)=>{const m=new T.Matrix4,q=new T.Quaternion().setFromUnitVectors(new V3(0,1,0),b.clone().sub(a).normalize());m.compose(a.clone().add(b).multiplyScalar(.5),q,new V3(r,a.distanceTo(b),r));sk.push(m)};
 for(let s=0;s<C.LEN-1;s++){if(!on(s))continue;const st=C.SEC[C.secAt(s)].surface==='steps';const RB=C.SEC[C.secAt(s)].over==='rail';if(RB){for(const sd of[-1,1]){const a=side(s,sd,.1),b=side(s+1,sd,.1),q=side(s,sd,6);mat(road,s,1,.03);const inn=C.near(q.x,q.z,s,24,2)<5.5,y=(p,h)=>{const q=p.clone();q.y+=h;return q};if(inn){const a1=side(s,sd,4.2),b1=side(s+1,sd,4.2);P(road,y(a,-.05),y(b,-.05),y(b1,-.05),y(a1,-.05))}P(mesh,y(a,-1.3),y(b,-1.3),y(b,inn?1.05:2.1),y(a,inn?1.05:2.1));if(Math.round(s)%3===0)bar(y(a,-.2),y(a,inn?1.1:2.2),.07)}continue}if(!st)for(const z of[0,.5])mat(C.SEC[C.secAt(s)].carpet?deck2:deck,s+z,.485,.07);
  for(const sd of[-1,1]){const a=side(s,sd),b=side(s+1,sd),ga=C.hill(a.x,a.z)-.4,gb=C.hill(b.x,b.z)-.4,open=C.near(a.x,a.z,s,24,2,1)<C.half(s)+2.2,y=(p,h)=>{const q=p.clone();q.y=h;return q};
   const ov=C.SEC[C.secAt(s)].over;P(sd<0&&C.J.clothR&&!st?green:cloth,y(a,open||ov?a.y-.45:ga),y(b,open||ov?b.y-.45:gb),y(b,b.y+.98),y(a,a.y+.98));
   for(const h of[.5,1.02])bar(y(a,a.y+h),y(b,b.y+h),.05);if(ov&&!open&&Math.round(s)%2===0){const o=side(s,sd,.2),e=side(s+2,sd,.2),q=side(s,-sd,.2);bar(y(o,ga),y(e,a.y-.2),.05);if(sd>0)bar(y(o,ga),y(q,a.y-.2),.05);for(let h=a.y-2;h>ga+.5;h-=2)bar(y(o,h),y(e,h),.05)}if(Math.round(s)%2===0){const o=side(s,sd,.2);bar(y(o,open?a.y-.7:ga),y(o,a.y+1.05),.06)}}
  // beams under the open span
  const a=side(s,-1),b=side(s,1);if(C.near(a.x,a.z,s,24,2,1)<C.half(s)+2.2||C.near(b.x,b.z,s,24,2,1)<C.half(s)+2.2){const d=x=>{const q=x.clone();q.y-=.35;return q};bar(d(a),d(b),.09)}}
 for(const[l,c]of[[cloth,C.J.cloth||'#8f1a1c'],[green,C.J.clothR],[road,'#3a3b3c'],[mesh,'#101312']])if(l.length){const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(l,3));g.computeVertexNormals();const o=new T.Mesh(g,std(new T.Color(c),.95,{side:2}));o.receiveShadow=o.castShadow=true;W.add(o)}
 const im=new T.InstancedMesh(new T.CylinderGeometry(.5,.5,1,6),steel,sk.length);sk.forEach((m,i)=>im.setMatrixAt(i,m));im.computeBoundingSphere();W.add(im)}
export function railway({C,W}){const R=C.rail;if(!R)return;const at=(t,o,y)=>[R.x+R.ux*t+R.uz*o,R.y(t)+y,R.z+R.uz*t-R.ux*o],p=[],bd=[],box=(l,t0,t1,o0,o1,y)=>{const a=at(t0,o0,y),b=at(t1,o0,y),c=at(t1,o1,y),d=at(t0,o1,y);l.push(...a,...b,...c,...a,...c,...d)};
 for(let t=-60;t<R.L+60;t+=6){for(const c of[-1.7,1.7]){for(const r of[-.72,.72])box(p,t,t+6,c+r-.05,c+r+.05,.32)}box(bd,t,t+6,-3.6,3.6,.14)}
 const put=(p,m)=>{const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();W.add(new T.Mesh(g,m))};put(bd,std(0x4a4540,1,{side:2}));put(p,std(0xb0b4b8,.25,{metalness:.8,side:2}));
 const n=Math.floor((R.L+120)/1.2),sl=new T.InstancedMesh(new T.BoxGeometry(2.4,.12,.25),std(0x5b5650,.9),n*2);for(let i=0;i<n;i++)for(const[k,c]of[[0,-1.7],[1,1.7]]){dum.position.set(...at(-60+i*1.2,c,.2));dum.rotation.set(0,Math.atan2(R.ux,R.uz),0);dum.scale.setScalar(1);dum.updateMatrix();sl.setMatrixAt(i*2+k,dum.matrix)}sl.computeBoundingSphere();W.add(sl)}
