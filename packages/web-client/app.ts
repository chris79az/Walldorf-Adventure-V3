import {choices,inventory,resolveCommand,save,start,visibleTargets,type Action,type Command} from '../adventure-core/index.ts'
import {afterwards,pairAction,useAction} from '../adventure-core/input.ts'
import {applies,barred,current,standId} from '../schema/v2.ts'
import {answer,currentQuestion,empty,leave,offer,parse,pending,prefer,restartRun,standing,units,worth,type Learning,type Word} from '../vocab-core/index.ts'
import {first as home,chapterImage,characterImage,load,schoolWords,series} from './load.ts'
import {createScene,type Visible} from './scene.ts'
import {choose as pickPlayer,lastKey,learnKey,open,own,storeKey,who} from './store.ts'
import {clash,listen,record,settle,status,sync,touch,touchUnit} from './sync.ts'

const el=(s:string)=>document.querySelector<HTMLElement>(s)!
const stage=document.querySelector<SVGSVGElement>('#stage')!
const modal=document.querySelector('dialog')!
// Ohne Angabe in der Adresse geht es dort weiter, wo zuletzt gespielt wurde.
let last:string|null=null
try{last=localStorage.getItem(lastKey)}catch{/* dann beginnt das erste Kapitel */}
const loaded=load(new URLSearchParams(location.search).get('kapitel')??series.find(c=>c.id===last)?.id??home)
const {logic,geometry,characters,chapter}=loaded
if(series.some(c=>c.id===logic.id))try{localStorage.setItem(lastKey,logic.id)}catch{/* siehe oben */}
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
// Der Lernstand liegt getrennt vom Abenteuer. Vor jeder Änderung neu lesen, falls ein zweiter Tab offen ist.
let learned:Learning=empty(),learnSafe=true
function recall(){
 if(learnSafe)try{const raw=localStorage.getItem(learnKey);learned=raw?parse(raw):empty()}
 catch{learnSafe=false} // unlesbar: bleibt unverändert liegen, dieser Lernstand gilt nur bis zum Schließen
 return learned
}
function learn(next:Learning){
 learned=next
 if(learnSafe)try{localStorage.setItem(learnKey,JSON.stringify(next));touch(logic.id)}catch{learnSafe=false}
}
recall()
// Beginnt das Abenteuer neu, beginnen auch seine Fragen neu.
if(stored.fresh&&learned.runs[logic.id])learn(restartRun(learned,logic.id))
const exercise=()=>state.dialogue===null?pending(learned,logic.id):undefined
// chosen: Der Spieler hat den Knopf selbst gewählt. Ohne Wahl heißt eine Person antippen, mit ihr zu reden.
let verb:Button='ansehen',chosen=false,first='',tab:Tab='Karte',attempt=0,job=0
let leaving=false,resting=[-1,-1] // unterwegs zu einem anderen Ort; Stelle des letzten Klicks ins Bild
let reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const motionKey='walldorf.v3.laufbewegung'
try{const wish=localStorage.getItem(motionKey);if(wish)reduced=wish==='aus'}catch{/* dann gilt die Einstellung des Geräts */}

const geometryOf=(room:string)=>geometry.scenes.find(s=>s.id===room)!
const sceneName=(room:string)=>logic.scenes.find(s=>s.id===room)!.name
let geo=geometryOf(state.room)
// Eine Szene erscheint erst, wenn alle ihre Bilder geladen sind. Nach 30 Sekunden geht es trotzdem weiter.
// Bricht die Verbindung ab, versucht es ein Bild noch zweimal.
const cache=new Map<string,Promise<unknown>>(),present=new Set<string>()
const keep:HTMLImageElement[]=[]
async function obtain(url:string,tries=3):Promise<void>{
 const img=new Image();img.src=url
 try{await img.decode();keep.push(img);present.add(url)}
 catch{if(tries>1){await new Promise(done=>setTimeout(done,1000));return obtain(url,tries-1)}cache.delete(url)}
}
function fetchImage(url:string){
 let p=cache.get(url)
 if(!p){p=obtain(url);cache.set(url,p)}
 return p
}
const bodyImages=(id:string)=>[...characters[id]!.body?.parts.map(p=>p.image)??[],...characters[id]!.portrait?[characters[id]!.portrait!]:[]]
 .map(p=>characterImage(id,p)!)
function images(room:string){
 const g=geometryOf(room),people=[player.id,...g.placements.flatMap(p=>objects.get(p.object)?.character??[])]
 return [picture(g.background),...people.flatMap(bodyImages),
  ...g.placements.flatMap(p=>[p.image,...(p.states??[]).map(s=>s.image)]).flatMap(p=>p?[picture(p)]:[])]
}
const ready=(room:string)=>Promise.race([Promise.all(images(room).map(fetchImage)),new Promise(done=>setTimeout(done,30000))])
const build=()=>createScene(stage,geo,sceneName(geo.id),picture(geo.background),player,p=>characterImage(player.id,p)!)
let scene=build()
function arrive(){
 const at=geo.entries.find(e=>e.id===state.point)?.at??geo.placements.find(p=>standId(p.object)===state.point)?.stand
 scene.place(at??geo.entries[0]!.at)
}
function persist(){if(safe)try{localStorage.setItem(storeKey(logic.id),save(state));touch(logic.id)}catch{safe=false}}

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
 const slow=setTimeout(()=>{el('#intention').textContent=sceneName(state.room)+' wird geladen …'},600)
 await ready(state.room);clearTimeout(slow)
 clearTimeout(timer);timer=0
 geo=geometryOf(state.room);scene=build();arrive();el('main').inert=false
}

