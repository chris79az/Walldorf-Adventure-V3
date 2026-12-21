import {choices,inventory,resolveCommand,save,start,visibleTargets,type Action,type Command} from '../adventure-core/index.ts'
import {pairAction,useAction} from '../adventure-core/input.ts'
import {applies,current,standId} from '../schema/v2.ts'
import {chapters,chapterImage,characterImage,load} from './load.ts'
import {createScene,type Visible} from './scene.ts'
import {open,storeKey} from './store.ts'

const el=(s:string)=>document.querySelector<HTMLElement>(s)!
const stage=document.querySelector<SVGSVGElement>('#stage')!
const modal=document.querySelector('dialog')!
const loaded=load(new URLSearchParams(location.search).get('kapitel')??chapters[0]!)
const {logic,geometry,characters,chapter}=loaded
const player=characters[logic.player]!
const picture=(path:string)=>chapterImage(logic.id,path)!
const objects=new Map(logic.objects.map(o=>[o.id,o]))
const label=(id:string)=>objects.get(id)?.name??id
const cap=(s:string)=>s[0]!.toUpperCase()+s.slice(1)

const buttons={nehmen:'take',ansehen:'look',reden:'talk',benutzen:'use'}
const tabs={Inventar:'inventory',Karte:'map',Vokabeln:'vocab'}
type Button=keyof typeof buttons
type Tab=keyof typeof tabs
let stored:ReturnType<typeof open>
try{stored=open(k=>localStorage.getItem(k),loaded)}
catch{stored={state:start(chapter),fresh:true,safe:false,note:'Dieser Browser speichert nicht. Beim Schließen geht der Stand verloren.'}}
let {state,safe}=stored
let verb:Button='ansehen',first='',tab:Tab='Karte',attempt=0,job=0
let reduced=matchMedia('(prefers-reduced-motion: reduce)').matches

const geometryOf=(room:string)=>geometry.scenes.find(s=>s.id===room)!
const sceneName=(room:string)=>logic.scenes.find(s=>s.id===room)!.name
let geo=geometryOf(state.room)
// Eine Szene erscheint erst, wenn alle ihre Bilder geladen sind. Nach acht Sekunden geht es trotzdem weiter.
const cache=new Map<string,Promise<unknown>>()
const keep:HTMLImageElement[]=[]
function fetchImage(url:string){
 let p=cache.get(url)
 if(!p){
  const img=new Image();keep.push(img);img.src=url
  p=img.decode().catch(()=>undefined);cache.set(url,p)
 }
 return p
}
const bodyImages=(id:string)=>[...characters[id]!.body?.parts.map(p=>p.image)??[],...characters[id]!.portrait?[characters[id]!.portrait!]:[]]
 .map(p=>characterImage(id,p)!)
function images(room:string){
 const g=geometryOf(room),people=[player.id,...g.placements.flatMap(p=>objects.get(p.object)?.character??[])]
 return [picture(g.background),...people.flatMap(bodyImages),
  ...g.placements.flatMap(p=>[p.image,...(p.states??[]).map(s=>s.image)]).flatMap(p=>p?[picture(p)]:[])]
}
const ready=(room:string)=>Promise.race([Promise.all(images(room).map(fetchImage)),new Promise(done=>setTimeout(done,8000))])
const build=()=>createScene(stage,geo,sceneName(geo.id),picture(geo.background),player,p=>characterImage(player.id,p)!)
let scene=build()
function arrive(){
 const at=geo.entries.find(e=>e.id===state.point)?.at??geo.placements.find(p=>standId(p.object)===state.point)?.stand
 scene.place(at??geo.entries[0]!.at)
}
function persist(){if(safe)try{localStorage.setItem(storeKey(logic.id),save(state))}catch{safe=false}}

function button(parent:HTMLElement,text:string,click:()=>void,icon=''){
 const b=document.createElement('button')
 b.type='button'
 if(icon){const i=document.createElement('i');i.className='ref-icon';i.dataset.art=icon;b.append(i)}
 b.append(document.createTextNode(text));b.onclick=click;parent.append(b)
 return b
}

// Während die Bilder laden, bleibt die alte Szene stehen und nimmt keine Eingaben an.
async function enter(){
 el('main').inert=true
 await ready(state.room)
 geo=geometryOf(state.room);scene=build();arrive();el('main').inert=false
}

// Textfeld. Weitere Texte warten, bis der aktuelle geschlossen wird.
let waiting:(()=>void)[]=[]
function dismiss(){
 const next=waiting.shift()
 if(next)next()
 else el('#line').style.visibility='hidden'
}
function say(text:string,speaker=player.id){
 const who=characters[speaker]!,url=who.portrait&&characterImage(speaker,who.portrait)
 el('#line').style.visibility='visible'
 el('#line b').textContent=who.name.toUpperCase()
 el('#line span').textContent=text
 el('#line div').scrollTop=0
 el('#portrait').style.display=url?'':'none'
 if(url)el('#portrait').setAttribute('src',url)
}
function speak(id:string){const d=logic.dialogues.find(d=>d.id===id)!;say(d.text,d.speaker)}
const tell=(text:string)=>{waiting=[];say(text)}
function finale(){
 el('#line').style.visibility='hidden'
 const add=panel('Geschafft!',(logic.hints.find(h=>applies(h.when,state,logic))?.text??'Das Kapitel ist gelöst.')+' Fortschritt: '+el('#progress').textContent,'Umsehen')
 add('Von vorn spielen',restart)
}
const hint=()=>tell(logic.hints.find(h=>applies(h.when,state,logic))?.text??'Ich schaue mich noch einmal um.')

