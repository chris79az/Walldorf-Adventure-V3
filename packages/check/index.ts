import {allowed,inventory,resolveCommand,restore,save,start,visibleTargets,type Action,type Command,type State,type Verb} from '../adventure-core/index.ts'
import {afterwards,pairAction,useAction} from '../adventure-core/input.ts'
import {explore} from '../adventure-core/solver.ts'
import {applies,assemble,character,current,geometry,logic,scaleAt,type Loaded,type Placement,type SceneGeometry} from '../schema/v2.ts'
import {inside,type Point} from '../geometry/path.ts'
import {aimed,phone} from '../geometry/tap.ts'

// Prüft ein Kapitel technisch. Kennt kein bestimmtes Kapitel und verändert nichts.
export type Level='rot'|'gelb'
export type Finding={level:Level;kind:string;where:string;text:string;steps?:string[]}
export type Media={width:number;height:number;alpha:boolean}
export type Input={
 logic:unknown; geometry:unknown; characters:unknown[]
 // undefined: Bild fehlt. null: Bild kommt erst beim Bauen dazu und ist hier nicht prüfbar.
 image:(path:string)=>Media|null|undefined
 characterImage:(id:string,path:string)=>Media|null|undefined
}
export type Report={
 id:string; result:Level|'gruen'; findings:Finding[]; states:number
 solutions:{name:string;steps:string[]}[]; generic:string[]; later:string[]
}

// Grenzwerte, festgelegt an den ersten zwei fertigen Räumen.
export const LIMITS={
 states:10000, overlap:.4, reacts:.6, sign:.15, markers:40, hidden:.3, ratio:.02,
 itemCm:[3,80] as const, figureCm:[80,210] as const, sameObject:.25, surface:1.5
}
const VERBS:Verb[]=['reden','ansehen','nehmen']
const cap=(s:string)=>s[0]!.toUpperCase()+s.slice(1)

