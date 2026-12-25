import {existsSync,readFileSync,readdirSync} from 'node:fs'
import {expect,type Page} from '@playwright/test'
import {assemble,type Loaded} from '../packages/schema/v2.ts'
import {inventory,resolveCommand,restore,type Command,type State} from '../packages/adventure-core/index.ts'
import {parse,spelled,type Learning,type Question} from '../packages/vocab-core/index.ts'

// Spielt jedes Kapitel nur über echte Tipps auf den Bildschirm. Kennt kein bestimmtes Kapitel.
const read=(p:string)=>JSON.parse(readFileSync(p,'utf8'))
const cast=readdirSync('content/characters').map(d=>'content/characters/'+d+'/character.json').filter(p=>existsSync(p)).map(read)
export const chapters:Loaded[]=readdirSync('content/chapters').map(id=>{
 const dir='content/chapters/'+id+'/'
 return assemble(read(dir+'chapter_logic.json'),read(dir+'scene_geometry.json'),cast,()=>true,()=>true)
})
// Ohne die private Schrift, etwa auf GitHub, sagen Textmaße nichts aus.
export const styled=existsSync('packages/web-client/public/font.css')
const core=(s:State)=>({room:s.room,flags:[...s.flags].sort(),locations:s.locations,dialogue:s.dialogue,finished:s.finished})

