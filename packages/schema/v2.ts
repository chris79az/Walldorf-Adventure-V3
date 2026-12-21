import { z } from 'zod'
import { chapter as runtime, validate, type Chapter } from './index.ts'
import { free, planner, type Point } from '../geometry/path.ts'

// Schema 2: Logik, Geometrie und Figuren getrennt gepflegt, über feste IDs verbunden.
const id=z.string().regex(/^[a-z][a-z0-9-]*$/)
const text=z.string().regex(/\S/)
const media=z.string().regex(/^assets\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.(?:webp|svg|png)$/)
const px=z.number().min(0)
const at=z.tuple([px,px])
const polygon=z.array(at).min(3)
const v1=runtime.shape

export const RESERVED=['inventory','consumed','none','unfinished'] as const

export const logic=z.strictObject({
  schemaVersion:z.literal(2), id, title:text, revision:z.int().positive(),
  player:id.describe('Figur, die der Spieler steuert'),
  startScene:id,
  finish:id.optional().describe('Zustand, der das Kapitel beendet. Fehlt er, gilt das Kapitel als Entwurf.'),
  intro:id.optional().describe('Dialog beim ersten Start'),
  flags:v1.flags, units:v1.units,
  scenes:z.array(z.strictObject({id, name:text,
    exits:z.array(z.strictObject({object:id, to:id, entry:id}))})).min(1),
  objects:z.array(z.strictObject({
    id, name:text, type:z.enum(['item','figure','scenery','exit']),
    character:id.optional().describe('Nur bei figure'),
    scene:id.optional().describe('Pflicht für alles außer item'),
    start:id.optional().describe('Nur bei item: Szenen-ID oder inventory'),
    icon:media.optional().describe('Pflicht bei item: Bild im Inventar'),
    visibleIf:id.optional(), answers:v1.items.element.shape.answers
  })),
  dialogues:z.array(v1.dialogues.element.extend({speaker:id})),
  rules:v1.rules
})

export const geometry=z.strictObject({
  schemaVersion:z.literal(2), chapter:id,
  scenes:z.array(z.strictObject({
    id, background:media, size:z.tuple([z.number().positive(),z.number().positive()]),
    perspective:z.tuple([
      z.strictObject({y:px, pxPerCm:z.number().positive()}),
      z.strictObject({y:px, pxPerCm:z.number().positive()})]),
    walkable:z.array(polygon).min(1), obstacles:z.array(polygon),
    entries:z.array(z.strictObject({id, at})).min(1),
    foreground:z.array(z.strictObject({base:px, polygon}))
      .describe('Teile des Hintergrunds, hinter denen Figuren mit kleinerem y verschwinden'),
    placements:z.array(z.strictObject({object:id, hotspot:polygon, marker:at, stand:at}))
  })).min(1)
})

export const character=z.strictObject({
  schemaVersion:z.literal(2), id, name:text,
  heightCm:z.number().positive(), portrait:media.optional(),
  body:z.strictObject({
    height:z.number().positive().describe('Körpergröße in Bildpunkten der Vorlage'),
    foot:z.tuple([z.number(),z.number()]),
    parts:z.array(z.strictObject({image:media,
      box:z.tuple([z.number(),z.number(),z.number().positive(),z.number().positive()]),
      pivot:z.tuple([z.number(),z.number()]), swing:z.number()})).min(1)
  }).optional().describe('Pflicht für bewegliche Figuren')
})

export const files=z.strictObject({logic, geometry, character})
export type Logic=z.infer<typeof logic>
export type Geometry=z.infer<typeof geometry>
export type SceneGeometry=Geometry['scenes'][number]
export type Character=z.infer<typeof character>
export type Loaded={ logic:Logic; geometry:Geometry; characters:Record<string,Character>; chapter:Chapter; draft:boolean }

export const standId=(object:string)=>'vor-'+object

export function scaleAt(s:SceneGeometry,y:number):number {
  const [a,b]=s.perspective
  const v=a.pxPerCm+(b.pxPerCm-a.pxPerCm)*(y-a.y)/((b.y-a.y)||1)
  return Math.max(v,.05)
}

