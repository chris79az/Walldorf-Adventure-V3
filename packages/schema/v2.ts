import { z } from 'zod'
import { chapter as runtime, ids, validate, type Chapter } from './index.ts'
import { free, inside, planner, type Point } from '../geometry/path.ts'

// Schema 2: Logik, Geometrie und Figuren getrennt gepflegt, über feste IDs verbunden.
const id=z.string().regex(/^[a-z][a-z0-9-]*$/)
const text=z.string().regex(/\S/)
const media=z.string().regex(/^assets\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.(?:webp|svg|png)$/)
const px=z.number().min(0)
const at=z.tuple([px,px])
const size=z.number().positive()
const box=z.tuple([px,px,size,size])
const polygon=z.array(at).min(3)
const v1=runtime.shape
const list=z.union([id,z.array(id)]).optional()

export const RESERVED=['inventory','consumed','none','unfinished'] as const

// Bedingung für Anzeige: Objektzustände, Hinweise und Fortschritt. Alles Angegebene muss zutreffen.
const when=z.strictObject({
  scene:id.optional().describe('Aktuelle Szene'),
  requires:list.describe('Diese Zustände sind gesetzt'),
  unless:list.describe('Diese Zustände sind nicht gesetzt'),
  inInventory:list.describe('Diese Gegenstände sind im Inventar'),
  moved:list.describe('Diese Gegenstände liegen nicht mehr an ihrem Startort')
})

export const logic=z.strictObject({
  schemaVersion:z.literal(2), id, title:text, revision:z.int().positive(),
  player:id.describe('Figur, die der Spieler steuert'),
  startScene:id,
  finish:id.optional().describe('Zustand, der das Kapitel beendet. Fehlt er, gilt das Kapitel als Entwurf.'),
  intro:id.optional().describe('Dialog beim ersten Start'),
  previous:z.array(z.strictObject({key:text, chapter:text, revision:z.int().positive(),
    adds:z.array(z.strictObject({when, flags:list, clears:list, consumed:list, scene:id.optional()})).optional()
      .describe('Wie ein älterer Stand in der neuen Fassung aussieht. Gilt der Reihe nach.')})).optional()
    .describe('Ältere Spielstände im Browser, die übernommen werden dürfen'),
  flags:v1.flags, units:v1.units,
  scenes:z.array(z.strictObject({id, name:text,
    arrival:id.optional().describe('Dialog bei jeder Ankunft durch einen Raumwechsel'),
    exits:z.array(z.strictObject({object:id, to:id, entry:id}))})).min(1),
  objects:z.array(z.strictObject({
    id, name:text, type:z.enum(['item','figure','scenery','exit']),
    character:id.optional().describe('Nur bei figure'),
    scene:id.optional().describe('Pflicht für alles außer item'),
    start:id.optional().describe('Nur bei item: Szenen-ID, inventory oder none (entsteht erst später)'),
    icon:media.optional().describe('Pflicht bei item: Bild im Inventar'),
    visibleIf:id.optional(), answers:v1.items.element.shape.answers,
    states:z.array(z.strictObject({id, when})).optional()
      .describe('Aussehen je Lage. Der erste passende Eintrag gewinnt, sonst gilt das Grundbild.')
  })),
  dialogues:z.array(v1.dialogues.element.extend({speaker:id})),
  rules:v1.rules,
  hints:z.array(z.strictObject({when, text})).describe('Der erste passende Hinweis erscheint'),
  solutions:z.array(z.strictObject({name:text, when})).optional()
    .describe('Verlangte Lösungswege. when beschreibt den Endstand, an dem man den Weg erkennt.'),
  progress:z.strictObject({total:z.int().positive(), steps:z.array(when)}),
  map:z.array(z.strictObject({name:text, image:media,
    locked:media.optional().describe('Bild, solange der Ort nicht erreichbar ist'),
    scene:id.optional().describe('Fehlt sie, bleibt der Ort gesperrt'),
    blocked:z.union([text,z.array(z.strictObject({when, text})).min(1)])
      .describe('Antwort, solange der Ort nicht erreichbar ist. Als Liste gilt der erste passende Eintrag, der letzte braucht ein leeres when.')})),
  words:z.array(z.strictObject({en:text, de:text,
    unit:id.optional().describe('Übungsbereich. Fehlt er überall, gelten alle Wörter für jede Übung.'),
    when:when.optional().describe('Ab wann das Wort in der Liste steht. Fehlt es, von Anfang an.')}))
})