// Textfeld. Weitere Texte warten, bis der aktuelle geschlossen wird. Ein kleines „weiter“ zeigt das an.
let waiting:(()=>void)[]=[],closing=0,ended=false
const over=()=>state.finished&&!ended&&!exercise()
const mark=()=>{
 el('#line').classList.toggle('more',waiting.length>0||over())
 const on=el('#line').style.visibility!=='hidden'
 el('#talk').classList.toggle('active',on);el('#talk').setAttribute('aria-pressed',String(on))
}
const silence=()=>{el('#line').style.visibility='hidden';mark()}
function dismiss(){
 const next=waiting.shift()
 if(next)next()
 else if(exercise()?.kind==='practice')practice()
 else if(over())finale()
 else quiet()
}
// Mitten im Gespräch bleibt der Text stehen, sonst wüsste man nicht mehr, worauf man antwortet.
function quiet(){if(state.dialogue!==null)blink(el('#line'));else silence()}
// Kurzes Aufleuchten, damit auch ein wiederholter Satz als Antwort erkennbar ist
function blink(n:HTMLElement){n.classList.remove('new');void n.offsetWidth;n.classList.add('new')}
function say(text:string,speaker=player.id,tip=false){
 const who=characters[speaker]!,url=!tip&&who.portrait&&characterImage(speaker,who.portrait),line=el('#line')
 line.style.visibility='visible';line.classList.toggle('hint',tip)
 el('#line b').textContent=tip?'HINWEIS':who.name.toUpperCase()
 el('#line span').textContent=text
 // Ein Porträt erscheint erst, wenn es geladen ist. Sonst stünde so lange noch das vorige da.
 const face=el('#portrait');face.style.display=url?'':'none'
 if(url){
  face.style.visibility=present.has(url)?'':'hidden';face.setAttribute('src',url)
  if(!present.has(url))void fetchImage(url).then(()=>{if(face.getAttribute('src')===url)face.style.visibility=''})
 }
 blink(line)
 mark()
}
function speak(id:string){const d=logic.dialogues.find(d=>d.id===id)!;say(d.text,d.speaker)}
const tell=(text:string)=>{waiting=[];say(text)}
function finale(){
 clearTimeout(closing);ended=true;waiting=[];silence()
 const next=following(),last=!next&&series.some(c=>c.id===logic.id)
 const add=panel('Geschafft!',(logic.hints.find(h=>applies(h.when,state,logic))?.text??'Das Kapitel ist gelöst.')
  +' Fortschritt: '+el('#progress').textContent+' · '+learned.xp+' XP'+(last?'. Das war bisher das letzte Kapitel.':''),'Umsehen')
 if(next)add('Weiter: '+next.title,()=>go(next.id))
 add('Von vorn spielen',anew)
 controls()
}
// Die Startadresse nennt kein Kapitel und zeigt immer das letzte. Vor dem Wechsel bekommt sie ihres, damit „Zurück“ im Browser wieder hierher führt.
const go=(id:string)=>{
 if(!new URLSearchParams(location.search).has('kapitel'))history.replaceState(null,'','?kapitel='+logic.id)
 location.search='?kapitel='+id
}
const following=()=>series.some(c=>c.id===logic.id)?series[series.findIndex(c=>c.id===logic.id)+1]:undefined
// Jedes Kapitel hat seinen eigenen Spielstand, XP und Wörter gelten für alle.
function chapters(){
 const add=panel('Kapitel','Jedes Kapitel merkt sich seinen Stand. XP zählen für alle zusammen.')
 for(const c of series)add(c.title+(done(c.id)?' · geschafft':'')+(c.id===logic.id?' · hier bist du':''),()=>c.id===logic.id?modal.close():go(c.id))
}
function done(id:string){
 if(id===logic.id)return state.finished
 try{return (JSON.parse(localStorage.getItem(storeKey(id))??'null') as {finished?:unknown}|null)?.finished===true}catch{return false}
}
const advice=()=>logic.hints.find(h=>applies(h.when,state,logic))?.text??'Ich schaue mich noch einmal um.'
// Der Knopf zeigt den Hinweis als eigene Blase, die bei jedem Druck neu erscheint.
// Während eines Gesprächs oder einer Wortfrage erinnert er an die offene Frage. Ein Hinweis passte nicht zu den Antworten darunter.
function hint(){
 if(state.dialogue!==null)return remind(true)
 if(exercise()?.kind==='word'){busy();return blink(el('#tray'))}
 waiting=state.finished?[finale]:[];say(advice(),player.id,true)
}
// Mitten im Gespräch: sagen, dass jemand auf Antwort wartet. „weiter“ zeigt die Frage noch einmal.
function remind(tip=false){
 const d=logic.dialogues.find(d=>d.id===state.dialogue)!
 waiting=[()=>speak(d.id)]
 say(d.speaker===player.id?'Erst suche ich eine der Antworten aus.':characters[d.speaker]!.name+' wartet auf meine Antwort. Ich suche eine aus.',player.id,tip)
 blink(el('#tray'))
}

