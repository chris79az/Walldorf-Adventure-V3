import {planner,nearest,type Point} from '../geometry/path.ts'
import {aimed,REACH} from '../geometry/tap.ts'
import {scaleAt,type Character,type Placement,type SceneGeometry} from '../schema/v2.ts'
const NS='http://www.w3.org/2000/svg'
export function node(tag:string,attrs:Record<string,string|number>={},...children:Node[]){
 const n=document.createElementNS(NS,tag) as SVGElement
 for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v))
 for(const c of children)n.appendChild(c)
 return n
}
const clear=(n:Node)=>{while(n.firstChild)n.removeChild(n.firstChild)}
// Zügig, denn die Antwort kommt erst nach dem Weg. Auch der längste Weg dauert höchstens LONGEST.
const SPEED=230 // cm je Sekunde
const LONGEST=.9 // Sekunden
const STEPS=11 // Schrittbewegung je Sekunde, im Bogenmaß
export type Images=(path:string)=>string
export type Visible={
 placement:Placement; name:string; hotspot:Point[]; marker:Point
 image?:string; overlay?:{url:string;box:readonly number[]}; figure?:{who:Character;images:Images}
}

export function person(who:Character,images:Images){
 const body=who.body!
 const limbs=body.parts.map(p=>node('g',{},node('image',
  {href:images(p.image),x:p.box[0],y:p.box[1],width:p.box[2],height:p.box[3]})))
 const rig=node('g',{},...limbs)
 const el=node('g',{'pointer-events':'none'},
  node('ellipse',{cx:body.height*.03,cy:-4,rx:body.height*.2,ry:body.height*.033,fill:'#1c120c',opacity:.34}),rig)
 function pose(x:number,y:number,pxPerCm:number,left:boolean,step=0){
  const s=pxPerCm*who.heightCm/body.height
  el.setAttribute('transform',`translate(${x} ${y}) scale(${left?-s:s} ${s})`)
  rig.setAttribute('transform',`translate(${-body.foot[0]} ${-body.foot[1]-Math.abs(step)*5})`)
  body.parts.forEach((p,i)=>limbs[i]!.setAttribute('transform',`rotate(${step*p.swing} ${p.pivot[0]} ${p.pivot[1]})`))
 }
 return {el,pose}
}

