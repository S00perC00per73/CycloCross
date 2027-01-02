// The opening film: what cyclo-cross is, shown with the game's own riders on a short lap that has one of everything.
// g is the game: its riders, camera and rules. Each shot places the riders, lets them ride by the normal rules, and points the camera.
import{Vector3 as V3}from'./three.module.js';
import{step,ai,contacts,crash,clamp,ss,vn,lerp}from'./sim.js';
export function makeFilm(g){
 const $=id=>document.getElementById(id),v=new V3,w=new V3;let shot=-1,t=0,s0=0,fade=1,ended=0,T=0,me;
 const C=()=>g.C,sec=id=>C().SEC.find(q=>q.id===id),at=(id,o=0)=>sec(id).s+o,P=(s,d,y,o)=>g.pt(s,d,y,o),B=(o,y=1)=>w.copy(o.root.position).setY(o.root.position.y+y);
 // riders on the lane: [metres from the lead rider, side to side, on the bike?]
 const place=(s,v0,list)=>{g.field(list.length);const R=g.riders;R.forEach((o,k)=>{const[ds,d,on=true]=list[k];Object.assign(o,{s:s+ds,d,h:0,v:v0,on,was:on,mv:null,rut:-1,t:9+k*7,E:90,B:100,dirt:.25+.1*(k%4),falls:9});o.sec=C().secAt(o.s);o.ai.lane=d;o.ai.hop=false;o.w={ride:on?1:0,stand:0,run:on?0:1,cheer:0,dabL:0,dabR:0}});me=R[0];s0=s};
 const look=(p,q,f=50)=>{g.cam.position.copy(p);const n=.012;g.cam.position.x+=n*vn(T*1.3,1);g.cam.position.y+=n*vn(T*1.7,5);g.cam.lookAt(q);g.cam.fov=f;g.cam.updateProjectionMatrix()};
 const SHOTS=[
  // the start: the whole field comes at you
  {dur:5.2,cap:'Cyclo-cross',sub:'An hour, flat out, in winter',big:1,cond:'damp',back:60,warm:0,set(){g.field(12);g.riders.forEach((o,k)=>{o.dirt=0;o.str=1.02-.01*k});me=g.riders[0];s0=C().start;g.roar(1.1)},inp:(o,i)=>({...i,sprint:t>.55&&o.B>5,pedal:t>.45?1:0,brake:0}),cam(){const s=s0+12.5+t*2.6;look(P(s,lerp(2.3,1.6,t/5),.75,v),P(lerp(s0-4,s-9,ss(0,4,t)),-.3,.95,w),lerp(40,52,t/5))}},
  {dur:4.4,cap:'Mud',sub:'Find the rut and balance',cond:'wet',set(){const s=at('ruts',9);place(s,6,[[0,0],[-4.2,.5],[-8.5,-.4],[4.6,.3],[9,-.5]]);g.riders.forEach(o=>{o.d=C().line(o.s);o.dirt=.7})},cam(){look(P(me.s+lerp(3.1,2.2,t/4),C().half(me.s)-.35,.62,v),B(me,.85),50)}},
  {dur:4.8,cap:'Planks',sub:'Hop them, or jump off and run',cond:'damp',back:45,slow:()=>t>1.0&&t<3.0?.42:.95,set(){place(at('planks',6.5),6.4,[[0,-.75],[-6.4,.55],[-10,-.6],[-14,.4]]);me.ai.hop=true},inp:(o,i)=>o===me?{...i,brake:0,pedal:.8,sprint:false}:i,cam(){look(P(at('planks',27.5),1.75,.5,v),w.copy(P(at('planks',19.5),-.35,.95,w)).lerp(B(me,.9).clone(),.35),46)}},
  {dur:4.4,cap:'Stairs',sub:'Bike on your shoulder',cond:'damp',back:10,set(){place(at('steps',-2.5),3.2,[[0,.35,false],[-3,-.8,false],[-6,.6,false],[3.6,-.6,false],[-9.5,-.3,false]])},cam(){look(P(at('steps',-2.6),-1.75,.55,v),w.copy(P(at('steps',4.5),.1,.8,w)).lerp(B(me,.8).clone(),.4),58)}},
  {dur:4.4,cap:'Sand',sub:'Stay seated, keep the power on',cond:'dry',set(){const s=at('sand',12);place(s,6.8,[[0,0],[-4.6,0],[-9,0],[5.2,0]]);g.riders.forEach(o=>o.d=C().line(o.s))},inp:(o,i)=>({...i,sprint:o===me||i.sprint,brake:0}),cam(){look(P(me.s+lerp(4.6,2.6,t/4),-(C().half(me.s)-.4),.8,v),B(me,.8),50)}},
  {dur:4.4,cap:'Off-camber',sub:'The hill pulls you down, so hold your line',cond:'damp',set(){place(at('off',10),6.2,[[0,.3],[4.4,-.1],[-4.5,.5],[9,.3],[14,0]])},cam(){look(P(me.s-lerp(4.6,3.6,t/4),lerp(-.6,-1.1,t/4),1.15,v),P(me.s+3.5,.25,.75,w),52)}},
  {dur:4.8,cap:'Climbs',sub:'Any weather. Attack when it hurts',cond:'snow',back:35,set(){place(at('climb',9),4.6,[[0,.7],[2.4,-.55],[-2.6,-.2],[-5,.8],[-8,-.6]]);g.riders.forEach(o=>o.str=o===me?1.06:.93)},inp:(o,i)=>o===me?{...i,pedal:1,sprint:true,attack:t>.9&&t<1.2,brake:0,steer:clamp((.8-o.d)*1.5-o.h*1.4,-1,1)}:{...i,sprint:false,attack:false},cam(){look(P(me.s+lerp(6.5,5,t/4.8),lerp(-1.5,-1.2,t/4),.85,v),B(me,.95),50)},start(){g.roar(1)}},
  {dur:4.6,cap:'Corners',sub:'Too fast, and you\u2019re down',cond:'damp',back:30,slow:()=>t>1.15&&t<2.7?.4:1,set(){place(at('hair1',-9),8,[[0,-.2],[-8,.3],[-12,-.3],[-16,.2]]);me.safe=0},inp(o,i){if(o===me&&!me.sl&&me.s>at('hair1',4)){me.sl=1;crash(me,'slide',Math.sign(C().at(me.s+1).k)||1)}return o===me?{...i,brake:0,pedal:.4,sprint:false}:i},cam(){const k=Math.sign(C().at(at('hair1',10)).k);look(P(at('hair1',13),-k*1.7,.7,v),B(me,.6),lerp(46,36,ss(1,2.4,t)))}},
  {dur:4.9,cap:'Your turn',sub:'',big:1,cond:'damp',back:60,set(){place(C().start-13,6.4,[[0,.1],[-9,-.8],[-12,.9],[-15,-.2]]);me.dirt=.85;g.roar(1.2)},inp:(o,i)=>o===me&&!o.fin?{...i,pedal:1,sprint:false,brake:0}:i,after(){if(!me.fin&&me.s>C().start-2){me.fin=g.clock||1;me.win=1;me.rank=1;g.roar(1.25);for(let i=0;i<14;i++)setTimeout(()=>g.on()&&g.cow(.7,(i%2?.6:-.6)),i*130)}},cam(){look(P(C().start+lerp(16.5,21.5,t/4.9),lerp(1.3,.7,t/5),.95,v),B(me,1.05),lerp(44,38,t/5))}}];
 function tick(dt){const S=SHOTS[shot],R=g.riders;for(const o of R){let i=o.fin?{pedal:0,brake:o.v>3?.3:0,sprint:false,steer:clamp(-o.d-o.h,-1,1)}:ai(C(),o,R,1e9);if(S.inp&&!o.fin)i=S.inp(o,i);step(C(),o,i,dt)}contacts(R,dt,C());for(const o of R){o.bump=o.hit=o.save=o.note=o.newSec=0;o.mud.value=.12+.62*(o.dirt||0)}S.after?.()}
 function cut(n){shot=n;t=0;const S=SHOTS[n];g.weather(S.cond);S.set();g.riders.forEach(o=>{o.sl=0;o.dent=null});me=g.riders[0];const wm=S.warm??.5;for(let x=0;x<wm;x+=1/60){tick(1/120);tick(1/120);for(const o of g.riders)g.animate(o,1/60)}for(const o of g.riders)g.animate(o,1/60);g.fill();
  const e=$('cap');e.className=S.big?'big':'';e.innerHTML=`<b>${S.cap}</b>${S.sub?`<span>${S.sub}</span>`:''}`;void e.offsetWidth;e.classList.add('on');S.start?.()}
 return{SHOTS,cut,get shot(){return shot},get t(){return t},get back(){return shot<0?60:SHOTS[shot].back||0},
  title(){shot=-1;T=t=0;fade=1;ended=0;document.body.classList.add('film');$('cap').className='big on';$('cap').innerHTML='<b>Cyclo-cross</b><span><kbd class=g>A</kbd> or <kbd>Enter</kbd> to begin</span>';$('skip').hidden=true;g.weather('damp');g.field(12);me=g.riders[0]},
  play(){fade=1;ended=0;T=0;document.body.classList.add('film');$('skip').hidden=false;cut(0)},
  end(){ended=1},
  stop(){document.body.classList.remove('film');$('cap').className='';$('dark').style.opacity=0},
  // one picture's worth of time. Returns true once the film is over
  step(dt){T+=dt;if(shot<0){fade=Math.max(0,fade-dt*1.2);$('dark').style.opacity=fade;return false}
   const S=SHOTS[shot],k=(S.slow?.()??1)*1.2;t+=dt;let n=Math.max(1,Math.round(dt*k*120));for(let i=0;i<n;i++)tick(dt*k/n);this.k=k;
   const out=S.dur-t;fade=ended?fade+dt*4:out<.22?1-out/.22:Math.max(0,1-t/.28);$('dark').style.opacity=clamp(fade);if(ended)return fade>=1;if(t>=S.dur){if(shot===SHOTS.length-1)return true;$('dark').style.opacity=1;cut(shot+1)}return false},
  camera(){if(shot<0){const a=T*.05;look(P(C().start+7.5-a*4,lerp(2.6,1.2,ss(0,20,T)),1.0,v),P(C().start-3,-.4,1.0,w),46)}else SHOTS[shot].cam();g.light(me.root.position)}}
}