// Was ein Tipp auf dieses Ziel jetzt auslöst
function meant(id:string):Button{return !chosen&&objects.get(id)?.type==='figure'?'reden':verb}
function sentence(id=''){
 // Mitten im Gespräch führt kein Knopf etwas aus. Das soll auch dastehen.
 const talk=state.dialogue===null?undefined:logic.dialogues.find(d=>d.id===state.dialogue)!.speaker
 if(talk){el('#intention').textContent=talk===player.id?'Antwort aussuchen':'Gespräch mit '+characters[talk]!.name;return}
 el('#intention').textContent=!id&&!chosen?'Ansehen oder Reden …':cap(meant(id))+' '+(first?label(first)+' mit ':'')+(id?label(id):'…')
}
// Ein Knopf gilt für den nächsten Tipp. Was die Figur gerade tut, bringt sie noch zu Ende.
const wanted:Record<Button,string>={nehmen:'Was soll ich nehmen?',ansehen:'Was soll ich mir ansehen?',reden:'Mit wem soll ich reden?',benutzen:'Was soll ich benutzen?'}
function choose(v:Button,own=true){verb=v;chosen=own;first='';controls()}
function change(t:Tab){tab=t;controls()}

const exitTo=(room?:string)=>room===undefined?undefined:logic.scenes.find(s=>s.id===state.room)!.exits
 .find(e=>e.to===room&&visibleTargets(state,chapter).some(t=>t.id===e.object))
