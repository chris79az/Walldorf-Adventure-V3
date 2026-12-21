import data from '../../content/chapters/kantine/chapter.json' with {type:'json'}
import {validate} from '../schema/index.ts'
import {start,resolveCommand,save,restore,visibleTargets,inventory,type Action,type Verb} from '../adventure-core/index.ts'
const files=import.meta.glob<string>('../../content/chapters/kantine/assets/*.webp',{eager:true,query:'?url',import:'default'})
const asset=(file:string)=>files['../../content/chapters/kantine/'+file]!
const chapter=validate(data,path=>!!asset(path))
const hall=chapter.scenes[0]!
const el=(s:string)=>document.querySelector<HTMLElement>(s)!
const stage=document.querySelector<SVGSVGElement>('#stage')!
const modal=document.querySelector('dialog')!
const key='walldorf.v3.sap.'+chapter.revision
let state=start(chapter), writable=true
try{
 const raw=localStorage.getItem(key)
 const older=localStorage.getItem('walldorf.v3.sap.1')
 if(raw)state=restore(raw,chapter)
 else if(older){
  const v=JSON.parse(older)
  if(v.chapter!==chapter.id||v.revision!==1||v.room!=='kantine'||v.finished!==v.flags.includes('bereit'))throw Error()
  state=restore(JSON.stringify({...v,revision:chapter.revision,finished:false,locations:{...v.locations,adapter:'parkplatz'}}),chapter)
 }
}catch{writable=false}
let room=chapter.scenes.find(r=>r.id===state.room)!
const outside=()=>state.room==='parkplatz'
const has=(flag:string)=>state.flags.includes(flag)
const exits=()=>room.exits.map(e=>e.target)
const actions={nehmen:'take',ansehen:'look',reden:'talk',benutzen:'use'}
type Button=keyof typeof actions
let verb:Button='ansehen',first='',tab='Karte',generation=0,attempt=0
let reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const name=(id:string)=>chapter.scenes.flatMap(r=>r.targets).find(t=>t.id===id)?.name??id
const cap=(s:string)=>s[0]!.toUpperCase()+s.slice(1)
const xy=(x:number,y:number)=>outside()?[x,y] as const:[x*.909,102+y*.842] as const
const at=(id:string)=>xy(...room.points.find(p=>p.id===id)!.at)
let [x,y]=at(state.point)
function button(parent:HTMLElement,label:string,click:()=>void,icon=''){
 const b=document.createElement('button')
 if(icon)b.innerHTML='<i class="ref-icon" data-art="'+icon+'"></i>'
 b.append(document.createTextNode(label));b.onclick=click;parent.append(b)
 return b
}
function line(text:string,mama=false){
 el('#line').style.visibility='visible'
 el('#line b').textContent=mama?'MAMA':'CARLOS'
 el('#line span').textContent=text
 el('#line div').scrollTop=0
 el('#portrait').style.display=mama?'none':''
}
const progress=()=>Number(state.flags.includes('gefragt'))+Number(state.locations.koffer==='inventory')+
 Number(state.locations.zettel!=='kantine')+Number(state.flags.includes('zugeordnet'))+Number(has('bereit'))+Number(state.locations.adapter!=='parkplatz')+Number(has('strom'))+Number(has('offen'))+Number(state.finished)
