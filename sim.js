// Cyclo-cross rules, with no graphics in here, so this file can be ported to another engine such as Unity.
// Units: metres, seconds, kilograms, watts. s = distance along the lane, d = metres to the LEFT of its centre.
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
let seed=4711;export const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647};
const G=new Float32Array(65536).map(()=>rnd()*2-1);
export const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);const g=(i,j)=>G[((j&255)<<8)|(i&255)];return lerp(lerp(g(i,j),g(i+1,j),a),lerp(g(i,j+1),g(i+1,j+1),a),b)};
export const fbm=(x,y)=>vn(x,y)+.5*vn(x*2+9,y*2+3)+.25*vn(x*4+5,y*4+7);

// how each surface looks: stone, slick (mud over stone), bog (deep mud), mud (patchy mud), road, sand. Grip numbers come from surfaces.json.
const LOOK={grass:{mud:.75,c:'#5f8f3c'},cobbles:{stone:1,c:'#b5b5ad'},'cobbles-mud':{stone:1,slick:1,c:'#9a7a5c'},mud:{bog:1,c:'#7a4f2c'},sand:{bog:1,sand:1,c:'#cdb27a'},'sand-packed':{sand:1,mud:.3,c:'#cdb27a'},asphalt:{road:1,c:'#777'},steps:{stone:1,c:'#999'},boards:{road:1,c:'#997'},gravel:{road:.6,c:'#999'},dirt:{mud:1,c:'#8a6a48'}};