export function check(input:Input,limit=LIMITS.states):Report{
 const findings:Finding[]=[],seen=new Set<string>(),later=new Set<string>()
 const add=(level:Level,kind:string,where:string,text:string,steps?:()=>string[])=>{
  const key=kind+'|'+where+'|'+text
  if(seen.has(key))return
  seen.add(key);findings.push({level,kind,where,text,...(steps?{steps:steps()}:{})})
 }
 const report=(id:string,states=0,solutions:Report['solutions']=[],generic:string[]=[]):Report=>{
  findings.sort((a,b)=>Number(a.level==='gelb')-Number(b.level==='gelb'))
  return {id,states,solutions,generic,later:[...later],findings,
   result:findings.some(f=>f.level==='rot')?'rot':findings.length?'gelb':'gruen'}
 }
 // 1. Aufbau der Dateien
 for(const [file,schema,data] of [['chapter_logic.json',logic,input.logic],['scene_geometry.json',geometry,input.geometry],
  ...input.characters.map(c=>['character.json',character,c] as const)] as const){
  const r=schema.safeParse(data)
  if(!r.success)for(const i of r.error.issues)add('rot','Aufbau',file+' · '+(i.path.join('.')||'Datei'),i.message)
 }
 const name=(input.logic as {id?:unknown})?.id,id=typeof name==='string'?name:'unbekannt'
 if(findings.length)return report(id)
 let c:Loaded
 try{
  c=assemble(input.logic,input.geometry,input.characters,p=>{
   const m=input.image(p);if(m===null)later.add(p);return m!==undefined
  },(who,p)=>{const m=input.characterImage(who,p);if(m===null)later.add(who+'/'+p);return m!==undefined})
 }catch(e){
  for(const line of (e as Error).message.split('\n'))add('rot','Verweis oder Platzierung','Kapiteldateien',line)
  return report(id)
 }
 images(c,input,add)
 sizes(c,add)
 if(c.draft){
  add('rot','Entwurf','finish','Das Kapitel hat noch keinen Abschluss und kann nicht freigegeben werden.')
  return report(id)
 }

 // Der Abschluss beendet jedes Gespräch. Antworten darunter bekäme niemand zu sehen.
 for(const {effects} of [...c.logic.rules,...c.logic.dialogues.flatMap(d=>d.choices??[])])
  if(effects.some(x=>x.type==='flag'&&x.flag===c.logic.finish))for(const x of effects)if(x.type==='say')for(const id of [x.dialogue,...x.after?[x.after.dialogue]:[]])
   if(c.logic.dialogues.find(d=>d.id===id)?.choices)add('rot','Gespräch nach dem Abschluss','Dialog '+id,'Mit dem Abschluss endet jedes Gespräch, die Antworten erscheinen nie. Der letzte Satz braucht einen Dialog ohne `choices`.')
 for(const m of c.logic.map)if(!m.scene)add('gelb','Ort ohne Szene','map · '+m.name,'Dieser Ort bleibt immer gesperrt und sieht aus, als fehle etwas. Erst zeigen, wenn es ihn gibt.')

 // 2. Automatischer Testspieler
 const label=(x:string)=>c.logic.objects.find(o=>o.id===x)?.name ?? c.logic.scenes.flatMap(s=>s.exits).find(e=>e.object===x)?.object ?? x
 const describe=(cmd:Command):string=>'cancel' in cmd?'Gespräch beenden'
  :'answer' in cmd?'Antwort „'+(c.logic.dialogues.flatMap(d=>d.choices??[]).find(o=>o.id===cmd.answer)?.text ?? cmd.answer)+'“'
  :cap(cmd.verb)+': '+label(cmd.target)+(cmd.with?(cmd.verb==='geben'?' an ':' mit ')+label(cmd.with):'')
 // Reines Umherlaufen ohne Folgen interessiert im Bericht nicht.
 const route=(list:Command[])=>list.filter(cmd=>!('verb' in cmd&&cmd.verb==='gehen'&&!c.logic.objects.some(o=>o.id===cmd.target&&o.type==='exit'))).map(describe)
 const e=explore(c.chapter,limit),way=(i:number)=>()=>route(e.trace(i))
 if(!e.complete)add('rot','Suchlimit','Testspieler','Mehr als '+limit+' Spielstände. Die Prüfung ist unvollständig und gilt nicht als bestanden.')
 if(!e.goals.length&&e.complete)add('rot','Nicht lösbar','Testspieler','Kein Weg führt zum Abschluss „'+c.logic.finish+'“.')
 else if(e.complete&&e.stranded.length)add('rot','Sackgasse','Testspieler','In '+e.stranded.length+' Spielständen geht es nicht mehr weiter. Kürzester Weg dorthin:',way(e.stranded[0]!))

 const count=(v:State)=>c.logic.progress.steps.filter(w=>applies(w,v,c.logic)).length
 const generic=new Set<string>(),usedRules=new Set<number>(),said=new Set<string>(),rooms=new Set<string>()
 const visible=new Set<string>(),looks=new Set<string>()
 // Nach dem Abschluss sieht man sich weiter um, auch an den anderen Orten.
 const strolled=new Set<string>()
 const stroll=(s:State)=>{
  const key=JSON.stringify([s.room,s.flags,Object.entries(s.locations).sort()])
  if(strolled.has(key))return
  strolled.add(key)
  for(const t of visibleTargets(s,c.chapter)){
   if(c.logic.objects.find(o=>o.id===t.id)?.type==='exit'){stroll(afterwards(s,c.chapter,{verb:'gehen',target:t.id}).state);continue}
   for(const verb of ['reden','ansehen'] as const){
    const a=afterwards(s,c.chapter,{verb,target:t.id})
    if(!a.dialogue)continue
    said.add(a.dialogue)
    const n=c.chapter.rules.findIndex(r=>r.verb===verb&&r.target===t.id&&!r.with&&allowed(r,s))
    if(n>=0)usedRules.add(n)
   }
  }
 }
 // Alles, wohin ein Gespräch mit dieser Person führen kann, auch über Antworten.
 const talks=(s:State,person:string)=>{
  const list=[resolveCommand(s,c.chapter,{verb:'reden',target:person}).state]
  for(let n=0;n<list.length&&n<60;n++)if(list[n]!.dialogue!==null)
   for(const o of c.logic.dialogues.find(d=>d.id===list[n]!.dialogue)?.choices??[])list.push(resolveCommand(list[n]!,c.chapter,{answer:o.id}).state)
  return list
 }
 // Bringt eine Aktion weiter, muss es auch der naheliegende Knopf tun: ansehen, was man herausfindet, nehmen, was man
 // einsteckt, und benutzen, wofür man den Gegenstand schon dabeihat.
 const natural=(s:State,here:string[],bag:string[],tries:Action[],i:number)=>{
  const kind=(x:string)=>c.logic.objects.find(o=>o.id===x)?.type
  const scenery=(x:string)=>kind(x)==='scenery'
  const same=(a:State,b:State)=>JSON.stringify([a.flags,a.locations])===JSON.stringify([b.flags,b.locations])
  // Was sich im Bild sichtbar ändert. Dass dabei jemand dazukommt oder ein Weg wegfällt, macht aus dem Lesen noch kein Benutzen.
  const look=(v:State)=>JSON.stringify([v.locations,visibleTargets(v,c.chapter).filter(t=>kind(t.id)!=='figure'&&(kind(t.id)!=='exit'||!here.includes(t.id))).map(t=>[t.id,c.logic.objects.find(o=>o.id===t.id)?.states?.find(x=>applies(x.when,v,c.logic))?.id])])
  const after=(a:Action|null)=>a?resolveCommand(s,c.chapter,a).state:s
  // Zweimal dieselbe Person, dazwischen nur etwas eingesteckt: Das hätte sie gleich beim ersten Mal sagen können.
  for(const who of here.filter(x=>kind(x)==='figure'))for(const told of talks(s,who)){
   if(told.dialogue!==null||count(told)<=count(s)||talks(told,who).some(v=>count(v)>count(told)))continue
   for(const t of visibleTargets(told,c.chapter)){
    const took=resolveCommand(told,c.chapter,{verb:'nehmen',target:t.id})
    if(took.ok&&talks(took.state,who).some(v=>count(v)>count(took.state)))
     add('gelb','Gespräch doppelt',label(who),'Nach dem Gespräch steckt man nur „'+label(t.id)+'“ ein und muss noch einmal mit derselben Person reden. Kann sie gleich beim ersten Mal alles sagen?',way(i))
   }
  }
  for(const a of tries){
   if(!['benutzen','geben','öffnen','schließen','drücken'].includes(a.verb))continue
   const next=after(a),all=[a.target,...a.with?[a.with]:[]]
   if(count(next)<=count(s))continue
   const place=all.find(scenery),got=c.logic.objects.find(o=>o.type==='item'&&s.locations[o.id]!=='inventory'&&next.locations[o.id]==='inventory')
   if(a.verb==='benutzen'&&!all.some(x=>kind(x)==='figure')&&look(next)===look(s)&&!all.some(x=>same(after({verb:'ansehen',target:x}),next)))
    add('gelb','Unnatürliche Aktion',describe(a),'Hier findet die Figur nur etwas heraus. Dann sollte auch „Ansehen“ genügen.',way(i))
   const person=a.with&&all.find(x=>kind(x)==='figure')
   if(person&&!talks(s,person).some(v=>same(v,next)))
    add('gelb','Unnatürliche Aktion',describe(a),'Die Person bekommt etwas gezeigt oder gegeben. Dann sollte auch „Reden“ genügen, wenn nötig mit einer Antwort zur Auswahl.',way(i))
   if(!a.with&&place&&got&&!same(after({verb:'nehmen',target:place}),next))
    add('gelb','Unnatürliche Aktion',describe(a),'Hier bekommt man etwas zum Einstecken. Kinder tippen dafür auf „Nehmen“, das sollte genauso gehen.',way(i))
   if(a.with&&place&&bag.some(x=>all.includes(x))&&!here.filter(scenery).some(x=>same(after(useAction(s,c.chapter,x)),next)))
    add('gelb','Unnatürliche Aktion',describe(a),'Der Gegenstand ist schon dabei. Dann sollte „Benutzen“ direkt auf '+label(place)+' genügen.',way(i))
  }
 }
 e.states.forEach((s,i)=>{
  rooms.add(s.room)
  stored(c,s,()=>add('rot','Speichern','Testspieler','Ein Spielstand lässt sich nicht unverändert speichern und laden.',way(i)))
  if(!s.finished&&!c.logic.hints.some(h=>applies(h.when,s,c.logic)))
   add('gelb','Kein Hinweis','hints','Hier gibt der Knopf „Hinweise“ keine Hilfe.',way(i))
  const here=visibleTargets(s,c.chapter),bag=inventory(s)
  for(const t of here){
   visible.add(t.id)
   const state=c.logic.objects.find(o=>o.id===t.id)?.states?.find(v=>applies(v.when,s,c.logic))
   if(state)looks.add(t.id+'/'+state.id)
  }
  layout(c,s,here.map(t=>t.id),add,way(i))
  if(s.finished)stroll(s)
  if(s.finished&&count(s)<c.logic.progress.total)
   add('gelb','Fortschritt unvollständig','progress','Das Kapitel ist geschafft, die Anzeige steht aber bei '+count(s)+'/'+c.logic.progress.total+'. Das sieht nach einem Fehler aus.',way(i))
  if(s.finished||s.dialogue!==null)return
  // Alles ausprobieren, was ein Spieler hier antippen kann.
  const things=[...here.map(t=>t.id).filter(x=>c.logic.objects.find(o=>o.id===x)?.type!=='exit'),...bag]
  const figures=new Set(c.logic.objects.filter(o=>o.type==='figure').map(o=>o.id))
  const tries:Action[]=things.flatMap(target=>[...VERBS.map(verb=>({verb,target})),...[useAction(s,c.chapter,target)].flatMap(a=>a??[])])
  for(const item of bag)for(const other of things)if(other!==item)
   tries.push(pairAction(c.chapter,item,other,figures.has(other)))
  natural(s,here.map(t=>t.id),bag,tries,i)
  for(const a of tries){
   const rules=c.chapter.rules.map((r,n)=>({r,n})).filter(({r})=>r.verb===a.verb&&
    (r.target===a.target&&r.with===a.with||a.verb==='benutzen'&&r.target===a.with&&r.with===a.target))
   const hit=rules.find(({r})=>allowed(r,s))
   if(hit)usedRules.add(hit.n)
   const r=resolveCommand(s,c.chapter,a),what=describe(a)
   if(r.ok){
    if(count(r.state)<count(s))add('gelb','Fortschritt sinkt',what,'Diese Aktion nimmt dem Spieler einen Schritt wieder weg. `progress` sollte Zustände nennen, die bleiben.',way(i))
    if(!r.events.some(ev=>ev.type==='say'||ev.type==='practice'))
     add('rot','Keine Rückmeldung',what,'Die Aktion klappt, aber niemand sagt etwas dazu.',way(i))
    for(const ev of r.events)if(ev.type==='say')said.add(ev.dialogue)
   }else if(r.generic==='blocked')
    add('rot','Sperrgrund fehlt',what,'Geht hier noch nicht, aber `blocked` ist leer. Der Spieler erfährt nicht, was fehlt.',way(i))
   else if(r.generic==='standard'){
    if(a.verb==='ansehen')add('rot','Pflichttext fehlt',label(a.target),'Kein eigener Text für `ansehen`.',way(i))
    else if(a.verb==='reden'&&figures.has(a.target))add('rot','Pflichttext fehlt',label(a.target),'Kein eigener Text für `reden`.',way(i))
    else if(!a.with&&figures.has(a.target)&&['nehmen','benutzen'].includes(a.verb))
     add('gelb','Satz für Dinge bei einer Person',cap(a.verb)+' · '+label(a.target),'Ohne eigenen Text antwortet das Spiel mit einem Satz über Gegenstände, etwa „Das bleibt, wo es ist.“',way(i))
    else if(!a.with)generic.add(cap(a.verb)+' · '+label(a.target))
   }
  }
 })
 // Dialoge, die nur in Gesprächen vorkommen
 for(const d of c.logic.dialogues)for(const o of d.choices??[])for(const x of o.effects)if(x.type==='say'){said.add(x.dialogue);if(x.after)said.add(x.after.dialogue)}

 if(e.complete){
  for(const s of c.logic.scenes)if(!rooms.has(s.id))add('rot','Unerreichbar',s.name,'Diese Szene lässt sich nie betreten.')
  for(const o of c.logic.objects){
   const crafted=o.type==='item'&&e.states.some(s=>s.locations[o.id]==='inventory')
   if(!visible.has(o.id)&&!crafted)add('rot','Unerreichbar',o.name,'Dieses Objekt erscheint nie.')
   for(const v of o.states??[])if(visible.has(o.id)&&!looks.has(o.id+'/'+v.id))
    add('gelb','Nie benutzt',o.name,'Der Zustand „'+v.id+'“ tritt nie ein.')
  }
  c.chapter.rules.forEach((r,n)=>{
   if(!usedRules.has(n))add('gelb','Nie benutzt','Regel '+(n+1)+' · '+describe({verb:r.verb,target:r.target,...(r.with?{with:r.with}:{})}),
    'Die Regel greift nie. Vielleicht steht eine allgemeinere darüber oder eine Bedingung ist unmöglich.')
  })
  const other=new Set([c.logic.intro,...c.logic.scenes.map(s=>s.arrival)])
  for(const d of c.logic.dialogues)if(!said.has(d.id)&&!other.has(d.id))add('gelb','Nie benutzt','Dialog '+d.id,'Der Text erscheint nie.')
 }

 // 3. Lösungswege
 const solutions:Report['solutions']=[]
 if(e.goals.length){
  solutions.push({name:'Kürzester Weg',steps:route(e.trace(e.goals[0]!))})
  const wanted=c.logic.solutions??[]
  // Zwei Fragen bei direkt aufeinanderfolgenden Aktionen stören das Spiel.
  for(const g of [e.goals[0]!,...wanted.flatMap(w=>e.goals.find(g=>applies(w.when,e.states[g]!,c.logic))??[])]){
   let s=start(c.chapter),before='',seen=new Set<string>()
   for(const cmd of e.trace(g)){
    const r=resolveCommand(s,c.chapter,cmd),moved=r.state.room!==s.room;s=r.state
    // Umherlaufen zählt nicht als Pause, ein Ortswechsel schon.
    if('verb' in cmd&&cmd.verb==='gehen'){if(moved)before='';continue}
    const ask=r.ok&&r.events.find(ev=>(ev.type==='word'||ev.type==='practice')&&!seen.has(JSON.stringify(ev)))
    if(ask){
     seen.add(JSON.stringify(ask))
     if(before)add('gelb','Fragen zu dicht',before+' → '+describe(cmd),'Zwei Wortübungen folgen direkt aufeinander. Dazwischen sollte mindestens eine Aktion liegen.')
    }
    before=ask?describe(cmd):''
   }
  }
  for(const w of wanted){
   const goal=e.goals.find(g=>applies(w.when,e.states[g]!,c.logic)&&
    wanted.every(o=>o===w||!applies(o.when,e.states[g]!,c.logic)))
   if(goal===undefined)add('rot','Lösungsweg fehlt',w.name,'Kein Weg führt allein so zum Ziel.')
   else solutions.push({name:w.name,steps:route(e.trace(goal))})
  }
 }
 return report(id,e.states.length,solutions,[...generic].sort())
}
type Add=(level:Level,kind:string,where:string,text:string,steps?:()=>string[])=>void

