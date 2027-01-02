// node test/smoke.cjs PROGRAM [PICTURE_PREFIX]: starts the packaged app, opens each course in turn and starts a race with a pretend gamepad.
const {spawn}=require('child_process'),fs=require('fs');const [,,prog,out]=process.argv;process.exitCode=1; // until every check has run
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const soft=['--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader'];
(async()=>{
  const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
  const p=spawn(prog,['--remote-debugging-port=9333',...(process.env.REAL_GPU?[]:soft)],{env,stdio:'inherit'});let gone=false;p.on('exit',()=>gone=true);
  let t;for(let i=0;i<60&&!t;i++){await wait(500);if(gone)throw Error('The app closed by itself');try{t=(await(await fetch('http://127.0.0.1:9333/json')).json()).find(x=>x.type==='page')}catch{}}
  if(!t)throw Error('No window after 30 seconds');
  const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let n=0;const q={},bad=[];
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){q[m.id]?.(m);return}if(m.method==='Runtime.exceptionThrown')bad.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);if(m.method==='Network.responseReceived'&&m.params.response.status>=400)bad.push(m.params.response.status+' '+m.params.response.url)};
  const cmd=(method,params={})=>new Promise(r=>{q[++n]=r;ws.send(JSON.stringify({id:n,method,params}))});
  const ev=async x=>{const r=await cmd('Runtime.evaluate',{expression:x,awaitPromise:true,returnByValue:true});if(r.result.exceptionDetails)throw Error(x+': '+r.result.exceptionDetails.exception?.description);return r.result.result.value};
  const until=async(x,s)=>{for(let i=0;i<s*4;i++){if(await ev(x).catch(()=>false))return true;await wait(250)}return false};
  const shot=async k=>{if(out)fs.writeFileSync(`${out}_${k}.png`,Buffer.from((await cmd('Page.captureScreenshot')).result.data,'base64'))};
  await cmd('Runtime.enable');await cmd('Network.enable');await cmd('Page.enable');
  const PAD=`window.__b=[];const gp=()=>({connected:true,id:'test',index:0,axes:[0,0,0,0],buttons:Array.from({length:17},(_,i)=>({pressed:__b.includes(i),value:+__b.includes(i)})),timestamp:performance.now()});navigator.getGamepads=()=>[gp()];`;
  await cmd('Page.addScriptToEvaluateOnNewDocument',{source:PAD});
  const frames=()=>ev('new Promise(r=>{let n=0;const f=()=>++n>3?r():requestAnimationFrame(f);requestAnimationFrame(f)})');
  const press=async b=>{await ev(`__b=[${b}]`);await frames();await ev('__b=[]');await frames()}; // held for a few pictures, however slow they are
  let fail=0;const say=(ok,s)=>{if(!ok)fail++;console.log(ok?'ok  ':'FAIL',s)};
  const list=(process.env.COURSES||'koppenberg').split(',');
  for(const c of list){
    await ev(`localStorage.setItem('cx-course','${c}');localStorage.setItem('cx-intro','1');localStorage.setItem('cx-gfx','0');localStorage.setItem('cx-mode','free')`);
    await cmd('Page.reload');await wait(1500);
    say(await until(`!document.querySelector('#sg').hidden`,90),c+' loads, '+await ev(`document.querySelector('#ver').textContent`));
    if(c===list[0]){await shot('splash');say(await ev('location.href')==='game://play/','runs from its own files');say(await ev('navigator.maxTouchPoints')===0&&!await ev(`document.documentElement.classList.contains('touch')||document.body.classList.contains('touch')`),'no touch controls');
      console.log('     window',await ev('innerWidth+"x"+innerHeight+" scale "+devicePixelRatio+", full screen "+!!document.fullscreenElement'));}
    const menu=`!document.querySelector('#pan').hidden&&!document.querySelector('#go').disabled&&document.body.classList.contains('inm')`,film=`document.body.classList.contains('film')`;
    await press(0);await wait(900);
    if(await ev(film)){say(true,'the film plays after the splash');if(c===list[0])await shot('film');await press(0);say(await until('!('+film+')',40),'A skips the film')} // since 0.48 on every start
    say(await until(menu,90),'the menu opens');
    if(c===list[0])await shot('menu');
    say(await ev(`(e=>!!e?.checkVisibility()&&e.getBoundingClientRect().bottom<=innerHeight)(document.querySelector('#exitapp'))`),'menu shows Exit game');
    if(await ev(`!!document.querySelector('#alt')&&document.querySelector('#md').value==='champ'`)){await ev(`document.querySelector('#alt').click()`);say(await until(menu+`&&document.querySelector('#md').value==='free'`,90),'free play opens from the championship');if(c===list[0])await shot('free')}
    await ev(`document.querySelector('#go').focus()`);await press(0);
    say(await until(`document.querySelector('#pan').hidden`,20),c+' starts from the gamepad');
    await shot(c);await ev('__b=[7];__t.R.setSize(160,100,false)'); // a tiny picture, because this draws without a graphics card
    const rides=await until(`+document.querySelector('#kmh').textContent>0`,150);say(rides,c+' rides on the trigger, '+await ev(`document.querySelector('#kmh').textContent`)+' km/h');await ev('__b=[]');
  }
  say(!bad.length,'no errors '+bad.slice(0,5).join('; '));
  ev(`document.querySelector('#exitapp').click()`).catch(()=>{}); // no answer comes back from a closed window
  for(let i=0;i<20&&!gone;i++)await wait(250);say(gone,'Exit game closes the app');
  if(!gone)p.kill();process.exit(fail?1:0);
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