/* ---------- course: read the cx-course format. s wraps round the lap ---------- */
export function loadCourse(J,SF,cond=J.defaultCondition||'damp'){
 let a=0;const SEC=J.sections.map((x,i)=>{const f=SF.surfaces[x.surface]||SF.surfaces.grass,q={...x,i,s:a,e:a+x.length,g:x.grade/100,S:{...(LOOK[x.surface]||LOOK.grass)}};a=q.e;return q}),LEN=a,nS=SEC.length;
 // neighbouring sections that share a name are parts of one obstacle: zs and ze are its ends, z its number
 {let z=0,f=0;SEC.forEach((q,i)=>{if(i&&q.name!==SEC[i-1].name){z++;f=i}q.z=z;q.zs=SEC[f].s});for(let i=nS-1;i>=0;i--)SEC[i].ze=i<nS-1&&SEC[i+1].z===SEC[i].z?SEC[i+1].ze:SEC[i].e;for(const q of SEC)q.nx=SEC[(SEC.findLastIndex(x=>x.z===q.z)+1)%nS].name}
 // weather: dry, damp, wet, frozen or snow. Changes grip, drag, running speed and how fast the bike clogs up
 const setCond=c=>{for(const q of SEC){const f=SF.surfaces[q.surface]||SF.surfaces.grass;Object.assign(q.S,{grip:f.grip[c],firm:f.firmGrip[c],roll:f.drag[c],run:f.runSpeed[c]})}if(C)Object.assign(C,{cond:c,clog:{dry:.35,damp:1,wet:1.35,frozen:.25,snow:.7}[c]})};let C=null;setCond(cond);
 const wrap=s=>((s%LEN)+LEN)%LEN,IDX=new Uint16Array(Math.ceil(LEN)+1)/* more than 256 sections on most courses: a byte here made the far end of the lap ten times slower */;{let i=0;for(let m=0;m<IDX.length;m++){while(i<nS-1&&m>=SEC[i].e)i++;IDX[m]=i}}
 const secAt=s=>{s=wrap(s);let i=IDX[s|0];while(i<nS-1&&s>=SEC[i+1].s)i++;return i};
 // smooth any per-section number across the joins, r metres either side
 const mix=(s,f,r=9)=>{s=wrap(s);const i=secAt(s),q=SEC[i];let v=f(q);const R=Math.min(r,q.length/2);if(q.e-s<R)v=lerp(v,f(SEC[(i+1)%nS]),.5*ss(q.e-R,q.e,s));else if(s-q.s<R)v=lerp(f(SEC[(i+nS-1)%nS]),v,.5+.5*ss(q.s,q.s+R,s));return v};
 // centre line: smooth turn and grade with a sliding average (keeps their totals), add them up, then spread any closing error over the lap
 const N=Math.round(LEN/.5),DS=LEN/N,blur=(A,m)=>{const w=Math.round(m/DS/2),o=new Float64Array(N);let t=0;for(let i=-w;i<=w;i++)t+=A[(i+N)%N];for(let i=0;i<N;i++){o[i]=t/(2*w+1);t+=A[(i+w+1)%N]-A[(i-w+N)%N]}return o};
 let kk=new Float64Array(N),gg=new Float64Array(N),bb=new Float64Array(N),sg=new Float64Array(N);
 // built bridges and steps keep their sharp edges, everything else is eased. A bridge comes back down to the height it left
 const sharp=q=>Math.abs(q.grade)<10?0:q.surface==='boards'?1:q.surface==='steps'?2:0,off=new Float64Array(nS);for(let i=0;i<nS;i++)if(sharp(SEC[i])===1&&(!i||sharp(SEC[i-1])!==1)){let j=i,r=0,l=0;while(j<nS&&sharp(SEC[j])===1){r+=SEC[j].g*SEC[j].length;l+=SEC[j].length;j++}for(let m=i;m<j;m++)off[m]=r/l}
 for(let i=0;i<N;i++){const n=secAt((i+.5)*DS),q=SEC[n],k=sharp(q);kk[i]=-q.turn/q.length*Math.PI/180;if(k===1&&!J.terrain)bb[i]=q.g-off[n];else if(k)sg[i]=q.g;else gg[i]=q.g}
 // a mapped course has short sections of odd lengths, so count each one's exact share of the turn
 if(J.terrain){let n=0,s=0;kk.fill(0);for(let i=0;i<N;i++){const e=(i+1)*DS;while(s<e-1e-9){const q=SEC[n],u=Math.min(e,q.e);kk[i]+=-q.turn/q.length*Math.PI/180*(u-s)/DS;s=u;if(u>=q.e-1e-9&&n<nS-1)n++;else if(u>=q.e-1e-9)break}}}const kr=kk;
 // a row of humps (course field "humps") keeps its full height: take it out before the smoothing and put it back after
 const hm=new Float64Array(N);for(const f of J.humps||[])for(let i=0;i<N;i++){const s=(i+.5)*DS;if(s>f.start&&s<f.start+f.count*f.spacing)hm[i]=Math.PI*f.height/f.spacing*Math.sin(2*Math.PI*(s-f.start)/f.spacing)}for(let i=0;i<N;i++)gg[i]-=hm[i];
 kk=blur(blur(kk,6),5);gg=J.terrain?blur(blur(gg,4),3):blur(blur(gg,14),12);bb=blur(bb,3);sg=blur(sg,2);for(let i=0;i<N;i++)gg[i]+=bb[i]+sg[i]+hm[i];let tk=0,tg=0;for(let i=0;i<N;i++){tk+=kk[i]*DS;tg+=gg[i]}const full=Math.round(tk/(2*Math.PI))*2*Math.PI;for(let i=0;i<N;i++){kk[i]+=(full-tk)/LEN;gg[i]-=tg/N}
 const P=[];{let x=0,y=0,z=0,h=0,b=0;for(let i=0;i<N;i++){P.push({x,y,z,h,b,g:gg[i],k:kk[i]});b+=bb[i]*DS;h+=kk[i]*DS;y+=gg[i]*DS;x+=Math.sin(h)*DS;z+=Math.cos(h)*DS}for(let i=0;i<N;i++){P[i].x-=x*i/N;P[i].z-=z*i/N;P[i].y-=y*i/N}
  // a mapped course: easing the bends pulls the lane off its true place bit by bit, so ease it back over long stretches
  if(J.terrain){const X=new Float64Array(N),Z=new Float64Array(N);let x=0,z=0,h=0;for(let i=0;i<N;i++){X[i]=x;Z[i]=z;const d=kr[i]*DS;h+=d/2;x+=Math.sin(h)*DS;z+=Math.cos(h)*DS;h+=d/2}
   for(const w of[70,45]){const ex=blur(blur(X.map((v,i)=>v-x*i/N-P[i].x),w),w*.6),ez=blur(blur(Z.map((v,i)=>v-z*i/N-P[i].z),w),w*.6);for(let i=0;i<N;i++){P[i].x+=ex[i];P[i].z+=ez[i]}}}
  for(let i=0;i<N;i++){const a=P[i],b=P[(i+1)%N];a.h=Math.atan2(b.x-a.x,b.z-a.z)}}
 const at=s=>{const u=wrap(s)/DS,i=Math.floor(u)%N,t=u-Math.floor(u),a=P[i],b=P[(i+1)%N];let dh=b.h-a.h;if(dh>Math.PI)dh-=2*Math.PI;else if(dh<-Math.PI)dh+=2*Math.PI;return{x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t),z:lerp(a.z,b.z,t),h:a.h+dh*t,g:lerp(a.g,b.g,t),k:lerp(a.k,b.k,t)}};
 // which other part of the lap runs close to a point?
 const H=new Map,key=(x,z)=>Math.floor(x/8)*4096+Math.floor(z/8);P.forEach((p,i)=>{if(i%2)return;const k=key(p.x,p.z);H.has(k)?H.get(k).push(i):H.set(k,[i])});
 // real ground: a height grid measured from a map (course field "terrain"). The lane's first point sits at 0,0 and heads along +z
 const TR=J.terrain||null,tr0=(x,z)=>{const u=clamp((x-TR.x0)/TR.step,0,TR.nx-1.001),v=clamp((z-TR.z0)/TR.step,0,TR.nz-1.001),i=u|0,j=v|0,s=u-i,t=v-j,c=j*TR.nx+i,h=TR.h;return lerp(lerp(h[c],h[c+1],s),lerp(h[c+TR.nx],h[c+TR.nx+1],s),t)},trz=TR?tr0(0,0):0,tr=TR?(x,z)=>tr0(x,z)-trz:null;
 // parts of the lap that stand on scaffolding, clear of the ground: bridges over another part of the lap (section field "over") and steps up to them
 const UP=new Uint8Array(N);{const id={};SEC.forEach(q=>id[q.id]=q);for(let i=0;i<N;i++){const q=SEC[secAt((i+.5)*DS)],p=P[i];if(q.over||tr&&(q.surface==='boards'||q.surface==='steps')&&p.y-tr(p.x,p.z)>.8)UP[i]=1}}
 const up=s=>UP[Math.floor(wrap(s)/DS)%N];
 // near() counts every lane. With G set it leaves out lanes on scaffolding, for shaping the ground
 const near=(x,z,s=null,skip=14,R=2,G=0)=>{let m=99;for(let a=-R;a<=R;a++)for(let b=-R;b<=R;b++){const l=H.get(key(x+a*8,z+b*8));if(l)for(const i of l){if(G&&UP[i])continue;if(s!==null){let e=Math.abs(i*DS-wrap(s));e=Math.min(e,LEN-e);if(e<skip)continue}const q=Math.hypot(P[i].x-x,P[i].z-z);if(q<m)m=q}}return m};
 // the hill: a height grid drawn from the lane heights, easing down to a flat plain outside
 const CS=2.5,MG=TR?210:150,xs=P.map(p=>p.x),zs=P.map(p=>p.z),x0=Math.min(...xs)-MG,z0=Math.min(...zs)-MG,nx=Math.ceil((Math.max(...xs)+MG-x0)/CS)+1,nz=Math.ceil((Math.max(...zs)+MG-z0)/CS)+1,ymin=TR?Math.min(TR.h.reduce((a,b)=>Math.min(a,b),1e9)-trz,P.reduce((a,p)=>Math.min(a,p.y-p.b),1e9))-1:Math.min(...P.map(p=>p.y-p.b))-4,Hy=new Float32Array(nx*nz);
 {const pts=P.filter((_,i)=>i%8===0&&!UP[i]),F=4,cx=Math.ceil(nx/F)+2,cz=Math.ceil(nz/F)+2,co=new Float32Array(cx*cz);if(tr)P.forEach((p,i)=>{if(i%8||UP[i])return;p.e=p.y-p.b-tr(p.x,p.z);
   // beside a lane that tips sideways the hill tips with it, out to 14 m, where the map's grid is too smooth to show it
   const c=mix((i+.5)*DS,q=>Math.tan((q.camber||0)*Math.PI/180),7),a=Math.cos(p.h),b=-Math.sin(p.h),n=(tr(p.x+a*6,p.z+b*6)-tr(p.x-a*6,p.z-b*6))/12;p.c=Math.abs(c)>.03&&c*(c-n)>0?c-n:0});const x9=x0+(nx-1)*CS,z9=z0+(nz-1)*CS;
  const idw=tr?(x,z)=>{let w=0,y=0,m=1e9;for(const p of pts){const q=(p.x-x)**2+(p.z-z)**2,k=1/((q+6)*(q+6));w+=k;y+=k*(p.c?p.e+p.c*clamp((x-p.x)*Math.cos(p.h)-(z-p.z)*Math.sin(p.h),-14,14):p.e);if(q<m)m=q}return lerp(ymin,tr(x,z)+y/w*(1-ss(10,45,Math.sqrt(m))),ss(4,70,Math.min(x-x0,x9-x,z-z0,z9-z)))}:(x,z)=>{let w=0,y=0,m=1e9;for(const p of pts){const q=(p.x-x)**2+(p.z-z)**2,k=1/((q+6)*(q+6));w+=k;y+=k*(p.y-p.b);if(q<m)m=q}return lerp(y/w,ymin,ss(35,140,Math.sqrt(m)))};
  for(let j=0;j<cz;j++)for(let i=0;i<cx;i++)co[j*cx+i]=idw(x0+i*F*CS,z0+j*F*CS);
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=x0+i*CS,z=z0+j*CS,u=i/F,v=j/F,a=u|0,b=v|0,s=u-a,t=v-b,c=b*cx+a;Hy[j*nx+i]=near(x,z,null,0,2,1)<17?idw(x,z):lerp(lerp(co[c],co[c+1],s),lerp(co[c+cx],co[c+cx+1],s),t)}}
 // small shapes the map's height grid is too coarse for (course field "shapes"): a level strip beside the lane, or a steep bank rising from it
 for(const f of J.shapes||[]){const sp=q=>SEC.find(z=>z.id===q[0]).s+q[1],a=sp(f.at),b=sp(f.to),sd=f.side==='left'?1:-1,W=new Map;
  for(let s=a;s<=b;s+=1){const p=at(s),hw=SEC[secAt(s)].width/2,e=ss(0,10,Math.min(s-a,b-s)+.01),wd=f.kind==='bank'?f.w+32:f.w;for(let d=0;d<=wd;d+=1.2){const D=sd*(hw+f.off+d),i=Math.round((p.x+Math.cos(p.h)*D-x0)/CS),j=Math.round((p.z-Math.sin(p.h)*D-z0)/CS),c=j*nx+i;if(i<0||j<0||i>=nx||j>=nz)continue;const q=W.get(c);if(!q||q[0]>d)W.set(c,[d,p.y,e,s])}}
  for(const[c,[d,y,e,s]]of W){const x=x0+(c%nx)*CS,z=z0+Math.floor(c/nx)*CS,k=e*ss(5,10,near(x,z,s,26,2,1));Hy[c]=f.kind==='bank'?Math.max(Hy[c],lerp(Hy[c],y+f.rise*ss(0,f.w,d)*(1-ss(f.w+2,f.w+32,d)),k)):lerp(Hy[c],y+(f.rise||0),k)}}
 // a railway in a cutting, straight through the middles of two named bridges
 let rail=null;if(J.railway){const RL=J.railway.line,m=(id,i)=>{const q=SEC.find(q=>q.id===id),p=at((q.s+q.e)/2);return RL?{x:RL[i][0],z:RL[i][1],y:p.y}:p},a=m(J.railway.from,0),b=m(J.railway.to,1),L=Math.hypot(b.x-a.x,b.z-a.z),ux=(b.x-a.x)/L,uz=(b.z-a.z)/L;rail={x:a.x,z:a.z,ux,uz,L,y:t=>lerp(a.y,b.y,clamp(t/L,-.25,1.25))-J.railway.depth,off:(x,z)=>Math.abs((x-a.x)*uz-(z-a.z)*ux)};
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=x0+i*CS,z=z0+j*CS,o=rail.off(x,z);if(o<10){const f=rail.y((x-a.x)*ux+(z-a.z)*uz),c=j*nx+i;Hy[c]=Math.min(Hy[c],lerp(f,Hy[c],ss(3.6,9.5,o)))}}}
 const hill=(x,z)=>{const u=clamp((x-x0)/CS,0,nx-1.01),v=clamp((z-z0)/CS,0,nz-1.01),i=u|0,j=v|0,s=u-i,t=v-j,c=j*nx+i;return lerp(lerp(Hy[c],Hy[c+1],s),lerp(Hy[c+nx],Hy[c+nx+1],s),t)};
 C={J,cond,clog:1,setCond,SEC,LEN,secAt,at,wrap,near,up,tr,hill,grid:{CS,x0,z0,nx,nz,Hy,ymin},P,rail};
 const half=s=>mix(s,q=>q.width/2);
 // rows of humps (course field "rolls": pairs of section ids): how much of one this is, 0 to 1, and how far the lane stands above its own average there
 C.CHOICE=(J.choice||[]).map(q=>({s:SEC.find(z=>z.id===q.from).s,e:SEC.find(z=>z.id===q.to).e,run:q.run??.5}));
 C.ROLL=(J.rolls||[]).map(([a,b])=>({s:SEC.find(q=>q.id===a).s,e:SEC.find(q=>q.id===b).e}));
 C.wave=s=>{s=wrap(s);let m=0;for(const r of C.ROLL)if(s>r.s&&s<r.e)m=Math.max(m,ss(0,6,Math.min(s-r.s,r.e-s)));return m};
 C.mean=s=>{let y=0;for(let i=-10;i<=10;i+=2)y+=at(s+i).y;return y/11};
 const deck=s=>mix(s,q=>q.surface==='boards'?1:0,1.2);
 const stone=(s,d)=>mix(s+fbm(s*.7,d)*1.2,q=>q.S.stone||0,2.5)*(1-ss(half(s)-.28,half(s),Math.abs(d)+.12*vn(s*1.7,d*2)));
 const road=(s,d)=>mix(s+vn(s*.7,d),q=>q.S.road||0,2.5)*(1-ss(half(s)-.35,half(s)-.1,Math.abs(d)+.10*vn(s*1.1,d*2))),sand=s=>mix(s,q=>q.S.sand||0,5);
 // deep loose sand, 0 to 1. A slow front wheel sinks and drags; a fast one floats over the top
 const deep=s=>mix(s,q=>q.S.sand&&q.S.bog?1:0,4),sink=(s,v)=>1+deep(s)*(1.05*(1-ss(2,6.2,v))+.5);
 const camber=s=>mix(s,q=>Math.tan((q.camber||0)*Math.PI/180),J.terrain?7:11),slick=s=>mix(s,q=>q.S.slick||0,6),bog=s=>mix(s,q=>q.S.bog||0,7);
 // ruts: four lines that wander and cross. One is packed and quick, the others are deep and wet. The good one moves each lap (section field "ruts", 0 to 1)
 const RW={dry:[.7,.8],damp:[1,1],wet:[1.2,.95],frozen:[.95,1.35],snow:[.9,1.1]},rutsAt=s=>mix(s,q=>q.ruts||0,5),RB=[-1.25,-.42,.42,1.25];let lap=0;
 const rutL=(i,u,z)=>RB[i]+.44*Math.sin(u/(8.2+i*.9)+i*2.4+z*1.7),rutD=(i,s)=>{const q=SEC[secAt(s)],u=wrap(s)-q.zs,v=rutL(i,u,q.z);if(u<6&&u>=0){const p=SEC[(secAt(q.zs+.01)+nS-1)%nS];if(p.z!==q.z&&p.ruts)return lerp(rutL(i,u+p.ze-p.zs,p.z),v,ss(0,6,u))}return v},bestRut=s=>{const q=SEC[secAt(s)],x=Math.sin((q.z+1)*37.1+lap*17.3)*9871.3;return Math.floor((x-Math.floor(x))*4)};
 const rutDepth=()=>RW[C.cond][0]*Math.min(1.5,.85+.2*lap);
 const line=s=>{const q=SEC[secAt(s)],f=q.firmLine;if(q.ruts)return rutD(bestRut(s),s);return f?f.amp*Math.sin((wrap(s)-q.zs)/f.wave)*ss(0,6,wrap(s)-q.zs)*ss(0,6,q.ze-wrap(s)):0};
 const firm=(s,d)=>{const q=SEC[secAt(s)];return q.ruts?1-ss(.13,.34,Math.abs(d-line(s))):q.firmLine?1-ss(.24,.62,Math.abs(d-line(s))):0};
 const plain=s=>mix(s,q=>q.S.mud||0,6),bankAt=s=>mix(s,q=>q.bank||0,14);
 // riders wear one narrow dirt line through a grass field
 const worn=(s,d)=>1-ss(.22,.62,Math.abs(d-.55*Math.sin(wrap(s)/19)-.25*vn(s*.09,3))+.14*vn(s*1.3,d*3));
 const mudAt=(s,d)=>{const hw=half(s),a=Math.abs(d);if(d>hw-1.8&&d<hw+2.6&&C.pitZone&&C.pitZone(s))return .45+.4*vn(s*.6,d*.9);const e=1-ss(hw-.4,hw+.15,a+.2*fbm(s,d));return clamp(Math.max(slick(s)*(.80-.6*firm(s,d))*(1-ss(hw-.35,hw,a))*(.55+.6*ss(-.4,.5,fbm(s*.5,d*1.1))),bog(s)*e*(1-(rutsAt(s)>.3?.2:.45)*firm(s,d)),plain(s)*e*Math.max(worn(s,d)*.85,ss(.25,.95,.2+fbm(s*.35,d*.9)*.8)),stone(s,d)*.55*ss(.35,.9,fbm(s*.4+7,d*1.1)),road(s,d)*.5*ss(.45,.95,fbm(s*.3+3,d*.9))))+wetRut(s,d)};
 // 0 = hard and fast, 1 = deep and soft. Rain and snow soften everything, frost sets it hard
 const soft=s=>clamp(mix(s,q=>q.S.bog?(q.S.sand?.6:.85):q.S.slick?.5:q.S.stone||q.S.road?.08:q.S.sand?.3:.5,6)*({dry:.72,damp:1,wet:1.3,frozen:.4,snow:1.15})[C.cond]+({dry:-.05,damp:0,wet:.08,frozen:0,snow:.1})[C.cond]);
 // water standing in the deep ruts
 const wetRut=(s,d)=>{const r=rutsAt(s);if(r<.1||C.cond==='frozen'||deep(s)>.3)return 0;const b=bestRut(s);let m=0;for(let i=0;i<4;i++)if(i!==b)m=Math.max(m,1-ss(.05,.16,Math.abs(d-rutD(i,s))));return m*r*.6*ss(-.5,.1,vn(s*.35,b*3+7))};
 // marks riders leave: a map of the whole lane, 128 cells across and about 11 cm long, kept until the race restarts.
 // Four numbers a cell, 0 to 255: wheel ruts, divots from feet and falls, skid marks, and one spare. The lane is folded into 16 columns so it also fits one picture
 const MS=2048,MW=128,ML=.0525,MR=LEN/(16*MS-8),MD=new Uint8Array(MS*MS*4),marks={data:MD,size:MS,ML,MR,dirty:[],all:true};
 const mcell=(s,d)=>{const r=Math.floor(wrap(s)/MR),c=Math.floor(d/ML+64);return c<0||c>=MW?-1:((r%MS)*MS+(r/MS|0)*MW+c)*4};
 const markAt=(s,d,ch=0)=>{const i=mcell(s,d);return i<0?0:MD[i+ch]/255};
 const stamp=(s,d,rs,rd,ch,a)=>{const n=Math.ceil(rs/MR),m=Math.ceil(rd/ML);for(let j=-n;j<=n;j++){let lo=-1,hi=0;for(let i=-m;i<=m;i++){const e=Math.hypot(j*MR/rs,i*ML/rd);if(e>=1)continue;const c=mcell(s+j*MR,d+i*ML);if(c<0)continue;MD[c+ch]+=(255-MD[c+ch])*a*(1-e*e*.8);if(lo<0)lo=c;hi=c}if(lo>=0&&!marks.all)marks.dirty.push(lo,hi-lo+4)}if(marks.dirty.length>6000){marks.dirty.length=0;marks.all=true}};
 const clearMarks=()=>{MD.fill(0);marks.dirty.length=0;marks.all=true};
 // how easily this ground takes a mark
 const gives=s=>Math.max(soft(s),C.cond==='snow'?.55:0)*(1-deck(s));
 const RUTS=[0,-.55,.6,-1.15,1.2];
 // height of the ground above the lane's centre height; past the tape it joins the hill
 const lift=(s,d)=>{s=wrap(s);const a=Math.abs(d),hw=half(s),c=Math.max(stone(s,d),road(s,d));let z=camber(s)*d+c*.05*(1-(d/hw)**2);
  z+=(1-c)*.05*fbm(s*.5,d*.5)*(a>1.6?1:.6);const b=Math.max(bog(s),(1-c)*plain(s)*.8)*(1-ss(hw-.55,hw,a));const rs=rutsAt(s);if(rs>.02){const dp=deep(s);let r=0;for(let i=0;i<4;i++){const e=Math.abs(d-rutD(i,s));r-=(.125-.035*dp)*Math.exp(-((e/(.12+.05*dp))**2))-.045*Math.exp(-(((e-.25-.06*dp)/.1)**2))}z+=rs*rutDepth()*r*(1-ss(hw-.2,hw+.1,a))}
  if(a<hw+.2){const w=markAt(s,d),v=markAt(s,d,1);if(w+v>.02)z-=(.075*w+.05*v)*Math.min(1,gives(s)*1.6)}
  if(b>0){let r=0;if(rs<.5)for(let i=0;i<5;i++){const q=(d-RUTS[i]-.12*Math.sin(s*.4+i*2))/.09;r-=.055*Math.exp(-q*q)}r-=bog(s)*.04*firm(s,d);z+=b*(r+.02*vn(s*4,d*6))}
  for(const q of C.ditches)if(Math.abs(s-q.s)<q.w)z-=q.h*(.5+.5*Math.cos(Math.PI*(s-q.s)/q.w))*(1-ss(hw+2,hw+5,a));
  if(a>hw+.1){const p=at(s),t=hill(p.x+Math.cos(p.h)*d,p.z-Math.sin(p.h)*d)-p.y;z=lerp(z,t+.05,ss(hw+.1,hw+3-2.5*deck(s),a));const b=bankAt(s);if(b>.02)z+=b*(1+.3*fbm(s*.13,d>0?2:7))*ss(hw+.35,hw+2.3,a)*(1-ss(hw+3.4,hw+6.5,a))+b*.09*fbm(s*.9,d*1.3)*ss(hw+.4,hw+1,a)}return z};
 const wear=q=>(q.gripWearPerLap||0)*lap;C.setLap=l=>lap=Math.max(0,l);
 const gripAt=(s,d)=>{const f=firm(s,d);let g=mix(s,q=>lerp(q.S.grip,q.S.firm,f)-wear(q),5);if(slick(s)+bog(s)<.4)g-=stone(s,d)>.5?.13*ss(.7,1.6,Math.abs(d))+.10*mudAt(s,d):.10*mudAt(s,d);const w=markAt(s,d);if(w>.05)g-=.05*w*soft(s)*(1-bog(s));return clamp(g,.1,.95)};
 const roll=(s,d)=>mix(s,q=>q.S.roll,5)*(1-.4*firm(s,d))*(1+markAt(s,d)*soft(s)*lerp(.28,-.12,bog(s)));
 C.planks=[];C.pits=[];C.ditches=[];for(const q of SEC)for(const f of q.features||[]){if(f.type==='planks')for(let i=0;i<(f.count||2);i++)C.planks.push(q.s+f.at+i*(f.spacing||f.gap||6));if(f.type==='ditch')C.ditches.push({s:q.s+f.at+f.length/2,w:f.length/2+.35,h:f.depth});if(f.type==='bump')C.ditches.push({s:q.s+f.at,w:1.6,h:-(f.height||.35),bump:1});if(f.type==='pit')C.pits.push([q.s+f.at,q.s+f.at+f.length])}
 const F=J.finish,fs=F?SEC.find(q=>q.id===F.section).s+F.at:0;C.start=fs;
 C.pitAt=(s,d)=>{const w=wrap(s);return C.pits.some(([a,b])=>w>a&&w<b)&&d>half(s)-1.7};
 C.box=(P,k)=>P[0]+18+(k%5)*10;C.pitZone=(s,m=0)=>{const w=wrap(s);return C.pits.some(([a,b])=>w>a-m&&w<b+m)};
 // how far the tape gives when you lean on it, in metres. Walls, houses, barriers and bridges don't
 // flights of steps going up: where the first step is, and where they end
 const stairs=SEC.filter((q,i)=>q.surface==='steps'&&q.grade>0&&SEC[(i+nS-1)%nS].surface!=='steps').map(q=>{let e=q.e;for(const r of SEC)if(r.surface==='steps'&&Math.abs(r.s-e)<1e-6)e=r.e;return{s:q.s+((q.features||[]).find(f=>f.type==='stairs')?.at||0),e}});
 const slack=s=>mix(s,q=>q.houses||q.wall||q.castle||(q.pave||0)>.5||q.surface==='boards'||q.surface==='steps'||(q.features||[]).some(f=>/bridge|tunnel|stairs/.test(f.type))?0:.32,3);
 return Object.assign(C,{slack,deep,sink,dune:s=>mix(s,q=>q.dune||0,8),heath:s=>mix(s,q=>q.heath||0,8),marks,markAt,stamp,clearMarks,gives,deck,pave:s=>mix(s,q=>q.pave||0,3),trees:s=>mix(s,q=>q.trees||0,6),leaves:s=>mix(s,q=>q.leaves||0,6),gritty:s=>mix(s,q=>q.surface==='gravel'?1:0,3),light:s=>mix(s,q=>q.light??1,8),
  // running up stairs costs far less than running up a slope that steep
  stairs,runG:s=>at(s).g*(SEC[secAt(s)].surface==='steps'?.35:1),soft,rutsAt,rutD,bestRut,rutDepth,rutWild:()=>RW[C.cond][1],bankAt,stone,road,sand,camber,slick,bog,line,firm,mudAt,lift,gripAt,roll,half,runAt:s=>mix(s,q=>q.S.run*(q.foot||1),5),crowd:s=>mix(s,q=>q.crowd??.12)})}
