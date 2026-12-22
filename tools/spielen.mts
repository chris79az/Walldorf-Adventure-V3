import {spawn} from 'node:child_process'
import {existsSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {chromium} from '@playwright/test'
import sharp from 'sharp'

// Durchgang als Kind: von Hand tippen und Bild für Bild ansehen, was auf dem Handy steht.
// npm run spielen -- start <kapitel>              frisches Handy, leerer Speicher
// npm run spielen -- "tipp 195,560" "tipp 101,453; tipp 236,200; warte 3"
//   Jedes Argument ergibt ein Bild, alle zusammen liegen in dist/spielen/folge.png. Punkte wie auf dem Handy, 390 × 664.
// npm run spielen -- stopp                        Vorschau und Browser wieder beenden
// Schritte: tipp X,Y · warte SEKUNDEN · neuladen
const PORT=4369,CDP=9369,HOME='dist/spielen',START=HOME+'/start.json',url=`http://127.0.0.1:${PORT}/`
const args=process.argv.slice(2),up=async(u:string)=>{try{return (await fetch(u)).ok}catch{return false}}
const wait=(ms:number)=>new Promise(done=>setTimeout(done,ms))
const until=async(u:string)=>{for(let i=0;i<60&&!await up(u);i++)await wait(250);if(!await up(u))throw Error('Nicht erreichbar: '+u)}
if(!args.length)throw Error('Aufruf: npm run spielen -- start <kapitel>, danach npm run spielen -- "tipp X,Y" …')
mkdirSync(HOME,{recursive:true})
const fresh=args[0]==='start',stop=()=>{
 if(existsSync(START))for(const pid of JSON.parse(readFileSync(START,'utf8')) as number[])try{process.kill(pid)}catch{/* läuft nicht mehr */}
 rmSync(START,{force:true})
}
if(args[0]==='stopp'){stop();process.exit()}
if(fresh){
 stop();await wait(400);rmSync(HOME+'/handy',{recursive:true,force:true})
 const chrome=[process.env.CHROME??'','/usr/bin/google-chrome','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p=>p&&existsSync(p))
 if(!chrome)throw Error('Chrome nicht gefunden, Pfad mit CHROME=… angeben')
 const run=(cmd:string,list:string[])=>{const p=spawn(cmd,list,{detached:true,stdio:'ignore'});p.unref();return p.pid!}
 const pids=[run(process.execPath,['node_modules/vite/bin/vite.js','preview','packages/web-client','--host','127.0.0.1','--port',String(PORT),'--strictPort']),
  run(chrome,['--headless=new','--no-sandbox','--no-first-run','--disable-background-networking','--no-proxy-server','--remote-debugging-port='+CDP,'--user-data-dir='+process.cwd()+'/'+HOME+'/handy','--touch-events=enabled','about:blank'])]
 writeFileSync(START,JSON.stringify(pids));await until(url)
}
await until(`http://127.0.0.1:${CDP}/json/version`)
const browser=await chromium.connectOverCDP(`http://127.0.0.1:${CDP}`),page=browser.contexts()[0]!.pages()[0]!,phone=await page.context().newCDPSession(page)
page.on('pageerror',e=>console.log('FEHLER IM SPIEL: '+e.message))
await phone.send('Emulation.setDeviceMetricsOverride',{width:390,height:664,deviceScaleFactor:2,mobile:true})
await phone.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1})
const ready=()=>page.waitForSelector('html[data-ready]',{timeout:15000})
if(fresh){await page.goto(url+(args[1]?'?kapitel='+args[1]:''));await ready()}
const pictures:Buffer[]=[]
for(const [n,arg] of (fresh?['warte 0']:args).entries()){
 for(const step of arg.split(';').map(s=>s.trim())){
  const [what,value='']=step.split(' ')
  if(what==='tipp'){
   const [x,y]=value.split(',').map(Number)
   await phone.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x!,y:y!}]});await phone.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait(500)
  }else if(what==='warte')await wait(Number(value)*1000)
  else if(what==='neuladen'){await page.reload();await ready()}
  else throw Error('Unbekannter Schritt: '+step)
 }
 await wait(900)
 const seen=await page.evaluate(()=>{
  const text=(s:string)=>{const e=document.querySelector<HTMLElement>(s);return e&&getComputedStyle(e).visibility!=='hidden'?e.innerText.replace(/\n+/g,' | '):''}
  return {Blase:text('#line'),Fenster:text('dialog[open]'),Kopf:text('#score'),Unten:text('#tray')}
 })
 console.log((n+1)+'. '+arg);for(const [k,v] of Object.entries(seen))if(v)console.log('   '+k+': '+v)
 pictures.push(await page.screenshot())
}
const small=await Promise.all(pictures.map(p=>sharp(p).resize(468).png().toBuffer())),{height}=await sharp(small[0]!).metadata()
await sharp({create:{width:472*small.length-4,height:height!,channels:3,background:'#000'}}).composite(small.map((input,i)=>({input,left:472*i,top:0}))).png().toFile(HOME+'/folge.png')
console.log('Bilder: '+HOME+'/folge.png');await browser.close()
