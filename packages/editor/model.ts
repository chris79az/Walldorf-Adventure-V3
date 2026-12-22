import type {Geometry,Logic,Placement,SceneGeometry} from '../schema/v2.ts'
import {scaleAt} from '../schema/v2.ts'
import {inside,nearest,type Point} from '../geometry/path.ts'

// Rechenteil des Geometrie-Editors, ohne Browser. Er schreibt ausschließlich scene_geometry.json.
export type XY=[number,number]

// Feste Schreibweise: unverändert geladen und gespeichert ergibt dieselbe Datei.
export function format(value:unknown):string{
 const flat=(v:unknown):string=>Array.isArray(v)?'['+v.map(flat).join(', ')+']'
  :v&&typeof v==='object'?'{'+Object.entries(v).filter(([,x])=>x!==undefined).map(([k,x])=>JSON.stringify(k)+': '+flat(x)).join(', ')+'}'
  :JSON.stringify(v)
 const deep=(v:unknown,level:number):string=>{
  const line=flat(v),pad='  '.repeat(level)
  if(line.length+level*2<118||!v||typeof v!=='object')return line
  const [a,b]=Array.isArray(v)?'[]':'{}'
  const parts=Array.isArray(v)?v.map(x=>deep(x,level+1))
   :Object.entries(v).filter(([,x])=>x!==undefined).map(([k,x])=>JSON.stringify(k)+': '+deep(x,level+1))
  return a+'\n'+parts.map(p=>pad+'  '+p).join(',\n')+'\n'+pad+b
 }
 return deep(value,0)+'\n'
}

export const round=(v:number,digits=0)=>Math.round(v*10**digits)/10**digits
export const inBox=([w,h]:readonly number[],[x,y]:Point):XY=>[round(Math.min(w!,Math.max(0,x))),round(Math.min(h!,Math.max(0,y)))]
export const middle=(p:readonly Point[]):XY=>[round(p.reduce((s,q)=>s+q[0],0)/p.length),round(p.reduce((s,q)=>s+q[1],0)/p.length)]
export const square=(x:number,y:number,w:number,h:number):XY[]=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(p=>[round(p[0]!),round(p[1]!)])

export function newScene(id:string,background:string,size:XY,entries:string[]):SceneGeometry{
 const [w,h]=size
 return {id,background,size,
  perspective:[{y:round(h*.6),pxPerCm:round(h*.0022,3)},{y:round(h*.95),pxPerCm:round(h*.0036,3)}],
  walkable:[square(w*.05,h*.65,w*.9,h*.32)],obstacles:[],surfaces:[{id:'boden',polygon:square(w*.05,h*.65,w*.9,h*.32)}],
  entries:(entries.length?entries:['start']).map((e,i)=>({id:e,at:[round(w*(.2+.15*i)),round(h*.85)] as XY})),
  foreground:[],placements:[]}
}

// Neue Objekte landen sichtbar in der Bildmitte und werden dann an ihren Platz gezogen.
export function newPlacement(s:SceneGeometry,o:Logic['objects'][number],free:boolean):Placement{
 const [w,h]=s.size,x=round(w/2),y=round(h*.75)
 const ground={walkable:s.walkable,obstacles:s.obstacles}
 const stand=inBox(s.size,nearest([x+w*.08,y+h*.08],ground)??[x,y])
 const base={hotspot:square(x-w*.05,y-h*.1,w*.1,h*.1),marker:[x,round(y-h*.13)] as XY,stand}
 if(o.type==='item'){
  const area=s.surfaces[0],at=area?middle(area.polygon):[x,y] as XY,dx=at[0]-x,dy=at[1]-y
  const move=(p:Point):XY=>inBox(s.size,[p[0]+dx,p[1]+dy])
  return {object:o.id,image:o.icon!,at,widthCm:20,surface:area?.id??'boden',hotspot:base.hotspot.map(move),marker:move(base.marker),stand}
 }
 return {object:o.id,...(o.type==='figure'&&free?{at:[x,y] as XY,facing:'left' as const}:{}),...base}
}

// Maßstab, in dem Gegenstand oder Figur an ihrem Platz gezeichnet wird.
const drawn=(s:SceneGeometry,p:Placement)=>s.surfaces.find(a=>a.id===p.surface)?.pxPerCm??scaleAt(s,p.at![1])
// Trefferfläche, Zeichen und Hindernis wachsen und schrumpfen mit dem Bild.
function grow(s:SceneGeometry,p:Placement,factor:number){
 if(!p.at||Math.abs(factor-1)<.001)return
 const [x,y]=p.at,go=(q:Point)=>inBox(s.size,[x+(q[0]-x)*factor,y+(q[1]-y)*factor])
 p.hotspot=p.hotspot.map(go);p.marker=go(p.marker)
 if(p.blocks)p.blocks=p.blocks.map(go)
}
export function resizePlacement(s:SceneGeometry,p:Placement,widthCm:number){
 const before=p.widthCm;p.widthCm=widthCm
 if(before)grow(s,p,widthCm/before)
}

// Bild, Trefferfläche, Zeichen und Hindernis gehören zusammen und bewegen sich gemeinsam.
export function movePlacement(s:SceneGeometry,p:Placement,dx:number,dy:number){
 const go=(q:Point)=>inBox(s.size,[q[0]+dx,q[1]+dy]),before=p.at&&drawn(s,p)
 if(p.at)p.at=go(p.at)
 p.hotspot=p.hotspot.map(go);p.marker=go(p.marker)
 if(p.blocks)p.blocks=p.blocks.map(go)
 // Auf eine andere Ablage gezogen: Sie gilt ab dann, samt ihrem Maßstab.
 const on=(id?:string)=>{const a=s.surfaces.find(a=>a.id===id);return !!a&&inside(p.at!,a.polygon)}
 if(p.surface&&p.at&&!on(p.surface))p.surface=s.surfaces.find(a=>on(a.id))?.id??p.surface
 if(before)grow(s,p,drawn(s,p)/before)
}

// Neuer Punkt genau auf der Mitte einer Kante.
export function split(poly:XY[],i:number){
 const a=poly[i]!,b=poly[(i+1)%poly.length]!
 poly.splice(i+1,0,[round((a[0]+b[0])/2),round((a[1]+b[1])/2)])
}
export const figurePx=(s:SceneGeometry,y:number,heightCm:number)=>scaleAt(s,y)*heightCm

// Szenen und Objekte, die laut Logik einen Platz brauchen.
export function missing(l:Logic,g:Geometry){
 const scenes=l.scenes.filter(s=>!g.scenes.some(v=>v.id===s.id)).map(s=>s.id)
 const objects=(scene:string)=>{
  const s=g.scenes.find(v=>v.id===scene)
  const dropped=new Set([...l.rules.flatMap(r=>r.effects),...l.dialogues.flatMap(d=>(d.choices??[]).flatMap(c=>c.effects))]
   .flatMap(e=>e.type==='move'&&e.location===scene?[e.item]:[]))
  return l.objects.filter(o=>o.type!=='exit'&&((o.scene??o.start)===scene||dropped.has(o.id))&&!s?.placements.some(p=>p.object===o.id))
 }
 const entries=(scene:string)=>[...new Set(l.scenes.flatMap(s=>s.exits).filter(e=>e.to===scene).map(e=>e.entry))]
 return {scenes,objects,entries}
}