const WHEEL=.345;
/* ---------- one rider, one small time step ---------- */
// what bike parts or rider training could change later
export const KIT={mass:80,grip:1,roll:1,drag:.24,power:1};
export const RACE={assist:0,tank:1,ruts:1,G:[1.15,.95,3.9,3.1,.5]};  // ruts: how hard they are to balance in. .5 forgiving, 1 normal, 1.5 hard
//  // tank: how fast race energy drains, set from the race distance
const HOP=3.05;
/* ---------- tyres ---------- */
// each set is [on hard ground, on soft ground, in deep sand]. grip and roll multiply the surface's own numbers; clog is how fast mud sticks
export const TYRES={file:{n:'File tread',grip:[1.05,.80,1.02],roll:[.78,1.12,.88],clog:1.1},all:{n:'All-round',grip:[1,1,1],roll:[1,1,1],clog:1},mud:{n:'Mud',grip:[.92,1.17,1],roll:[1.32,.88,1.12],clog:.75}};
export const PRESSURE={low:{n:'Low',bar:1.2,grip:[1.03,1.05,1.07],roll:[1.12,.97,.84],risk:1},mid:{n:'Medium',bar:1.5,grip:[1,1,1],roll:[1,1,1],risk:.12},high:{n:'High',bar:1.9,grip:[.96,.95,.92],roll:[.92,1.05,1.2],risk:.02}};
export const setup=(tyre='all',psi='mid')=>({tyre,psi});
const TG=[1,1];
// how this bike's tyres suit the ground at s: fills TG with [grip, rolling] multipliers
function tyres(C,o,s){const x=C.soft(s),y=C.deep(s),m3=q=>lerp(lerp(q[0],q[1],x),q[2],y),a=TYRES[o.tyres?.tyre]||TYRES.all,b=PRESSURE[o.tyres?.psi]||PRESSURE.mid;TG[0]=m3(a.grip)*m3(b.grip)*(o.flat?.9:1);TG[1]=m3(a.roll)*m3(b.roll)*(o.flat?1.35:1);return TG}
// a hard knock can pinch the tyre against the rim, most of all when it is soft
function knock(o,p){if(o.flat||o.fin)return;o.kn=(o.kn||0)+1;const r=Math.sin(o.kn*12.9898+o.k*78.233+(o.ai?.seed||0)*3.1+o.t)*43758.5453;if(r-Math.floor(r)<p*(PRESSURE[o.tyres?.psi]||PRESSURE.mid).risk){o.flat=1;o.pop=1;o.note='Puncture! Get to the pits'}}
/* ---------- crashes ---------- */
// kind: 'slide' = the wheels wash out in a bend, 'over' = over the bars, 'tape' = into the fence. side: +1 falls left, -1 falls right
export const DOWN={slide:1.7,over:2.3,tape:1.6};
export function crash(o,kind,side){if(o.down>0||o.fin||o.t<(o.safe||0))return false;o.kind=kind;o.side=side||1;o.down=DOWN[kind];o.tr=o.down+.15;o.on=false;o.air=0;o.vz=0;o.wash=0;o.pitT=0;o.falls=(o.falls||0)+1;o.dirt=Math.min(1,(o.dirt||0)+.18);o.E=Math.max(0,o.E-1.5);o.B=Math.max(0,o.B-15);o.hit=1;if(kind!=='slide')o.v*=.45;return true}
/* ---------- riding in a rut ---------- */
// The rut steers the bike, so your steering becomes balance. o.bal is how far you have tipped: +1 left, -1 right, and at 1 you catch the edge.
// Tipping left? Push right. Tipping right? Push left. Speed and steady pedalling settle it; sprinting, braking and going slowly make it worse. Hop to get out.
function rut(C,o,inp,dt){const st=C.rutsAt(o.s);if(!o.on||o.down>0||o.fin){o.rut=-1;o.bal=0;o.bv=0;return}
 if(!(o.rut>=0)){o.bal=0;o.bv=0;if(st>.5&&!(o.air>0)&&o.v>1&&!(o.t<o.rutT))for(let i=0;i<4;i++)if(Math.abs(o.d-C.rutD(i,o.s))<.2&&Math.abs(o.h)<.42){o.rut=i;o.bal=clamp(o.h*.6,-.25,.25);o.bv=0;o.inRut=1;break}
  if(st>.3&&!(o.air>0)&&!(o.t<o.rutT)){let b=0,m=9;for(let i=0;i<4;i++){const e=C.rutD(i,o.s)-o.d;if(Math.abs(e)<m){m=Math.abs(e);b=e}}if(m<.6)o.d+=Math.sign(b)*Math.min(m,.75*st*dt)}return}
 if(o.air>0||st<.35){if(o.air>0){o.h=clamp(inp.steer*.42,-.5,.5);o.rutT=o.t+.75}o.rut=-1;return}
 // where two ruts cross, steering picks the one you come out in
 for(let j=0;j<4;j++)if(j!==o.rut&&Math.abs(C.rutD(j,o.s)-C.rutD(o.rut,o.s))<.09){const w=(C.rutD(j,o.s+1.5)-C.rutD(o.rut,o.s+1.5))*inp.steer;if(w>.02&&Math.abs(inp.steer)>.5&&!(o.t<o.xT)){o.rut=j;o.xT=o.t+.6;break}}
 const D=o.k?1:RACE.ruts,dp=C.deep(o.s),wild=D*C.rutWild()*(.8+.2*C.rutDepth())*(1-.25*dp),calm=clamp(lerp(1.5-.085*o.v,1.95-.2*o.v,dp),.5,1.6),rush=(inp.sprint?lerp(1.5,.72,dp):inp.pedal>.1?1:1.15)*(1+.5*inp.brake),n=1.1*vn(o.t*1.1,o.k*5.3+2)+.5*vn(o.t*3.7,o.k*3.1+9);
 const S1=1.5,bend=(C.rutD(o.rut,o.s+S1)-2*C.rutD(o.rut,o.s)+C.rutD(o.rut,o.s-S1))/(S1*S1)*o.v*o.v;
 // the rut keeps throwing you one way, then the other
 if(!(o.t<o.kick)){const u=vn(o.t*7.7,o.k*2.3+1);o.kick=o.t+.75+.55*Math.abs(vn(o.t*3.1,4))*2;o.kd=-(o.kd||Math.sign(u)||1);if(Math.abs(u)>.45)o.kd=-o.kd;o.bv+=o.kd*RACE.G[4]*wild*(.7+.5*Math.abs(u))}
 o.bv+=dt*(RACE.G[0]*wild*calm*rush*o.bal+RACE.G[1]*wild*rush*n-bend*.35*wild+RACE.G[2]*inp.steer-RACE.G[3]*o.bv);o.bal+=o.bv*dt;
 if(Math.abs(o.bal)>=1){const sd=Math.sign(o.bal);if(o.t<o.dabT||o.v>11.5&&D>=1)crash(o,'slide',sd);else{o.v*=D<1?.7:.5;o.bal=sd*.2;o.bv=0;o.dabT=o.t+(D<1?1.2:D>1?3.5:2.4);o.dab=1;o.dabs=(o.dabs||0)+1}}}
