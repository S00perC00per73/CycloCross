// What people and ground contact look like: winter clothes for the crowd, and the soft dark patch under anything that stands on the ground.
import*as T from'./three.module.js';
const V3=T.Vector3;
/* ---------- the crowd: each body part gets its own cloth, picked per person ---------- */
// The models come as loose triangles in this order: skin, jacket, gloves, trousers, shoes, eyes, hat
// Woolly hats get a turn-up and a bobble, and the right hand gets a beer. The shader hides those for people who have neither
function extras(g,lo){const p0=g.attributes.position.array,c0=g.attributes.color.array,n=p0.length/3,key=i=>c0[i*3].toFixed(3)+c0[i*3+1].toFixed(3)+c0[i*3+2].toFixed(3),seen=new Map,id=[];for(let i=0;i<n;i++){const k=key(i);if(!seen.has(k))seen.set(k,seen.size);id.push(seen.get(k))}
 let y0=9,y1=-9,hx=0,hz=0,hn=0,gx=0,gy=0,gz=0,gn=0;for(let i=0;i<n;i++){const x=p0[i*3],y=p0[i*3+1],z=p0[i*3+2];if(id[i]===6){y0=Math.min(y0,y);y1=Math.max(y1,y);hx+=x;hz+=z;hn++}if(id[i]===2&&x<0){gx+=x;gy+=y;gz+=z;gn++}}hx/=hn;hz/=hn;gx/=gn;gy/=gn;gz/=gn;
 const P=[...p0],Cc=[...c0];for(let i=0;i<n;i++)if(id[i]===6){const u=(P[i*3+1]-y0)/(y1-y0),w=1.03+.07*(u<.38?1:0);P[i*3]=hx+(P[i*3]-hx)*w;P[i*3+2]=hz+(P[i*3+2]-hz)*w;P[i*3+1]=y0+.030+(y1-y0)*u*1.16}
 const add=(geo,x,y,z,q)=>{const G=geo.index?geo.toNonIndexed():geo,a=G.attributes.position;for(let i=0;i<a.count;i++){P.push(a.getX(i)+x,a.getY(i)+y,a.getZ(i)+z);Cc.push(q,q,q)}};
 add(new T.IcosahedronGeometry(.044,lo?0:1),hx,y0+.030+(y1-y0)*1.16+.022,hz-.005,.901);add(new T.CylinderGeometry(.040,.031,.125,lo?5:9),gx+.01,gy+.045,gz+.045,.902);
 g.setAttribute('position',new T.BufferAttribute(new Float32Array(P),3));g.setAttribute('color',new T.BufferAttribute(new Float32Array(Cc),3));g.userData.hat=[y0,y1]}
export function dress(g,lo){extras(g,lo);const p=g.attributes.position,c=g.attributes.color,n=p.count,part=new Float32Array(n),seen=new Map;for(let i=0;i<n;i++){const k=c.getX(i).toFixed(3)+c.getY(i).toFixed(3)+c.getZ(i).toFixed(3);if(!seen.has(k))seen.set(k,seen.size);part[i]=seen.get(k)}
 g.setAttribute('part',new T.BufferAttribute(part,1));{let lo_=9,hi_=-9;for(let i=0;i<n;i++)if(part[i]===8){lo_=Math.min(lo_,p.getY(i));hi_=Math.max(hi_,p.getY(i))}const u=new Float32Array(n*2);for(let i=0;i<n;i++)if(part[i]===8)u[i*2+1]=(p.getY(i)-lo_)/(hi_-lo_);g.setAttribute('uv',new T.BufferAttribute(u,2))}g.deleteAttribute('color');
 // round the facets off: share normals between neighbours unless the edge is a real crease
 const fn=new Float32Array(n*3),a=new V3,b=new V3,d=new V3,map=new Map;for(let i=0;i<n;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1).sub(a);d.fromBufferAttribute(p,i+2).sub(a);b.cross(d);for(let k=0;k<3;k++){fn.set([b.x,b.y,b.z],(i+k)*3);const q=`${Math.round(p.getX(i+k)*2e3)},${Math.round(p.getY(i+k)*2e3)},${Math.round(p.getZ(i+k)*2e3)}`;(map.get(q)??map.set(q,[]).get(q)).push(i+k)}}
 const nn=new Float32Array(n*3);for(const l of map.values())for(const i of l){a.set(fn[i*3],fn[i*3+1],fn[i*3+2]);const la=a.length()||1e-9;d.set(0,0,0);for(const j of l){b.set(fn[j*3],fn[j*3+1],fn[j*3+2]);if(a.dot(b)>.1*la*b.length())d.add(b)}d.normalize();nn.set([d.x,d.y,d.z],i*3)}
 g.setAttribute('normal',new T.BufferAttribute(nn,3));return g}
