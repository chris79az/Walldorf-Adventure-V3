import { z } from 'zod'

const id = z.string().regex(/^[a-z][a-z0-9-]*$/)
const label = z.string().regex(/\S/)
const media = z.string().regex(/^assets\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.(?:webp|svg|png)$/)
const coord = z.number().min(0).max(1000)
const point = z.tuple([coord, coord])
const verb = z.enum(['gehen','reden','ansehen','nehmen','benutzen','geben','öffnen','schließen','drücken'])
const answers = z.partialRecord(verb,label).optional()
const target = z.strictObject({
  id, answers, name: label, polygon: z.array(point).min(3), anchor: point,
  waypoint: id, visibleIf: id.optional(), image: media.optional()
})
const scene = z.strictObject({
  id, background: media, points: z.array(z.strictObject({id, at: point})).min(1),
  exits: z.array(z.strictObject({target: id, to: id, entry: id})),
  targets: z.array(target)
})
const effect = z.discriminatedUnion('type', [
  z.strictObject({type:z.literal('flag'), flag:id}),
  z.strictObject({type:z.literal('clear'), flag:id}),
  z.strictObject({type:z.literal('move'), item:id, location:id}),
  z.strictObject({type:z.literal('say'), dialogue:id,
    after:z.strictObject({flag:id,dialogue:id}).optional()}),
  z.strictObject({type:z.literal('practice'), unit:id}),
  z.strictObject({type:z.literal('word'), en:label})
])
// Keep chapter v1's single-flag spelling as a shorthand.
const condition = z.union([id,z.array(id)]).optional()
export function ids(value:string | string[] | undefined):string[] {
  return typeof value==='string' ? [value] : value ?? []
}
const guard = { requires:condition, unless:condition, inInventory:condition, blocked:label.optional() }
const choice = z.strictObject({id, text:label, effects:z.array(effect)})
export const chapter = z.strictObject({
  schemaVersion:z.literal(1), id, title:label, revision:z.int().positive(),
  startScene:id, finishFlag:id, flags:z.array(id), units:z.array(id),
  scenes:z.array(scene).min(1),
  items:z.array(z.strictObject({id, answers, location:id, image:media})),
  dialogues:z.array(z.strictObject({id, text:label, choices:z.array(choice).min(1).optional()})),
  rules:z.array(z.strictObject({
    verb,
    target:id, with:id.optional(), ...guard, effects:z.array(effect).min(1)
  })).min(1)
})
export type Chapter = z.infer<typeof chapter>