/* ---------- what speed would you hold here? Used for the speedo and by the rivals ---------- */
export function runSpeed(C,o,s=o.s){const t=o.E<=0?.62:o.E<20?.88:1;return Math.max(.4,3.25*(1-1.55*C.runG(s))*C.runAt(s)*t*o.str)}
export function rideSpeed(C,o,s=o.s,d=o.d,spareN=0,pw=1){const K=o.kit||KIT,md=o.dirt||0,M=K.mass+5*md,g=C.at(s).g,[tg,tr]=tyres(C,o,s),mu=C.gripAt(s,d)*K.grip*tg*(1-.08*md),R=M*gv*Math.sin(Math.atan(g)),R1=M*gv*C.roll(s,d)*K.roll*tr*(1+.35*md),dp=C.deep(s),W=500*pw*K.power*(o.E<=0?.62:o.E<20?.88:1)*o.str,L=mu*M*gv*.68;
 const spare=v=>{let F=Math.min(330,W/Math.max(v,.9));if(F>L)F=L*.86;return F-R-R1*(dp>.01?C.sink(s,v):1)-K.drag*v*v};let a=1,b=16;if(spare(1)<=spareN){const c=o.on&&dp>.3?Math.min(o.v*.92,7):0;if(c<2.4||spare(c)<=spareN)return 0;a=c}for(let i=0;i<9;i++){const m=(a+b)/2;spare(m)>0?a=m:b=m}return a}