export class Player{
 errors:string[]=[]
 height=0
 // name: Spieler vom Server. Sein Stand liegt unter eigenen Schlüsseln.
 constructor(readonly page:Page,readonly c:Loaded,readonly name=''){
  page.on('pageerror',e=>this.errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))this.errors.push(m.text())})
 }
 readonly key='walldorf.v3.'
 async open(state?:State){
  await this.page.goto('/?kapitel='+this.c.logic.id)
  if(state){
   await this.page.evaluate(([k,v])=>{localStorage.clear();localStorage.setItem(k!,v!)},[this.key+this.c.logic.id,JSON.stringify(state)])
   await this.page.reload()
  }
  await this.ready()
  this.height=await this.stage()
 }
 async ready(){await expect(this.page.locator('html')).toHaveAttribute('data-ready','1');await this.page.waitForTimeout(60)}
 stage=()=>this.page.locator('#stage').evaluate(e=>Math.round(e.getBoundingClientRect().height))
 state=async():Promise<State|undefined>=>{
  const raw=await this.page.evaluate(k=>localStorage.getItem(k),this.key+this.c.logic.id+this.name)
  return raw?restore(raw,this.c.chapter):undefined
 }
 learned=async():Promise<Learning|undefined>=>{const raw=await this.page.evaluate(k=>localStorage.getItem(k),'walldorf.v3-lernen'+this.name);return raw?parse(raw):undefined}
 async tapAt(x:number,y:number){await this.page.touchscreen.tap(x,y)}
 // Tippt nur, was dort wirklich obenauf liegt. Verdeckte Knöpfe fallen so auf.
 async tap(selector:string,text?:string){
  await expect(this.page.locator('.still')).toHaveCount(0)
  const spot=await this.page.evaluate(([sel,want])=>{
   const el=[...document.querySelectorAll(sel!)].find(e=>want===undefined||e.textContent!.trim()===want)
   if(!el)return 'fehlt'
   el.scrollIntoView({block:'nearest'})
   const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,top=document.elementFromPoint(x,y)
   return top&&(el===top||el.contains(top))?[x,y]:'verdeckt von '+(top?.id||top?.tagName)
  },[selector,text] as const)
  if(typeof spot==='string')throw Error((text??selector)+': '+spot)
  await this.tapAt(spot[0]!,spot[1]!)
 }
 // Sucht in der Trefferfläche den Punkt nahe der Mitte, an dem dieses Ziel wirklich reagiert.
 async object(id:string):Promise<void>{
  const spot=await this.page.evaluate(id=>{
   const g=document.querySelector(`#zones [data-object="${id}"]`),poly=g?.querySelector('polygon')
   if(!poly)return 'nicht zu sehen'
   const r=poly.getBoundingClientRect(),hits:number[][]=[]
   for(let i=1;i<16;i++)for(let j=1;j<16;j++){
    const x=r.x+r.width*i/16,y=r.y+r.height*j/16
    if(document.elementFromPoint(x,y)?.closest('#zones g[role]')===g)hits.push([x,y,(i-8)**2+(j-8)**2])
   }
   return hits.sort((a,b)=>a[2]!-b[2]!)[0]??'nicht zu treffen'
  },id)
  if(typeof spot==='string'){
   // Die Sprechblase darf ein Ziel kurz verdecken. Ein Tipp darauf schließt sie.
   if(await this.page.locator('#line').isVisible()){await this.page.locator('#line').tap();return this.object(id)}
   throw Error(id+': '+spot)
  }
  await this.tapAt(spot[0]!,spot[1]!)
 }
 label=(id:string)=>this.c.logic.objects.find(o=>o.id===id)!.name
 async thing(id:string,bag:string[]){
  if(!bag.includes(id))return this.object(id)
  await this.tap('#tabs button','Inventar');await this.tap('#tray button',this.label(id))
 }
 async command(cmd:Command,s:State){
  const bag=inventory(s)
  if('cancel' in cmd)return this.tap('#tray button','Gespräch beenden')
  if('answer' in cmd)return this.tap('#tray button',this.c.logic.dialogues.find(d=>d.id===s.dialogue)!.choices!.find(o=>o.id===cmd.answer)!.text)
  if(cmd.verb==='gehen'){
   if(this.c.geometry.scenes.some(g=>g.id===s.room&&g.placements.some(p=>p.object===cmd.target)))return this.object(cmd.target)
   const to=this.c.logic.scenes.find(r=>r.id===s.room)!.exits.find(e=>e.object===cmd.target)!.to
   await this.tap('#tabs button','Karte');return this.tap('#tray button',this.c.logic.map.find(m=>m.scene===to)!.name)
  }
  await this.tap('#actions button',{nehmen:'Nehmen',ansehen:'Ansehen',reden:'Reden'}[cmd.verb as string]??'Benutzen')
  const pair=cmd.with?[cmd.target,cmd.with].sort((a,b)=>Number(bag.includes(b))-Number(bag.includes(a))):[cmd.target]
  for(const id of pair)await this.thing(id,bag)
 }
 // Fenster, die man schließen darf, über den untersten Knopf zumachen. „Zurück“ führt erst ins Fenster davor.
 async closeWindow(){for(let i=0;i<3&&await this.page.locator('dialog[open]:not(.practice)').count();i++)await this.tap('dialog>button:last-of-type')}
 async restart(){
  await this.tap('footer button','Einstellungen');await this.tap('dialog button','Kapitel neu starten');await this.tap('dialog button','Ja, neu starten')
  await expect(this.page.locator('dialog')).toBeHidden()
  await expect.poll(async()=>(await this.state())?.turn).toBe(0)
 }
 // Nichts abgeschnitten, nichts verrutscht, keine Fehler.
 async sane(where:string){
  expect(this.errors,where).toEqual([])
  if(!styled)return
  const bad=await this.page.evaluate(()=>{
   const out:string[]=[],cut=(sel:string)=>{for(const e of document.querySelectorAll<HTMLElement>(sel))
    if(getComputedStyle(e).visibility!=='hidden'&&(e.scrollHeight>e.clientHeight+2||e.scrollWidth>e.clientWidth+2))out.push(sel+' abgeschnitten: '+e.textContent!.trim().slice(0,60))}
   cut('#line');cut('#tray button');cut('#chapter');cut('#title');cut('dialog')
   const tray=document.querySelector('#tray')!
   if(tray.scrollHeight>tray.clientHeight+2)out.push('Ablage läuft über: '+tray.textContent)
   const line=document.querySelector('#line')!.getBoundingClientRect(),head=document.querySelector('header')!.getBoundingClientRect()
   if(line.height&&line.top<head.bottom)out.push('Sprechblase zu hoch')
   const foot=document.querySelector('footer')!.getBoundingClientRect()
   if(foot.bottom>innerHeight+1)out.push('Fußleiste nicht zu sehen')
   return out
  })
  expect(bad,where).toEqual([])
  expect(await this.stage(),where+': Bildgröße springt').toBe(this.height)
 }
 async answerWord(right:boolean){
  const l=(await this.learned())!,q=l.runs[this.c.logic.id]!.queue[0]!
  const now=q.kind==='word'?q.question:q.questions[q.answers.length]!,pick=right?now.en:now.options.find(o=>o!==now.en)!
  // „Kurz üben“ wartet, bis der Text weggetippt ist.
  if(q.kind==='practice'&&!await this.page.locator('dialog').isVisible())await this.tap('#line')
  // Steht noch das Ergebnis der letzten Frage da, geht es wie für einen Menschen mit „Nächstes Wort“ weiter.
  if(q.kind==='practice'&&await this.page.locator('dialog .verdict').textContent())await this.tap('dialog button','Nächstes Wort')
  if(now.letters)await this.lay(now,right)
  else await this.tap(q.kind==='word'?'#tray button':'dialog button',pick)
  await expect(this.page.locator(q.kind==='word'?'#line span':'dialog .verdict')).toContainText(right?'Richtig!':'Leider nicht.')
  return q
 }
 // Legt das Wort Buchstabe für Buchstabe. Falsch heißt: zwei verschiedene Buchstaben vertauscht.
 async lay(q:Question,right:boolean,check=true){
  const own=spelled(q.en),k=own.findIndex(c=>c!==own[0])
  if(!right)[own[0],own[k]]=[own[k]!,own[0]!]
  for(const c of own)await this.tap('dialog .letters button:not(:disabled)',c)
  await expect(this.page.locator('dialog .slots button')).toHaveText(own)
  if(check)await this.tap('dialog button:not(:disabled)','Prüfen')
 }
 async exercise(right=true){
  for(;;){
   const q=(await this.learned())?.runs[this.c.logic.id]?.queue[0]
   if(!q||(await this.state())?.dialogue)return
   await this.answerWord(right)
   if(q.kind==='practice'){
    const last=q.answers.length+1===q.questions.length
    await this.tap('dialog button',last?'Weiterspielen':'Nächstes Wort')
    // Danach verspricht kein „weiter“ mehr einen Text, der längst da war.
    if(last&&!(await this.state())?.finished){await expect(this.page.locator('dialog')).toBeHidden();await expect(this.page.locator('#line')).not.toHaveClass(/more/)}
   }
  }
 }
 // Führt den Weg aus und vergleicht nach jedem Schritt mit dem Regelwerk.
 async play(path:Command[],from:State,right=true){
  let s=from
  for(const cmd of path){
   const r=resolveCommand(s,this.c.chapter,cmd)
   expect(r.ok).toBe(true)
   // Reines Umherlaufen bewirkt nichts und wird übersprungen.
   if('verb' in cmd&&cmd.verb==='gehen'&&r.state.room===s.room){s=r.state;continue}
   await this.command(cmd,s);s=r.state
   const where=JSON.stringify(cmd)
   await expect.poll(async()=>{const now=await this.state();return now&&core(now)},{message:where,timeout:15000}).toEqual(core(s))
   // Auch auf dem Bildschirm muss stehen, was die Regeln sagen.
   const said=r.ok?r.events.find(e=>e.type==='say'):undefined
   if(said)await expect(this.page.locator('#line span'),where).toHaveText(said.text)
   await this.page.waitForTimeout(30)
   await this.sane(where);await this.exercise(right);await this.sane(where+' nach der Übung')
  }
  return s
 }
}
