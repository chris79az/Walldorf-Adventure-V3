import {check,type Media} from '../check/index.ts'
import {figurePx,format,inBox,middle,missing,movePlacement,newPlacement,newScene,resizePlacement,round,split,square,type XY} from '../editor/model.ts'
import {current,scaleAt,type Character,type Geometry,type Logic,type Placement,type SceneGeometry} from '../schema/v2.ts'
import type {Point} from '../geometry/path.ts'
import {chapterImage,chapterImages,chapters,first as home,characterImage,figures,raw} from './load.ts'
import {createScene,node,person,type Visible} from './scene.ts'

// Oberfläche des Geometrie-Editors. Zeichnet mit demselben Renderer wie das Spiel.
const el=<T extends HTMLElement=HTMLElement>(s:string)=>document.querySelector<T>(s)!
const stage=document.querySelector<SVGSVGElement>('#stage')!,modal=document.querySelector('dialog')!
const cast=Object.fromEntries((figures as Character[]).map(c=>[c.id,c]))
const chapter=el<HTMLSelectElement>('#chapter')
const MODES={flaechen:'Boden',ablagen:'Ablagen',objekte:'Objekte',groesse:'Größe',ankunft:'Ankunft',davor:'Vordergrund'}
type Mode=keyof typeof MODES
type Part='platz'|'treffer'|'sperre'
type Grip={at:()=>Point;move:(to:XY)=>void;color:string;text?:string;small?:boolean;begin?:()=>Grip;remove?:()=>void}
type Shape={points:XY[];color:string;name:string;remove:()=>void;extra?:(panel:HTMLElement)=>void}

let logic!:Logic,geo!:Geometry,g:SceneGeometry|undefined,own=new Map<string,string>()
let mode:Mode='flaechen',part:Part='platz',chosen=0,object='',look='',active=-1,zoom=1,preview=false
let grips:Grip[]=[],history:string[]=[],base='',scene:ReturnType<typeof createScene>|undefined
const media=new Map<string,Media|null>()

// ---- Bilder und Dateien
const short=(p:string)=>p.split('/').at(-1)!
const url=(path:string)=>own.get(short(path))??chapterImage(logic.id,path)
const paths=()=>[...new Set([...chapters.includes(logic.id)?chapterImages(logic.id):[],...[...own.keys()].map(n=>'assets/'+n),
 ...logic.objects.flatMap(o=>o.icon??[])])].filter(p=>url(p))