// Riders are solid: each is a box LONG by WIDE. Nose to tail, the one behind is held up. Side by side, both lean off each other, smoothly
export const LONG=1.78,WIDE=.54;
// slipstream: tucked in close behind another rider at speed, the air in front of you is already moving. o.dr is how sheltered you are, 0 to 1.
// It builds in about half a second and lingers a moment after you pull out, which gives a small slingshot. Nothing happens when slow or on foot
export const DRAFT={from:5.5,full:7.5,drag:.62,save:.38,reach:6.5};
export function drafts(riders,dt){for(const o of riders){let b=0;if(o.on&&!(o.down>0)&&!(o.pitT>0)&&o.v>DRAFT.from)for(const q of riders){const g=q.s-o.s;if(q===o||g<.9||g>DRAFT.reach||!q.on||q.down>0||q.pitT>0||q.v<DRAFT.from*.9)continue;b=Math.max(b,(1-ss(2.6,DRAFT.reach,g))*(1-ss(.4,1.05,Math.abs(q.d-o.d))))}b*=ss(DRAFT.from,DRAFT.full,o.v);o.dr=(o.dr||0)+(b-(o.dr||0))*Math.min(1,dt*(b>(o.dr||0)?3:o.v>DRAFT.from?1.1:6))}}
export function contacts(riders,dt,C){const n=riders.length;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const a=riders[i],b=riders[j];if(a.pitT>0||b.pitT>0)continue;const f=a.s>=b.s?a:b,r=f===a?b:a,gap=f.s-r.s;if(gap>LONG+.5)continue;const dd=f.d-r.d,w=Math.abs(dd),lie=f.down>0||r.down>0;
  // the rider behind matches the pace of the wheel in front before touching it
  if(gap>LONG*.62){if(w<WIDE*.8&&r.v>f.v){
    if(f.down>0&&r.on&&!(r.air>.2)&&r.v>f.v+3&&gap<LONG&&w<.42){crash(r,'over',dd>0?1:-1);continue}
    const room=gap-LONG;r.v=room<=0?Math.min(r.v,Math.max(f.v-.25,.5)):Math.min(r.v,f.v+room*5)}
   if(gap<LONG&&w<WIDE*.8&&!lie){const e=(LONG-gap)*Math.min(1,dt*6);r.s-=Math.min(e*.7,r.v*dt*.8);f.s+=e*.3}continue}
  // shoulder to shoulder
  const over=WIDE-w;if(over<=0)continue;const sd=w>.02?Math.sign(dd):(f.k%2?1:-1),e=Math.min(over*dt*(lie?4:9),dt*1.6),lf=lie&&f.down>0?0:.5,lr=lie&&r.down>0?0:.5,t=lf+lr||1;
  let mf=e*lf/t,mr=e*lr/t;if(C){const x=C.half(f.s)-sd*f.d,y=C.half(r.s)+sd*r.d;if(x<mf){mr+=mf-Math.max(0,x);mf=Math.max(0,x)}else if(y<mr){mf+=mr-Math.max(0,y);mr=Math.max(0,y)}}
  f.d+=sd*mf;r.d-=sd*mr;if(f.rut>=0&&over>.12&&!(f.air>0)){f.bv+=sd*dt*2}if(r.rut>=0&&over>.12&&!(r.air>0)){r.bv-=sd*dt*2}
  // they cannot stay on the same spot: the one behind drops back
  if(over>.2)r.v*=1-Math.min(.5,dt*2.2);a.rub=b.rub=.2;f.bump=Math.max(f.bump||0,over);r.bump=Math.max(r.bump||0,over)}}