// Nach einer Antwort kurz gesperrt, damit ein Doppeltipp nicht gleich das Nächste auslöst.
// Beim Laden gab es noch keinen Tipp, dann ist alles sofort bereit.
let calm=0,live=false
function hush(n:HTMLElement,ms=400){
 if(!live)return
 n.classList.add('still');clearTimeout(calm);calm=window.setTimeout(()=>{for(const x of document.querySelectorAll('.still'))x.classList.remove('still')},ms)
}
// Ein Wort steht erst in der Liste, wenn es im Spiel vorkam oder schon einmal gefragt wurde.
const known=()=>logic.words.filter(w=>!w.when||applies(w.when,state,logic)||learned.words[w.en.toLowerCase()])
const lessons=units(schoolWords)
const lesson=()=>lessons.find(u=>u.name===learned.unit)?.name
// Ohne Angabe gilt die zuletzt gewählte Unit. '' heißt gemischt, story nur die Wörter der Geschichte.
let more:(()=>void)|undefined // noch eine Runde von derselben Sorte
function train(unit=lesson()??'',story=false){
 if(busy())return
 more=()=>train(unit,story)
 // Der Stand muss gespeichert sein, damit die Übung Neuladen und einen zweiten Tab übersteht.
 persist();recall()
 if(!story&&(learned.unit??'')!==unit){learn(prefer(learned,unit));touchUnit()}
 learn(offer(learned,logic.id,{kind:'free',...(unit?{unit}:{})},{words:known(),school:story?[]:schoolWords,now:Date.now()}))
 controls();practice()
}
// Geschichte und Schule zusammen, jedes Wort einmal
const everything=()=>{const story=known();return [...story,...schoolWords.filter(w=>!story.some(v=>v.en.toLowerCase()===w.en.toLowerCase()))]}
const tally=(list:Word[])=>{const s=list.map(w=>standing(learned,w));return {all:s.length,right:s.filter(x=>x==='richtig'||x==='sicher').length,firm:s.filter(x=>x==='sicher').length}}
function tile(parent:HTMLElement,title:string,sub:string,click:()=>void,share=0){
 const b=button(parent,'',click),t=document.createElement('b'),s=document.createElement('small')
 t.textContent=title;s.textContent=sub;b.append(t,s);b.style.setProperty('--progress',share*100+'%')
 return b
}
// Alle Wörter nach Units. Von hier aus wählen, ansehen und üben.
function library(){
 recall()
 panel('Was möchtest du üben?','');modal.classList.add('library')
 const box=document.createElement('div');box.className='units';modal.insertBefore(box,modal.lastElementChild)
 const add=(name:string,list:Word[],click:()=>void)=>{const t=tally(list);tile(box,name,t.right+' von '+t.all+' richtig',click,t.all?t.right/t.all:0)}
 const story=known(),mixed=everything()
 if(mixed.length>2)add('Gemischt',mixed,()=>train(''))
 add('Geschichte',story,()=>shelf('Wörter der Geschichte',story))
 for(const u of lessons)add(u.name,u.words,()=>shelf(u.name,u.words,u.name))
}
const signs={neu:'○',falsch:'✗',richtig:'✓',sicher:'✓✓'}
function shelf(name:string,list:Word[],unit=''){
 const t=tally(list),add=panel(name,!list.length?'Hier sammeln sich die Wörter aus der Geschichte.':t.right+' von '+t.all+' richtig, '+t.firm+' davon sicher.','Zurück');modal.classList.add('library')
;(modal.lastElementChild as HTMLButtonElement).onclick=library
 if(list.length>2)add('Jetzt üben',()=>train(unit,!unit))
 const box=document.createElement('div');box.className='list';modal.insertBefore(box,modal.lastElementChild)
 for(const w of list){
  const s=standing(learned,w),p=document.createElement('p'),mark=document.createElement('span');mark.textContent=signs[s];mark.className=s;mark.setAttribute('aria-label',s)
  p.append(mark,document.createTextNode(w.en+' · '+w.de));box.append(p)
 }
 if(list.length){const p=document.createElement('p');p.className='legend';p.textContent='✓ richtig  ✓✓ an zwei Tagen richtig  ✗ noch üben';modal.insertBefore(p,modal.lastElementChild)}
}
function tray(){
 const area=el('#tray'),before=area.textContent,asked=area.classList.contains('answers');area.replaceChildren();area.className=''
 const message=(text:string)=>{const p=document.createElement('p');p.textContent=text;area.append(p)}
 const options=choices(state,chapter)
 if(options.length){
  area.className='answers'
  for(const o of options)button(area,o.text,()=>void reply({answer:o.id}))
  button(area,'Gespräch beenden',()=>void reply({cancel:true}))
 }else if(exercise()?.kind==='word'){
  const q=currentQuestion(learned,logic.id)!
  area.className='answers quiz';message(asking(q.de)+' · '+price())
  for(const o of q.options)button(area,o,()=>guess(o,q.en)).lang='en'
 }else if(tab==='Karte')for(const m of logic.map){
  const here=m.scene===state.room,exit=exitTo(m.scene)
  const b=button(area,m.name,()=>{
   if(here){
    if(leaving){++job;scene.stop();leaving=false;controls();tell('Dann bleibe ich doch hier.')}
    else tell('Hier bin ich schon.')
   }
   else if(exit)void run({verb:'gehen',target:exit.object})
   else tell(barred(m,state,logic))
  })
  const pic=document.createElement('span')
  pic.style.backgroundImage='url('+picture(here||exit?m.image:m.locked??m.image)+')'
  b.className='place'+(here?' current':exit||m.locked?'':' closed');b.prepend(pic)
 }else if(tab==='Vokabeln'){
  const all=everything(),t=tally(lessons.find(u=>u.name===learned.unit)?.words??all)
  area.className='vocab'
  if(all.length>2)tile(area,'Jetzt üben',lesson()??'Gemischt',()=>train()).classList.add('start')
  tile(area,'Units und Wörter',t.right+' von '+t.all+' richtig',library).classList.add('choose')
 }else{
  const bag=inventory(state)
  if(!bag.length&&!(state.finished&&ended))message('Gerade nichts dabei.')
  for(const id of bag){
   const b=button(area,label(id),()=>pick(id)),img=new Image()
   img.alt='';img.src=picture(objects.get(id)!.icon!);b.prepend(img);b.classList.toggle('active',first===id)
  }
 }
 // Nach dem Abschluss führt von überall ein Weg zurück zum Fenster mit dem nächsten Kapitel.
 if(state.finished&&ended&&tab!=='Vokabeln'){const next=following();(next?tile(area,'Weiter',next.title,()=>go(next.id)):tile(area,'Abschluss','Kapitel geschafft',finale)).classList.add('next')}
 // Mehr als drei Dinge rücken zusammen, statt unten herauszufallen.
 area.style.setProperty('--cols',String(Math.max(3,Math.min(5,area.childElementCount))))
 const answers=area.classList.contains('answers')
 el('.menu').classList.toggle('asking',answers)
 // Die vier Aktionen bleiben immer bereit. Gesperrt ist nur, was unter dem Finger gewechselt hat.
 if((answers||asked)&&before!==area.textContent)for(const n of answers?[area]:[area,el('#tabs')])hush(n,area.classList.contains('quiz')?900:400)
}
function controls(){
 sentence()
 for(const b of document.querySelectorAll<HTMLElement>('#actions button,#tabs button')){
  const on=b.dataset.key===(chosen?verb:'')||b.dataset.key===tab
  b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))
 }
 const {steps,total}=logic.progress,done=steps.filter(w=>applies(w,state,logic)).length
 el('#xp').textContent=String(learned.xp)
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
 // Liegt die Maus nach einem Klick noch da, will der Spieler nichts Neues. Dann bleibt die Anzeige neutral.
 scene.show(items,pick,(id,e)=>{if(!id||e.clientX!==resting[0]||e.clientY!==resting[1])sentence(id)});controls()
}

