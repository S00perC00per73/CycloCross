// Runs inside the game's page before the game, in the PC and Steam Deck app only.
// The Deck has a touchscreen and real buttons, so tell the game there is no touch: the phone controls then stay away.
Object.defineProperty(Navigator.prototype,'maxTouchPoints',{get:()=>0});
const onDeck=document.currentScript.dataset.deck==='1';
const KEY='cx-desktop-window',isFull=()=>!!document.fullscreenElement;
async function desktopFull(want=!isFull()){
  try{if(!want)return await document.exitFullscreen();
    await document.documentElement.requestFullscreen({navigationUI:'hide'});
    await navigator.keyboard?.lock?.(['Escape'])}catch{} // so Escape pauses the race instead of leaving full screen
}
function desktopStart(deck){
  let w=null;try{w=localStorage.getItem(KEY)}catch{}
  if(deck||w!=='window')desktopFull(true);
  // remember the choice, but not the change that closing the game causes
  let closing=false;addEventListener('beforeunload',()=>closing=true);
  addEventListener('fullscreenchange',()=>setTimeout(()=>{if(closing)return;if(isFull())navigator.keyboard?.lock?.(['Escape']).catch(()=>{});try{localStorage.setItem(KEY,isFull()?'full':'window')}catch{}},300));
}
addEventListener('DOMContentLoaded',()=>{
  // on a small screen like the Deck's, fit the whole menu in one view
  const st=document.createElement('style');st.textContent='.paused #exitapp{display:none}#pan{scrollbar-width:none}@media(max-height:700px){#pan #cards{grid-template-columns:repeat(4,1fr);margin-bottom:10px}#pan #cards button{padding:5px 9px 6px}#pan #cards span{display:none}#pan #cards b{font-size:14px}#pan #cards small{font-size:12px}#pan>div{padding:8px 34px 6px}#pan header,#pan #bar,#pan #quick{margin-bottom:8px}#pan p{margin-bottom:8px}#pan h1{font-size:27px}}';if(onDeck)st.textContent+='.fs{display:none!important}';document.head.append(st); // a Deck is always full screen
  const b=document.createElement('button');b.type='button';b.id='exitapp';b.textContent='Exit game';
  // in the top right corner, where it stays in view whatever the size of the text
  b.style.cssText='position:absolute;right:20px;top:14px;font:600 14px/1.3 inherit;font-family:inherit;color:#eadfd6;background:#14100dcc;padding:8px 14px;min-height:0';
  b.onclick=()=>window.close();document.getElementById('pan')?.append(b);
});