const gv=9.81;
// The player steers for real: heading only changes when they turn. RACE.assist (0 to 1) blends in help that follows the lane. Rivals always follow it
export const helped=o=>o.k||o.fin?1:RACE.assist;
// how fast full steering turns you, in radians a second: what the tyres can hold, and a little more
// how much of the full lean shows: next to none at walking pace, and never more than about a third, so the front wheel is seen to steer
const leanK=v=>{const k=lerp(.05,1,ss(4,8.5,v));return k<.26?k:.26+(k-.26)*.12};
export const turnRate=(o,mu)=>o.on?clamp(mu*gv*.9/Math.max(o.v,1),lerp(1.15,.3,ss(2,5,o.v)),lerp(1.8,1.5,ss(2.5,4.5,o.v))):1.6;
// seated power in sand: big gear, weight back, so the wheels float instead of digging in
export const SAND_POWER=920;
// an attack: a few seconds of everything you have. It costs a lot, and you can't go again until the legs come back
// standing up on a climb: more weight and more push through the pedals than sitting
export const CLIMB={push:110,grip:.12};
export const ATTACK={time:4,rest:10,power:1.62,race:5.5,burst:20,tap:.36};
export const canAttack=o=>o.on&&!(o.atk>0)&&!(o.atkW>0)&&o.E>8&&!(o.down>0)&&!o.fin&&o.tr<=0;
// two quick taps start it. d remembers the taps; down = button held now, t = time in seconds. A slow tap, a long press or steady tapping does not count
export function doubleTap(d,down,t){let hit=false;if(down&&!d.was){hit=d.up!==undefined&&d.len<ATTACK.tap&&t-d.up<ATTACK.tap;d.at=t;d.used=hit}else if(!down&&d.was){d.len=t-d.at;d.up=d.used?undefined:t}d.was=down;return hit}
// how fast the legs turn over for a running speed: they stop when you stop
export const runRate=v=>Math.min(5+1.75*v,5.2*v);
export function step(C,o,inp,dt){
 const{at,secAt,gripAt,roll,runAt,stone:cob,lift,half,mudAt}=C;
 o.t=(o.t||0)+dt;const K=o.kit||KIT,md=o.dirt||0,MASS=K.mass+5*md,ek=RACE.tank,air=o.air>0,p=at(o.s),si=secAt(o.s);if(si!==o.sec){if(C.SEC[si].z!==C.SEC[o.sec].z){o.B=Math.min(100,o.B+75);o.newSec=1}o.sec=si}
 const g=p.g,[tg,trl]=tyres(C,o,o.s),gr=gripAt(o.s,o.d)*K.grip*tg*(1-.08*md),mu=gr;o.grip=gr;const dp=o.on?C.deep(o.s):0,sa=o.on?C.sand(o.s):0;let pw=inp.pedal,sp=inp.sprint&&o.B>1&&o.E>1;o.tr=Math.max(0,o.tr-dt);if(o.tr>0){pw=0;sp=false}
 if(inp.attack&&canAttack(o)){o.atk=ATTACK.time;o.atkN=(o.atkN||0)+1;o.atkNew=1}
 let at_=o.atk>0;if(at_){o.atk-=dt;if(!o.on||o.down>0||o.E<=1)o.atk=0;if(o.atk<=0){o.atk=0;o.atkW=ATTACK.rest}at_=o.atk>0&&!(inp.brake>.2);if(at_)sp=true}else if(o.atkW>0)o.atkW=Math.max(0,o.atkW-dt);o.surge=(o.surge||0)+((at_?1:0)-(o.surge||0))*Math.min(1,dt*7);
 const tired=o.E<=0?.62:o.E<20?.88:1,bon=o.B<=1?.86:1;o.seat=(o.seat||0)+((sp&&sa>.35?1:0)-(o.seat||0))*Math.min(1,dt*6);/* in a rut you stay on the saddle for more power too: only the pose, the push is the same */const sit=sa>.35||o.rut>=0||o.t<(o.sitT||0);if(o.rut>=0)o.sitT=o.t+.5;o.sit=(o.sit||0)+((sp&&sit?1:0)-(o.sit||0))*Math.min(1,dt*6);o.eff+=((sp?(sit?.7:1):pw*.6)-o.eff)*Math.min(1,dt*5);o.slip=Math.max(0,o.slip-dt*3);
 if(o.down>0){o.down-=dt;o.v=Math.max(0,o.v-gv*(.28+.3*mu)*dt);o.run+=dt*4;if(o.down<=0){o.down=0;o.v=Math.min(o.v,.6);o.safe=o.t+2.5}}
 else if(o.on){
  if(!air){const st=sp&&sa>.35,cl=sp&&!st?clamp((g-.03)/.09):0,watts=(sp?(st?SAND_POWER:860)*(at_?ATTACK.power:1):500*pw)*K.power*tired*bon*o.str*(o.t<o.lift?1.22:1),want=Math.min(((at_?450:330)+CLIMB.push*cl)*(sp?1:pw),watts/Math.max(o.v,.9)),lim=mu*MASS*gv*(st?.98:(at_?.8:.68)+CLIMB.grip*cl);let F=want;if(want>lim){F=lim*.86;o.slip=1}
  if(pw>.05||sp)o.E=Math.max(0,o.E-ek*dt*(1-DRAFT.save*(o.dr||0))*(sp?(at_?ATTACK.race:st?2.1:1.75):.62*pw));else o.E=Math.min(100,o.E+ek*dt*.35);
  const res=MASS*gv*(Math.sin(Math.atan(g))+roll(o.s,o.d)*K.roll*trl*(1+.35*md)*(dp>.01?(1+(C.sink(o.s,o.v)-1)*(1-.7*o.seat))*(1+dp*(1.1*Math.abs(o.steer)*(o.rut>=0?.25:1)+.25*Math.abs(o.h))):1))+K.drag*(1-DRAFT.drag*(o.dr||0))*o.v*o.v+inp.brake*MASS*gv*(mu*.7*(1-.12*(o.skid||0))+.92*down(g)/Math.hypot(1,g));o.v=Math.max(0,o.v+(F-res)/MASS*dt)}
  o.B=clamp(o.B+dt*(sp?(at_?-ATTACK.burst:sa>.35?-14:-13+4.5*clamp((g-.03)/.09)):pw>.1?1.2:5),0,100);
  if(o.s>C.start+8&&o.v<.75&&!o.fin&&o.tr<=0){o.stall+=dt;if(o.stall>.45){o.on=false;o.tr=.75;o.v=.6;o.stall=0;o.wait=o.t+5;o.note='Stalled! Foot down'}}else o.stall=0;
  // hopping, and hitting a plank if the wheels are too low
  if(inp.hop&&!air&&o.tr<=0&&o.v>1.5){o.vz=HOP;o.air=.001}
  const spd=o.slip>0?5.5+o.v:o.v;o.whl+=spd/WHEEL*dt;o.rwhl=(o.rwhl||0)+spd/WHEEL*dt*(1-Math.min(1,(o.skid||0)*1.6));o.ph+=(pw>.05||sp?Math.max(3.2,Math.min(at_?12:9.5,o.v*1.75*(1-.18*(o.seat||0))*(1+.22*o.surge)+(o.slip?3:0))):0)*dt;o.run+=dt
 }else{
  // on foot the trigger sets the pace, from a walk to a full run. Let go and momentum carries you a step or two, then you stop
  const go=o.fin?.55:inp.brake>.1?0:inp.pedal,fast=inp.sprint&&o.B>1&&o.E>1&&go>0,spring=o.t<(o.spring||0)&&go>0?1.5:1,max=spring*(fast?4.3:3.25*go)*(1-1.55*C.runG(o.s))*runAt(o.s)*tired*bon*o.str;
  if(go>0)o.v+=(max-o.v)*Math.min(1,dt*(spring>1&&o.v>max?.7:o.tr>0?.8:3.2));else o.v=Math.max(0,o.v-dt*(o.v*(inp.brake>.1?4:o.tr>0?.7:1.7)+.5));
  o.E=clamp(o.E+ek*dt*(go>0?-(fast?1.5:.74*go):.35),0,100);o.B=clamp(o.B+dt*(fast?-10:go>0?1:5),0,100);o.run+=dt*runRate(o.v);o.whl+=dt*o.v*.6}
 if(o.air>0){o.air+=o.vz*dt;o.vz-=gv*dt;if(o.air<=0){o.air=0;o.vz=0;o.land=1;if(o.on)knock(o,o.fl?.01:.05);o.fl=0}}
 // rattling over stones or rough ground at speed
 if(o.on&&!air&&o.v>6){o.kt=(o.kt||0)+dt*(cob(o.s,o.d)>.5?2:C.soft(o.s)>.7?.5:.25)*(o.v-6)*.25;if(o.kt>1){o.kt=0;knock(o,.008)}}
 {const w=C.wrap(o.s),n=w+o.v*dt;for(const q of C.planks)if(w+.5<q&&n+.5>=q){if(o.on&&o.air<.24&&o.v>3.4&&o.t>=(o.safe||0)){knock(o,.25);crash(o,'over',o.d>0?1:-1)}else if(o.on&&o.air<.24){o.on=false;o.tr=1.25;o.v=.5;o.air=0;o.vz=0;o.note='Clipped the plank!'}else if(!o.on)o.v*=.82}}
 stairs(C,o);
 // over a row of humps at speed the bike goes light on each crest and floats a little
 if(C.ROLL.length&&o.on&&!(o.air>0)&&!(o.down>0)&&o.v>5&&!(o.t<(o.popT||0))&&C.wave(o.s)>.4){const c=(C.at(o.s+1).g-C.at(o.s-1).g)/2;if(-c*o.v*o.v>.55*gv){o.vz=Math.min(1.7,.17*o.v);o.air=.001;o.popT=o.t+.8;o.fl=1}}
 // a ditch: hop it, or lose speed and risk the tyre. A bump throws you into the air
 if(C.ditches.length){const w=C.wrap(o.s);for(const q of C.ditches)if(w<q.s&&w+o.v*dt>=q.s&&o.air<.12){if(q.bump){if(o.on&&o.v>5){o.vz=Math.min(2.4,.28*o.v);o.air=.001}}else{o.v*=o.on?.74:.9;o.land=1;if(o.on)knock(o,.04)}}}
 // a dirty bike is heavier and rolls slower; ride through the pit lane on the left for a clean one
 o.dirt=clamp((o.dirt||0)+dt*C.clog*(TYRES[o.tyres?.tyre]||TYRES.all).clog*(o.on?.012:.002)*mudAt(o.s,o.d)*(1-.85*C.deep(o.s))*Math.min(1,o.v/3));
 // each rider has a mechanic waiting with a clean bike: slow down, hop off, swap, go
 {const w=C.wrap(o.s),P=C.pits.find(([a,b])=>w>a&&w<b),w0=C.half(o.s)-1.7;if(o.pitT>0){o.pitT-=dt;o.v=Math.min(o.v,2.3);if(o.pitT<.8&&!o.got){o.got=1;o.flat=0;if(o.tyres&&o.spare)[o.tyres,o.spare]=[o.spare,o.tyres];o.dirt=0;o.swapped=1;o.note='Clean bike'+(o.tyres?`, ${TYRES[o.tyres.tyre].n.toLowerCase()} tyres`:'')}if(o.pitT<=0){o.pitT=0;o.pitW=o.t+6;o.on=true;o.tr=.2;o.v=Math.max(o.v,2.4)}}
  else if(P&&o.d>w0&&!(o.down>0)&&!(o.t<o.pitW)){const box=C.box(P,o.k),x=box-w;if(x>0&&x<9)o.v=Math.min(o.v,2.8+x*.75);if(x<=.3&&x>-1&&o.tr<=0){o.pitT=1.5;o.got=0;o.on=false;o.tr=1.55}}
  // a fence splits the pit lane from the race
  if(P&&w>P[0]+13&&w<P[1]-6){const g=.3;if(o.inPit===undefined||o.inPit===null)o.inPit=o.d>w0;const to=o.inPit?Math.max(o.d,w0+g):Math.min(o.d,w0-g);o.d+=clamp(to-o.d,-dt*2.5,dt*2.5)}else o.inPit=null}
 rut(C,o,inp,dt);
 // brake hard and the back wheel locks, sooner on slippery ground, and the tail swings round. Ease off and it grips again. tail > 0: nose left, back wheel right
 {const bite=Math.min(.9,.3+.55*mu+.6*down(p.g)),on=o.on&&!(o.air>0)&&!(o.down>0)&&o.v>1.2&&inp.brake>bite,t=on?clamp(.35+(inp.brake-bite)/(1-Math.min(.9,bite))):0;o.skid=(o.skid||0)+(t-(o.skid||0))*Math.min(1,dt*(t>(o.skid||0)?9:7));
  const w=o.rut>=0?.12:1,tt=o.skid>.05?clamp(inp.steer*.75+p.k*o.v*.3+vn(o.t*1.9,o.k*4.1+3)*.55,-1,1)*o.skid*w:0;o.tail=(o.tail||0)+(tt-(o.tail||0))*Math.min(1,dt*(o.skid>.05?3.5:6))}
 // steering: heading relative to the lane, plus slopes and rough ground pushing you about
 const bank=(lift(o.s,o.d+.25)-lift(o.s,o.d-.25))/.5,ctl=o.on?clamp(mu/.5,.45,1):1;{const gone=Math.abs(inp.steer)<Math.abs(o.steer)&&inp.steer*o.steer>=0;o.steer+=(inp.steer-o.steer)*Math.min(1,dt*lerp(gone?10:6,gone?10:7.2,ss(4,7.5,o.v)))}
 const rough=o.on?(cob(o.s,o.d)>.5?.55:.35)*(1+1.4*o.slip):0;o.wob+=((vn(o.t*2.6,o.k*9.7)*rough)-o.wob)*Math.min(1,dt*8);
 // the rider leans into a bend for you up to what the grip allows; you steer the rest
 const need=p.k*o.v,most=mu*gv*.8/Math.max(o.v,1),bend=(clamp(need,-most,most)*.8-need)*(o.on?1:.25);if(o.on&&Math.abs(need)>most&&(helped(o)||o.steer*need>0))o.slip=Math.max(o.slip,.7);
 const as=helped(o),yaw=o.steer*turnRate(o,mu),air0=o.air>0?0:1,
  auto=o.steer*1.05*ctl+o.wob*.55-bank*(o.on?.85*(1-.55*mu):.1)*clamp(o.v/3)-o.h*2.1+bend,
  hand=yaw+o.wob*.4-bank*(o.on?.5*(1-.55*mu):.05)*clamp(o.v/3)-need-o.h*.5*(1-ss(.012,.04,Math.abs(p.k)));
 // how much of the bend you are really trying to take. Ride straight on and the tyres hold, but the fence is waiting
 const turning=lerp(clamp(o.steer*Math.sign(need)*2),1,as),lead=lerp(yaw,need,as);
 o.h+=dt*air0*lerp(hand,auto,as);{const m=lerp(1.1,.55,as);o.h=clamp(o.h,-m,m)}
 {const over=Math.max(0,Math.abs(need)-most)*turning,t=o.on&&!(o.air>0)?clamp(clamp(-bank*Math.max(0,.62-mu)*9,-.63,.63)-Math.sign(need)*over*2.2+(o.slip>.5?o.wob*1.6:0),-1,1):0;o.slide=(o.slide||0)+(t-(o.slide||0))*Math.min(1,dt*7)}
 if(o.rut>=0){const r=C.rutD(o.rut,o.s),r2=C.rutD(o.rut,o.s+.6);o.rub=Math.max(0,(o.rub||0)-dt);o.d+=clamp((r-o.d)*Math.min(1,dt*(o.rub>0?5:14)),-dt*2.4,dt*2.4);o.h=clamp((r2-r)/.6,-.4,.4);o.slide=0}
 // too fast for the bend, or braking while leaned over: the wheels wash out unless you ease off in time
 if(o.on&&!(o.air>0)&&!o.fin){const q0=Math.abs(need)/Math.max(.05,most)*(o.rut>=0?.8:1),q=q0*(o.rut>=0?1:turning),lean=Math.min(1,q),hot=Math.max(0,q-1.2)*(sp?3:pw>.1?2.1:1.1)+Math.max(0,inp.brake-.55)*Math.max(0,lean-.72)*3*(1-.7*ss(.05,.25,down(p.g)))+Math.max(0,Math.abs(o.slide)-.55)*(pw>.1||sp?1.5:.5);o.wash=Math.max(0,(o.wash||0)+dt*(hot>0&&o.v>3?Math.min(hot,.62):-1.3));o.washD=Math.abs(need)>.2?Math.sign(need):-Math.sign(o.slide)||1;if(o.wash>.6)crash(o,'slide',o.washD);saved(o,q0,p.k,dt)}else{o.wash=0;o.cT=0}
 if(!(o.down>0)&&!(o.rut>=0))o.d+=lerp(Math.sin(o.h),o.h*1.15,as)*o.v*dt-(o.on?bank*(Math.max(0,.62-mu))*1.1*dt:0);const a=Math.abs(o.d),w=half(o.s)+(o.k&&!o.falls?0:C.slack(o.s))*(o.d>0&&C.pitZone(o.s,2)?0:1);if(a>w&&as<.99){const hit=Math.max(0,o.v*Math.sin(o.h)*Math.sign(o.d));if(o.on&&hit>2.7+1.1*inp.brake&&!o.fin)crash(o,'tape',Math.sign(o.d));else{o.v=Math.max(o.v-hit*.7-dt*2.4*o.v,Math.min(o.v,.9));if(hit>.8)o.land=1}o.d=Math.sign(o.d)*w;if(o.h*o.d>0)o.h=0;o.cTape=1;o.tape=1}
 else if(a>w){if(o.on&&o.v>7&&Math.abs(o.h)>.24&&!o.fin){crash(o,'tape',Math.sign(o.d))}o.d=Math.sign(o.d)*w;o.cTape=1;o.h*=-.15;o.v*=1-1.6*dt;o.tape=1}
 // at speed the bike leans into a bend; at walking pace it stays upright and the front wheel does the turning
 o.lean+=((o.on?clamp((-o.steer*.13*clamp(o.v/4)-Math.atan(lead*o.v/gv)*.8)*leanK(o.v)-o.wob*.10-(o.rut>=0?(o.bal||0)*.66-o.steer*.13*clamp(o.v/4)*leanK(o.v):0),-.75,.75):0)-o.lean)*Math.min(1,dt*7);
 // worn ruts tug at the wheels
 if(o.on&&!(o.rut>=0)&&!(o.air>0)&&o.v>1){const p=C.markAt(o.s+.5,o.d+.14)-C.markAt(o.s+.5,o.d-.14);if(p)o.d+=p*C.soft(o.s)*.22*dt}
 o.s+=o.v*Math.cos(o.h)*dt;leave(C,o)}
