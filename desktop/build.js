// Packs the game in the folder above as an app: "node build.js win" (on Windows) or "node build.js deck" (on Linux).
// The version number is read from game.js, so the apps always carry the same number as the browser game.
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const root=path.join(__dirname,'..'),out=path.join(__dirname,'dist'),what=process.argv[2];
if(!['win','deck'].includes(what)){console.error('Say win or deck');process.exit(1)}
const m=/const VERSION='(\d+)\.(\d+)'/.exec(fs.readFileSync(path.join(root,'game.js'),'utf8'));
if(!m)throw Error('No version number in game.js');
const config={
  appId:'io.github.s00perc00per73.cyclocross',
  productName:'CycloCross',
  extraMetadata:{version:`${+m[1]}.${+m[2]}.0`},
  files:['main.js','desktop.js'],
  electronLanguages:['en-US','en-GB'],
  extraResources:[{from:'..',to:'game',filter:['*.js','index.html','manifest.json','assets/**','CREDITS.md']}],
  directories:{output:'dist'},
  publish:null,
  win:{target:'nsis',icon:'../assets/icon.png'},
  nsis:{artifactName:'CycloCross-Windows-Setup.exe',shortcutName:'CycloCross'},
  linux:{target:'dir',icon:'../assets/icon.png',executableName:'cyclocross-bin',category:'Game'}
};
const file=path.join(__dirname,'builder.tmp.json');fs.writeFileSync(file,JSON.stringify(config));
try{execFileSync(process.execPath,[require.resolve('electron-builder/cli.js'),what==='win'?'--win':'--linux','--x64','--config',file],{cwd:__dirname,stdio:'inherit'})}finally{fs.rmSync(file)}
if(what==='deck'){ // the folder name has no version in it, so unpacking an update over the old one keeps the Steam entry working
  const d=path.join(out,'CycloCross');fs.rmSync(d,{recursive:true,force:true});fs.renameSync(path.join(out,'linux-unpacked'),d);
  fs.copyFileSync(path.join(__dirname,'deck','CycloCross'),path.join(d,'CycloCross'));fs.chmodSync(path.join(d,'CycloCross'),0o755);
  fs.copyFileSync(path.join(root,'assets','icon.png'),path.join(d,'icon.png'));
  execFileSync('tar',['-czf','CycloCross-SteamDeck.tar.gz','--owner=0','--group=0','CycloCross'],{cwd:out,stdio:'inherit'});
}
console.log('Built version',m[1]+'.'+m[2]);