// somebody far away: the same person in about a hundred triangles, so a packed hillside stays cheap
export function farFan(up,turn=0){const p=[],n=[],q=[],add=(part,g,x,y,z,rz=0)=>{g=g.index?g.toNonIndexed():g;if(rz)g.rotateZ(rz);g.translate(x,y,z);const a=g.attributes.position,b=g.attributes.normal;for(let i=0;i<a.count;i++){p.push(a.getX(i),a.getY(i),a.getZ(i));n.push(b.getX(i),b.getY(i),b.getZ(i));q.push(part)}};
 const body=new T.CylinderGeometry(.19,.235,.66,7,1,true);body.scale(1,1,.72);add(1,body,0,1.2,.07);const sh=new T.ConeGeometry(.19,.10,7,1,true);sh.scale(1.05,1,.75);add(1,sh,0,1.56,.07);for(const e of[-1,1]){const l=new T.CylinderGeometry(.095,.075,.86,4,1,true);add(3,l,e*.11,.46,.05);if(up)add(1,new T.CylinderGeometry(.045,.07,.52,4,1,true),e*.23,1.68,.1,e*-.12),add(2,new T.OctahedronGeometry(.06),e*.26,1.96,.1);else add(1,new T.CylinderGeometry(.07,.055,.5,4,1,true),e*.245,1.27,.12+turn*(e>0?.06:0),e*.14)}
 add(0,new T.IcosahedronGeometry(.105,0),0,1.63,.17);const h=new T.ConeGeometry(.135,.22,6,1);add(6,h,0,1.775,.14);add(7,new T.OctahedronGeometry(.045),0,1.89,.14);const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('part',new T.Float32BufferAttribute(q,1));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(q.length*2),2));return g}