function stored(c:Loaded,s:State,fail:()=>void){
 const flat=(v:State)=>JSON.stringify(Object.entries(v).map(([k,x])=>[k,x&&typeof x==='object'&&!Array.isArray(x)?Object.entries(x).sort():x]).sort())
 try{if(flat(restore(save(s),c.chapter))!==flat(s))fail()}catch{fail()}
}

function images(c:Loaded,input:Input,add:Add){
 const off=(m:Media,w:number,h:number)=>Math.abs(m.width/m.height/(w/h)-1)
 for(const g of c.geometry.scenes){
  const bg=input.image(g.background)
  if(bg&&off(bg,...g.size)>LIMITS.ratio)
   add('rot','Seitenverhältnis',g.id+' · '+g.background,`Das Bild hat ${bg.width} × ${bg.height}, size nennt ${g.size.join(' × ')}. Das Bild würde verzerrt.`)
  for(const p of g.placements){
   const where=g.id+'/'+p.object,m=p.image&&input.image(p.image)
   if(m&&!m.alpha)add('gelb','Nicht freigestellt',where+' · '+p.image,'Das Bild hat keinen durchsichtigen Hintergrund.')
   for(const v of p.states??[]){
    const s=v.image&&input.image(v.image)
    if(s&&v.box&&off(s,v.box[2],v.box[3])>LIMITS.ratio*2.5)
     add('gelb','Seitenverhältnis',where+'/'+v.id+' · '+v.image,`Das Bild hat ${s.width} × ${s.height}, box nennt ${v.box[2]} × ${v.box[3]}.`)
   }
  }
 }
 for(const o of c.logic.objects){
  const m=o.icon&&input.image(o.icon)
  if(m&&!m.alpha)add('gelb','Nicht freigestellt',o.name+' · '+o.icon,'Das Icon hat keinen durchsichtigen Hintergrund.')
 }
}

