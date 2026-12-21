import {start,resolveCommand,visibleTargets,type Action,type Verb} from '../adventure-core/index.ts'
import {standId} from '../schema/v2.ts'
import {chapters,chapterImage,characterImage,load} from './load.ts'
import {createScene,node} from './scene.ts'

const el=(s:string)=>document.querySelector<HTMLElement>(s)!
const wanted=new URLSearchParams(location.search).get('kapitel')??chapters[0]!
const {logic,geometry,characters,chapter}=load(wanted)
const player=characters[logic.player]!
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const stage=document.querySelector<SVGSVGElement>('#stage')!
const icons={nehmen:'take',ansehen:'look',reden:'talk',benutzen:'use'}
type Button=keyof typeof icons
let state=start(chapter),verb:Button='ansehen',attempt=0,job=0
const cap=(s:string)=>s[0]!.toUpperCase()+s.slice(1)

const geo=geometry.scenes.find(s=>s.id===state.room)!
const scene=createScene(stage,geo,chapterImage(logic.id,geo.background)!,player,p=>characterImage(player.id,p)!)
const spot=(id:string)=>geo.entries.find(e=>e.id===id)?.at??geo.placements.find(p=>standId(p.object)===id)!.stand

function button(parent:HTMLElement,label:string,icon:string,click:()=>void){
 const b=document.createElement('button'),i=document.createElement('i')
 b.type='button';i.className='ref-icon';i.dataset.art=icon
 b.append(i,document.createTextNode(label));b.onclick=click;parent.append(b)
 return b
}
// Weitere Texte warten, bis der aktuelle geschlossen wird.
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
 el('#portrait').style.display=url?'':'none'
 if(url)el('#portrait').setAttribute('src',url)
}
function speak(id:string){const d=logic.dialogues.find(d=>d.id===id)!;say(d.text,d.speaker)}
function intention(target=''){el('#intention').textContent=cap(verb)+' '+(target||'…')}
function choose(v:Button){
 ++job;scene.stop();verb=v;intention()
 document.querySelectorAll<HTMLElement>('#actions button').forEach(b=>{
  const on=b.dataset.verb===v
  b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))
 })
}
// „Benutzen“ meint je nach Kapitelregel auch Öffnen, Schließen oder Drücken.
function pick(id:string){
 const direct:Verb[]=['benutzen','öffnen','schließen','drücken']
 const rule=verb==='benutzen'?chapter.rules.find(r=>r.target===id&&!r.with&&direct.includes(r.verb)):undefined
 void run({verb:rule?.verb??verb,target:id})
}
async function run(action:Action){
 const mine=++job,target=logic.objects.find(o=>o.id===action.target)
 intention(target?.name)
 const result=resolveCommand(state,chapter,action,attempt++)
 const place=geo.placements.find(p=>p.object===action.target)
 waiting=[];dismiss()
 if(place&&await scene.walk(place.stand,reduced)===false||mine!==job)return
 choose('ansehen')
 if(!result.ok)return say(result.reason)
 state=result.state
 paint()
 for(const e of result.events)if(e.type==='say')speak(e.dialogue)
}
function paint(){
 while(scene.zones.firstChild)scene.zones.firstChild.remove()
 for(const t of visibleTargets(state,chapter)){
  const p=geo.placements.find(p=>p.object===t.id)!,[mx,my]=p.marker
  const label=node('text',{x:0,y:-38});label.textContent=t.name
  const g=node('g',{role:'button',tabindex:0,'aria-label':t.name},
   node('polygon',{class:'hit',points:p.hotspot.join(' ')}),
   node('g',{transform:`translate(${mx} ${my})`},node('circle',{r:45,fill:'transparent'}),node('use',{href:'#aim'}),label))
  g.addEventListener('click',e=>{e.stopPropagation();pick(t.id)})
  g.addEventListener('keydown',e=>{if(e.key==='Enter')pick(t.id)})
  scene.zones.appendChild(g)
 }
}
stage.addEventListener('click',e=>{
 const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(stage.getScreenCTM()!.inverse())
 ++job;dismiss();void scene.roam([p.x,p.y],reduced)
})
let timer=0
el('#show').onclick=()=>{
 scene.zones.classList.add('reveal');clearTimeout(timer)
 timer=window.setTimeout(()=>scene.zones.classList.remove('reveal'),3000)
}
el('#talk').onclick=()=>{const l=el('#line');l.style.visibility=l.style.visibility==='hidden'?'visible':'hidden'}
for(const v of Object.keys(icons) as Button[])button(el('#actions'),cap(v),icons[v],()=>choose(v)).dataset.verb=v
const later=()=>{waiting=[];say('Das kommt im nächsten Schritt.')}
el('#line').onclick=dismiss
document.querySelectorAll<HTMLElement>('header button').forEach(b=>{b.onclick=later})
for(const [t,i] of Object.entries({Inventar:'inventory',Karte:'map',Vokabeln:'vocab'}))button(el('#tabs'),t,i,later)
for(const [t,i] of Object.entries({Spielstand:'save',Hinweise:'hint',Multiplayer:'team',Einstellungen:'settings'}))button(el('footer'),t,i,later)
el('#title').textContent=logic.title
el('#place').textContent=logic.scenes.find(s=>s.id===state.room)!.name
document.title='Walldorf Adventure · '+logic.title
scene.place(spot(state.point));choose('ansehen');paint()
// Die Bedienung wird nur beim allerersten Start erklärt, danach beginnt gleich die Geschichte.
const known='walldorf.v3.bedienung'
let first=true
try{first=!localStorage.getItem(known);localStorage.setItem(known,'1')}catch{/* ohne Speicher jedes Mal erklären */}
if(logic.intro)waiting.push(()=>speak(logic.intro!))
if(first)say('Tippe auf den Boden, dann laufe ich los. Goldene Zeichen zeigen, wo etwas zu tun ist.')
else dismiss()
document.documentElement.dataset.ready='1'
el('#boot').remove()