export function crowdMat(wind,cheer,beer=0){const m=new T.MeshStandardMaterial({roughness:.82});m.onBeforeCompile=s=>{s.uniforms.t=wind;s.uniforms.ch=cheer;s.uniforms.br={value:beer};
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float t,ch,br;attribute float part;varying float vPt;varying vec3 vO;flat varying vec4 vId;varying float vCy;').replace('#include <begin_vertex>',`#include <begin_vertex>
  #ifdef USE_INSTANCING
  float ph=instanceMatrix[3].x*3.7+instanceMatrix[3].z*2.3;vec2 iw=instanceMatrix[3].xz;
  #else
  float ph=2.;vec2 iw=vec2(3.,5.);
  #endif
  vPt=part;vO=position;vCy=uv.y;vId=fract(sin(vec4(dot(iw,vec2(12.98,78.23)),dot(iw,vec2(39.34,11.13)),dot(iw,vec2(73.15,52.23)),dot(iw,vec2(27.16,91.7))))*43758.5453);
  // bobbles on most hats; beers come in groups who stand together
  if(part>6.5&&part<7.5&&(vId.y>.88||fract(vId.z*17.3)>.66))transformed=vec3(0.,-4.,0.);
  if(part>7.5&&br<.5&&(fract(sin(dot(floor(iw/3.6),vec2(41.3,17.9)))*4375.5)>.24||vId.w<.25))transformed=vec3(0.,-4.,0.);
  if(br>.5)transformed.y+=abs(sin(t*6.81+vId.x*.5))*.035*step(.3,vId.w);
  // builds differ: broader coats, slimmer people
  if(part>.5&&part<1.5)transformed.xz*=1.+.10*vId.z;
  transformed.y+=max(0.,sin(t*(5.+fract(ph)*2.)+ph))*(.07*step(.45,fract(ph*1.7))+.26*ch);transformed.x+=sin(t*1.7+ph)*.03*position.y;`);
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
  varying float vPt;varying vec3 vO;flat varying vec4 vId;varying float vCy;float puff,cloth;
  // winter coats: three in four black, navy, grey or olive, the rest plain and bright
  vec3 jack(float h){if(h<.76){h=h/.76*8.;return h<1.6?vec3(.016,.017,.020):h<3.?vec3(.016,.024,.055):h<4.?vec3(.05,.053,.057):h<5.?vec3(.045,.05,.026):h<6.?vec3(.024,.034,.045):h<7.?vec3(.085,.082,.075):vec3(.035,.028,.022);}h=(h-.76)/.24*7.;return h<1.?vec3(.42,.025,.025):h<2.?vec3(.03,.11,.40):h<3.?vec3(.44,.26,.03):h<4.?vec3(.52,.62,.05):h<5.?vec3(.42,.42,.40):h<6.?vec3(.05,.20,.16):vec3(.45,.13,.02);}
  vec3 coat(float h){h=pow(h,1.35)*16.;return h<1.?vec3(.018,.02,.024):h<2.?vec3(.020,.030,.065):h<3.?vec3(.05,.055,.06):h<4.?vec3(.022,.022,.022):h<5.?vec3(.06,.068,.036):h<6.?vec3(.028,.04,.05):h<7.?vec3(.12,.115,.10):h<8.?vec3(.13,.018,.022):h<9.?vec3(.03,.075,.15):h<10.?vec3(.20,.155,.10):h<11.?vec3(.03,.08,.06):h<12.?vec3(.34,.34,.32):h<13.?vec3(.30,.045,.03):h<14.?vec3(.33,.21,.035):h<15.?vec3(.06,.17,.30):vec3(.40,.13,.03);}`)
 .replace('#include <map_fragment>',`{float p=floor(vPt+.5);vec3 c;puff=0.;cloth=1.;vec3 j=jack(vId.x),k=jack(fract(vId.y*7.3+.11));
  if(p<.5){c=mix(vec3(.50,.29,.20),vec3(.62,.40,.31),vId.z);if(vId.w<.10)c=vec3(.14,.07,.045);c=mix(c,vec3(.55,.20,.15),.35*smoothstep(.055,.02,abs(abs(vO.x)-.045))*smoothstep(.05,.0,abs(vO.y-1.565)));if(vId.y<.22&&vO.y<1.57)c=mix(c,vec3(.07,.045,.03),.75);cloth=0.;}
  else if(p<1.5){c=j;float ln=step(.72,vId.y);puff=ln;if(vId.z>.90&&vO.y>1.27)c=k;if(vId.z<.06&&abs(vO.y-1.2)<.055)c=vec3(.5,.5,.48);
   if(vO.z>.0&&abs(vO.x)<.009)c*=.35;if(vO.y>1.44&&vId.w>.38)c=coat(fract(vId.w*5.7));if(vO.y<.93)c*=.7;}
  else if(p<2.5)c=vId.w<.45?vec3(.02):vId.w<.7?k*.7:vec3(.48,.28,.20);
  else if(p<3.5){c=vId.w<.36?vec3(.055,.085,.15):vId.w<.62?vec3(.02,.021,.024):vId.w<.76?vec3(.16,.125,.08):vId.w<.88?vec3(.085,.088,.09):vec3(.05,.055,.03);c*=.85+.3*fract(sin(floor(vO.y*220.)*7.1)*91.7)*.4;c=mix(c,vec3(.10,.075,.05),.7*smoothstep(.42,.12,vO.y));}
  else if(p<4.5)c=mix(vec3(.03,.028,.025),vec3(.09,.065,.04),.6);
  else if(p<5.5)c=vec3(.03);
  else if(p<6.5){c=coat(pow(fract(vId.z*3.1+.37),.7));float hh=vO.y*46.;if(vId.y>.92){c=vId.w<.4?vec3(.045,.028,.018):vId.w<.7?vec3(.16,.105,.05):vId.w<.86?vec3(.22,.21,.20):vec3(.018,.014,.012);cloth=.4;}
   else{vec3 k2=coat(pow(fract(vId.x*3.3+.2),.6));float st=fract(vId.w*9.1);if(st<.3)c=mix(c,k2,step(.5,fract(hh*.55)));else if(st<.55){float z=abs(fract(atan(vO.x,vO.z-.2)*3.2)-.5)*2.;c=mix(c,k2,step(abs(fract(hh*.28)-.5)*2.6,z*.9));}else if(st<.7)c=mix(c,vec3(.42,.41,.38),.8);c*=.80+.20*sin(atan(vO.x,vO.z-.2)*46.);}}
  else if(p<7.5){c=mix(coat(pow(fract(vId.x*3.3+.2),.6)),vec3(.5,.49,.46),step(.5,vId.w));c*=.75+.5*fract(sin(dot(floor(vO*160.),vec3(12.9,78.2,37.7)))*4375.);}
  else{c=vec3(.60,.30,.035);c=mix(c,vec3(.75,.72,.64),step(.7,vCy));cloth=0.;}
  // folds and seams keep the light out
  if(p<7.5)c*=.62+.38*smoothstep(.0,.9,vO.y);if(p>.5&&p<1.5)c*=1.-.25*smoothstep(.10,.0,abs(vO.y-.90));
  diffuseColor.rgb*=c;}`)
 .replace('#include <normal_fragment_maps>',`{float y=vO.y;if(puff>.5&&vPt>.5&&vPt<1.5){float w=cos(y*78.);normal=normalize(normal+(viewMatrix*vec4(0.,1.,0.,0.)).xyz*w*.11*(1.-smoothstep(9.,26.,length(vViewPosition))));}else if(cloth>.5){float w=sin(y*31.+vO.x*17.+vId.x*9.)*sin(vO.x*23.-y*13.);normal=normalize(normal+(viewMatrix*vec4(vO.x>0.?.6:-.6,.8,0.,0.)).xyz*w*.14);}}`)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=puff>.5?.62:cloth>.5?.9:.6;')};return m}
/* ---------- soft dark patches on the ground, merged by stretch so they cost next to nothing ---------- */
let bt;const blobT=()=>{if(bt)return bt;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,'rgba(0,0,0,.72)');g.addColorStop(.45,'rgba(0,0,0,.38)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return bt=new T.CanvasTexture(c)};
// l: [s, d, radius]. Returns meshes with userData.c for hiding far ones
export function blobs({W,pt,list,L=60}){const bins={},out=[],v=new V3;for(const q of list)(bins[Math.floor(q[0]/L)]??=[]).push(q);const m=new T.MeshBasicMaterial({map:blobT(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,fog:false});m.userData.noNight=1;
 for(const k in bins){const p=[],u=[],ix=[];bins[k].forEach(([s,d,r],i)=>{for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){pt(s+a*r,d+b*r,.025,v);p.push(v.x,v.y,v.z);u.push((a+1)/2,(b+1)/2)}const o=i*4;ix.push(o,o+2,o+1,o,o+3,o+2)});const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeBoundingSphere();m.side=2;const o=new T.Mesh(g,m);o.renderOrder=1;o.matrixAutoUpdate=false;o.userData.c=g.boundingSphere.center;W.add(o);out.push(o)}return out}
/* ---------- bark: ridged, lighter on the sky side, green with moss low down on one side ---------- */
export function barkMat(NOISE){const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.95});m.onBeforeCompile=s=>{
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO,vN0;').replace('#include <begin_vertex>','#include <begin_vertex>\nmat4 bM=modelMatrix;\n#ifdef USE_INSTANCING\nbM=modelMatrix*instanceMatrix;\n#endif\nvO=(bM*vec4(position,1.)).xyz;vN0=normalize(mat3(bM)*normal);');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vO,vN0;float rdg;'+NOISE).replace('#include <map_fragment>',`{float a=atan(vN0.z,vN0.x);rdg=n3(vec3(a*7.,vO.y*1.6,vO.x*.7))*.6+n3(vec3(vO.x*34.,vO.y*5.,vO.z*34.))*.4;float b=n3(vO*.8);vec3 c=mix(vec3(.045,.036,.028),vec3(.20,.175,.145),smoothstep(.25,.8,rdg));c*=.75+.5*b;float mo=smoothstep(.1,.9,dot(vN0,normalize(vec3(-.6,.45,.6))))*smoothstep(.35,.65,b+.18*rdg);c=mix(c,vec3(.075,.10,.028)*(.6+rdg),mo*.75);diffuseColor.rgb=c;}`)
 .replace('#include <normal_fragment_maps>','{vec3 q=vec3(dFdx(rdg),dFdy(rdg),0.);normal=normalize(normal-q*clamp(2.2/(length(vViewPosition)+.8),0.,1.2));}')};return m}