function sizes(c:Loaded,add:Add){
 const widths=new Map<string,number>()
 for(const g of c.geometry.scenes)for(const p of g.placements){
  const o=c.logic.objects.find(o=>o.id===p.object)!
  if(!p.widthCm)continue
  const [min,max]=LIMITS.itemCm
  if(o.type==='item'&&(p.widthCm<min||p.widthCm>max))
   add('gelb','Größe auffällig',o.name,`${p.widthCm} cm breit. Üblich sind ${min} bis ${max} cm für Dinge, die man einsteckt.`)
  const before=widths.get(o.id)
  if(before&&Math.abs(p.widthCm/before-1)>LIMITS.sameObject)
   add('gelb','Größe auffällig',o.name,`In einer Szene ${before} cm, in einer anderen ${p.widthCm} cm breit.`)
  widths.set(o.id,p.widthCm)
  const own=g.surfaces.find(s=>s.id===p.surface)?.pxPerCm,near=scaleAt(g,p.stand[1])
  if(own&&(own/near>LIMITS.surface||near/own>LIMITS.surface))
   add('gelb','Größe auffällig',o.name+' · '+p.surface,'Der Maßstab der Ablagefläche passt nicht zur Figur, die davorsteht.')
 }
 for(const who of new Set([c.logic.player,...c.logic.objects.flatMap(o=>o.character??[])])){
  const f=c.characters[who]!,[min,max]=LIMITS.figureCm
  if(f.heightCm<min||f.heightCm>max)add('gelb','Größe auffällig',f.name,`${f.heightCm} cm groß. Üblich sind ${min} bis ${max} cm.`)
 }
}