// Zeichnet eine beliebige Szene ausschließlich aus Geometrie, Bildern und Figurendaten.
export function createScene(svg:SVGSVGElement,geo:SceneGeometry,name:string,background:string,player:Character,images:Images){
 const [w,h]=geo.size,unit=w/950 // Zeichen und Schrift bleiben bei jeder Bildgröße gleich groß.
 let ground={walkable:geo.walkable,obstacles:geo.obstacles},blocked='[]'
 let way:ReturnType<typeof planner>|undefined // erst beim ersten Laufen berechnet
 const route=(a:Point,b:Point)=>(way??=planner(ground))(a,b)
 const picture=()=>node('image',{href:background,width:w,height:h,preserveAspectRatio:'none'})
 const under=node('g',{'pointer-events':'none'}),depth=node('g'),zones=node('g',{id:'zones'}),defs=node('defs')
 const goal=node('g',{'pointer-events':'none',visibility:'hidden'},
  node('ellipse',{rx:17,ry:8,fill:'none',stroke:'#080d15','stroke-width':7}),
  node('ellipse',{rx:17,ry:8,fill:'none',stroke:'#ffd327','stroke-width':3}),
  node('ellipse',{rx:5,ry:2.6,fill:'#ffd327'}))
 const front=geo.foreground.map((f,i)=>{
  const clip='vordergrund-'+geo.id+'-'+i,el=picture()
  defs.appendChild(node('clipPath',{id:clip},node('polygon',{points:f.polygon.join(' ')})))
  el.setAttribute('clip-path','url(#'+clip+')');el.setAttribute('pointer-events','none')
  return {y:f.base,el}
 })
 svg.setAttribute('viewBox','0 0 '+w+' '+h);svg.setAttribute('aria-label',name);svg.style.aspectRatio=w+' / '+h;svg.style.setProperty('--unit',String(unit))
 clear(svg)
 // Goldenes, schwarz umrandetes Zeichen für jedes Ziel
 const rings=node('g',{id:'rings'},node('circle',{r:19}),node('circle',{r:8}),node('path',{d:'M0 -25V-15 M0 25V15 M-25 0H-15 M25 0H15'}))
 defs.appendChild(node('g',{id:'aim',fill:'none','stroke-linecap':'round'},rings,
  node('use',{href:'#rings',stroke:'#080d15','stroke-width':10}),node('use',{href:'#rings',stroke:'#ffd327','stroke-width':4})))
 for(const n of [defs,picture(),under,goal,depth])svg.appendChild(n)
 if(geo.label){
  const t=node('text',{x:0,y:12,class:'plate'});t.textContent=name.toUpperCase()
  const width=name.length*19+44
  svg.appendChild(node('g',{transform:`scale(${unit}) translate(${22+width/2} 47)`,'pointer-events':'none'},
   node('rect',{x:-width/2,y:-25,width,height:51,rx:12,fill:'#071724',stroke:'#fdc949','stroke-width':2}),t))
 }
 svg.appendChild(zones)

 const actor=person(player,images);actor.el.id='actor'
 let shown:Visible[]=[],signs:{at:Point;base:number;el:SVGElement}[]=[]
 // Was der Finger meint: Kleine Dinge zählen auch knapp daneben als getroffen.
 function aim(e:MouseEvent,direct?:string,wide=false){
  const m=svg.getScreenCTM()
  if(!m)return direct
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse())
  return aimed([p.x,p.y],shown.map(i=>({id:i.placement.object,polygon:i.hotspot})),m.a,direct,wide?REACH:0)
 }
 let layers:{y:number;el:SVGElement}[]=[],x=0,y=0,left=false,ticket=0,before=-1,fade=0
 const hide=()=>{clearTimeout(fade);goal.setAttribute('visibility','hidden')}
 function draw(step=0){
  actor.pose(x,y,scaleAt(geo,y),left,step)
  // Steht die Figur vor einem Ziel, verdeckt sie auch dessen Zeichen. Was vor ihr liegt, behält seins.
  const tall=scaleAt(geo,y)*player.heightCm,wide=tall*.2+12*unit
  for(const s of signs)s.el.setAttribute('visibility',s.base<y&&Math.abs(s.at[0]-x)<wide&&s.at[1]<y&&s.at[1]>y-tall-12*unit?'hidden':'visible')
  const position=layers.filter(l=>l.y<=y).length
  if(position!==before){before=position;depth.insertBefore(actor.el,layers[position]?.el??null)}
 }
 return {
  aim,
  // Zeigt genau die gerade sichtbaren Objekte. Was fehlt, verschwindet samt Schatten, Zeichen und Hindernis.
  show(items:Visible[],pick:(id:string)=>void,hover:(id:string,e:PointerEvent)=>void){
   shown=items;signs=[]
   clear(under);clear(zones);clear(depth);layers=[...front];before=-1
   for(const it of items){
    const p=it.placement
    if(it.overlay){
     const [ox,oy,ow,oh]=it.overlay.box as number[]
     under.appendChild(node('image',{href:it.overlay.url,x:ox!,y:oy!,width:ow!,height:oh!,preserveAspectRatio:'none'}))
    }
    if(it.figure&&p.at){
     const f=person(it.figure.who,it.figure.images);f.pose(p.at[0],p.at[1],scaleAt(geo,p.at[1]),p.facing==='left')
     layers.push({y:p.at[1],el:f.el})
    }else if(it.image&&p.at){
     const scale=geo.surfaces.find(s=>s.id===p.surface)?.pxPerCm??scaleAt(geo,p.at[1]),wide=p.widthCm!*scale
     const el=node('g',{transform:`translate(${p.at[0]} ${p.at[1]})`,'pointer-events':'none'})
     if(!p.flat)el.appendChild(node('ellipse',{cx:wide*.1,cy:-wide*.1,rx:wide*.6,ry:wide*.14,fill:'#1c120c',opacity:.38}))
     // Höhe ergibt sich aus dem Bild, die Unterkante liegt auf dem Ablagepunkt.
     el.appendChild(node('image',{href:it.image,x:-wide/2,y:-wide*3,width:wide,height:wide*3,preserveAspectRatio:'xMidYMax meet'}))
     layers.push({y:p.at[1],el})
    }
   }
   layers.sort((a,b)=>a.y-b.y);for(const l of layers)depth.appendChild(l.el)
   const names=node('g',{class:'names'})
   for(const it of items){
    const mx=it.marker[0]/unit,label=node('text',{x:Math.max(90-mx,Math.min(0,w/unit-90-mx)),y:it.marker[1]/unit<70?52:-38});label.textContent=it.name
    const sign=node('g',{class:'sign'},node('circle',{r:45,fill:'transparent'}),node('use',{href:'#aim'}))
    signs.push({at:it.marker,base:it.placement.at?.[1]??Math.max(...it.hotspot.map(q=>q[1])),el:sign})
    const g=node('g',{role:'button',tabindex:0,'aria-label':it.name,'data-object':it.placement.object},
     node('polygon',{class:'hit',points:it.hotspot.join(' ')}),
     node('g',{transform:`translate(${it.marker[0]} ${it.marker[1]}) scale(${unit})`},sign))
    names.appendChild(node('g',{transform:`translate(${it.marker[0]} ${it.marker[1]}) scale(${unit})`},label))
    const id=it.placement.object
    g.addEventListener('click',e=>{e.stopPropagation();pick(aim(e,id)??id)})
    g.addEventListener('keydown',e=>{if(e.key==='Enter')pick(id)})
    g.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hover(id,e)})
    g.addEventListener('pointerleave',e=>hover('',e))
    zones.appendChild(g)
   }
   zones.appendChild(names)
   const blocks=items.flatMap(it=>it.placement.blocks?[it.placement.blocks]:[]),key=JSON.stringify(blocks)
   if(key!==blocked){blocked=key;ground={walkable:geo.walkable,obstacles:[...geo.obstacles,...blocks]};way=undefined}
   draw()
  },
  // Namen liegen über allen Umrissen. Stehen Dinge eng, rücken sie übereinander und weichen fremden Zeichen aus.
  reveal(on:boolean){
   zones.classList.toggle('reveal',on)
   if(!on)return
   const placed:DOMRect[]=signs.map(s=>s.el.querySelector('use')!.getBoundingClientRect())
   for(const t of zones.querySelectorAll('text')){
    t.removeAttribute('dy')
    const r=t.getBoundingClientRect(),high=t.getBBox().height
    let k=0
    const at=()=>new DOMRect(r.x,r.y-k*r.height,r.width,r.height)
    while(k<5&&placed.some(o=>{const a=at();return a.left<o.right&&o.left<a.right&&a.top<o.bottom-1&&o.top<a.bottom-1}))k++
    if(k)t.setAttribute('dy',String(-k*high))
    placed.push(at())
   }
  },
  place(p:Point){++ticket;hide();[x,y]=p;draw()},
  stop(){++ticket;hide();draw()},
  // Freies Laufen zeigt den tatsächlichen Zielpunkt, auch wenn neben den Boden getippt wurde.
  async roam(to:Point,jump=false){
   const spot=nearest(to,ground)
   if(!spot)return
   const s=unit*scaleAt(geo,spot[1])/scaleAt(geo,h),walking=this.walk(spot,jump)
   goal.setAttribute('transform',`translate(${spot[0]} ${spot[1]}) scale(${s})`)
   goal.setAttribute('visibility','visible')
   if(await walking)fade=window.setTimeout(hide,350)
  },
  // true: angekommen, false: durch ein neues Ziel ersetzt, null: kein Weg
  walk(to:Point,jump=false):Promise<boolean|null>{
   hide()
   const mine=++ticket,path=route([x,y],nearest(to,ground)??to)
   if(!path)return Promise.resolve(null)
   if(jump){[x,y]=path.at(-1)!;draw();return Promise.resolve(true)}
   let length=0
   path.reduce((a,b)=>{length+=Math.hypot(b[0]-a[0],b[1]-a[1])/scaleAt(geo,(a[1]+b[1])/2);return b},[x,y] as Point)
   const speed=Math.max(SPEED,length/LONGEST)
   return new Promise(done=>{
    let last=0,phase=0,i=0
    function tick(now:number){
     if(mine!==ticket)return done(false)
     const time=last?Math.min(50,now-last)/1000:0
     let budget=time*speed
     last=now;phase+=time*STEPS
     while(i<path!.length){
      const [tx,ty]=path![i]!,d=Math.hypot(tx-x,ty-y),px=budget*scaleAt(geo,y)
      if(Math.abs(tx-x)>1)left=tx<x
      if(d>px){if(d){x+=(tx-x)*px/d;y+=(ty-y)*px/d};break}
      x=tx;y=ty;budget-=d/scaleAt(geo,y);i++
     }
     if(i>=path!.length){draw();return done(true)}
     draw(Math.sin(phase));requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
   })
  }
 }
}