// Eine offene Wortfrage oder Übung kommt zuerst. Die Aktion davor zählt längst.
// retry: Was der Spieler gerade wollte. Schiebt sich die Übung davor, geht es danach genau damit weiter.
// Die Aktion steht auch im Tab, damit sie ein Neuladen mitten in der Übung übersteht.
const wishKey='walldorf.v3-danach'
let retry:(()=>void)|undefined
const forget=()=>{try{sessionStorage.removeItem(wishKey)}catch{/* nichts gemerkt */}}
function remember(){
 try{
  const w=JSON.parse(sessionStorage.getItem(wishKey)??'null')
  if(w?.chapter===logic.id&&typeof w.action?.verb==='string'&&typeof w.action.target==='string')retry=()=>void run(w.action)
 }catch{/* dann ohne */}
}
function busy(wish?:()=>void,action?:Action){
 if(state.dialogue!==null){remind();return true}
 const e=exercise()
 if(e?.kind==='word')tell('Erst noch das Wort: '+asking(currentQuestion(learned,logic.id)!.de))
 else if(e){
  retry=wish
  forget();try{if(action)sessionStorage.setItem(wishKey,JSON.stringify({chapter:logic.id,action}))}catch{/* dann gilt sie nur bis zum Neuladen */}
  practice()
 }
 else if(over())finale()
 else return false
 return true
}
function pick(id:string){
 if(busy(()=>pick(id),verb==='benutzen'?undefined:{verb:meant(id),target:id}))return
 if(verb!=='benutzen')return void run({verb:meant(id),target:id})
 if(first===id){choose('benutzen');return tell('Mit sich selbst geht das nicht. Ich brauche etwas anderes dazu.')}
 if(first)return void run(pairAction(chapter,first,id,objects.get(id)!.type==='figure'))
 const action=useAction(state,chapter,id)
 if(action)return void run(action)
 ++job;first=id;controls();tell('Wem gebe ich das, oder womit benutze ich es?')
}
async function run(action:Action){
 if(busy(()=>void run(action),action))return
 verb='ansehen';chosen=false;first='';leaving=action.verb==='gehen';controls()
 const mine=++job,seen=visibleTargets(state,chapter)
 const focus=[action.with,action.target].find(id=>seen.some(t=>t.id===id))
 el('#intention').textContent=cap(action.verb)+(action.verb==='gehen'?' · ':' ')+label(action.target)+(action.with?(action.verb==='geben'?' an ':' mit ')+label(action.with):'')
 waiting=[];silence()
 // Zu einem anderen Ort geht es über die Karte. Die Figur läuft dafür zum ersten Ankunftspunkt der Szene.
 const to=action.verb==='gehen'?geo.entries[0]!.at:geo.placements.find(p=>p.object===focus)?.stand
 if(to&&await scene.walk(to,reduced)===false||mine!==job)return
 // Ist inzwischen ein Fenster offen, wartet die Aktion, bis es geschlossen ist. Sie geht nicht verloren.
 while(modal.open)await new Promise(done=>modal.addEventListener('close',done,{once:true}))
 if(mine!==job)return
 leaving=false
 if(!state.finished)return commit(action)
 const end=afterwards(state,chapter,action,attempt++),moved=end.state.room!==state.room
 state=end.state;persist()
 if(moved){await enter();tab='Karte'}
 paint()
 if(end.dialogue)speak(end.dialogue);else if(end.text)tell(end.text)
 // „Los geht's!“ soll auch wirklich weiterführen.
 if(action.verb!=='ansehen'&&action.verb!=='gehen'){waiting=[finale];mark()}
}
async function reply(command:Command){++job;waiting=[];silence();await commit(command)}
async function commit(command:Command){
 const reachable=()=>logic.map.filter(m=>exitTo(m.scene)).length
 const before=state.room,places=reachable(),result=resolveCommand(state,chapter,command,attempt++)
 if(!result.ok){controls();return tell(result.reason)}
 state=result.state;recall()
 for(const e of result.events)if(e.type==='word'||e.type==='practice')
  learn(offer(learned,logic.id,e.type==='word'?{kind:'word',en:e.en}:{kind:'practice',unit:e.unit},
   {words:logic.words,school:schoolWords,now:Date.now()}))
 persist()
 const moved=state.room!==before
 if(moved){await enter();tab='Inventar'}
 else if(reachable()>places)tab='Karte'
 else if(result.events.some(e=>e.type==='move'))tab='Inventar'
 paint();ended=false
 const arrival=moved&&logic.scenes.find(s=>s.id===state.room)!.arrival
 if(arrival)speak(arrival)
 for(const e of result.events)if(e.type==='say')speak(e.dialogue)
 proceed()
}
// Was nach Text und Gespräch noch ansteht: Übung, dann Abschluss. Der Abschluss lässt Zeit zum Lesen.
function proceed(){
 clearTimeout(closing)
 const e=exercise()
 // Vor der Übung darf der Text in Ruhe gelesen werden. Sie öffnet sich beim nächsten Tippen.
 if(e?.kind==='practice'){
  if(e.free||e.answers.length||el('#line').style.visibility==='hidden')practice()
  else if(!waiting.includes(practice)){waiting.push(practice);mark()}
 }else if(!e&&state.finished&&!ended)closing=window.setTimeout(()=>{if(!modal.open)finale()},1000+45*(el('#line span').textContent?.length??0))
}