export const geometry=z.strictObject({
  schemaVersion:z.literal(2), chapter:id,
  scenes:z.array(z.strictObject({
    id, background:media, size:z.tuple([size,size]),
    label:z.boolean().optional().describe('Zeigt den Szenennamen oben links, wenn er nicht im Bild steht'),
    perspective:z.tuple([z.strictObject({y:px, pxPerCm:size}),z.strictObject({y:px, pxPerCm:size})]),
    walkable:z.array(polygon).min(1), obstacles:z.array(polygon),
    surfaces:z.array(z.strictObject({id, polygon,
      pxPerCm:size.optional().describe('Eigener Maßstab, etwa für eine Theke')})),
    entries:z.array(z.strictObject({id, at})).min(1),
    foreground:z.array(z.strictObject({base:px, polygon}))
      .describe('Teile des Hintergrunds, hinter denen Figuren mit kleinerem y verschwinden'),
    placements:z.array(z.strictObject({object:id, hotspot:polygon, marker:at, stand:at,
      at:at.optional().describe('Mitte der Unterkante eines Gegenstands oder Fußpunkt einer Figur'),
      image:media.optional(), widthCm:size.optional(), surface:id.optional(),
      flat:z.boolean().optional().describe('Flach liegend, ohne Schatten'),
      facing:z.enum(['left','right']).optional().describe('Nur bei Figuren'),
      blocks:polygon.optional().describe('Bodenfläche, um die herumgelaufen wird, solange das Objekt da ist'),
      states:z.array(z.strictObject({id, image:media.optional(), box:box.optional(),
        hotspot:polygon.optional(), marker:at.optional()})).optional()
    }))
  })).min(1)
})

export const character=z.strictObject({
  schemaVersion:z.literal(2), id, name:text,
  heightCm:size, portrait:media.optional(),
  body:z.strictObject({
    height:size.describe('Körpergröße in Bildpunkten der Vorlage'),
    foot:z.tuple([z.number(),z.number()]),
    parts:z.array(z.strictObject({image:media,
      box:z.tuple([z.number(),z.number(),size,size]),
      pivot:z.tuple([z.number(),z.number()]), swing:z.number()})).min(1)
  }).optional().describe('Pflicht für bewegliche und für frei platzierte Figuren')
})

export const files=z.strictObject({logic, geometry, character})
export type When=z.infer<typeof when>
export type Logic=z.infer<typeof logic>
export type Geometry=z.infer<typeof geometry>
export type SceneGeometry=Geometry['scenes'][number]
export type Placement=SceneGeometry['placements'][number]
export type Character=z.infer<typeof character>
export type Loaded={ logic:Logic; geometry:Geometry; characters:Record<string,Character>; chapter:Chapter; draft:boolean }
type Snapshot={room:string; flags:string[]; locations:Record<string,string>}

export const standId=(object:string)=>'vor-'+object

export function applies(w:When,s:Snapshot,l:Logic):boolean {
  return (!w.scene || w.scene===s.room) &&
    ids(w.requires).every(f=>s.flags.includes(f)) && ids(w.unless).every(f=>!s.flags.includes(f)) &&
    ids(w.inInventory).every(i=>s.locations[i]==='inventory') &&
    ids(w.moved).every(i=>s.locations[i]!==l.objects.find(o=>o.id===i)?.start)
}

// Warum ein Ort gerade gesperrt ist
export const barred=(m:Logic['map'][number],s:Snapshot,l:Logic)=>
  typeof m.blocked==='string' ? m.blocked : m.blocked.find(b=>applies(b.when,s,l))!.text

