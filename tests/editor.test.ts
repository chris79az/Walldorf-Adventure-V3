import {readdirSync,readFileSync} from 'node:fs'
import {expect,test} from 'vitest'
import {format,missing,movePlacement,newPlacement,newScene,resizePlacement,split,type XY} from '../packages/editor/model.ts'
import {check} from '../packages/check/index.ts'
import type {Geometry} from '../packages/schema/v2.ts'
import {cast,geometry,logic} from './fixtures/v2.ts'

test('jede vorhandene Geometrie bleibt beim Laden und Speichern Zeichen für Zeichen gleich',()=>{
 for(const c of readdirSync('content/chapters')){
  const text=readFileSync('content/chapters/'+c+'/scene_geometry.json','utf8')
  expect(format(JSON.parse(text)),c).toBe(text)
 }
})
test('Schreibweise ist stabil und verlustfrei',()=>{
 const once=format(geometry())
 expect(JSON.parse(once)).toEqual(geometry());expect(format(JSON.parse(once))).toBe(once)
 expect(format({a:1,b:undefined})).toBe('{"a": 1}\n')
})
test('neue Szene und neue Plätze sind von Anfang an gültig',()=>{
 const l=logic(),g=geometry() as Geometry
 g.scenes=[newScene('test-raum','assets/raum.png',[400,200],missing(l,g).entries('test-raum')),
  newScene('test-hof','assets/hof.png',[400,200],missing(l,g).entries('test-hof'))]
 expect(g.scenes[0]!.entries.map(e=>e.id)).toEqual(['test-start'])
 for(const s of g.scenes)for(const o of missing(l,g).objects(s.id))s.placements.push(newPlacement(s,o,true))
 for(const s of g.scenes)expect(missing(l,g).objects(s.id)).toEqual([])
 const kiste=g.scenes[0]!.placements.find(p=>p.object==='test-kiste')!
 kiste.states=[{id:l.objects.find((o:{id:string})=>o.id==='test-kiste').states[0].id,image:'assets/kiste-offen.png',box:[100,50,60,55]}]
 const r=check({logic:l,geometry:g,characters:cast(),characterImage:()=>({width:1,height:1,alpha:true}),
  image:p=>/raum|hof/.test(p)?{width:400,height:200,alpha:false}:{width:120,height:110,alpha:true}})
 // Nur Überlappungen sind erlaubt: Alles liegt noch in der Bildmitte und wird dann verschoben.
 expect(r.findings.filter(f=>f.level==='rot')).toEqual([])
})
test('Bild, Trefferfläche, Zeichen und Hindernis wandern zusammen, der Standpunkt bleibt',()=>{
 const g=geometry() as Geometry,s=g.scenes[0]!,p=s.placements.find(p=>p.object==='test-chefin')!,old=structuredClone(p)
 s.perspective=[{y:100,pxPerCm:1},{y:200,pxPerCm:1}]
 movePlacement(s,p,10,-5)
 expect(p.at).toEqual([old.at![0]+10,old.at![1]-5]);expect(p.marker).toEqual([old.marker[0]+10,old.marker[1]-5])
 expect(p.hotspot[0]).toEqual([old.hotspot[0]![0]+10,old.hotspot[0]![1]-5]);expect(p.blocks![0]![0]).toBe(old.blocks![0]![0]+10)
 expect(p.stand).toEqual(old.stand)
 movePlacement(s,p,9999,9999)
 expect(p.marker).toEqual(s.size)
})
test('Trefferfläche wächst und schrumpft mit dem Bild',()=>{
 const g=geometry() as Geometry,s=g.scenes[0]!,p=s.placements[0]!
 const wide=()=>p.hotspot[1]![0]-p.hotspot[0]![0]
 resizePlacement(s,p,40);expect(wide()).toBe(40);expect(p.marker).toEqual([140,40])
 resizePlacement(s,p,20);expect(wide()).toBe(20)
 s.surfaces[0]!.polygon=[[0,0],[400,0],[400,200],[0,200]];delete s.surfaces[0]!.pxPerCm
 p.at=[140,200];p.hotspot=[[130,190],[150,190],[150,200],[130,200]]
 movePlacement(s,p,0,-100);expect(wide()).toBe(10)
})
test('auf eine andere Ablage gezogen gilt deren Fläche',()=>{
 const g=geometry() as Geometry,s=g.scenes[0]!,p=s.placements[0]!
 s.surfaces.push({id:'test-boden',polygon:[[0,100],[400,100],[400,200],[0,200]]})
 movePlacement(s,p,0,60);expect(p.surface).toBe('test-boden')
 movePlacement(s,p,0,-140);expect(p.surface).toBe('test-boden')
})
test('neue Ecke liegt auf der Kante',()=>{
 const poly:XY[]=[[0,0],[10,0],[10,10]];split(poly,2)
 expect(poly).toEqual([[0,0],[10,0],[10,10],[5,5]])
})