// Flächenvergleich über ein Punktraster, genau genug für Hinweise an Menschen.
function share(a:Point[],b:Point[]):number{
 const xs=a.map(p=>p[0]),ys=a.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys)
 let all=0,both=0
 for(let i=0;i<24;i++)for(let j=0;j<24;j++){
  const p:Point=[x0+(x1-x0)*(i+.5)/24,y0+(y1-y0)*(j+.5)/24]
  if(inside(p,a)){all++;if(inside(p,b))both++}
 }
 return all?both/all:0
}
// 24 × 24 Punkte über die Fläche verteilt
function grid(poly:readonly Point[]):Point[]{
 const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y
 return Array.from({length:576},(_,n)=>[x+w*(n%24+.5)/24,y+h*(Math.floor(n/24)+.5)/24] as Point)
}
const rect=(x:number,y:number,w:number,h:number):Point[]=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]
function frame(g:SceneGeometry,p:Placement):Point[]|undefined{
 if(!p.image||!p.at||!p.widthCm)return
 const w=p.widthCm*(g.surfaces.find(s=>s.id===p.surface)?.pxPerCm??scaleAt(g,p.at[1]))
 return rect(p.at[0]-w/2,p.at[1]-w*.6,w,w*.6)
}
function layout(c:Loaded,s:State,here:string[],add:Add,steps:()=>string[]){
 const g=c.geometry.scenes.find(v=>v.id===s.room)!,unit=g.size[0]/950
 const list=g.placements.filter(p=>here.includes(p.object)).map(p=>({p,name:c.logic.objects.find(o=>o.id===p.object)!.name,...current(p,s,c.logic)}))
 const spots=list.map(a=>({id:a.p.object,polygon:a.hotspot}))
 list.forEach((a,i)=>{
  for(const b of list.slice(i+1)){
   const where=g.id+' · '+[a.name,b.name].join(' und ')
   if(Math.hypot(a.marker[0]-b.marker[0],a.marker[1]-b.marker[1])<LIMITS.markers*unit)
    add('gelb','Zeichen zu nah',where,'Die goldenen Zeichen liegen fast übereinander.',steps)
  }
  // Trifft ein Finger auf dem kleinsten Handy wirklich dieses Ziel? Gerechnet wird wie im Spiel.
  const hits=grid(a.hotspot).filter(q=>inside(q,a.hotspot)),lost=new Map<string,number>()
  for(const q of hits){const id=aimed(q,spots,phone(g.size));if(id&&id!==a.p.object)lost.set(id,(lost.get(id)??0)+1)}
  for(const [id,n] of lost)if(n/hits.length>LIMITS.overlap)
   add('gelb','Ziele überlappen',g.id+' · '+a.name+' und '+list.find(x=>x.p.object===id)!.name,'Tippt man auf das eine, trifft man oft das andere. Die Trefferflächen liegen übereinander oder zu eng.',steps)
  // Ändert ein Zustand das Bild, etwa eine offene Klappe, muss die ganze neue Fläche reagieren.
  if(a.overlay){
   const [x,y,w,h]=a.overlay.box,all=grid(rect(x,y,w,h))
   if(all.filter(q=>list.some(b=>inside(q,b.hotspot))).length/all.length<LIMITS.reacts)
    add('gelb','Reagiert nicht überall',g.id+' · '+a.name,'In diesem Zustand ist mehr zu sehen, als reagiert. Die Trefferfläche sollte alles Sichtbare umfassen, auch das Innere.',steps)
  }
  const box=frame(g,a.p)
  if(!box)return
  // Das Zeichen zeigt auf den Gegenstand, darf ihn aber nicht zudecken.
  const xs=a.hotspot.map(q=>q[0]),ys=a.hotspot.map(q=>q[1]),l=Math.min(...xs),t=Math.min(...ys),r=Math.max(...xs),b=Math.max(...ys),half=25*unit
  const over=Math.max(0,Math.min(r,a.marker[0]+half)-Math.max(l,a.marker[0]-half))*Math.max(0,Math.min(b,a.marker[1]+half)-Math.max(t,a.marker[1]-half))
  if(over/((r-l)*(b-t))>LIMITS.sign)add('gelb','Zeichen verdeckt Gegenstand',g.id+' · '+a.name,'Das goldene Zeichen liegt auf dem Gegenstand. Es sollte darüber oder daneben stehen.',steps)
  if(box.some(([x,y])=>x<0||y<0||x>g.size[0]||y>g.size[1]))add('gelb','Am Bildrand',g.id+' · '+a.name,'Der Gegenstand ragt aus dem Bild.',steps)
  for(const f of g.foreground)if(f.base>a.p.at![1]&&share(box,f.polygon)>LIMITS.hidden)
   add('gelb','Verdeckt',g.id+' · '+a.name,'Ein Teil des Vordergrunds verdeckt den Gegenstand.',steps)
  for(const b of list){
   const front=b!==a&&frame(g,b.p)
   if(front&&b.p.at![1]>a.p.at![1]&&share(box,front)>LIMITS.hidden)add('gelb','Verdeckt',g.id+' · '+a.name,b.name+' steht davor.',steps)
  }
 })
}

