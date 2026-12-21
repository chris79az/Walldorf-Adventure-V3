import {start,resolveCommand,save,restore,select,choices,inventory,visibleTargets,type Selection,type Command,type Verb} from '../adventure-core/index.ts'
import {chapter as c,progress,scenery,sceneImage,hint,rooms,itemImages,words} from './scenes.ts'

const el=(s:string)=>document.querySelector<HTMLElement>(s)!
const stage=document.querySelector<SVGSVGElement>('#stage')!
const panel=document.querySelector('dialog')!
const verbs:Record<Verb,string>={gehen:'walk',reden:'talk',ansehen:'look',nehmen:'take',benutzen:'use',geben:'give',öffnen:'open',schließen:'close',drücken:'press'}
const tabs={Inventar:'inventory',Karte:'map',Vokabeln:'vocab'}
const cap=(s:string)=>s[0]!.toUpperCase()+s.slice(1)
const targets=c.scenes.flatMap(r=>r.targets)
const name=(id:string)=>targets.find(t=>t.id===id)?.name??id
const icon=(key:string)=>'<i aria-hidden="true" class="ref-icon" data-art="'+key+'"></i>'
function button(parent:HTMLElement,label:string,fn:()=>void,key?:string){
  const b=document.createElement('button')
  b.type='button'
  if(key)b.innerHTML=icon(key)
  b.append(document.createTextNode(label))
  b.onclick=fn
  parent.append(b)
  return b
}
type Pose={frame:string; portrait:string; width:number; height:number; parts:string[]; src:string}
const cast:Record<string,Pose>=await fetch('/cast.json').then(r=>r.json())
function figure(person:string,x:number,foot:number,size:number,head=false){
  const p=cast[person]!
  const image='<image href="/'+p.src+'" width="'+p.width+'" height="'+p.height+'"/>'
  const art=head?image:p.parts.map((d,i)=>{
    const id=person+i
    return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${image}</g>`
  }).join('')
  const phones=person==='chani'&&!head?'<path d="M1080 128 Q1075 0 1186 30 Q1242 34 1254 134" stroke="#18172a" stroke-width="17" fill="none"/><ellipse cx="1250" cy="142" rx="22" ry="38" fill="#edb239" stroke="#191d2b" stroke-width="12"/>':''
  return `<svg x="${x-size/2}" y="${foot-size}" width="${head?'100%':size}" height="${head?'100%':size}" viewBox="${head?p.portrait:p.frame}">${art}${phones}</svg>`
}
const key='walldorf.v3.03.'+c.revision
let state=start(c),selection:Selection={verb:'gehen'},tab='Inventar',generation=0,attempt=0
let stored=true, speed=matchMedia('(prefers-reduced-motion: reduce)').matches?0:1
try{const raw=localStorage.getItem(key);if(raw)state=restore(raw,c)}catch{stored=false}
const room=()=>c.scenes.find(r=>r.id===state.room)!
const point=(id:string)=>room().points.find(p=>p.id===id)!.at
let [x,y]=point(state.point)
function persist(){
  if(stored)try{localStorage.setItem(key,save(state))}catch{stored=false}
}
function line(text:string,speaker='carlos'){
  el('.dialog').hidden=false
  el('#portrait').innerHTML=figure(speaker,0,0,0,true)
  el('#speaker').textContent=speaker.toUpperCase()
  el('#dialogText').textContent=text
  el('.dialog').scrollTop=0
}
function modal(title:string,text:string,close=true){
  panel.replaceChildren()
  const heading=document.createElement('h2'),p=document.createElement('p')
  heading.textContent=title;p.textContent=text;panel.append(heading,p)
  if(close)button(panel,'Schließen',()=>panel.close())
  if(!panel.open)panel.showModal()
}
function conversation(){
  const d=c.dialogues.find(d=>d.id===state.dialogue)!
  modal('Chani',d.text,false)
  for(const o of choices(state,c))button(panel,o.text,()=>{panel.close();void run({answer:o.id})})
  button(panel,'Bis gleich!',()=>{panel.close();void run({cancel:true})})
}
function command(hover=''){
  const {verb,first}=selection
  el('#command').textContent=cap(verb)+' '+(first?name(first)+(verb==='geben'?' an ':' mit '):'')+(hover||'…')
}
function controls(){
  command()
  el('.score-count').textContent=progress(state)+'/7'
  el('#progressBar').style.width=progress(state)/7*100+'%'
  el('#sceneNumber').textContent='Ort '+(c.scenes.indexOf(room())+1)+' / '+c.scenes.length
  for(const b of document.querySelectorAll<HTMLButtonElement>('.verbs button')){
    const active=b.dataset.verb===selection.verb
    b.classList.toggle('active',active)
    b.setAttribute('aria-pressed',String(active))
  }
  for(const b of document.querySelectorAll('.menu-tabs button'))b.setAttribute('aria-pressed',String(b.textContent===tab))
  const pane=el('.tab-content')
  pane.replaceChildren()
  if(tab==='Vokabeln'){
    pane.innerHTML='<div class="words">'+words.map(([en,de])=>'<span>'+en+' · '+de+'</span>').join('')+'</div>'
    return
  }
  pane.innerHTML='<div class="inventory"><button class="inventory-arrow" aria-label="Zurück">'+icon('prev')+'</button><div id="inventory"></div><button class="inventory-arrow" aria-label="Weiter">'+icon('next')+'</button></div>'
  const strip=el('#inventory')
  const ids=tab==='Karte'?c.scenes.map(s=>s.id):inventory(state)
  if(!ids.length)strip.innerHTML='<span class="empty">Inventar leer</span>'
  for(const id of ids){
    const map=tab==='Karte'
    const b=button(strip,map?rooms[id]!:name(id),()=>{
      if(!map)return pick(id)
      if(state.room===id){changeTab('Inventar');return}
      const exit=room().exits.find(e=>e.to===id)
      if(exit)void run({verb:'gehen',target:exit.target})
    })
    b.className='item'+((map?state.room:selection.first)===id?' active':'')
    const img=new Image()
    img.alt='';img.src=map?sceneImage(id):itemImages[id]!
    b.prepend(img)
  }
  const arrows=pane.querySelectorAll<HTMLButtonElement>('button.inventory-arrow')
  arrows.forEach((b,i)=>{b.disabled=ids.length<=3;b.onclick=()=>strip.scrollBy({left:(i?1:-1)*strip.clientWidth})})
}
function changeTab(next:string){tab=next;controls()}
function actors(frame=-1,left=false){
  const hero=frame<0?figure('carlos',x,y,366):
    `<g transform="translate(${x},${y-360}) scale(${left?-1:1},1)"><svg x="-180" width="360" height="360" viewBox="${frame*320} 0 320 320"><image href="/characters/carlos-directions.webp" width="960" height="640"/></svg></g>`
  const layers=[{foot:y,art:hero}]
  if(state.room==='kantine')layers.push({foot:742,art:figure('chani',700,742,398)})
  el('#cast').innerHTML=layers.sort((a,b)=>a.foot-b.foot).map(l=>l.art).join('')
}
function render(){
  el('#placeName').textContent=('Walldorf / Nußloch / '+rooms[state.room]).toUpperCase()
  stage.innerHTML=`<defs><linearGradient id="metal" x2="0.1" y2="1"><stop stop-color="#6f859c"/><stop offset="1" stop-color="#152438"/></linearGradient></defs>
    <image width="1000" height="1000" href="${sceneImage(state.room)}"/>${scenery(state)}
    <g id="cast" pointer-events="none"></g><g id="zones"></g>`
  actors()
  // Smaller targets (e.g. the ticket inside the locker) must take precedence.
  const area=(p:number[][])=>Math.abs(p.reduce((a,v,i)=>{const w=p[(i+1)%p.length]!;return a+v[0]!*w[1]!-w[0]!*v[1]!},0))
  for(const t of visibleTargets(state,c).sort((a,b)=>area(b.polygon)-area(a.polygon))){
    const g=document.createElementNS(stage.namespaceURI!,'g') as SVGGElement
    const [ax,ay]=t.anchor
    g.setAttribute('role','button');g.setAttribute('aria-label',t.name);g.setAttribute('tabindex','0')
    const tx=t.id==='taste'?610:t.id==='bestaetigen'?878:Math.max(132,Math.min(868,ax))
    const ty=ay-52-(t.id==='leser'||t.id==='zettel'?58:0)
    g.innerHTML=`<polygon class="shape" points="${t.polygon.join(' ')}"/>
      <g transform="translate(${ax} ${ay})"><circle r="39" fill="transparent"/><circle class="target" r="20"/><path fill="#ffdb4f" d="M0 -12L12 0 0 12 -12 0Z"/></g>
      <g class="tag" transform="translate(${tx} ${ty})"><rect x="-126" y="-30" width="252" height="51" rx="12" fill="#0b1626"/><text y="7"></text></g>`
    g.querySelector('text')!.textContent=t.name
    g.onclick=e=>{e.stopPropagation();pick(t.id)}
    g.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();pick(t.id)}}
    g.onpointerenter=e=>{if(e.pointerType==='mouse')command(t.name)}
    g.onpointerleave=()=>command()
    el('#zones').append(g)
  }
  controls()
}
function pick(id:string){
  const r=select(state,c,selection,{pick:id})
  selection=r.selection
  controls()
  if(r.reason)line(r.reason)
  if(r.command)void run(r.command)
}
function move(destination:string,token:number){
  const [dx,dy]=point(destination),sx=x,sy=y
  const ms=Math.hypot(dx-x,dy-y)*1.6*speed
  const startTime=performance.now()
  return new Promise<boolean>(resolve=>{
    function tick(now:number){
      if(token!==generation)return resolve(false)
      const u=ms<18?1:Math.min(1,Math.max(0,(now-startTime)/ms))
      x=sx+(dx-sx)*u;y=sy+(dy-sy)*u
      if(u===1){actors();return resolve(true)}
      actors([1,0,2,0][Math.floor((now-startTime)/105)%4],dx<sx)
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
}
async function run(cmd:Command){
  if(panel.open)return
  if(state.finished)return finish()
  const token=++generation
  const r=resolveCommand(state,c,cmd,attempt)
  const walk=r.events.find(e=>e.type==='walk')
  if('verb' in cmd){
    el('#command').textContent=cap(cmd.verb)+' '+name(cmd.target)+(cmd.with?(cmd.verb==='geben'?' an ':' mit ')+name(cmd.with):'')
    const focus=[cmd.with,cmd.target].map(id=>visibleTargets(state,c).find(t=>t.id===id)).find(Boolean)
    const goal=walk?.type==='walk'?walk.point:(cmd.verb==='gehen'&&!focus?cmd.target:focus?.waypoint)
    if(goal&&room().points.some(p=>p.id===goal)&&!(await move(goal,token)))return
  }
  selection={verb:'gehen'}
  if(!r.ok){attempt++;line(r.reason);controls();return}
  const changed=state.room!==r.state.room
  state=r.state
  if(changed)[x,y]=point(state.point)
  if(changed||r.events.some(e=>e.type==='move'))tab='Inventar'
  persist();render()
  if(state.finished)return finish()
  if(state.dialogue)return conversation()
  const say=r.events.find(e=>e.type==='say')
  if(say)line(say.text,'answer' in cmd||('verb' in cmd&&cmd.verb==='geben')?'chani':'carlos')
  else if('verb' in cmd&&cmd.verb==='gehen'&&['heckklappe','rad'].includes(cmd.target))line(name(cmd.target)+'. Was soll ich damit machen?')
  else if(changed)line(state.room==='parkplatz'?'Der Automat ist da. Und wie weckt man ihn jetzt auf?':'Zurück in der Kantine. Immer noch kein Nachtisch.')
  else if('verb' in cmd&&cmd.verb==='nehmen')line(cmd.target==='marke'?'Eine Sieben. Chani sammelt doch diese Marken.':'Der Abholzettel! Jetzt zum Ladeparkplatz.')
  else el('.dialog').hidden=true
}
stage.onclick=e=>{
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(stage.getScreenCTM()!.inverse())
  if(p.y<570)return
  const floor=room().points.filter(v=>v.id.startsWith('boden-'))
  const best=floor.sort((a,b)=>Math.abs(a.at[0]-p.x)-Math.abs(b.at[0]-p.x))[0]
  if(best)void run({verb:'gehen',target:best.id})
}
function restart(){
  ++generation;state=start(c);[x,y]=point(state.point);tab='Inventar';selection={verb:'gehen'}
  panel.close();persist();render();intro()
}
function intro(){line('Mama braucht den Projektor für London. Wo ist der Abholzettel? Ich frage Chani.')}
function finish(){
  modal('London ist dran!','Mama hat den Projektor. Nur eine Frage bleibt: „Wer hat 8.412 Trainingskoffer bestellt?“',false)
  const image=new Image();image.src=sceneImage('abschluss');image.alt='Der geöffnete Projektorkoffer';panel.prepend(image)
  button(panel,'Noch einmal spielen',restart)
}
function settings(){
  modal('Einstellungen','Laufbewegung und lokaler Spielstand')
  button(panel,speed?'Bewegung reduzieren':'Bewegung einschalten',()=>{speed=1-speed;panel.close()})
  button(panel,'Neu starten',()=>{modal('Von vorne?','Nur dieser lokale Teststand wird ersetzt.');button(panel,'Neu starten',restart)})
}
function showSave(){
  modal('Spielstand',stored?rooms[state.room]+' · '+progress(state)+' / 7 · Automatisch in diesem Browser gespeichert.':'Speichern nicht verfügbar. Vorhandene Daten bleiben erhalten.')
}
let timer=0
function reveal(){
  const g=el('#zones')
  g.classList.add('lit')
  clearTimeout(timer);timer=window.setTimeout(()=>g.classList.remove('lit'),3000)
}
for(const v of Object.keys(verbs) as Verb[]){
  const b=button(el('.verbs'),cap(v),()=>{generation++;actors();selection={verb:v};controls()},verbs[v])
  b.dataset.verb=v
}
for(const [title,art] of Object.entries(tabs))button(el('.menu-tabs'),title,()=>changeTab(title),art)
const foot=el('.game-footer')
button(foot,'Spielstand',showSave,'save')
button(foot,'Hinweise',()=>line(hint(state)),'hint')
button(foot,'Wörterbuch',()=>changeTab('Vokabeln'),'dictionary').className='desktop-utility'
button(foot,'Fortschritt',()=>modal('Fortschritt',progress(state)+' von 7 Schritten geschafft.'),'progress').className='desktop-utility'
button(foot,'Multiplayer',()=>modal('Solo-Spiel','Diese Zwei-Raum-Version ist für einen Spieler. Teamspiel folgt in Paket 04.'),'team')
button(foot,'Einstellungen',settings,'settings')
el('#home').onclick=settings
el('#spots').onclick=reveal
el('#speech').onclick=()=>{el('.dialog').hidden=!el('.dialog').hidden}
el('.dialog').onclick=()=>{el('.dialog').hidden=true}
el('#command').onclick=()=>{selection={verb:'gehen'};controls()}
panel.oncancel=e=>{if(state.finished)e.preventDefault();else if(state.dialogue){e.preventDefault();panel.close();void run({cancel:true})}}
document.onkeydown=e=>{
  if(panel.open)return
  if(e.code==='Space'){e.preventDefault();reveal()}
  if(e.key==='Escape'){generation++;actors();selection={verb:'gehen'};controls()}
}
render()
if(state.finished)finish()
else if(state.dialogue)conversation()
else if(!state.turn)intro()
else line(hint(state))