// Prüft beide Dateien einzeln, dann gemeinsam, und erzeugt das Laufzeitmodell des Kerns.
export function assemble(rawLogic:unknown,rawGeometry:unknown,rawCharacters:unknown[],
  exists:(path:string)=>boolean, characterExists:(id:string,path:string)=>boolean):Loaded {
  const l=logic.parse(rawLogic), g=geometry.parse(rawGeometry)
  const cast=rawCharacters.map(c=>character.parse(c))
  const errors:string[]=[]
  const check=(ok:unknown,message:string)=>{ if (!ok) errors.push(message) }
  const unique=(list:string[],kind:string)=>
    check(new Set(list).size===list.length,kind+' doppelt: '+list.filter((v,i)=>list.indexOf(v)!==i).join(', '))
  check(g.chapter===l.id,'scene_geometry.json gehört zu '+g.chapter+', nicht zu '+l.id)
  unique(l.objects.map(o=>o.id),'Objekt'); unique(g.scenes.map(s=>s.id),'Szene in Geometrie')
  unique(cast.map(c=>c.id),'Figur')
  for (const key of [...l.scenes,...l.objects,...l.dialogues].map(v=>v.id).concat(l.flags))
    check(!(RESERVED as readonly string[]).includes(key),'Reserviertes Wort als ID: '+key)

  const characters=Object.fromEntries(cast.map(c=>[c.id,c]))
  const used=new Set([l.player,...l.dialogues.map(d=>d.speaker),...l.objects.flatMap(o=>o.character ?? [])])
  for (const key of used) {
    const c=characters[key]
    check(c,'Figur fehlt: '+key)
    if (c?.portrait) check(characterExists(key,c.portrait),'Bild der Figur fehlt: '+key+'/'+c.portrait)
    for (const part of c?.body?.parts ?? [])
      check(characterExists(key,part.image),'Bild der Figur fehlt: '+key+'/'+part.image)
  }
  check(characters[l.player]?.body,'Spielfigur braucht body: '+l.player)
  if (l.intro) check(l.dialogues.some(d=>d.id===l.intro),'Dialog fehlt: '+l.intro)

  const byObject=new Map(l.objects.map(o=>[o.id,o]))
  for (const o of l.objects) {
    if (o.type==='item') {
      check(o.icon && o.start && !o.scene,'item braucht icon und start, aber kein scene: '+o.id)
    } else check(o.scene && !o.start && !o.icon,o.type+' braucht scene, aber weder start noch icon: '+o.id)
    check((o.type==='figure')===!!o.character,'character gehört genau zu figure: '+o.id)
    if (o.scene) check(g.scenes.some(s=>s.id===o.scene && s.placements.some(p=>p.object===o.id)),
      'Platz fehlt in scene_geometry.json: '+o.scene+'/'+o.id)
  }

  const scenes=l.scenes.map(s=>{
    const geo=g.scenes.find(v=>v.id===s.id)
    if (!geo) { errors.push('Szene fehlt in scene_geometry.json: '+s.id); return null }
    const [w,h]=geo.size
    const ground={walkable:geo.walkable,obstacles:geo.obstacles}, route=planner(ground)
    const norm=([x,y]:Point):[number,number]=>[x/w*1000,y/h*1000]
    const fits=(p:Point,what:string)=>check(p[0]<=w && p[1]<=h,'Außerhalb des Bilds: '+s.id+'/'+what)
    unique(geo.placements.map(p=>p.object),'Platz in '+s.id)
    check(geo.perspective[0].y!==geo.perspective[1].y,'Perspektive braucht zwei Höhen: '+s.id)
    const first=geo.entries[0]!.at
    const reach=(p:Point,what:string)=>{
      fits(p,what)
      check(free(p,ground),'Standpunkt nicht auf begehbarem Boden: '+s.id+'/'+what)
      check(route(first,p),'Standpunkt nicht erreichbar: '+s.id+'/'+what)
    }
    for (const e of geo.entries) reach(e.at,e.id)
    const targets=geo.placements.flatMap(p=>{
      const o=byObject.get(p.object)
      if (!o) { errors.push('Objekt fehlt in chapter_logic.json: '+s.id+'/'+p.object); return [] }
      if (o.scene) check(o.scene===s.id,'Objekt in falscher Szene: '+s.id+'/'+o.id)
      reach(p.stand,o.id); fits(p.marker,o.id); p.hotspot.forEach(q=>fits(q,o.id))
      return [{id:o.id,name:o.name,polygon:p.hotspot.map(norm),anchor:norm(p.marker),
        waypoint:standId(o.id), ...(o.visibleIf ? {visibleIf:o.visibleIf} : {}),
        ...(o.answers ? {answers:o.answers} : {})}]
    })
    return {id:s.id,background:geo.background,targets,
      points:[...geo.entries.map(e=>({id:e.id,at:norm(e.at)})),
        ...geo.placements.map(p=>({id:standId(p.object),at:norm(p.stand)}))],
      exits:s.exits.map(e=>({target:e.object,to:e.to,entry:e.entry}))}
  })
  for (const s of g.scenes) check(l.scenes.some(v=>v.id===s.id),'Szene fehlt in chapter_logic.json: '+s.id)
  if (errors.length) throw new Error(errors.join('\n'))

  const draft=!l.finish
  const chapter=validate({
    schemaVersion:1,id:l.id,title:l.title,revision:l.revision,startScene:l.startScene,
    finishFlag:l.finish ?? 'unfinished', flags:draft ? [...l.flags,'unfinished'] : l.flags, units:l.units,
    scenes, items:l.objects.filter(o=>o.type==='item').map(o=>
      ({id:o.id,location:o.start,image:o.icon,...(o.answers ? {answers:o.answers} : {})})),
    dialogues:l.dialogues.map(({speaker:_,...d})=>d), rules:l.rules
  },exists,draft)
  return {logic:l,geometry:g,characters,chapter,draft}
}