const SIGN={rot:'🔴',gelb:'🟡',gruen:'🟢'}
export function markdown(r:Report):string{
 const n=(l:Level)=>r.findings.filter(f=>f.level===l).length
 const verdict={rot:'gesperrt',gelb:'technisch in Ordnung, bitte ansehen',gruen:'technisch in Ordnung'}[r.result]
 const block=(level:Level,title:string)=>{
  const list=r.findings.filter(f=>f.level===level)
  return list.length?['## '+SIGN[level]+' '+title,'',...list.flatMap(f=>['### '+f.kind+' · '+f.where,'',f.text,'',
   ...(f.steps?.length?[...f.steps.map((s,i)=>(i+1)+'. '+s),'']:f.steps?['Gleich zu Beginn.','']:[])])]:[]
 }
 return ['# Prüfbericht · '+r.id,'','**'+SIGN[r.result]+' '+cap(verdict)+'** · '+n('rot')+' Fehler · '+n('gelb')+' Hinweise · '+r.states+' Spielstände durchgespielt','',
  'Die Prüfung ist rein technisch. Ob Rätsel verständlich sind und Spaß machen, entscheidet ein Mensch.','',
  ...block('rot','Fehler'),...block('gelb','Bitte ansehen'),
  ...r.solutions.flatMap(s=>['## Lösung · '+s.name,'',...s.steps.map((x,i)=>(i+1)+'. '+x),'']),
  ...(r.later.length?['## Erst beim Bauen prüfbar','',...r.later.map(p=>'- '+p),'']:[]),
  ...(r.generic.length?['## Standardantworten','','Kein Fehler. Hier antwortet das Spiel mit einem allgemeinen Satz, ein eigener Text kann sich lohnen.','',...r.generic.map(x=>'- '+x),'']:[])
 ].join('\n').trimEnd()+'\n'
}