async function measure(){
 media.clear()
 await Promise.all(paths().map(async p=>{
  const i=new Image();i.src=url(p)!
  try{await i.decode();media.set(p,{width:i.naturalWidth,height:i.naturalHeight,alpha:true})}catch{media.set(p,null)}
 }))
}
const draftKey=()=>'walldorf.editor.'+logic.id
const store={read:(k:string)=>{try{return localStorage.getItem(k)}catch{return null}},
 write:(k:string,v:string|null)=>{try{v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{/* ohne Zwischenspeicher weiter */}}}

async function start(l:Logic,data:Geometry|undefined){
 logic=l;geo=data??{schemaVersion:2,chapter:l.id,scenes:[]};base=format(geo);history=[]
 await measure()
 chosen=0;object='';look='';active=-1;g=geo.scenes[0]
 const draft=store.read(draftKey())
 render()
 if(!g&&missing(logic,geo).scenes[0])create(missing(logic,geo).scenes[0]!)
 if(draft&&draft!==base){
  const add=box('Entwurf gefunden','Auf diesem Gerät liegt ein nicht gespeicherter Stand dieses Kapitels.','Verwerfen')
  add('Weiter bearbeiten',()=>{try{geo=JSON.parse(draft) as Geometry;g=geo.scenes[0];render()}catch{/* unlesbar */}modal.close()})
 }
}
async function read(list:File[]){
 const news=new Map(own);let l:Logic|undefined,d:Geometry|undefined
 for(const f of list){
  if(!/\.json$/i.test(f.name)){news.set(f.name,URL.createObjectURL(f));continue}
  try{
   const j=JSON.parse(await f.text()) as Record<string,unknown>
   if(Array.isArray(j.objects)&&Array.isArray(j.rules))l=j as unknown as Logic
   else if(Array.isArray(j.scenes)&&'chapter' in j)d=j as unknown as Geometry
   else say(f.name+' ist keine Kapiteldatei.')
  }catch{return say(f.name+' lässt sich nicht lesen.')}
 }
 own=news
 if(d&&!l&&d.chapter!==logic.id)return say('Zu dieser Geometrie gehört die Kapiteldatei '+d.chapter+'. Bitte beide zusammen öffnen.')
 if(l||d)await start(l??logic,d??(l?.id===logic?.id?geo:undefined))
 else{await measure();render();say('Bilder übernommen. Sie stehen jetzt zur Auswahl.')}
}

// ---- Ändern
function snapshot(){history.push(JSON.stringify(geo));if(history.length>80)history.shift()}
function change(what:()=>void){snapshot();what();render()}
function undo(){
 const last=history.pop();if(!last)return
 const id=g?.id;geo=JSON.parse(last) as Geometry;g=geo.scenes.find(s=>s.id===id)??geo.scenes[0];active=-1;render()
}
const say=(text:string)=>{el('#line').textContent=text}
const nameOf=(id:string)=>logic.objects.find(o=>o.id===id)?.name??id
const placement=()=>g?.placements.find(p=>p.object===object)

function shapes():Shape[]{
 if(!g)return []
 const s=g,drop=(a:unknown[],i:number)=>()=>change(()=>{a.splice(i,1);chosen=0})
 if(mode==='flaechen')return [...s.walkable.map((points,i)=>({points:points as XY[],color:'#5df29a',name:'Lauffläche '+(i+1),remove:drop(s.walkable,i)})),
  ...s.obstacles.map((points,i)=>({points:points as XY[],color:'#ff6f5e',name:'Hindernis '+(i+1),remove:drop(s.obstacles,i)}))]
 if(mode==='ablagen')return s.surfaces.map((a,i)=>({points:a.polygon as XY[],color:'#5bb8ff',name:a.id,remove:drop(s.surfaces,i),
  extra:panel=>{
   const row=line(panel)
   const c=toggle(row,'Eigener Maßstab',a.pxPerCm!==undefined,on=>change(()=>{if(on)a.pxPerCm=round(scaleAt(s,middle(a.polygon)[1]),2);else delete a.pxPerCm}))
   c.title='Nur für erhöhte Flächen wie eine Theke'
   if(a.pxPerCm!==undefined)number(row,'Bildpunkte je cm',a.pxPerCm,.05,2,v=>{a.pxPerCm=v})
  }}))
 if(mode==='davor')return s.foreground.map((f,i)=>({points:f.polygon as XY[],color:'#c79bff',name:'Vordergrund '+(i+1),remove:drop(s.foreground,i)}))
 return []
}
function outline(points:XY[],color:string):Grip[]{
 return [...points.map((_,i):Grip=>({at:()=>points[i]!,color,move:to=>{points[i]=to},
   ...(points.length>3?{remove:()=>change(()=>{points.splice(i,1);active=-1})}:{})})),
  ...points.map((p,i):Grip=>{
   const q=points[(i+1)%points.length]!
   return {at:()=>[(p[0]+q[0])/2,(p[1]+q[1])/2],color,small:true,move:()=>{},begin:()=>{split(points,i);return outline(points,color)[i+1]!}}
  }),whole(points,color)]
}
function whole(points:XY[],color:string):Grip{
 return {at:()=>middle(points),color,text:'✥',move:to=>{
  const c=middle(points),dx=to[0]-c[0],dy=to[1]-c[1]
  if(points.every(p=>{const q=[p[0]+dx,p[1]+dy];return q[0]!>=0&&q[1]!>=0&&q[0]!<=g!.size[0]&&q[1]!<=g!.size[1]}))
   points.forEach((p,i)=>{points[i]=[round(p[0]+dx),round(p[1]+dy)]})
 }}
}
function collect():Grip[]{
 if(!g||preview)return []
 const s=g,list=shapes(),shape=list[Math.min(chosen,list.length-1)]
 if(mode==='groesse')return s.perspective.flatMap((v,i):Grip[]=>{
  const tall=()=>v.pxPerCm*cast[logic.player]!.heightCm,x=s.size[0]*(i?.62:.38)
  return [{at:()=>[x,v.y],color:'#4fe3e8',text:'↕',move:to=>{v.y=to[1]}},
   {at:()=>[x,v.y-tall()],color:'#ffd327',text:'⇳',move:to=>{v.pxPerCm=Math.max(.05,round((v.y-to[1])/cast[logic.player]!.heightCm,3))}}]
 })
 if(mode==='ankunft')return s.entries.map(e=>({at:()=>e.at,color:'#4fe3e8',text:e.id,move:to=>{e.at=to}}))
 if(mode==='objekte'){
  const p=placement();if(!p)return []
  const v=look?p.states?.find(x=>x.id===look):undefined
  if(part==='treffer')return outline((v?.hotspot??p.hotspot) as XY[],'#ffd327')
  if(part==='sperre')return p.blocks?outline(p.blocks as XY[],'#ff6f5e'):[]
  // Beim Ziehen immer vom Ausgangsstand rechnen, sonst summieren sich Rundungen.
  const from=structuredClone(p),origin:Point=from.at??middle(from.hotspot)
  const center=():Point=>v?.box?[v.box[0]+v.box[2]/2,v.box[1]+v.box[3]/2]:p.at??middle(p.hotspot)
  return [{at:center,color:'#fff',text:'✥',move:to=>{
    if(v?.box){v.box[0]=round(Math.max(0,to[0]-v.box[2]/2));v.box[1]=round(Math.max(0,to[1]-v.box[3]/2));return}
    Object.assign(p,structuredClone(from));movePlacement(s,p,to[0]-origin[0],to[1]-origin[1])
   }},
   {at:()=>v?.marker??p.marker,color:'#ffd327',text:'Zeichen',move:to=>{if(v?.marker)v.marker=to;else p.marker=to}},
   {at:()=>p.stand,color:'#4fe3e8',text:'Standpunkt',move:to=>{p.stand=to}}]
 }
 const extra:Grip[]=mode==='davor'&&s.foreground[chosen]?[{at:()=>[s.size[0]/2,s.foreground[chosen]!.base],color:'#c79bff',text:'↕ Unterkante',move:to=>{s.foreground[chosen]!.base=to[1]}}]:[]
 return shape?[...outline(shape.points,shape.color),...extra]:[]
}

// ---- Zeichnen
function items():Visible[]{
 const s=g!
 return s.placements.map(p=>{
  const o=logic.objects.find(o=>o.id===p.object),who=o?.character&&cast[o.character]
  // Im Editor bestimmt die Auswahl, welcher Objektzustand zu sehen ist.
  const v=p.object===object&&look?p.states?.find(x=>x.id===look):undefined
  const now=v?{hotspot:v.hotspot??p.hotspot,marker:v.marker??p.marker,overlay:v.image&&v.box?{image:v.image,box:v.box}:undefined}
   :current(p,{room:s.id,flags:[],locations:{}},logic),shown=now.overlay&&url(now.overlay.image)
  return {placement:p,name:o?.name??p.object,hotspot:now.hotspot,marker:now.marker,
   ...(p.image&&url(p.image)?{image:url(p.image)!}:{}),...(shown?{overlay:{url:shown,box:now.overlay!.box}}:{}),
   ...(who&&who.body&&p.at?{figure:{who,images:(x:string)=>characterImage(who.id,x)!}}:{})}
 })
}
const player=()=>cast[logic.player]!
const images=(p:string)=>characterImage(logic.player,p)!
function draw(){
 if(!g){stage.replaceChildren();scene=undefined;return}
 const s=g,wide=el('#view').clientWidth||390
 const high=preview?innerHeight*.8:innerWidth>=900?el('#view').clientHeight-4:el('#view').parentElement!.clientHeight*.46
 const fit=Math.min(preview?390:Infinity,wide,high*s.size[0]/s.size[1])
 stage.style.width=round(fit*(preview?1:zoom))+'px';stage.style.flex='none'
 const k=s.size[0]/(fit*(preview?1:zoom));stage.style.setProperty('--k',String(k))
 scene=createScene(stage,s,logic.scenes.find(v=>v.id===s.id)?.name??s.id,url(s.background)??'',player(),images)
 stage.classList.toggle('editing',!preview)
 scene.show(items(),preview?visit:()=>{},()=>{})
 scene.place(mode==='objekte'&&placement()?placement()!.stand:s.entries[mode==='ankunft'?Math.min(chosen,s.entries.length-1):0]?.at??[0,0])
 grips=collect()
 if(preview)return
 const layer=node('g')
 const poly=(points:readonly Point[],color:string,on:boolean,tap:()=>void)=>{
  const n=node('polygon',{points:points.join(' '),class:'shape'+(on?' chosen':''),stroke:color,fill:color})
  n.addEventListener('click',tap);layer.appendChild(n)
 }
 if(mode==='objekte'){
  for(const p of s.placements)poly(p.hotspot,'#ffd327',false,()=>{if(p.object!==object)pickObject(p.object)})
  const p=placement(),area=p&&s.surfaces.find(a=>a.id===p.surface)
  if(area)poly(area.polygon,'#5bb8ff',false,()=>{})
  if(p&&part==='treffer')poly((look&&p.states?.find(x=>x.id===look)?.hotspot)||p.hotspot,'#ffd327',true,()=>{})
  if(p?.blocks&&part==='sperre')poly(p.blocks,'#ff6f5e',true,()=>{})
 }else shapes().forEach((x,i)=>poly(x.points,x.color,i===chosen,()=>{if(i!==chosen){chosen=i;active=-1;render()}}))
 const rule=(y:number,color:string)=>layer.appendChild(node('line',{x1:0,x2:s.size[0],y1:y,y2:y,stroke:color,'stroke-width':2*k,'stroke-dasharray':8*k+' '+6*k}))
 if(mode==='groesse')s.perspective.forEach((v,i)=>{
  rule(v.y,'#4fe3e8')
  const who=person(player(),images);who.pose(s.size[0]*(i?.62:.38),v.y,v.pxPerCm,false);layer.appendChild(who.el)
 })
 if(mode==='davor'&&s.foreground[chosen])rule(s.foreground[chosen]!.base,'#c79bff')
 grips.forEach((h,i)=>{
  const [x,y]=h.at(),n=node('g',{class:'grip',transform:`translate(${x} ${y})`,'data-grip':i},
   node('circle',{r:(h.small?13:20)*k,fill:'transparent'}),
   node('circle',{r:(h.small?4:i===active?10:7.5)*k,fill:h.small?'#04101b':h.color,stroke:i===active?'#fff':'#04101b','stroke-width':2*k,...(h.small?{stroke:h.color}:{})}))
  if(h.text){const t=node('text',{y:h.text.length<3?5*k:h.text==='Standpunkt'?24*k:-13*k});t.textContent=h.text;n.appendChild(t)}
  layer.appendChild(n)
 })
 stage.appendChild(layer)
}
let queued=0
const redraw=()=>{cancelAnimationFrame(queued);queued=requestAnimationFrame(draw)}

// ---- Ziehen mit Finger oder Maus
const local=(e:PointerEvent):XY=>{const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(stage.getScreenCTM()!.inverse());return [p.x,p.y]}
let drag:{grip:Grip;from:XY;origin:Point;moved:boolean}|undefined
stage.addEventListener('touchstart',e=>{if((e.target as Element).closest('[data-grip]'))e.preventDefault()},{passive:false})
stage.addEventListener('pointerdown',e=>{
 const hit=(e.target as Element).closest<SVGElement>('[data-grip]')
 if(!hit||!g)return
 e.preventDefault();snapshot()
 // Liegen Punkte dicht beieinander, gilt der nächste unter dem Finger, nicht der oberste.
 const [fx,fy]=local(e),away=(h:Grip)=>Math.hypot(h.at()[0]-fx,h.at()[1]-fy)*(h.small?1.4:1)
 let grip=grips.reduce((a,b)=>away(b)<away(a)?b:a)
 if(grip.begin){grip=grip.begin();grips=collect()}
 const at=grip.at()
 active=grips.findIndex(x=>!x.small&&x.at()[0]===at[0]&&x.at()[1]===at[1])
 drag={grip,from:local(e),origin:[...at] as XY,moved:false};redraw()
})
addEventListener('pointermove',e=>{
 if(!drag||!g)return
 const [x,y]=local(e),dx=x-drag.from[0],dy=y-drag.from[1]
 if(!drag.moved&&Math.hypot(dx,dy)<g.size[0]/300)return
 drag.moved=true;drag.grip.move(inBox(g.size,[drag.origin[0]+dx,drag.origin[1]+dy]));redraw()
})
const drop=()=>{
 if(!drag)return
 // Nur angetippt: ausgewählt, aber nichts geändert.
 if(!drag.moved&&history.at(-1)===JSON.stringify(geo))history.pop()
 drag=undefined;render()
}
addEventListener('pointerup',drop);addEventListener('pointercancel',drop)
stage.addEventListener('click',e=>{
 if(!preview||!g||!scene||(e.target as Element).closest('#zones'))return
 const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(stage.getScreenCTM()!.inverse());void scene.roam([p.x,p.y])
})
function visit(id:string){const p=g!.placements.find(p=>p.object===id)!;say(nameOf(id));void scene!.walk(p.stand)}
function nudge(dx:number,dy:number){
 const h=grips[active];if(!h||!g)return
 const [x,y]=h.at(),keep=active;change(()=>{h.move(inBox(g!.size,[x+dx,y+dy]));active=keep})
}

// ---- Bedienfeld
function press(parent:HTMLElement,text:string,click:()=>void,cls=''){
 const b=document.createElement('button');b.type='button';b.textContent=text;b.className=cls;b.onclick=click;parent.append(b);return b
}
function line(parent:HTMLElement,cls=''){const d=document.createElement('div');d.className='row '+cls;parent.append(d);return d}
function note(parent:HTMLElement,text:string){const p=document.createElement('p');p.className='note';p.textContent=text;parent.append(p)}
function field(parent:HTMLElement,text:string,input:HTMLElement){
 const l=document.createElement('label');l.append(document.createTextNode(text),input);parent.append(l);return l
}
function toggle(parent:HTMLElement,text:string,on:boolean,set:(on:boolean)=>void){
 const i=document.createElement('input');i.type='checkbox';i.checked=on;i.onchange=()=>set(i.checked);return field(parent,text,i)
}
function choice(parent:HTMLElement,text:string,value:string,options:[string,string][],set:(v:string)=>void){
 const s=document.createElement('select')
 for(const [v,t] of options){const o=document.createElement('option');o.value=v;o.textContent=t;o.selected=v===value;s.append(o)}
 s.onchange=()=>set(s.value);return field(parent,text,s)
}
function number(parent:HTMLElement,text:string,value:number,step:number,digits:number,set:(v:number)=>void){
 const i=document.createElement('input');i.type='text';i.inputMode='decimal';i.value=String(value).replace('.',',')
 const use=(v:number)=>{if(Number.isFinite(v)&&v>0)change(()=>set(round(v,digits)));else render()}
 i.onchange=()=>use(Number(i.value.replace(',','.')))
 const l=field(parent,text,i);l.className='wide'
 const minus=press(l,'−',()=>use(value-step)),plus=press(l,'+',()=>use(value+step))
 minus.setAttribute('aria-label',text+' kleiner');plus.setAttribute('aria-label',text+' größer')
}
function pickObject(id:string){object=id;look='';active=-1;part='platz';render()}
function panel(){
 const root=el('#panel');root.replaceChildren()
 if(!g){note(root,'Noch keine Szene. Oben eine Szene auswählen oder mit „Öffnen“ Dateien laden.');return}
 const s=g,[w,h]=s.size,middleBox=()=>square(w*.4,h*.7,w*.2,h*.12)
 if(mode==='objekte'){
  const chips=line(root,'chips')
  for(const p of s.placements)press(chips,nameOf(p.object),()=>pickObject(p.object),p.object===object?'on':'')
  for(const o of missing(logic,geo).objects(s.id))press(chips,'+ '+o.name,()=>{
   if(o.type==='item'&&!s.surfaces.length)return say('Zuerst unter „Ablagen“ eine Fläche anlegen.')
   change(()=>{s.placements.push(newPlacement(s,o,!!(o.character&&cast[o.character]?.body)));object=o.id;look='';part='platz'})
  },o.type==='exit'?'':'warn')
  const p=placement();if(!p){note(root,'Objekt antippen, um es zu bearbeiten. Rot umrandete fehlen noch in der Szene. Ausgänge sind freiwillig, ohne Platz geht es nur über die Karte.');return}
  const o=logic.objects.find(o=>o.id===p.object)
  const parts=line(root);for(const [k,t] of [['platz','Platz'],['treffer','Trefferfläche'],['sperre','Hindernis']] as const)press(parts,t,()=>{part=k;active=-1;render()},part===k?'on':'')
  if(part==='sperre'){
   if(p.blocks)press(root,'Hindernis entfernen',()=>change(()=>{delete p.blocks}),'warn')
   else{note(root,'Um dieses Objekt läuft die Figur noch nicht herum.');press(root,'Hindernis anlegen',()=>change(()=>{const c=p.at??middle(p.hotspot);p.blocks=square(c[0]-w*.05,c[1]-h*.03,w*.1,h*.04)}))}
  }
  if(p.image&&p.widthCm&&part==='platz'){
   const row=line(root)
   number(row,'Breite in cm',p.widthCm,1,1,v=>resizePlacement(s,p,v))
   choice(row,'Ablage',p.surface??'',s.surfaces.map(a=>[a.id,a.id]),v=>change(()=>{p.surface=v}))
   choice(row,'Bild',p.image,paths().map(x=>[x,short(x)]),v=>change(()=>{p.image=v}))
   toggle(row,'Liegt flach',!!p.flat,on=>change(()=>{if(on)p.flat=true;else delete p.flat}))
  }
  if(o?.type==='figure'&&part==='platz'){
   if(p.at)choice(line(root),'Blick nach',p.facing??'right',[['left','links'],['right','rechts']],v=>change(()=>{p.facing=v as 'left'|'right'}))
   else note(root,'Diese Figur ist schon im Hintergrund gemalt.')
  }
  const states=o?.states??[]
  if(states.length){
   const row=line(root)
   choice(row,'Aussehen',look,[['','Grundbild'],...states.map(v=>[v.id,v.id] as [string,string])],v=>{look=v;active=-1;render()})
   if(look){
    const v=p.states?.find(x=>x.id===look)
    if(!v)press(row,'Aussehen anlegen',()=>change(()=>{(p.states??=[]).push({id:look})}))
    else{
     choice(row,'Bild',v.image??'',[['','ohne'],...paths().map(x=>[x,short(x)] as [string,string])],x=>change(()=>{
      if(!x){delete v.image;delete v.box;return}
      const m=media.get(x);v.image=x;v.box??=[round(w*.3),round(h*.3),round(w*.3),round(w*.3*(m?m.height/m.width:1))]
     }))
     if(v.box){const b=v.box,m=v.image?media.get(v.image):undefined,ratio=m?m.height/m.width:b[3]/b[2];number(row,'Bildbreite',b[2],1,0,x=>{b[2]=x;b[3]=round(x*ratio)})}
     toggle(row,'Eigene Trefferfläche',!!v.hotspot,on=>change(()=>{if(on)v.hotspot=structuredClone(p.hotspot);else delete v.hotspot}))
     toggle(row,'Eigenes Zeichen',!!v.marker,on=>change(()=>{if(on)v.marker=[...p.marker];else delete v.marker}))
    }
   }
  }
  press(root,nameOf(p.object)+' aus der Szene nehmen',()=>change(()=>{s.placements.splice(s.placements.indexOf(p),1);object=''}),'warn')
  return
 }
 if(mode==='groesse'){
  note(root,'Linie ziehen: Höhe im Bild. Oberen Punkt ziehen: Größe der Figur an dieser Stelle. Dazwischen wird gerechnet.')
  const row=line(root);s.perspective.forEach((v,i)=>number(row,i?'Vorn, Bildpunkte je cm':'Hinten, Bildpunkte je cm',v.pxPerCm,.05,3,x=>{v.pxPerCm=x}))
  note(root,s.perspective.map((v,i)=>(i?'vorn ':'hinten ')+round(figurePx(s,v.y,player().heightCm))+' Bildpunkte hoch').join(' · '))
  toggle(line(root),'Szenennamen anzeigen, weil er nicht im Bild steht',!!s.label,on=>change(()=>{if(on)s.label=true;else delete s.label}))
  return
 }
 if(mode==='ankunft'){
  note(root,'Hier kommt die Figur an. Der erste Punkt ist der Start.')
  const chips=line(root,'chips');s.entries.forEach((e,i)=>press(chips,e.id,()=>{chosen=i;active=i;render()},i===chosen?'on':''))
  for(const id of missing(logic,geo).entries(s.id).filter(id=>!s.entries.some(e=>e.id===id)))
   press(chips,'+ '+id,()=>change(()=>{s.entries.push({id,at:[round(w/2),round(h*.85)]});chosen=s.entries.length-1}),'warn')
  if(s.entries.length>1&&s.entries[chosen])press(root,s.entries[chosen]!.id+' löschen',()=>change(()=>{s.entries.splice(chosen,1);chosen=0}),'warn')
  return
 }
 const list=shapes(),chips=line(root,'chips')
 list.forEach((x,i)=>press(chips,x.name,()=>{chosen=i;active=-1;render()},i===chosen?'on':''))
 const add=(text:string,to:()=>number)=>press(chips,'+ '+text,()=>change(()=>{chosen=to();active=-1}))
 if(mode==='flaechen'){add('Lauffläche',()=>s.walkable.push(middleBox())-1);add('Hindernis',()=>s.walkable.length+s.obstacles.push(middleBox())-1)}
 if(mode==='davor')add('Vordergrund',()=>s.foreground.push({base:round(h*.82),polygon:middleBox()})-1)
 if(mode==='ablagen')press(chips,'+ Ablage',()=>{
  const p=box('Neue Ablage','Kurzer Name, zum Beispiel tisch oder regal.','Abbrechen'),i=document.createElement('input')
  i.autocapitalize='none';i.setAttribute('aria-label','Name der Ablage');modal.append(i)
  p('Anlegen',()=>{
   const id=i.value.trim().toLowerCase()
   if(!/^[a-z][a-z0-9-]*$/.test(id)||s.surfaces.some(a=>a.id===id)){i.value='';i.placeholder='a–z, 0–9, Bindestrich, noch nicht vergeben';return}
   modal.close();change(()=>{chosen=s.surfaces.push({id,polygon:middleBox()})-1})
  });i.focus()
 })
 const now=list[chosen]
 if(!now){note(root,'Noch nichts angelegt.');return}
 now.extra?.(root)
 note(root,'Punkte ziehen. Kleine Punkte auf den Kanten fügen eine Ecke hinzu, ✥ verschiebt alles.')
 press(root,now.name+' löschen',now.remove,'warn')
}

let timer=0
function render(){
 el('#modes').replaceChildren()
 for(const [m,t] of Object.entries(MODES))press(el('#modes'),t,()=>{mode=m as Mode;chosen=0;active=-1;render()},m===mode?'on':'')
 if(!chapters.includes(logic.id)&&![...chapter.options].some(o=>o.value===logic.id)){
  const o=document.createElement('option');o.value=logic.id;o.textContent=logic.title;chapter.append(o)
 }
 chapter.value=logic.id
 const pick=el<HTMLSelectElement>('#scene');pick.replaceChildren()
 for(const s of logic.scenes){
  const o=document.createElement('option'),here=geo.scenes.some(v=>v.id===s.id)
  o.value=s.id;o.textContent=(here?'':'+ ')+s.name;o.selected=s.id===g?.id;pick.append(o)
 }
 const top=el('#work').scrollTop
 panel();draw();el('#work').scrollTop=top
 const n=el('#nudge');n.replaceChildren();n.hidden=!grips[active]
 if(grips[active]){
  for(const [t,x,y,l] of [['←',-1,0,'links'],['↑',0,-1,'oben'],['↓',0,1,'unten'],['→',1,0,'rechts']] as const)press(n,t,()=>nudge(x,y)).setAttribute('aria-label','Nach '+l)
  const r=grips[active]!.remove;if(r)press(n,'Ecke löschen',r,'warn')
 }
 el<HTMLButtonElement>('#undo').disabled=!history.length
 const text=format(geo);store.write(draftKey(),text===base?null:text)
 clearTimeout(timer);timer=window.setTimeout(()=>{
  const r=inspect(),red=r.filter(f=>f.level==='rot').length
  el('#check').textContent=red?'🔴 '+red:r.length?'🟡 '+r.length:'🟢 Prüfen'
 },500)
}
const inspect=()=>check({logic,geometry:geo,characters:figures,image:p=>media.has(p)?media.get(p)??undefined:undefined,
 characterImage:(who,p)=>characterImage(who,p)?{width:1,height:1,alpha:true}:undefined}).findings

function box(title:string,text:string,close='Schließen'){
 const h=document.createElement('h2'),p=document.createElement('p');h.textContent=title;p.textContent=text;modal.replaceChildren(h,p)
 const b=press(modal,close,()=>modal.close());if(!modal.open)modal.showModal()
 return (label:string,click:()=>void)=>{const n=press(modal,label,click,'main');modal.append(b);return n}
}
function create(id:string){
 const add=box('Szene anlegen','Welches Bild ist der Hintergrund?','Abbrechen'),list=paths().filter(p=>media.get(p))
 if(!list.length){modal.querySelector('p')!.textContent='Es ist noch kein Bild geladen. Bitte zuerst mit „Öffnen“ das Hintergrundbild wählen.';return}
 for(const p of list)add(short(p),()=>{
  const m=media.get(p)!;modal.close()
  change(()=>{g=newScene(id,p,[m.width,m.height],missing(logic,geo).entries(id));geo.scenes.push(g);mode='flaechen';chosen=0;object=''})
 })
}
function report(){
 const list=inspect(),add=box(list.length?'Das fällt auf':'Alles in Ordnung',list.length?'':'Der Prüfer hat nichts gefunden.')
 const ul=document.createElement('ul')
 for(const f of list){const li=document.createElement('li');li.textContent=(f.level==='rot'?'🔴 ':'🟡 ')+f.kind+' · '+f.where+': '+f.text;ul.append(li)}
 modal.querySelector('p')!.after(ul);void add
}
function saving(){
 const text=format(geo),red=inspect().filter(f=>f.level==='rot').length,file=new File([text],'scene_geometry.json',{type:'application/json'})
 const add=box('Speichern',(red?'Achtung, noch '+red+' Fehler. ':'')+(text===base?'Es wurde nichts geändert.':'Gespeichert wird nur die Datei mit den Positionen. Geschichte und Rätsel bleiben unberührt.'))
 const done=()=>{base=text;store.write(draftKey(),null);modal.close();say('scene_geometry.json gespeichert.')}
 add('Datei herunterladen',()=>{
  const a=document.createElement('a'),u=URL.createObjectURL(file);a.href=u;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),5000);done()
 })
 if(navigator.canShare?.({files:[file]}))add('Teilen',()=>void navigator.share({files:[file]}).then(done,()=>{}))
 add('Text kopieren',()=>void navigator.clipboard.writeText(text).then(done,()=>say('Kopieren ist hier nicht erlaubt.')))
}