// Bild, Trefferfläche und Zeichen wechseln immer gemeinsam mit dem Objektzustand.
export function current(p:Placement,s:Snapshot,l:Logic) {
  const state=l.objects.find(o=>o.id===p.object)?.states?.find(v=>applies(v.when,s,l))
  const look=state && p.states?.find(v=>v.id===state.id)
  return {hotspot:look?.hotspot ?? p.hotspot, marker:look?.marker ?? p.marker,
    overlay:look?.image && look.box ? {image:look.image,box:look.box} : undefined}
}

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
  const image=(path:string | undefined)=>{ if (path) check(exists(path),'Bild fehlt: '+path) }
  const dialogue=(key:string | undefined)=>{ if (key) check(l.dialogues.some(d=>d.id===key),'Dialog fehlt: '+key) }
  const isScene=(key:string)=>l.scenes.some(s=>s.id===key)
  const byObject=new Map(l.objects.map(o=>[o.id,o]))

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
    for (const path of [c?.portrait,...(c?.body?.parts ?? []).map(p=>p.image)])
      if (path) check(characterExists(key,path),'Bild der Figur fehlt: '+key+'/'+path)
  }
  check(characters[l.player]?.body,'Spielfigur braucht body: '+l.player)

  const condition=(w:When,where:string)=>{
    if (w.scene) check(isScene(w.scene),'Szene fehlt in '+where+': '+w.scene)
    for (const f of [...ids(w.requires),...ids(w.unless)]) check(l.flags.includes(f),'Zustand fehlt in '+where+': '+f)
    for (const i of [...ids(w.inInventory),...ids(w.moved)])
      check(byObject.get(i)?.type==='item','Gegenstand fehlt in '+where+': '+i)
  }
  dialogue(l.intro)
  for (const s of l.scenes) dialogue(s.arrival)
  l.hints.forEach((h,i)=>condition(h.when,'hints '+(i+1)))
  l.solutions?.forEach(s=>condition(s.when,'solutions '+s.name))
  l.progress.steps.forEach((w,i)=>condition(w,'progress '+(i+1)))
  for (const p of l.previous ?? []) p.adds?.forEach((a,i)=>{
    const where='previous '+p.chapter+' '+p.revision+' adds '+(i+1)
    condition(a.when,where); condition({requires:a.flags,unless:a.clears,moved:a.consumed,scene:a.scene},where)
  })
  unique(l.words.map(w=>w.en.toLowerCase()),'Wort'); unique(l.words.map(w=>w.de.toLowerCase()),'Bedeutung')
  l.words.forEach(w=>{if (w.when) condition(w.when,'words '+w.en)})
  for (const w of l.words) if (w.unit) check(l.units.includes(w.unit),'Unit fehlt: '+w.unit)
  // Orte wechselt man nur über die Karte. Ausgänge verbinden Szenen und sind im Bild nicht antippbar.
  const exit=(key:string | undefined)=>!!key && byObject.get(key)?.type==='exit'
  for (const r of l.rules) if (exit(r.target) || exit(r.with))
    errors.push('Regel auf einen Ausgang greift nie, er ist nicht im Bild: '+r.verb+' '+r.target)
  for (const s of g.scenes) for (const p of s.placements) if (exit(p.object))
    errors.push('Ausgang gehört nicht ins Bild, Orte wechselt man über die Karte: '+s.id+'/'+p.object)
  for (const s of l.scenes) for (const e of s.exits)
    check(l.map.some(m=>m.scene===e.to),'Ort fehlt auf der Karte: '+e.to)
  for (const e of [...l.rules,...l.dialogues.flatMap(d=>d.choices ?? [])].flatMap(r=>r.effects)) {
    if (e.type==='word') {
      check(l.words.some(w=>w.en===e.en),'Wort fehlt in words: '+e.en)
      check(l.words.length>=3,'Eine Wortfrage braucht mindestens drei Wörter in words')
    }
    if (e.type==='practice') {
      const own=l.words.filter(w=>w.unit===e.unit).length || l.words.length
      check(own>=5,'„Kurz üben“ braucht mindestens fünf Wörter: '+e.unit)
    }
  }
  check(l.progress.steps.length<=l.progress.total,'progress hat mehr Schritte als total')
  for (const m of l.map) {
    if (typeof m.blocked!=='string') {
      m.blocked.forEach((b,i)=>condition(b.when,'map '+m.name+' '+(i+1)))
      check(!Object.keys(m.blocked.at(-1)!.when).length,'Der letzte Sperrtext braucht ein leeres when: '+m.name)
    }
    image(m.image); image(m.locked)
    if (m.scene) check(isScene(m.scene),'Szene fehlt in map: '+m.scene)
  }

  for (const o of l.objects) {
    if (o.type==='item') {
      check(o.icon && o.start && !o.scene,'item braucht icon und start, aber kein scene: '+o.id)
      if (o.start) check(['inventory','none'].includes(o.start) || isScene(o.start),'Startort fehlt: '+o.id+'/'+o.start)
    } else check(o.scene && !o.start && !o.icon,o.type+' braucht scene, aber weder start noch icon: '+o.id)
    check((o.type==='figure')===!!o.character,'character gehört genau zu figure: '+o.id)
    for (const v of o.states ?? []) condition(v.when,'states von '+o.id)
    const home=o.scene ?? o.start
    if (home && isScene(home) && o.type!=='exit')
      check(g.scenes.some(s=>s.id===home && s.placements.some(p=>p.object===o.id)),
        'Platz fehlt in scene_geometry.json: '+home+'/'+o.id)
  }

  const scenes=l.scenes.map(s=>{
    const geo=g.scenes.find(v=>v.id===s.id)
    if (!geo) { errors.push('Szene fehlt in scene_geometry.json: '+s.id); return null }
    const [w,h]=geo.size
    // Streng geprüft: Alle Standpunkte bleiben erreichbar, auch wenn jeder Gegenstand noch im Weg steht.
    const ground={walkable:geo.walkable,obstacles:[...geo.obstacles,...geo.placements.flatMap(p=>p.blocks ? [p.blocks] : [])]}
    const route=planner(ground)
    const norm=([x,y]:Point):[number,number]=>[x/w*1000,y/h*1000]
    const fits=(p:Point,what:string)=>check(p[0]<=w && p[1]<=h,'Außerhalb des Bilds: '+s.id+'/'+what)
    unique(geo.placements.map(p=>p.object),'Platz in '+s.id)
    unique(geo.surfaces.map(p=>p.id),'Ablagefläche in '+s.id)
    check(geo.perspective[0].y!==geo.perspective[1].y,'Perspektive braucht zwei Höhen: '+s.id)
    const first=geo.entries[0]!
    const reach=(p:Point,what:string)=>{
      fits(p,what)
      check(free(p,ground),'Standpunkt nicht auf begehbarem Boden: '+s.id+'/'+what)
      check(route(first.at,p),'Standpunkt nicht erreichbar: '+s.id+'/'+what)
    }
    for (const e of geo.entries) reach(e.at,e.id)
    const targets=geo.placements.flatMap(p=>{
      const o=byObject.get(p.object)
      if (!o) { errors.push('Objekt fehlt in chapter_logic.json: '+s.id+'/'+p.object); return [] }
      const where=s.id+'/'+o.id
      if (o.scene) check(o.scene===s.id,'Objekt in falscher Szene: '+where)
      reach(p.stand,o.id); fits(p.marker,o.id); p.hotspot.forEach(q=>fits(q,o.id))
      image(p.image)
      check(!p.image===!p.widthCm && (!p.image || p.at),'image, widthCm und at gehören zusammen: '+where)
      if (o.type==='item') check(p.image && p.surface,'Gegenstand braucht image und surface: '+where)
      if (o.type==='figure' && p.at) check(characters[o.character!]?.body,'Figur braucht body: '+o.character)
      if (p.surface) {
        const area=geo.surfaces.find(v=>v.id===p.surface)
        check(area,'Ablagefläche fehlt: '+s.id+'/'+p.surface)
        if (area && p.at) check(inside(p.at,area.polygon),'Außerhalb der Ablagefläche '+p.surface+': '+where)
      }
      for (const v of p.states ?? []) {
        image(v.image)
        check(o.states?.some(x=>x.id===v.id),'Zustand fehlt in chapter_logic.json: '+where+'/'+v.id)
        check(!v.image===!v.box,'image und box gehören zusammen: '+where+'/'+v.id)
      }
      for (const v of o.states ?? [])
        check(p.states?.some(x=>x.id===v.id),'Zustand fehlt in scene_geometry.json: '+where+'/'+v.id)
      return [{id:o.id,name:o.name,polygon:p.hotspot.map(norm),anchor:norm(p.marker),
        waypoint:standId(o.id), ...(o.visibleIf ? {visibleIf:o.visibleIf} : {}),
        ...(o.answers ? {answers:o.answers} : {})}]
    })
    for (const o of l.objects)
      if (o.type==='exit' && o.scene===s.id)
        targets.push({id:o.id,name:o.name,polygon:[[0,0],[1,0],[0,1]],anchor:[0,0],
          waypoint:first.id, ...(o.visibleIf ? {visibleIf:o.visibleIf} : {})})
    return {id:s.id,background:geo.background,targets,
      points:[...geo.entries.map(e=>({id:e.id,at:norm(e.at)})),
        ...geo.placements.map(p=>({id:standId(p.object),at:norm(p.stand)}))],
      exits:s.exits.map(e=>({target:e.object,to:e.to,entry:e.entry}))}
  })
  for (const s of g.scenes) check(isScene(s.id),'Szene fehlt in chapter_logic.json: '+s.id)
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