/* ---------- the country beyond: a patchwork of fields with hedges, and belts of bare woodland fading into the haze ---------- */
let FT,WT;const rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(77);
export function fieldsTex(){if(FT)return FT;const N=1024,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');x.fillStyle='#b9b9b0';x.fillRect(0,0,N,N);const cut=(a,b,w,h,k)=>{if(k>0&&(w>150||h>150||rnd()<.5&&w*h>5200)){const t=.35+.3*rnd();if(w>h){cut(a,b,w*t,h,k-1);cut(a+w*t,b,w*(1-t),h,k-1)}else{cut(a,b,w,h*t,k-1);cut(a,b+h*t,w,h*(1-t),k-1)}return}
  const r=rnd();x.fillStyle=r<.45?`hsl(${70+rnd()*22},${18+rnd()*16}%,${60+rnd()*18}%)`:r<.7?`hsl(${28+rnd()*10},${24+rnd()*12}%,${50+rnd()*14}%)`:r<.88?`hsl(${50+rnd()*12},26%,${66+rnd()*14}%)`:'#4b4a3a';x.fillRect(a,b,w,h);x.globalAlpha=.10;x.strokeStyle='#30301c';for(let i=3;i<Math.max(w,h);i+=5){x.beginPath();if(w>h){x.moveTo(a,b+i%h);x.lineTo(a+w,b+i%h)}else{x.moveTo(a+i%w,b);x.lineTo(a+i%w,b+h)}x.stroke()}x.globalAlpha=1;x.strokeStyle='#3a3a2a';x.lineWidth=2.4;x.strokeRect(a,b,w,h)};cut(0,0,N,N,9);
 FT=new T.CanvasTexture(c);FT.wrapS=FT.wrapT=T.RepeatWrapping;FT.colorSpace=T.SRGBColorSpace;FT.anisotropy=8;return FT}