const price=()=>{const xp=worth(learned,logic.id,Date.now());return xp?xp+'\u00a0XP':'heute schon dran, ohne XP'}
const asking=(de:string)=>'Was heißt „'+de+'“ auf Englisch?'
const verdict=(r:{ok:boolean;xp:number;already:boolean;question:{de:string;en:string}})=>
 (r.ok?'Richtig! ':'Leider nicht. ')+'„'+r.question.de+'“ heißt „'+r.question.en+'“.'
 +(r.xp?' +'+r.xp+' XP':r.ok&&r.already?' Das Wort war heute schon dran, deshalb ohne XP.':'')
// Ein Versuch. Hat ein anderer Tab die Frage schon beantwortet, zählt sie hier nicht noch einmal.
function attempted(text:string,en:string){
 recall()
 const r=currentQuestion(learned,logic.id)?.en===en?answer(learned,logic.id,text,Date.now()):undefined
 if(r){learn(r.learning);record(r.entry)}
 return r?.result
}
function guess(text:string,en:string){
 const r=attempted(text,en)
 controls();if(r)tell(verdict(r))
 proceed()
}
function practice(){
 waiting=waiting.filter(w=>w!==practice);mark() // geöffnet ist sie jetzt, egal auf welchem Weg
 const i=exercise(),q=currentQuestion(learned,logic.id)
 if(i?.kind!=='practice'||!q){if(modal.classList.contains('practice'))modal.close();return}
 const h=document.createElement('h2'),n=document.createElement('p'),p=document.createElement('p'),out=document.createElement('p')
 h.textContent=i.free?'Vokabeln üben':'Kurz üben';n.textContent='Wort '+(i.answers.length+1)+' von '+i.questions.length+' · '+(i.free&&i.unit||(logic.words.some(w=>w.en===q.en)?'aus der Geschichte':schoolWords.find(w=>w.en===q.en)?.unit??'Schulwort'))+' · '+price()
 p.className='question';p.textContent=q.letters?'Leg das englische Wort für „'+q.de+'“.':asking(q.de);out.className='verdict';out.setAttribute('role','status')
 modal.replaceChildren(h,n,p);modal.className='practice';modal.onkeydown=null
 const settle=(text:string,show:()=>void)=>{
  const r=attempted(text,q.en)
  if(!r)return practice()
  show()
  out.textContent=verdict(r)+(r.round!.done?' Fertig: '+r.round!.right+' von '+r.round!.total+' richtig.':'')
  next.textContent=r.round!.done?'Weiterspielen':'Nächstes Wort';next.style.visibility='visible';controls()
  if(r.round!.done){stop?.remove();if(i.free)button(modal,'Noch fünf',()=>more?more():train(i.unit))}
 }
 if(q.letters)lay(q.en,q.letters,settle)
 else{
  const options=q.options.map(o=>{const b=button(modal,o,()=>settle(o,()=>{
   for(const x of options){x.disabled=true;if(x.textContent===q.en)x.classList.add('right');else if(x===b)x.classList.add('wrong')}
  }));b.lang='en';return b})
 }
 modal.append(out)
 const next=button(modal,'Nächstes Wort',()=>{if(exercise()?.kind==='practice')practice();else modal.close()})
 next.className='next';next.style.visibility='hidden'
 // Beim Legen kommt das Ergebnis an die Stelle der Buchstaben, dafür ist kein Platz frei zu halten.
 modal.classList.toggle('laying',!!q.letters)
 const stop=i.free?button(modal,'Aufhören',()=>{quit();modal.close()}):undefined
 if(!modal.open)modal.showModal()
 if(q.letters)modal.focus()
 hush(modal)
}
// Wort aus Buchstaben legen. Bis „Prüfen“ lässt sich alles ändern: Ein Tipp auf einen gelegten Buchstaben nimmt ihn zurück.
function lay(en:string,letters:string[],settle:(text:string,show:()=>void)=>void){
 const row=document.createElement('div'),pile=document.createElement('div'),slots:HTMLButtonElement[]=[],put:(number|undefined)[]=[]
 row.className='slots';pile.className='letters';row.lang=pile.lang='en'
 let group=document.createElement('span');row.append(group)
 for(const c of en)if(/[A-Za-z]/.test(c)){
  const k=slots.length;put.push(undefined);slots.push(button(group,'',()=>{put[k]=undefined;draw()}))
 }else{
  const gap=document.createElement('b');gap.textContent=c;group.append(gap)
  if(c===' '){group=document.createElement('span');row.append(group)}
 }
 const place=(n:number)=>{const k=put.indexOf(undefined);if(k>=0&&!put.includes(n)){put[k]=n;draw()}}
 const tiles=letters.map((c,n)=>button(pile,c,()=>place(n)))
 modal.append(row,pile)
 const check=button(modal,'Prüfen',()=>{
  let k=0
  const text=[...en].map(c=>/[A-Za-z]/.test(c)?letters[put[k++]!]!:c).join(''),want=[...en].filter(c=>/[A-Za-z]/.test(c))
  settle(text,()=>{
   modal.classList.remove('laying');modal.onkeydown=null;pile.remove();check.remove()
   slots.forEach((s,k)=>{s.disabled=true;s.classList.add(s.textContent===want[k]?'right':'wrong')})
   // „Nächstes Wort“ rückt an die Stelle von „Prüfen“. Ein Doppeltipp soll die Lösung nicht wegdrücken.
   hush(modal,700)
  })
 })
 function draw(){
  slots.forEach((s,k)=>{const n=put[k];s.textContent=n===undefined?'':letters[n]!;s.disabled=n===undefined;s.setAttribute('aria-label',n===undefined?'Leeres Feld '+(k+1):letters[n]!+', zurücknehmen')})
  tiles.forEach((t,n)=>{t.disabled=put.includes(n)})
  check.disabled=put.includes(undefined)
  if(modal.open)modal.focus()
 }
 draw()
 // Am Computer geht auch die Tastatur.
 modal.onkeydown=e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||modal.classList.contains('still'))return
  if(e.key==='Backspace'){e.preventDefault();const k=put.findLastIndex(n=>n!==undefined);if(k>=0){put[k]=undefined;draw()}}
  else if(e.key==='Enter'&&!check.disabled){e.preventDefault();check.click()}
  else if(/^[a-z]$/i.test(e.key)){const n=letters.findIndex((c,n)=>!put.includes(n)&&c.toLowerCase()===e.key.toLowerCase());if(n>=0)place(n)}
 }
}
// Die Übung der Geschichte ist Pflicht und lässt sich nicht wegdrücken. Freiwilliges Üben endet mit dem Fenster.
const quit=()=>{recall();learn(leave(learned,logic.id));controls()}
const optional=()=>{const e=exercise();return e?.kind==='practice'&&!!e.free}
modal.addEventListener('cancel',e=>{if(modal.classList.contains('practice')&&!optional())e.preventDefault()})
modal.addEventListener('close',()=>{
 const again=modal.classList.contains('practice')
 if(again&&optional())quit()
 modal.className='';modal.onkeydown=null
 if(!started)return
 if(again&&exercise()?.kind==='practice')return practice()
 const wish=retry;retry=undefined;if(again)forget()
 // Nach der letzten Übung ist alles gelesen, der Abschluss kommt sofort und vor allem anderen.
 if(again&&over())finale();else if(wish)wish();else proceed()
})