el('#open').onclick=()=>el('#files').click()
el<HTMLInputElement>('#files').onchange=e=>{const i=e.target as HTMLInputElement;if(i.files?.length)void read([...i.files]);i.value=''}
el('#undo').onclick=undo;el('#check').onclick=report;el('#save').onclick=saving
el('#zoom').onclick=()=>{
 const v=el('#view'),h=grips[active]?.at(),s=g?.size??[1,1]
 // Auf den gewählten Punkt zoomen, sonst auf die Bildmitte.
 const [fx,fy]=h?[h[0]/s[0],h[1]/s[1]]:[(v.scrollLeft+v.clientWidth/2)/v.scrollWidth,(v.scrollTop+v.clientHeight/2)/v.scrollHeight]
 zoom=zoom===4?1:zoom*2;el('#zoom').textContent='Zoom '+zoom+'×';draw()
 v.scrollTo(fx*v.scrollWidth-v.clientWidth/2,fy*v.scrollHeight-v.clientHeight/2)
}
el('#preview').onclick=()=>{
 preview=!preview;document.body.classList.toggle('preview',preview);el('#preview').classList.toggle('on',preview)
 el('#preview').textContent=preview?'Zurück zum Bild':'Vorschau';active=-1
 say(preview?'So sieht es auf dem iPhone aus. Tippe auf den Boden oder ein Objekt.':'');render()
}
el<HTMLSelectElement>('#scene').onchange=e=>{
 const id=(e.target as HTMLSelectElement).value,s=geo.scenes.find(s=>s.id===id)
 chosen=0;object='';look='';active=-1
 if(s){g=s;render()}else{render();create(id)}
}
for(const id of chapters){const o=document.createElement('option');o.value=id;o.textContent=(raw(id).logic as Logic).title;chapter.append(o)}
const builtin=(id:string)=>{own=new Map();const r=raw(id);return start(r.logic as Logic,r.geometry as Geometry)}
chapter.onchange=()=>{
 if(chapters.includes(chapter.value))void builtin(chapter.value)
 else{chapter.value=logic.id;say('Eigene Kapitel bitte mit „Öffnen“ laden.')}
}
addEventListener('resize',redraw)
addEventListener('keydown',e=>{
 if(modal.open||/INPUT|SELECT/.test((e.target as Element).tagName))return
 const step=e.shiftKey?10:1,d={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]}[e.key]
 if(d&&grips[active]){e.preventDefault();nudge(d[0]!,d[1]!)}
 if((e.metaKey||e.ctrlKey)&&e.key==='z'){e.preventDefault();undo()}
})
void builtin(home).then(()=>{document.documentElement.dataset.ready='1'})