/* ---------- marks in the ground ---------- */
// wheels cut a rut a little deeper each time, feet and falls leave divots, a locked wheel scrapes a line
function leave(C,o){if(o.air>0||o.s<C.start-20)return;const m=C.marks.MR;if(!(o.ms>o.s-3))o.ms=o.s;let n=0;const g=C.gives(o.s),wob=o.wob*.05;
 while(o.ms<o.s&&n++<12){o.ms+=m;const s=o.ms;
  if(o.down>0){if(o.v>.3)C.stamp(s,o.d+o.side*.25,.16,.26,1,.16*g)}
  else if(o.on){const sk=o.skid||0,rd=o.d-(o.tail||0)*.42;C.stamp(s,rd+wob,.09,.085,0,g*(.34+.3*sk));if(!(o.rut>=0))C.stamp(s+1,o.d+o.h,.09,.075,0,g*.18);if(sk>.25)C.stamp(s,rd,.09,.06,2,.55*sk);else if(o.slip>.6)C.stamp(s,rd,.09,.06,2,.25)}}
 if(!o.on&&!(o.down>0)){const f=Math.floor(o.run/Math.PI);if(f!==o.ft){o.ft=f;C.stamp(o.s+.15,o.d+(f%2?.13:-.13)+.04*Math.sin(f*7.3),.17,.085,1,Math.min(.85,g*1.1))}}
 // where someone went down: a churned patch
 if(o.down>0)o.fell=1;else if(o.fell){o.fell=0;for(let i=0;i<7;i++)C.stamp(o.s-.5+i*.17,o.d+.3*Math.sin(i*2.4+o.k*3+o.t),.2,.17,1,.6*g)}
 if(o.dab===1&&!o.dabM){C.stamp(o.s+.2,o.d+Math.sign(o.bal)*.3,.2,.1,1,g);o.dabM=1}else if(!o.dab)o.dabM=0}
// steps going up. Nobody rides up them: get off in time or go down. Jump off just before the first step and your speed carries you up
// late..soon = seconds before the first step. Later than that you trip, earlier you have to run to it
export const STAIRS={late:.14,soon:.75};
export const stairsAhead=(C,s)=>{const w=C.wrap(s);let b=null;for(const q of C.stairs){let x=q.s-w;if(x<-1)x+=C.LEN;if(!b||x<b.x)b={x,q}}return b};
function stairs(C,o){if(!C.stairs.length||o.fin)return;const w=C.wrap(o.s);if(o.on!==o.wasOn){if(!o.on){const h=stairsAhead(C,o.s);o.offV=o.v;o.offL=h.x>0?h.x/Math.max(o.v,.5):9;if(o.offL<=STAIRS.soon&&o.offL>=STAIRS.late&&o.v>2.4)o.spring=o.t+3.2}o.wasOn=o.on}
 for(const q of C.stairs){if(w<q.s&&w+Math.max(o.v,.1)*STEP_DT>=q.s){const el=o.offL??9;if(o.down>0||o.t<(o.stT||0))continue;o.stT=o.t+1;
   if(o.on||el<STAIRS.late&&o.v>2){const fast=o.v>1.6;o.on=true;if(!(fast&&crash(o,'over',o.d>0?1:-1))){o.on=false;o.tr=.9;o.v=Math.min(o.v,.8);o.air=0;o.vz=0}o.wasOn=false;o.offL=9}
   else if(el<=STAIRS.soon&&o.offV>2.3){o.spring=o.t+2.2;o.step1=1;if(!o.k){o.save=2;o.bells=(o.bells||0)+2}o.B=Math.min(100,o.B+15)}}
  else if(o.on&&w>q.s&&w<q.e-.6&&!(o.down>0)){o.on=false;o.wasOn=false;o.tr=.4;o.v=Math.min(o.v,1.5)}}}
const STEP_DT=1/60;
// seconds to jump off, and to jump back on
export const OFF_T=.62,ON_T=.72;
// how close you are to going down, 0 to 1, and which side (+1 left)
export function danger(o){if(!o.on||o.fin)return[0,0];const a=clamp((o.wash||0)/.6),b=o.rut>=0?clamp((Math.abs(o.bal)-.3)/.7):0;return a>=b?[a,o.washD||1]:[b,Math.sign(o.bal)||1]}
export const swap=o=>{if(o.tr>0)return;o.tr=o.on?OFF_T:ON_T;if(!o.on)o.v=Math.max(o.v,1.9);else o.v*=.96;o.on=!o.on};
// how steeply the lane drops. On a descent the brakes also hold back most of the slope, so full brakes always slow you, however steep it is
const down=g=>Math.max(0,-g);
/* ---------- safe speed for the bends ahead ---------- */
export function safeSpeed(C,o){let m=99;const tg=tyres(C,o,o.s)[0],g4=C.at(o.s+4).g,dec=clamp(gv*(.55*C.gripAt(o.s,o.d||0)*tg+(g4<0?.35*g4:g4)),.35,2.2);for(let x=1;x<4+o.v*(dec<1.5?4:2.4);x+=1.5){const k=Math.abs(C.at(o.s+x).k);if(k>.02){const u=Math.sqrt(C.gripAt(o.s+x,0)*tg*gv*.62/k);m=Math.min(m,Math.sqrt(u*u+2*dec*Math.max(0,x-1)))}}return m}
/* ---------- too fast for the next bend? ---------- */
// How hard you would have to brake, against how hard you can. 0 = fine, 1 = brake now or you are going down.
// Uses your speed, the slope, and the grip your tyres have both here and in the bend. Returns the level, where that bend is, and its direction (+1 left)
export function heat(C,o){const no={a:0,s:0,e:0,side:1};if(!o.on||o.fin||o.v<3||o.down>0)return no;const gr=(o.kit||KIT).grip*(1-.08*(o.dirt||0)),tg=tyres(C,o,o.s)[0]*gr,g0=C.at(o.s).g,st=ss(.05,.28,down(g0)),stop=Math.max(1,gv*(.6*C.gripAt(o.s,o.d)*tg+(g0<0?.2*g0:g0)));let best=0,bs=0;
 for(let x=0;x<8+o.v*2.6;x+=1){const k=Math.abs(C.at(o.s+x).k);if(k<.04)continue;const u2=C.gripAt(o.s+x,0)*tg*gv*.8*(o.rut>=0?1.25:1)/k,n=(o.v*o.v-u2)/(2*Math.max(.6,x-o.v*(.4+.35*st)))/stop;if(n>best){best=n;bs=o.s+x}}
 const a=ss(.48-.18*st,1.12-.3*st,best);if(a<=0)return no;const side=Math.sign(C.at(bs).k);let s=bs,e=bs;while(bs-s<16&&C.at(s-1).k*side>.03)s-=1;while(e-bs<22&&C.at(e+1).k*side>.03)e+=1;return{a,s,e,side}}
// a corner taken too fast and saved: 1 to 3 cowbells for how close it was, and a little lift from the crowd
function saved(o,q,k,dt){if((q>1.12||o.wash>.08)&&Math.abs(k)>.035){if(!(o.cT>0)){o.cP=0;o.cTape=0}o.cT+=dt;o.cOut=0;o.cP=Math.max(o.cP,o.wash/.6)}
 else if(o.cT>0){o.cOut+=dt;if(o.cOut>.35){if(o.cT>.3&&!o.cTape&&o.v>3&&!(o.t<o.saveT)){const n=o.cP>.55?3:o.cP>.2?2:1;o.save=n;o.bells=(o.bells||0)+n;o.saveT=o.t+1.5;o.lift=o.t+.8+.5*n;o.E=Math.min(100,o.E+.7*n);o.B=Math.min(100,o.B+12*n)}o.cT=0}}}