function sentence(hover=''){
 el('#intention').textContent=cap(verb)+' '+(first?label(first)+' mit ':'')+(hover||'…')
}
function choose(v:Button){++job;scene.stop();verb=v;first='';controls()}
function change(t:Tab){tab=t;controls()}

const exitTo=(room?:string)=>room===undefined?undefined:logic.scenes.find(s=>s.id===state.room)!.exits
 .find(e=>e.to===room&&visibleTargets(state,chapter).some(t=>t.id===e.object))
function tray(){
 const area=el('#tray');area.replaceChildren();area.className=''
 const message=(text:string)=>{const p=document.createElement('p');p.textContent=text;area.append(p)}
 const options=choices(state,chapter)
 if(options.length){
  area.className='answers'
  for(const o of options)button(area,o.text,()=>void reply({answer:o.id}))
  button(area,'Gespräch beenden',()=>void reply({cancel:true}))
 }else if(tab==='Karte')for(const m of logic.map){
  const here=m.scene===state.room,exit=exitTo(m.scene)
  const b=button(area,m.name,()=>{
   if(here)tell('Hier bin ich schon.')
   else if(exit)void run({verb:'gehen',target:exit.object})
   else tell(m.blocked)
  })
  const pic=document.createElement('span')
  pic.style.backgroundImage='url('+picture(here||exit?m.image:m.locked??m.image)+')'
  b.className='place'+(here?' current':'');b.prepend(pic)
 }else if(tab==='Vokabeln'){
  if(!logic.words.length)message('Noch keine Wörter in diesem Kapitel.')
  area.className='words'
  for(const v of logic.words){const p=document.createElement('p');p.textContent=v.en+' · '+v.de;area.append(p)}
 }else{
  const bag=inventory(state)
  if(!bag.length)message('Noch nichts eingesteckt.')
  for(const id of bag){
   const b=button(area,label(id),()=>pick(id)),img=new Image()
   img.alt='';img.src=picture(objects.get(id)!.icon!);b.prepend(img);b.classList.toggle('active',first===id)
  }
 }
}
function controls(){
 sentence()
 for(const b of document.querySelectorAll<HTMLElement>('#actions button,#tabs button')){
  const on=b.dataset.key===verb||b.dataset.key===tab
  b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))
 }
 const {steps,total}=logic.progress,done=steps.filter(w=>applies(w,state,logic)).length
 el('#progress').textContent=done+'/'+total
 el('#progress').style.setProperty('--progress',done/total*100+'%')
 const place=logic.map.findIndex(m=>m.scene===state.room)
 el('#place').textContent=place<0?sceneName(state.room):`Ort ${place+1} / ${logic.map.length}`
 tray()
}
function paint(){
 const items=visibleTargets(state,chapter).flatMap((t):Visible[]=>{
  const placement=geo.placements.find(p=>p.object===t.id)
  if(!placement)return []
  const {hotspot,marker,overlay}=current(placement,state,logic),who=objects.get(t.id)!.character
  return [{placement,name:t.name,hotspot,marker,
   ...(placement.image?{image:picture(placement.image)}:{}),
   ...(overlay?{overlay:{url:picture(overlay.image),box:overlay.box}}:{}),
   ...(who&&placement.at?{figure:{who:characters[who]!,images:(p:string)=>characterImage(who,p)!}}:{})}]
 })
 scene.show(items,pick,sentence);controls()
}

function pick(id:string){
 if(verb!=='benutzen')return void run({verb,target:id})
 if(first===id)return choose('benutzen')
 if(first)return void run(pairAction(chapter,first,id,objects.get(id)!.type==='figure'))
 const action=useAction(state,chapter,id)
 if(action)return void run(action)
 ++job;first=id;controls();tell('Womit soll ich das benutzen?')
}
async function run(action:Action){
 if(state.finished)return finale()
 const mine=++job,seen=visibleTargets(state,chapter)
 const focus=[action.with,action.target].find(id=>seen.some(t=>t.id===id))
 el('#intention').textContent=cap(action.verb)+' '+label(action.target)+(action.with?(action.verb==='geben'?' an ':' mit ')+label(action.with):'')
 waiting=[];dismiss()
 const place=geo.placements.find(p=>p.object===focus)
 const fallback=action.verb==='gehen'&&!place?geo.entries[0]!.at:undefined
 const to=place?.stand??fallback
 if(to&&await scene.walk(to,reduced)===false||mine!==job)return
 verb='ansehen';first='';await commit(action)
}
async function reply(command:Command){++job;waiting=[];dismiss();await commit(command)}
async function commit(command:Command){
 const reachable=()=>logic.map.filter(m=>exitTo(m.scene)).length
 const before=state.room,places=reachable(),result=resolveCommand(state,chapter,command,attempt++)
 if(!result.ok){controls();return tell(result.reason)}
 state=result.state;persist()
 const moved=state.room!==before
 if(moved){await enter();tab='Inventar'}
 else if(reachable()>places)tab='Karte'
 else if(result.events.some(e=>e.type==='move'))tab='Inventar'
 paint()
 const arrival=moved&&logic.scenes.find(s=>s.id===state.room)!.arrival
 if(arrival)speak(arrival)
 for(const e of result.events){
  if(e.type==='say')speak(e.dialogue)
  // Wörter und Auswertung folgen in Paket 04.
  if(e.type==='finished')waiting.push(finale)
  if(e.type==='practice')panel('Kurz üben','Hier startet die Übung mit fünf Wörtern. Bereich: '+e.unit,'Weiter')
 }
}