function woodTex(){if(WT)return WT;const w=2048,h=256,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');for(let L=0;L<3;L++)for(let i=0;i<150;i++){const X=rnd()*w,H=h*(.42+.5*rnd()*(1-L*.18)),R=26+rnd()*30,k=26+L*9+rnd()*14;for(const o of[-w,0,w]){x.fillStyle=`rgba(${k+14},${k+8},${k+2},1)`;x.fillRect(X+o-2,h-H*.8,4,H);
   // a crown of fine twigs
   x.strokeStyle=`rgba(${k+20},${k+13},${k+6},.55)`;x.lineWidth=1.3;for(let j=0;j<46;j++){const a=-Math.PI*(.08+.84*rnd()),l=R*(.5+.7*rnd());x.beginPath();x.moveTo(X+o,h-H*.62);x.quadraticCurveTo(X+o+Math.cos(a)*l*.5,h-H*.7+Math.sin(a)*l*.3,X+o+Math.cos(a)*l,h-H*.62+Math.sin(a)*l*1.25);x.stroke()}}}
 const g=x.createLinearGradient(0,h*.55,0,h);g.addColorStop(0,'rgba(40,34,26,0)');g.addColorStop(.55,'rgba(40,34,26,.94)');g.addColorStop(1,'rgba(38,34,24,1)');x.fillStyle=g;x.fillRect(0,0,w,h);WT=new T.CanvasTexture(c);WT.wrapS=T.RepeatWrapping;WT.colorSpace=T.SRGBColorSpace;WT.anisotropy=4;return WT}