function hint(){
 if(state.finished)return 'Ziel erreicht! Im ZAP geht es später weiter.'
 if(has('bereit')){
  if(!outside())return 'Auf der Karte ist jetzt der Ladeparkplatz frei.'
  if(has('offen'))return 'Benutze die blaue Tasche im Kofferraum.'
  if(has('strom'))return 'Benutze die Heckklappe.'
  return state.locations.adapter==='inventory'?'Benutze den Adapter aus dem Inventar mit der Ladesäule.':'Nimm den orangefarbenen Adapter vom Boden.'
 }
 if(!state.flags.includes('gefragt'))return 'Ich sollte Mama auf den Koffer ansprechen.'
 if(state.locations.zettel==='kantine')return 'Auf der Theke liegt ein blauer Zettel.'
 if(state.locations.koffer==='kantine')return 'Ich nehme den Koffer mit dem gelben Band.'
 return state.flags.includes('zugeordnet')?'Ich zeige Mama den Abholzettel.':'Ich vergleiche den Zettel mit dem Koffer.'
}
function sentence(hover=''){
 el('#intention').textContent=cap(verb)+' '+(first?name(first)+' mit ':'')+(hover||'…')
}
function tray(){
 const area=el('#tray');area.replaceChildren()
 const message=(s:string)=>{const p=document.createElement('p');p.textContent=s;area.append(p)}
 if(tab==='Karte'){
  for(const [i,title] of ['SAP-Kantine','Ladeparkplatz','ZAP-Studio'].entries()){
   const current=i===Number(outside())
   const b=button(area,title,()=>{
    if(current)return change('Inventar')
    const exit=room.exits.find(e=>e.to===chapter.scenes[i]?.id)
    if(exit)void run({verb:'gehen',target:exit.target})
   })
   b.disabled=i===2||(i===1&&!has('bereit'))
   b.className='place'+(current?' current':'')
   const pic=document.createElement('span')
   pic.style.backgroundImage='url('+asset('assets/orte.webp')+')'
   pic.style.backgroundPosition=i*50+'% center';if(i===1&&has('bereit'))pic.style.background='url('+asset('assets/parkplatz.webp')+') center 43%/cover'
   b.prepend(pic)
  }
 }else if(tab==='Vokabeln')message('suitcase · Koffer　 ticket · Zettel　 table · Tisch　 chair · Stuhl　 coffee · Kaffee')
 else{
  const ids=inventory(state)
  if(!ids.length)message('Inventar leer')
  for(const id of ids){
   const b=button(area,name(id),()=>pick(id))
   const img=new Image();img.alt='';img.dataset.item=id;img.src=asset(chapter.items.find(i=>i.id===id)!.image)
   b.prepend(img);b.classList.toggle('active',first===id)
  }
 }
}
function controls(){
 sentence()
 for(const b of document.querySelectorAll('#actions button,#tabs button')){
  const on=b.textContent===cap(verb)||b.textContent===tab
  b.setAttribute('aria-pressed',String(on));b.classList.toggle('active',on)
 }
 el('#progress').textContent=progress()+'/12'
 el('#progress').style.setProperty('--progress',progress()/12*100+'%')
 tray()
}
function change(next:string){tab=next;controls()}
function pose(step=0,left=false){
 const scale=outside()?1.19+(y-934)*.00128:1+(y-806)*.00128
 el('#actor').setAttribute('transform',`translate(${x} ${y}) scale(${left?-scale:scale} ${scale}) translate(-255 -806)`)
 el('#stride').setAttribute('transform','translate(255 '+(806-Math.abs(step)*5)+') scale(.98) translate(-574 -932)')
 el('#nearLeg').setAttribute('transform','rotate('+(step*10)+' 552 717)')
 el('#farLeg').setAttribute('transform','rotate('+(-step*9)+' 596 717)')
}
function paint(){
 const lot=outside()
 stage.setAttribute('viewBox',lot?'0 0 1000 1000':'0 102 909 728')
 stage.setAttribute('aria-label',lot?'Ladeparkplatz':'SAP-Kantine')
 el('.sentence span:last-child').textContent=lot?'Ort 2 / 3':'Ort 1 / 3'
 el('.speech').style.background=lot?'#071520':''
 el('#lot').style.display=lot?'':'none'
 for(const id of ['#back','#front'])el(id).style.display=lot?'none':''
 el('#raised').style.display=has('offen')?'':'none'
 el('#charging').style.display=has('strom')?'':'none'
 el('#taken').style.display=state.locations.adapter==='parkplatz'?'none':''
 pose()
 el('#paperArt').style.display=!lot&&state.locations.zettel==='kantine'?'':'none'
 el('#caseArt').style.display=!lot&&state.locations.koffer==='kantine'?'':'none'
 const zones=el('#zones');zones.replaceChildren()
 for(const t of visibleTargets(state,chapter)){
  if(exits().includes(t.id))continue
  const raised=t.id==='heck'&&has('offen')
  const [ax,ay]=raised?[412,193]:xy(...t.anchor)
  const shape=raised?[[205,182],[300,115],[455,101],[606,135],[631,202],[581,297],[302,297]]:t.polygon
  const g=document.createElementNS('http://www.w3.org/2000/svg','g')
  g.setAttribute('role','button');g.setAttribute('tabindex','0');g.setAttribute('aria-label',t.name)
  g.innerHTML=`<polygon class="hit" points="${shape.map(([x,y])=>xy(x!,y!)).join(' ')}"/>
  <g transform="translate(${ax} ${ay})"><circle r="45" fill="transparent"/><use href="#aim"/>
  <text x="${Math.min(0,760-ax)}" y="-38"></text></g>`
  g.querySelector('text')!.textContent=t.name
  g.onpointerenter=e=>{if(e.pointerType==='mouse')sentence(t.name)}
  g.onpointerleave=()=>sentence()
  g.onclick=e=>{e.stopPropagation();pick(t.id)}
  g.onkeydown=e=>{if(e.key==='Enter')pick(t.id)}
  zones.append(g)
 }
 controls()
}
// The aisle passes behind the foreground case and to the left of the counter.
async function walk(id:string,token:number){
 const [dx,dy]=at(id)
 const points=(outside()?[]:[at('mitte'),at('gang')]).filter(([a])=>a>Math.min(x,dx)&&a<Math.max(x,dx))
 if(dx<x)points.reverse()
 for(const [a,b] of [...points,[dx,dy] as const]){
  const sx=x,sy=y,startTime=performance.now(),ms=reduced?0:Math.hypot(a-x,b-y)*1.75
  if(ms>2)await new Promise<void>(done=>{
   function tick(now:number){
    if(token!==generation)return done()
    const u=Math.min(1,Math.max(0,(now-startTime)/ms))
    x=sx+(a-sx)*u;y=sy+(b-sy)*u
    pose(Math.sin(u*ms/76),a<sx)
    if(u<1)requestAnimationFrame(tick);else done()
   }
   requestAnimationFrame(tick)
  })
  if(token!==generation)return false
  x=a;y=b;pose()
 }
 return true
}
function choose(v:Button){
 ++generation;pose();verb=v;first='';controls()
}
function pick(id:string){
 if(verb!=='benutzen')return void run({verb,target:id})
 if(first){
  if(first===id){choose('benutzen');return}
  const give=chapter.rules.some(r=>r.verb==='geben'&&r.with===id)
  return void run({verb:give?'geben':'benutzen',target:first,with:id})
 }
 if(inventory(state).includes(id)){
  first=id;controls();line('Jetzt wähle ich das zweite Ziel.');return
 }
 if(id==='heck'&&has('offen'))return void run({verb:'schließen',target:id})
 const direct=chapter.rules.find(r=>r.target===id&&!r.with&&(['drücken','öffnen','schließen','benutzen'] as Verb[]).includes(r.verb))
 void run({verb:direct?.verb??'benutzen',target:id})
}
async function run(action:Action){
 if(state.finished){line(hint());return}
 const token=++generation
 const result=resolveCommand(state,chapter,action,attempt++)
 const target=room.targets.find(t=>t.id===(action.with??action.target))
 const move=result.events.find(e=>e.type==='walk')
 const goal=(move?.type==='walk'?move.point:undefined)??(target&&visibleTargets(state,chapter).includes(target)?target.waypoint:undefined)
 el('#intention').textContent=cap(action.verb)+' '+(action.with?name(action.target)+(action.verb==='geben'?' an ':' mit '):'')+(target?.name??'')
 first=''
 if(goal&&!await walk(goal,token))return
 verb='ansehen'
 if(!result.ok){controls();line(result.reason);return}
 const changed=state.room!==result.state.room
 state=result.state
 if(changed){
  room=chapter.scenes.find(r=>r.id===state.room)!
  ;[x,y]=at(state.point)
  tab='Karte'
 }
 if(writable)try{localStorage.setItem(key,save(state))}catch{writable=false}
 if(result.events.some(e=>e.type==='move'))tab='Inventar'
 if(action.verb==='geben'&&has('bereit'))tab='Karte'
 paint()
 if(changed)return line(outside()?'Mamas EQB. Der drängelt sogar im Stehen.':'Zurück in der Kantine. Die Karte bringt mich zum Auto.')
 const say=result.events.find(e=>e.type==='say')
 if(say)line(say.text,action.verb==='reden'||action.verb==='geben')
 else if(action.verb==='gehen')el('#line').style.visibility='hidden'
}
// Use the original private character sheet and masks from ui:import for both views.
const {carlos}=await fetch('/cast.json').then(r=>r.json()) as {
 carlos:{src:string,width:number,height:number,portrait:string,parts:string[]}
}
const original=`<image href="/${carlos.src}" width="${carlos.width}" height="${carlos.height}"/>`
el('#portrait').setAttribute('viewBox',carlos.portrait)
el('#portrait').innerHTML=original
el('#stride').innerHTML=carlos.parts.map((path,i)=>{
 const part=['nearLeg','farLeg','torso'][i]
 return `<clipPath id="mask-${part}"><path d="${path}"/></clipPath>
  <g id="${part}" clip-path="url(#mask-${part})">${original}</g>`
}).join('')
stage.onclick=e=>{
 const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(stage.getScreenCTM()!.inverse())
 if(outside()?p.y<680:(p.y<500||p.x>650))return
 const distance=(v:typeof room.points[number])=>{const [a,b]=at(v.id);return Math.hypot(a-p.x,b-p.y)}
 const goal=[...room.points].sort((a,b)=>distance(a)-distance(b))[0]!
 void run({verb:'gehen',target:goal.id})
}
function panel(title:string){
 if(title==='Hinweise'){line(hint());return}
 modal.replaceChildren()
 const text=document.createElement('p')
 text.textContent=title==='Spielstand'?(writable?'Lokaler Spielstand · '+progress()+'/12':'Der lokale Speicher ist nicht verfügbar.'):
 title==='Multiplayer'?'Du spielst alleine.':'Einstellungen'
 modal.append(text)
 if(title==='Einstellungen'){
  button(modal,reduced?'Laufbewegung einschalten':'Bewegung reduzieren',()=>{reduced=!reduced;modal.close()})
  button(modal,'Spiel neu starten',()=>{
   modal.textContent='Nur diesen lokalen Kantinenstand zurücksetzen?'
   button(modal,'Zurücksetzen',()=>{if(writable)localStorage.setItem(key,save(start(chapter)));location.reload()})
   button(modal,'Abbrechen',()=>modal.close())
  })
 }
 button(modal,'Schließen',()=>modal.close());modal.showModal()
}
let timer=0
function reveal(){
 el('#zones').classList.add('reveal');clearTimeout(timer)
 timer=window.setTimeout(()=>el('#zones').classList.remove('reveal'),3000)
}
document.querySelectorAll('i').forEach(i=>i.className='ref-icon')
for(const v of Object.keys(actions) as Button[])button(el('#actions'),cap(v),()=>choose(v),actions[v])
for(const [title,icon] of Object.entries({Inventar:'inventory',Karte:'map',Vokabeln:'vocab'}))button(el('#tabs'),title,()=>change(title),icon)
for(const [title,icon] of Object.entries({Spielstand:'save',Hinweise:'hint',Multiplayer:'team',Einstellungen:'settings'}))button(el('footer'),title,()=>panel(title),icon)
document.querySelectorAll<HTMLElement>('[data-panel]').forEach(b=>b.onclick=()=>panel(b.dataset.panel!))
el('#show').onclick=reveal
el('#talk').onclick=()=>{const l=el('#line');l.style.visibility=l.style.visibility==='hidden'?'visible':'hidden'}
el('#intention').onclick=()=>choose('ansehen')
document.onkeydown=e=>{
 if(modal.open)return
 if(e.key==='Escape')choose('ansehen')
 if(e.code==='Space'){e.preventDefault();reveal()}
}
for(const img of document.querySelectorAll('#back,#front'))img.setAttribute('href',asset(hall.background))
for(const id of ['#parking','#socket'])el(id).setAttribute('href',asset('assets/parkplatz.webp'))
for(const id of ['#raised','#taken'])el(id).setAttribute('href',asset('assets/offen.webp'))
for(const img of document.querySelectorAll('.atlas'))img.setAttribute('href',asset('assets/figuren.webp'))
paint()
line(state.turn?hint():'Gelbes Klebeband? Mamas Koffer sah doch anders aus.')