function panel(title:string,text:string,close='Schließen'){
 const h=document.createElement('h2'),p=document.createElement('p')
 h.textContent=title;p.textContent=text;modal.replaceChildren(h,p)
 const b=button(modal,close,()=>modal.close())
 if(!modal.open)modal.showModal()
 return (label:string,click:()=>void)=>{modal.insertBefore(button(modal,label,click),b)}
}
const saved=()=>panel('Spielstand',(safe?'Dein Stand wird nach jedem Schritt in diesem Browser gespeichert. ':'Dieser Stand wird nicht gespeichert. ')
 +'Fortschritt: '+el('#progress').textContent)
const team=()=>panel('Multiplayer','Du spielst allein. Gemeinsam spielen kommt nach der ersten Version.')
async function restart(){
 modal.close();state=start(chapter);safe=true;persist();waiting=[]
 ++job;await enter();verb='ansehen';first='';tab='Karte';paint();begin(false)
}
function settings(){
 const add=panel('Einstellungen','Änderungen gelten sofort.')
 add(reduced?'Laufbewegung einschalten':'Laufbewegung ausschalten',()=>{reduced=!reduced;modal.close()})
 add('Spiel neu starten',()=>{
  const ask=panel('Neu starten?','Dein Stand in diesem Kapitel wird gelöscht.','Abbrechen')
  ask('Ja, neu starten',()=>{
   restart()
  })
 })
}

stage.addEventListener('click',e=>{
 const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(stage.getScreenCTM()!.inverse()),[w,h]=geo.size
 if(p.x<0||p.y<0||p.x>w||p.y>h)return
 ++job;dismiss();void scene.roam([p.x,p.y],reduced)
})
let timer=0
function reveal(){
 scene.reveal(true);clearTimeout(timer);timer=window.setTimeout(()=>scene.reveal(false),3000)
}
for(const [v,icon] of Object.entries(buttons))button(el('#actions'),cap(v),()=>choose(v as Button),icon).dataset.key=v
for(const [t,icon] of Object.entries(tabs))button(el('#tabs'),t,()=>change(t as Tab),icon).dataset.key=t
button(el('footer'),'Spielstand',saved,'save');button(el('footer'),'Hinweise',hint,'hint')
button(el('footer'),'Multiplayer',team,'team');button(el('footer'),'Einstellungen',settings,'settings')
el('#solo').onclick=team;el('#chapter').onclick=saved;el('#settings').onclick=settings
el('#line').onclick=dismiss
el('#show').onclick=reveal
el('#talk').onclick=()=>{const l=el('#line');l.style.visibility=l.style.visibility==='hidden'?'visible':'hidden'}
document.addEventListener('keydown',e=>{
 if(modal.open)return
 if(e.key==='Escape')choose('ansehen')
 if(e.code==='Space'&&!(e.target as Element).closest('button')){e.preventDefault();reveal()}
})
el('#title').textContent=logic.title
document.title='Walldorf Adventure · '+logic.title

// Die Bedienung wird nur beim allerersten Start erklärt, danach beginnt gleich die Geschichte.
function begin(explain:boolean){
 waiting=[]
 if(logic.intro)waiting.push(()=>speak(logic.intro!))
 if(explain)say('Tippe auf den Boden, dann laufe ich los. Goldene Zeichen zeigen, wo etwas zu tun ist.')
 else dismiss()
}
arrive();paint()
const known='walldorf.v3.bedienung'
let unknown=true
try{unknown=!localStorage.getItem(known);localStorage.setItem(known,'1')}catch{/* ohne Speicher jedes Mal erklären */}
void ready(state.room).then(()=>{
 document.documentElement.dataset.ready='1'
 el('#boot').remove()
 if(stored.fresh)begin(unknown);else if(state.finished)finale();else hint()
 if(stored.note)panel('Spielstand',stored.note)
 // Die übrigen Räume im Hintergrund laden, damit der Wechsel sofort klappt.
 for(const s of logic.scenes)void ready(s.id)
})
