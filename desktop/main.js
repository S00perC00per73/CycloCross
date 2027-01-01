// The PC and Steam Deck app: a window around the same game files the browser plays. Nothing about the game itself belongs here.
const {app,BrowserWindow,protocol,net,session,shell}=require('electron'),path=require('path'),fs=require('fs'),{pathToFileURL}=require('url');
const GAME=app.isPackaged?path.join(process.resourcesPath,'game'):path.join(__dirname,'..');
const osFile=()=>{try{return fs.readFileSync('/etc/os-release','utf8')}catch{return''}};
const deck=process.env.SteamDeck==='1'||process.platform==='linux'&&/^ID=steamos$/m.test(osFile());
app.commandLine.appendSwitch('disable-component-update'); // the game needs nothing from the internet
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');
protocol.registerSchemesAsPrivileged([{scheme:'game',privileges:{standard:true,secure:true,supportFetchAPI:true,stream:true}}]);
let win=null;
async function serve(req){
  const u=new URL(req.url),f=path.normalize(path.join(GAME,decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname)));
  if(u.pathname==='/desktop.js')return net.fetch(pathToFileURL(path.join(__dirname,'desktop.js')).href);
  if(!f.startsWith(GAME+path.sep)||!fs.existsSync(f))return new Response('Not found',{status:404});
  if(path.basename(f)!=='index.html')return net.fetch(pathToFileURL(f).href);
  const html=fs.readFileSync(f,'utf8').replace('<head>',`<head><script src="desktop.js" data-deck="${deck?1:0}"></script>`);
  return new Response(html,{headers:{'content-type':'text/html; charset=utf-8','content-security-policy':"default-src 'self' 'unsafe-inline' data: blob:"}});
}
function open(){
  win=new BrowserWindow({width:1280,height:800,show:false,backgroundColor:'#14100d',autoHideMenuBar:true,icon:process.platform==='linux'?path.join(GAME,'assets/icon.png'):undefined,
    webPreferences:{contextIsolation:true,nodeIntegration:false,zoomFactor:deck?1.25:1}}); // bigger text on the Deck's 7-inch screen
  win.removeMenu();
  win.once('ready-to-show',()=>{if(!deck)win.maximize();win.show()});
  win.webContents.on('will-navigate',e=>e.preventDefault());
  win.webContents.setWindowOpenHandler(({url})=>{if(/^https:/.test(url))shell.openExternal(url);return{action:'deny'}});
  // the page may only go full screen in answer to a press, so the app gives it one at the start
  win.webContents.on('did-finish-load',()=>win.webContents.executeJavaScript(`desktopStart(${deck})`,true).catch(()=>{}));
  win.webContents.on('before-input-event',(e,i)=>{if(i.type==='keyDown'&&(i.key==='F11'||i.key==='Enter'&&i.alt)){e.preventDefault();win.webContents.executeJavaScript('desktopFull()',true).catch(()=>{})}});
  win.on('closed',()=>win=null);
  win.loadURL('game://play/');
}
if(!app.requestSingleInstanceLock())app.quit();else{
  app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus()}});
  app.on('window-all-closed',()=>app.quit());
  app.whenReady().then(()=>{
    protocol.handle('game',serve);
    const ok=new Set(['fullscreen','keyboardLock','pointerLock','screen-wake-lock']);
    session.defaultSession.setPermissionRequestHandler((_,p,cb)=>cb(ok.has(p)));
    session.defaultSession.setPermissionCheckHandler((_,p)=>ok.has(p));
    open();
  });
}