function panel(title:string,text:string,close='Schließen'){
 const h=document.createElement('h2'),p=document.createElement('p')
 h.textContent=title;p.textContent=text;modal.className='';modal.replaceChildren(h,p)
 const b=button(modal,close,()=>modal.close())
 if(!modal.open)modal.showModal()
 hush(modal)
 return (label:string,click:()=>void,last=false)=>{const x=button(modal,label,click);if(!last)modal.insertBefore(x,b)}
}
const saved=()=>panel('Spielstand',(!learnSafe?'XP und gelernte Wörter gelten nur, bis du das Spiel schließt. ':'')+(!safe?'Dieser Stand wird nicht gespeichert. ':who?backup():'Dein Stand wird nach jedem Schritt in diesem Browser gespeichert. ')
 +'Fortschritt: '+el('#progress').textContent+' · '+learned.xp+' XP')
const backup=()=>({gesichert:'Dein Stand ist gesichert und gilt auf jedem Gerät. ',unterwegs:'Dein Stand ist auf diesem Gerät gespeichert und wird gerade gesichert. '}[status() as string]
 ??'Gerade keine Verbindung. Dein Stand ist auf diesem Gerät gespeichert und wird später gesichert. ')
const team=()=>panel('Multiplayer','Du spielst allein. Gemeinsam spielen kommt nach der ersten Version.')
// Wer spielt, steht oben. Dort wechselt man auch den Spieler.
const me=()=>panel('Du spielst als '+who!.name,backup())('Spieler wechseln',async()=>{
 await Promise.race([sync(),new Promise(done=>setTimeout(done,3000))]);pickPlayer();location.assign('/')
})
// Auf zwei Geräten getrennt weitergespielt: Der Spieler entscheidet, welcher Stand gilt. XP und Wörter zählen von beiden.
let later=false
function divided(){
 const add=panel('Zwei Spielstände','Dieses Kapitel wurde auch auf einem anderen Gerät weitergespielt. Welcher Stand soll gelten? XP und Wörter behältst du von beiden.','Später entscheiden')
 later=true
 add('Diesen hier behalten',()=>{settle(logic.id,true);modal.close()})
 add('Den vom anderen Gerät nehmen',()=>{settle(logic.id,false);location.reload()})
}
listen(news=>{
 if(news.chapters.includes(logic.id))return location.reload()
 if(news.learned){recall();controls()}
 if(clash(logic.id)&&started&&!later&&!modal.open)divided()
})
async function restart(){
 state=start(chapter);safe=true;recall();learn(restartRun(learned,logic.id));persist();waiting=[];ended=false
 modal.close()
 ++job;await enter();verb='ansehen';chosen=false;first='';tab='Karte';paint();begin(false)
}
function settings(){
 const add=panel('Einstellungen','Änderungen gelten sofort.')
 add(reduced?'Laufbewegung einschalten':'Laufbewegung ausschalten',()=>{
  reduced=!reduced;try{localStorage.setItem(motionKey,reduced?'aus':'an')}catch{/* gilt dann bis zum Schließen */}
  settings()
 })
 add('Kapitel neu starten',anew)
 if(who)add('Für Eltern',()=>location.assign('/eltern'))
}
function anew(){
 const ask=panel('Kapitel neu starten?','Dein Stand in diesem Kapitel wird gelöscht. Andere Kapitel, XP und gelernte Wörter bleiben.','Abbrechen')
 // Ganz unten und kurz gesperrt, damit ein doppelter Tipp nie den Spielstand löscht.
 ask('Ja, neu starten',()=>void restart(),true);hush(modal,1000)
}