// Cross-references and external assets require a second pass after structural validation.
// draft: ein Kapitel ohne Abschluss darf geladen, aber nicht freigegeben werden.
export function validate(input:unknown, exists:(path:string)=>boolean, draft=false): Chapter {
  const c = chapter.parse(input)
  const errors:string[] = []
  function check(ok:boolean, message:string) { if (!ok) errors.push(message) }
  function unique(ids:string[], kind:string) {
    const seen = new Set<string>()
    for (const key of ids) {
      check(!seen.has(key),kind+' doppelt: '+key)
      seen.add(key)
    }
    return seen
  }
  const rooms = unique(c.scenes.map(s=>s.id),'Raum')
  const targets = unique(c.scenes.flatMap(s=>s.targets.map(t=>t.id)),'Ziel')
  const flags = unique(c.flags,'Flag')
  const units = unique(c.units,'Unit')
  const dialogues = unique(c.dialogues.map(d=>d.id),'Dialog')
  const items = unique(c.items.map(i=>i.id),'Gegenstand')
  const places = new Set(['inventory','consumed','none'])
  for (const room of rooms) {
    check(!places.has(room),'Reservierter Raum: '+room)
    places.add(room)
  }
  const image = (path:string)=>check(exists(path),'Bild fehlt: '+path)
  const flag = (key:string)=>check(flags.has(key),'Flag fehlt: '+key)
  check(rooms.has(c.startScene),'Start fehlt: '+c.startScene)
  flag(c.finishFlag)
  for (const s of c.scenes) {
    image(s.background)
    const points = unique(s.points.map(p=>p.id),'Wegpunkt in '+s.id)
    unique(s.exits.map(e=>e.target),'Ausgang in '+s.id)
    for (const t of s.targets) {
      if (t.image) image(t.image)
      if (t.visibleIf) flag(t.visibleIf)
      check(points.has(t.waypoint),'Wegpunkt fehlt: '+t.id)
      const area = t.polygon.reduce((sum,[x,y],i,p)=>{
        const [u,v] = p[(i+1)%p.length]!
        return sum+x*v-y*u
      },0)
      check(area!==0,'Leere Fläche: '+t.id)
    }
    for (const e of s.exits) {
      check(s.targets.some(t=>t.id===e.target),'Ausgangsziel fehlt: '+e.target)
      const dest = c.scenes.find(r=>r.id===e.to)
      check(!!dest?.points.some(p=>p.id===e.entry),'Ausgang ungültig: '+e.to+'/'+e.entry)
    }
  }
  for (const item of c.items) {
    image(item.image)
    check(places.has(item.location),'Ort fehlt: '+item.location)
    if (rooms.has(item.location))
      check(c.scenes.some(s=>s.id===item.location && s.targets.some(t=>t.id===item.id)),
        'Startziel fehlt: '+item.id)
  }
  // Different guards may overlap. Only an identical guard is redundant.
  unique(c.rules.map(r=>{
    const pair = r.with ? [r.target,r.with] : [r.target]
    if (r.verb==='benutzen') pair.sort()
    const conditions=[r.requires,r.unless,r.inInventory].map(v=>[...new Set(ids(v))].sort())
    return JSON.stringify([r.verb,pair,conditions])
  }),'Befehl')
  let hasFinish = false
  function effects(list:z.infer<typeof effect>[]) {
    check(list.filter(e=>e.type==='say').length<=1,'Mehrere Dialoge in einem Schritt')
    check(list.filter(e=>e.type==='word' || e.type==='practice').length<=1,'Mehrere Wortübungen in einem Schritt')
    unique(list.flatMap(e=>e.type==='move' ? [e.item] : []),'Ortswechsel')
    unique(list.flatMap(e=>e.type==='flag' || e.type==='clear' ? [e.flag] : []),'Flag-Änderung')
    for (const e of list) {
      switch (e.type) {
        case 'flag':
          if (e.flag===c.finishFlag) hasFinish=true
          flag(e.flag)
          break
        case 'clear':
          flag(e.flag)
          check(e.flag!==c.finishFlag,'Abschluss kann nicht gelöscht werden')
          break
        case 'move':
          check(items.has(e.item),'Gegenstand fehlt: '+e.item)
          check(places.has(e.location),'Ort fehlt: '+e.location)
          if (rooms.has(e.location))
            check(c.scenes.some(s=>s.id===e.location && s.targets.some(t=>t.id===e.item)),
              'Ziel für Ablage fehlt: '+e.item)
          break
        case 'say':
          check(dialogues.has(e.dialogue),'Dialog fehlt: '+e.dialogue)
          if (e.after) {
            flag(e.after.flag)
            check(dialogues.has(e.after.dialogue),'Dialog fehlt: '+e.after.dialogue)
          }
          break
        case 'practice': check(units.has(e.unit),'Unit fehlt: '+e.unit); break
      }
    }
  }
  for (const d of c.dialogues) {
    unique((d.choices??[]).map(o=>o.id),'Antwort in '+d.id)
    for (const o of d.choices??[]) effects(o.effects)
  }
  for (const s of c.scenes) {
    for (const p of s.points) check(!targets.has(p.id) && !items.has(p.id),'Wegpunkt kollidiert: '+p.id)
    for (const e of s.exits) check(!items.has(e.target),'Ausgang ist Gegenstand: '+e.target)
  }
  for (const r of c.rules) {
    for (const key of [r.target,r.with]) if (key)
      check(targets.has(key)||items.has(key),'Ziel fehlt: '+key)
    const required=ids(r.requires), absent=ids(r.unless)
    for (const f of [...required,...absent]) flag(f)
    for (const item of ids(r.inInventory)) check(items.has(item),'Gegenstand fehlt: '+item)
    check(!required.some(f=>absent.includes(f)),'Widersprüchliche Bedingung')
    check(r.verb!=='gehen','Gehen wird über Wegpunkte und Ausgänge definiert')
    if (r.with) {
      check(['geben','benutzen'].includes(r.verb) && r.target!==r.with,'Ungültiges Zielpaar')
    }
    // Aus einer Kulisse wie einer Tasche nimmt man etwas heraus. Sie selbst bleibt stehen.
    if (r.verb==='geben' || r.verb==='nehmen' && items.has(r.target)) {
      check(items.has(r.target),'Gegenstand fehlt: '+r.target)
      const location = r.verb==='nehmen' ? 'inventory' : 'consumed'
      check(r.effects.some(e=>e.type==='move' && e.item===r.target && e.location===location),
        'Besitzwechsel fehlt: '+r.target)
      if (r.verb==='geben') check(!!r.with && !items.has(r.with),'Empfänger fehlt')
    }
    if (r.verb==='ansehen') check(!r.effects.some(e=>e.type==='move'),'Ansehen verschiebt Gegenstand')
    effects(r.effects)
  }
  check(hasFinish || draft,'Abschlussflag wird nie gesetzt')
  if (errors.length) throw new Error(errors.join('\n'))
  return c
}