/* ---------- rival riders ---------- */
export function ai(C,o,riders,FIN){const{slick,bog,line,stone:cob,gripAt,LEN}=C,A=o.ai,ahead=o.s+2.4,mud=Math.max(slick(ahead)*.6,bog(ahead)),w=C.wrap(o.s),p=C.at(o.s),hw=C.half(o.s);let td=mud>.3&&(C.SEC[C.secAt(ahead)].firmLine||C.SEC[C.secAt(ahead)].ruts)?line(ahead)+A.err*(C.rutsAt(ahead)>.3?.3:1)*Math.sin(o.s*.21+o.k):cob(ahead,0)>.5?A.lane*.5:A.lane,hop=false;
 const gain=x=>C.at(x).g<.02&&C.deep(x)<.3?9:rideSpeed(C,o,x,mud>.3?line(x):clamp(o.d,-1,1),30,.85)-runSpeed(C,o,x);
 // ride or run? Look at the next ten metres, ten times a second
 if(!(o.t<A.look)){A.look=o.t+.1;A.near=Math.min(gain(o.s+.6),gain(o.s+2.2),gain(o.s+4));A.far=Math.min(A.near,gain(o.s+6),gain(o.s+8.5))}
 // places where either works (course field "choice"): each rival decides afresh every lap, and the weaker ones run more often
 const ch=o.k?C.CHOICE.find(c=>w>c.s&&w<c.e):null;let foot=false;if(ch){const x=Math.sin(o.k*57.31+Math.floor(o.s/LEN)*23.7+(A.seed||0)*9.1+ch.s)*43758.5453;foot=x-Math.floor(x)<(ch.run>1||ch.run<0?ch.run:clamp(ch.run+(.965-A.str)*4,.1,.9));const lap=Math.floor(o.s/LEN),y=Math.sin(o.k*41.17+lap*17.3+(A.seed||0)*6.7+ch.s)*24634.6345,r=y-Math.floor(y);/* about one in nine of those who ride it slips out */if(!foot&&o.on&&r<.11&&A.chL!==lap&&w>lerp(ch.s,ch.e,.25+5*r)){A.chL=lap;crash(o,'slide',r<.055?1:-1)}}
 const steep=foot?o.on:o.on&&A.near<0&&o.v<runSpeed(C,o)+(A.run?1:.35),pl=C.planks.find(q=>q-w>-9&&q-w<4.5);
 const st=stairsAhead(C,o.s),sx=st?st.x:99;
 // steps: most rivals time the jump well, some get off early
 if(o.on&&sx>0&&sx<1+o.v*1.6){const u=Math.sin((A.seed||0)*3.1+o.k*17.7+Math.floor(o.s/LEN)*5.3)*43758.5453,r=u-Math.floor(u);if(sx<Math.max(.5,o.v*(r<.25?1.1:.3+.4*r)))swap(o)}
 else if(pl!==undefined&&!A.hop){if(o.on&&pl-w>0)swap(o)}
 else if(C.ditches.length&&o.on&&C.ditches.some(q=>!q.bump&&q.s-w>.2&&q.s-w<.8+o.v*.26))hop=true;
 else if(A.hop&&C.planks.some(q=>q-w>.2&&q-w<.5+o.v*.24))hop=true;
 if(pl===undefined||A.hop){if(steep){if(o.on)swap(o)}else if(!foot&&!o.on&&o.tr<=0&&!(o.t<o.wait)&&A.far>.25&&sx>9&&C.SEC[C.secAt(o.s-2)].surface!=='steps')swap(o)}
 const wrong=o.spare&&o.tyres.tyre!==o.spare.tyre&&bestTyre(C.cond,C)===o.spare.tyre&&(C.cond!==A.cond0),pitting=(o.dirt>A.pit||o.flat||wrong)&&C.pits.some(([a,b])=>w>a-16&&w<b-10);if(pitting)td=hw-.8;
 // on a fast stretch a rival takes the wheel in front, and only pulls out when clearly quicker
 let wheel=null;if(o.on&&o.v>6.5&&mud<.2&&!pitting&&Math.abs(p.k)<.05&&C.deep(ahead)<.1&&C.deep(o.s+30)<.1&&!(o.rut>=0))for(const q of riders){const g=q.s-o.s;if(q!==o&&g>1.5&&g<DRAFT.reach&&q.on&&!(q.down>0)&&q.v>o.v-.25&&Math.abs(q.d-o.d)<1.6&&(!wheel||q.s<wheel.s))wheel=q}if(wheel)td=lerp(td,wheel.d,.85);
 for(const q of riders)if(q!==o&&q!==wheel&&q.s>o.s&&q.s-o.s<(q.down>0?9:2.6)&&Math.abs(q.d-td)<.6&&!pitting)td+=q.d>0?-.75:.75;td=clamp(td,-hw+.35,hw-.35);
 const lead=o.s-riders[0].s,flat=mud<.4&&p.g>-.02;const sprint=!pitting&&flat&&(o.B>55&&o.E>20&&Math.sin(o.s*.05+o.k*2)>.45||o.s>FIN-60);if(o!==riders[0])o.str=A.str*clamp(1-(lead-(A.off||0))*.0022,.94,1.12);
 // now and then a rival gets a bend wrong
 const u=C.SEC[o.sec].z*7.13+o.k*31.7+(A.seed||0)*5.3+Math.floor(o.s/LEN)*3.7,r0=Math.sin(u*u*.317+u)*43758.5453,luck=o.k&&o.falls<2?r0-Math.floor(r0):1,safe=safeSpeed(C,o)*(luck<A.wild?1.36:.92),over=o.v-safe;
 const sandy=!pitting&&o.on&&C.deep(o.s)>.5&&o.B>12&&o.E>8&&(o.v<(o.seat>.5?8.2:6.6));
 // rivals go on the attack now and then when somebody is close ahead, and some of them jump on your wheel when you go
 let attack=false;if(o.k&&canAttack(o)&&o.B>=35&&over<-1.8&&p.g<.06&&!(o.rut>=0)&&!pitting){const h=(a,b)=>{const x=Math.sin(a*12.9898+b*78.233+(A.seed||0)*3.7)*43758.5453;return x-Math.floor(x)},y=riders[0],gp=y.s-o.s;
  if(y.atk>0&&y.atkN!==A.saw&&gp>-5&&gp<12&&ATTACK.time-y.atk>.35+.6*h(o.k,y.atkN)){A.saw=y.atkN;attack=h(y.atkN,o.k)<.45}
  const b=Math.floor(o.s/45);if(b!==A.ab){A.ab=b;if(o.B>75&&o.E>30&&o.s>C.start+120&&h(b,o.k)<.16&&riders.some(q=>q!==o&&q.s-o.s>1.2&&q.s-o.s<11))attack=true}
  if(o.s>FIN-110&&o.B>45&&o.E>10&&h(o.k,7)<.6)attack=true}
 const mu0=gripAt(o.s,o.d)*tyres(C,o,o.s)[0],pk=C.at(o.s+o.v*.18).k*o.v,man=clamp((pk+3.2*(clamp((td-o.d)*.55,-.4,.4)-o.h))/turnRate(o,mu0),-1,1);
 return{attack,pedal:!o.on?1:over>-.4?0:p.g<-.05?.4:mud>.4?.85:clamp(.95-(lead-(A.off||0))*.004,.78,1),sprint:(sprint&&!(C.deep(o.s)>.35)||sandy)&&over<-1.5,brake:o.on&&over>0?clamp(over*.8,.25,1):0,hop,steer:o.rut>=0?-clamp((o.bal+A.err*1.6*Math.sin(o.t*2.3+o.k))*1.5+o.bv*.6,-1,1):helped(o)<.5?man:clamp((td-o.d)*1.5-o.h*1.4+.2*p.k*o.v/1.05,-1,1)}}

/* ---------- the field: start grid and how good everyone is ---------- */
export const bestTyre=(c,C)=>(C?.J.sandy?{dry:'file',damp:'file',wet:'all',frozen:'file',snow:'all'}:{dry:'file',damp:'all',wet:'mud',frozen:'file',snow:'mud'})[c];
export function field(C,riders,N,seed=1,plan=null){C.clearMarks();const R=k=>{const x=Math.sin(k*91.7+seed*13.3)*43758.5453;return x-Math.floor(x)},g=Math.min(N-1,5);let n=0;riders.forEach((o,k)=>{let slot=k===0?g:(n===g?++n:n);if(k)n++;if(plan)slot=plan.slot[k];const row=Math.floor(slot/4),col=slot%4,q=plan?plan.q[k]:k?(k-1)/Math.max(1,N-2):0,str=k?.99-.065*q:1;
 Object.assign(o,{s:C.start-.2-row*1.9,d:(col-1.5)*1.12+(row%2?.2:-.2),h:0,v:0,on:true,ph:0,whl:0,E:100,B:100,air:0,vz:0,dirt:0,pitT:0,inPit:null,swapped:0,slide:0,wash:0,rut:-1,sit:0,sitT:0,cT:0,cP:0,cOut:0,cTape:0,lift:0,spring:0,offL:9,offV:0,wasOn:true,step1:0,stT:0,bells:0,save:0,ms:-1e9,fell:0,ft:0,skid:0,tail:0,rutT:0,xT:0,dabT:0,dabs:0,dab:0,inRut:0,atk:0,atkW:0,atkN:0,atkNew:0,surge:0,dr:0,fl:0,popT:0,kick:0,kd:0,bal:0,bv:0,down:0,safe:0,hit:0,falls:0,wait:0,lap:0,lean:0,tr:0,slip:0,fin:0,stall:0,steer:0,eff:0,wob:0,win:0,note:0,newSec:0,t:k*7,str,
  saveT:0,ai:{seed,str,off:k?lerp(55,-130,q)+R(k)*20:0,wild:k?.03+.05*R(k+40):0,hop:R(k+7)<.6,pit:R(k+3)<.55?.45+.4*R(k+9):2,run:R(k+5)<.75,lane:k?(R(k+11)-.5)*2.2:0,err:k?.05+.3*R(k+17):0}});o.sec=C.secAt(o.s);o.flat=0;o.kn=0;o.kt=0;o.pitW=0;o.ai.cond0=C.cond;if(k){const b=bestTyre(C.cond,C),alt=C.cond==='damp'?(C.J.sandy?'all':'mud'):b;o.tyres=setup(R(k+21)<.7?b:'all',R(k+23)<(C.J.sandy?.8:.15)?'low':'mid');o.spare=setup(alt,'mid')}})}
