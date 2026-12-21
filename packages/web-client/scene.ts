import {planner,nearest,type Point} from '../geometry/path.ts'
import {scaleAt,type Character,type SceneGeometry} from '../schema/v2.ts'
const NS='http://www.w3.org/2000/svg'
export function node(tag:string,attrs:Record<string,string|number>={},...children:Node[]){
 const n=document.createElementNS(NS,tag) as SVGElement
 for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v))
 for(const c of children)n.appendChild(c)
 return n
}
const SPEED=135 // cm je Sekunde
const STRIDE=15.2 // cm je Bogenmaß der Schrittbewegung

// Zeichnet eine beliebige Szene ausschließlich aus Geometrie und Figurendaten.
export function createScene(svg:SVGSVGElement,geo:SceneGeometry,background:string,
 player:Character,playerImage:(path:string)=>string){
 const [w,h]=geo.size,body=player.body!
 const ground={walkable:geo.walkable,obstacles:geo.obstacles},route=planner(ground)
 const image=()=>node('image',{href:background,width:w,height:h,preserveAspectRatio:'none'})
 const goal=node('g',{'pointer-events':'none',visibility:'hidden'},
  node('ellipse',{rx:17,ry:8,fill:'none',stroke:'#080d15','stroke-width':7}),
  node('ellipse',{rx:17,ry:8,fill:'none',stroke:'#ffd327','stroke-width':3}),
  node('ellipse',{rx:5,ry:2.6,fill:'#ffd327'}))
 const depth=node('g'),zones=node('g',{id:'zones'}),defs=node('defs')
 const limbs=body.parts.map(p=>node('g',{},node('image',
  {href:playerImage(p.image),x:p.box[0],y:p.box[1],width:p.box[2],height:p.box[3]})))
 const rig=node('g',{},...limbs)
 const actor=node('g',{'pointer-events':'none'},
  node('ellipse',{cx:body.height*.03,cy:-4,rx:body.height*.2,ry:body.height*.033,fill:'#1c120c',opacity:.34}),rig)
 const layers=geo.foreground.map((f,i)=>{
  const clip='vordergrund-'+geo.id+'-'+i
  defs.appendChild(node('clipPath',{id:clip},node('polygon',{points:f.polygon.join(' ')})))
  const front=image();front.setAttribute('clip-path','url(#'+clip+')')
  return {base:f.base,el:front as SVGElement}
 }).sort((a,b)=>a.base-b.base)
 svg.setAttribute('viewBox','0 0 '+w+' '+h)
 while(svg.lastChild&&(svg.lastChild as Element).id!=='symbols')svg.lastChild.remove()
 for(const n of [defs,image(),goal,depth,zones])svg.appendChild(n)
 depth.appendChild(actor)
 for(const l of layers)depth.appendChild(l.el)

 let x=0,y=0,left=false,ticket=0,before=-1,fade=0
 const hide=()=>{clearTimeout(fade);goal.setAttribute('visibility','hidden')}
 function draw(step=0){
  const s=scaleAt(geo,y)*player.heightCm/body.height
  actor.setAttribute('transform',`translate(${x} ${y}) scale(${left?-s:s} ${s})`)
  rig.setAttribute('transform',`translate(${-body.foot[0]} ${-body.foot[1]-Math.abs(step)*5})`)
  body.parts.forEach((p,i)=>limbs[i]!.setAttribute('transform',`rotate(${step*p.swing} ${p.pivot[0]} ${p.pivot[1]})`))
  const position=layers.filter(l=>l.base<=y).length
  if(position!==before){before=position;depth.insertBefore(actor,layers[position]?.el??null)}
 }
 return {
  zones,
  place(p:Point){++ticket;hide();[x,y]=p;draw()},
  stop(){++ticket;hide();draw()},
  // Freies Laufen zeigt den tatsächlichen Zielpunkt, auch wenn neben den Boden getippt wurde.
  async roam(to:Point,jump=false){
   const spot=nearest(to,ground)
   if(!spot)return
   const s=scaleAt(geo,spot[1])/scaleAt(geo,h)
   const walking=this.walk(spot,jump)
   goal.setAttribute('transform',`translate(${spot[0]} ${spot[1]}) scale(${s})`)
   goal.setAttribute('visibility','visible')
   if(await walking)fade=window.setTimeout(hide,350)
  },
  position:():Point=>[x,y],
  // true: angekommen, false: durch ein neues Ziel ersetzt, null: kein Weg
  walk(to:Point,jump=false):Promise<boolean|null>{
   hide()
   const mine=++ticket,path=route([x,y],nearest(to,ground)??to)
   if(!path)return Promise.resolve(null)
   if(jump){[x,y]=path.at(-1)!;draw();return Promise.resolve(true)}
   return new Promise(done=>{
    let last=0,phase=0,i=0
    function tick(now:number){
     if(mine!==ticket)return done(false)
     let budget=last?Math.min(50,now-last)/1000*SPEED:0
     last=now
     while(i<path!.length){
      const [tx,ty]=path![i]!,d=Math.hypot(tx-x,ty-y),px=budget*scaleAt(geo,y)
      if(Math.abs(tx-x)>1)left=tx<x
      if(d>px){if(d){x+=(tx-x)*px/d;y+=(ty-y)*px/d};phase+=budget/STRIDE;break}
      x=tx;y=ty;budget-=d/scaleAt(geo,y);phase+=d/scaleAt(geo,y)/STRIDE;i++
     }
     if(i>=path!.length){draw();return done(true)}
     draw(Math.sin(phase));requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
   })
  }
 }
}