stage.addEventListener('click',e=>{resting=[e.clientX,e.clientY]},true)
stage.addEventListener('click',e=>{
 const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(stage.getScreenCTM()!.inverse()),[w,h]=geo.size
 if(p.x<0||p.y<0||p.x>w||p.y>h)return
 // Mit gewählter Aktion meint ein Tipp knapp daneben das nächste Ziel. Weiter weg fragt die Figur nach, statt stumm hinzulaufen.
 const near=scene.aim(e,undefined,chosen)
 if(near)return pick(near)
 const ask=chosen&&!waiting.length&&!exercise()&&!over()&&state.dialogue===null
 ++job
 if(ask)tell(first?'Wem gebe ich das, oder womit benutze ich es?':wanted[verb]);else dismiss()
 sentence();void scene.roam([p.x,p.y],reduced)
})
let timer=0
// Zeigt die Namen drei Sekunden lang, ein zweiter Tipp blendet sie sofort aus.
function reveal(){
 clearTimeout(timer)
 const on=!timer;scene.reveal(on);timer=on?window.setTimeout(()=>{timer=0;scene.reveal(false)},3000):0
}
for(const [v,icon] of Object.entries(buttons))button(el('#actions'),cap(v),()=>choose(v as Button),icon).dataset.key=v
for(const [t,icon] of Object.entries(tabs))button(el('#tabs'),t,()=>change(t as Tab),icon).dataset.key=t
button(el('footer'),'Spielstand',saved,'save');button(el('footer'),'Hinweise',hint,'hint')
button(el('footer'),'Multiplayer',team,'team');button(el('footer'),'Einstellungen',settings,'settings')
el('#solo').onclick=who?me:team;if(who)el('#solo').lastChild!.textContent=who.name
el('#chapter').onclick=chapters;el('#settings').onclick=settings
el('#line').onclick=dismiss
el('#show').onclick=reveal
el('#talk').onclick=()=>{const l=el('#line');if(l.style.visibility!=='hidden')return quiet();if(l.textContent?.trim())l.style.visibility='visible';mark()}
document.addEventListener('keydown',e=>{
 if(modal.open)return
 if(e.key==='Escape'){++job;scene.stop();choose('ansehen',false)}
 if(e.code==='Space'&&!(e.target as Element).closest('button')){e.preventDefault();reveal()}
})
el('#title').textContent=logic.title;el('#chapter').classList.toggle('long',logic.title.length>12)
document.title='Walldorf Adventure · '+logic.title

// Zuerst die Geschichte, damit das Ziel auch bei ungeduldigem Tippen sichtbar war. Die Bedienung erklärt sich einmal danach.
function begin(explain:boolean){
 waiting=[]
 const how=()=>say('Tippe auf den Boden, dann laufe ich los. Goldene Zeichen zeigen, wo etwas zu tun ist. An andere Orte komme ich über die Karte.')
 if(!logic.intro)return explain?how():undefined
 if(explain)waiting.push(how)
 speak(logic.intro)
}
arrive();paint()
const explained=own('walldorf.v3.bedienung')
let unknown=true,started=false
try{unknown=!localStorage.getItem(explained);localStorage.setItem(explained,'1')}catch{/* ohne Speicher jedes Mal erklären */}
void ready(state.room).then(()=>{
 document.documentElement.dataset.ready='1'
 el('#boot').remove()
 started=true
 if(stored.fresh||!state.turn)begin(unknown);else if(state.dialogue!==null)speak(state.dialogue)
 else if(exercise()?.kind==='word')busy();else tell(advice())
 if(exercise()?.kind==='practice'&&!optional())remember()
 const notes=[stored.note,learnSafe?'':'Dein Lernstand lässt sich gerade nicht lesen oder speichern. Er bleibt unverändert, neue XP gelten nur bis zum Schließen.'].filter(Boolean)
 if(clash(logic.id))divided()
 else if(notes.length)panel('Spielstand',notes.join(' '))
 else if(state.finished&&!exercise())finale()
 else if(exercise()?.kind==='practice')practice()
 else proceed()
 live=true
 // Die übrigen Räume im Hintergrund laden, damit der Wechsel sofort klappt.
 for(const s of logic.scenes)void ready(s.id)
})
// Ein zweiter Tab oder „Zurück“ zeigt sonst einen alten Stand. Neu laden ist hier das Einfachste und Sicherste.
// Ein Spiel, das nicht gespeichert werden kann, ginge dabei verloren. Dann nur den Lernstand auffrischen.
const refresh=()=>{if(safe)location.reload();else{recall();controls()}}
addEventListener('storage',e=>{if(e.key===null||e.key===storeKey(logic.id)||e.key===learnKey)refresh()})
addEventListener('pageshow',e=>{if(e.persisted)refresh()})