// far country keeps some colour through the haze
export const haze=m=>{m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <fog_fragment>','float fF=(1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth*.16))*.86;gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*vec3(.80,.84,.90),fF);')};return m};
// the land rises gently all round, so the haze ends on fields and woods instead of a bare line
export function farWoods({W,cx,cz,r,y,rise}){const HT=(k,t)=>y-2.5+(rise*.62+9)*Math.min(1,Math.max(0,(k-1.02)/1.25))**1.25*(.80+.24*Math.sin(t*3+.8)+.14*Math.sin(t*8+2)),XY=(k,t)=>{const q=r*k*(1+.05*Math.sin(t*4));return[cx+Math.cos(t)*q,cz+Math.sin(t)*q]};
 {const n=96,K=[1,1.12,1.25,1.4,1.6,1.8,2.05,2.3,2.7],p=[],u=[],ix=[];K.forEach((k,j)=>{for(let i=0;i<=n;i++){const t=i/n*6.28318,[X,Z]=XY(k,t);p.push(X,HT(k,t),Z);u.push(X/560,Z/560);if(i&&j){const a=j*(n+1)+i,b=a-1,c=a-n-1,d=c-1;ix.push(d,c,b,b,c,a)}}});const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();const m=new T.Mesh(g,haze(new T.MeshStandardMaterial({map:fieldsTex(),color:0x59663a,side:2,roughness:1})));W.add(m);W.userData.rise=m}
 for(const[k0,H,a,gap]of[[1.16,13,0,.25],[1.36,15,.9,.05],[1.62,18,2.1,-.1],[1.95,22,3.3,-.35],[2.28,26,4.4,-2]]){const n=120,p=[],u=[],ix=[];let run=0,px,pz;for(let i=0;i<=n;i++){const t=i/n*6.28318,k=k0+.05*Math.sin(t*5+a),[X,Z]=XY(k,t),on=Math.sin(t*4+a)+.6*Math.sin(t*9+a*2)>gap,h=HT(k,t);if(i)run+=Math.hypot(X-px,Z-pz);px=X;pz=Z;p.push(X,h-2,Z,X,h+(on?H:.1),Z);u.push(run/(H*8),0,run/(H*8),1);if(i){const o=i*2;ix.push(o-2,o-1,o,o,o-1,o+1)}}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setAttribute('normal',new T.Float32BufferAttribute(p.map((_,i)=>i%3===1?1:0),3));g.setIndex(ix);W.add(new T.Mesh(g,haze(new T.MeshStandardMaterial({map:woodTex(),color:0xb8b0a4,alphaTest:.45,side:2,roughness:1}))))}}
