// playing on a phone: tilt or a thumb pad to steer, buttons under the thumbs, full screen. Nothing here knows about graphics or rules
const $=i=>document.getElementById(i),clamp=(v,a=-1,b=1)=>Math.min(b,Math.max(a,v)),store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{return null}};
export const LOCK={gentle:34,normal:26,quick:18};
// phones and tablets only. A Windows PC with a touchscreen is still a PC, so touching its screen never brings up the phone controls
const handheld=navigator.maxTouchPoints>0&&!/Windows|CrOS/.test(navigator.userAgent)&&(/Android|iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent)||matchMedia('(pointer:coarse)').matches);
export const phone={can:handheld,on:false,pedal:0,brake:0,sprint:false,look:false,steer:0,tiltOK:false,mode:store('cx-psteer')||'tilt',feel:store('cx-tilt')||'normal'};
/* ---------- tilt: how far the right-hand edge of the screen hangs below the left, so it works held upright or nearly flat ---------- */
let raw=0,sm=0,mid=0,seen=0,lastT=0;
export function edgeDrop(beta,gamma,angle){const r=Math.PI/180,b=beta*r,g=gamma*r,a=angle*r,gx=Math.cos(b)*Math.sin(g),gy=-Math.sin(b);return Math.asin(clamp(Math.cos(a)*gx-Math.sin(a)*gy))/r}
export function tiltSteer(deg,feel){const dead=2.2,x=Math.abs(deg);return x<dead?0:Math.sign(deg)*clamp((x-dead)/(LOCK[feel]-dead),0,1)}
function onTilt(e){if(e.beta===null||e.gamma===null)return;raw=edgeDrop(e.beta,e.gamma,screen.orientation?.angle??window.orientation??0);const t=performance.now(),k=lastT?1-Math.exp(-(t-lastT)/55):1;lastT=t;sm+=(raw-sm)*k;if(!seen++){sm=raw;mid=clamp(raw,-15,15);phone.tiltOK=true;ui()}}
export const centre=()=>{if(seen)mid=clamp(sm,-15,15)};
async function askTilt(){const D=window.DeviceOrientationEvent;if(!D||askTilt.done)return;askTilt.done=true;try{if(D.requestPermission&&await D.requestPermission()!=='granted'){ui();return}}catch{askTilt.done=false;return}addEventListener('deviceorientation',onTilt);setTimeout(ui,1500)}
export const tilting=()=>phone.mode==='tilt'&&phone.tiltOK;
/* ---------- full screen, and keeping the screen awake ---------- */
const root=document.documentElement;
export const canFull=()=>!!(document.fullscreenEnabled??document.webkitFullscreenEnabled)&&!!(root.requestFullscreen||root.webkitRequestFullscreen);
export const isFull=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
export async function full(want=!isFull()){try{if(!want){await (document.exitFullscreen||document.webkitExitFullscreen).call(document);return}if(!canFull()||isFull())return;await (root.requestFullscreen||root.webkitRequestFullscreen).call(root,{navigationUI:'hide'});if(phone.on)await screen.orientation?.lock?.('landscape')}catch{}}
let wake=null;export async function awake(y){try{if(y&&!wake&&document.visibilityState==='visible'){wake=await navigator.wakeLock?.request('screen');wake?.addEventListener('release',()=>wake=null)}else if(!y&&wake){await wake.release();wake=null}}catch{wake=null}}
/* ---------- the buttons ---------- */
const HOLD={tp:'pedal',tw:'sprint',tb:'brake',tl:'look'};let press=()=>{},tap=()=>{},pid=null,px=0;
const at=t=>document.elementFromPoint(t.clientX,t.clientY)?.closest?.('#touch [data-t]')?.id;
const own=new Map;
function sync(){const h=new Set(own.values());phone.pedal=h.has('tp')||h.has('tw')?1:0;phone.sprint=h.has('tw');phone.brake=h.has('tb')?1:0;phone.look=h.has('tl');for(const b of document.querySelectorAll('#touch [data-t]'))b.classList.toggle('dn',h.has(b.id));tap()}
function down(e){wakeUp();for(const t of e.changedTouches){const id=at(t);if(!id)continue;e.preventDefault();if(id==='ts'){pid=t.identifier;px=$('ts').getBoundingClientRect();steerTo(t);continue}own.set(t.identifier,id);if(!HOLD[id])press({tj:'B',th:'X',tpa:'Menu'}[id]);navigator.vibrate?.(8)}sync()}
function move(e){for(const t of e.changedTouches){if(t.identifier===pid){steerTo(t);continue}const was=own.get(t.identifier);if(!was||!HOLD[was])continue;const id=at(t);if(id!==was&&(id==='tp'||id==='tw')&&(was==='tp'||was==='tw'))own.set(t.identifier,id)}sync()}
function up(e){for(const t of e.changedTouches){if(t.identifier===pid){pid=null;phone.pad=0;$('tk').style.transform=''}own.delete(t.identifier)}sync()}
function steerTo(t){const w=px.width/2,x=clamp((t.clientX-px.left-w)/(w*.78));phone.pad=Math.abs(x)<.06?0:x;$('tk').style.transform=`translateX(${x*w*.62}px)`}
phone.pad=0;
/** right is plus, already without the dead zone */
export const phoneSteer=()=>!phone.on?0:tilting()?tiltSteer(sm-mid,phone.feel):phone.pad;
export const release=()=>{own.clear();pid=null;phone.pad=0;if($('tk'))$('tk').style.transform='';sync()};
function wakeUp(){if(phone.can&&!phone.on){phone.on=true;document.body.classList.add('touch');ui();phone.changed?.()}}
export function asleep(){if(phone.on&&!phone.can){phone.on=false;document.body.classList.remove('touch');ui()}}
function ui(){document.body.classList.toggle('pad2',phone.on&&!tilting());$('tn').textContent=!phone.on||phone.mode!=='tilt'||phone.tiltOK?'':'Tilt is not available on this page, so steer with the pad on the left. Tilt works from the public link, opened in the phone\'s own browser.';for(const b of document.querySelectorAll('.fs'))b.hidden=!canFull();for(const b of document.querySelectorAll('.fs span'))b.textContent=isFull()?'Leave full screen':'Full screen'}
/** what the two small buttons say just now */
let said='';export function labels(o){const s=JSON.stringify(o);if(s===said)return;said=s;$('tj').querySelector('span').textContent=o.on?'Jump off':'Jump on';$('tj').classList.toggle('go',!!o.time);$('th').hidden=!o.hop;$('tw').querySelector('span').textContent=o.atk?'Attack!':o.on?'More power':'Run faster';$('tw').classList.toggle('at',!!o.atk);$('tw').classList.toggle('rdy',!!o.ready);$('tp').querySelector('span').textContent=o.on?'Pedal':'Run'}
export function phoneInit(doPress,doTap){press=doPress;tap=doTap;const t=$('touch');t.addEventListener('touchstart',down,{passive:false});t.addEventListener('touchmove',move,{passive:false});for(const k of['touchend','touchcancel'])t.addEventListener(k,up);t.addEventListener('contextmenu',e=>e.preventDefault());
 // any touch anywhere turns the phone controls on; a tap is also what lets the page ask for the tilt sensor
 addEventListener('touchend',()=>{if(!phone.can)return;wakeUp();askTilt()},{passive:true});if(phone.can)wakeUp();
 for(const b of document.querySelectorAll('.fs'))b.onclick=()=>full();for(const k of['fullscreenchange','webkitfullscreenchange'])document.addEventListener(k,ui);
 $('ps').value=phone.mode;$('pt').value=phone.feel;$('ps').onchange=e=>{phone.mode=e.target.value;store('cx-psteer',phone.mode);ui()};$('pt').onchange=e=>{phone.feel=e.target.value;store('cx-tilt',phone.feel)};ui()}
