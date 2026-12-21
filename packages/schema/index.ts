import { z } from 'zod'

const id = z.string().regex(/^[a-z][a-z0-9-]*$/)
const label = z.string().regex(/\S/)
const media = z.string().regex(/^assets\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.(?:webp|svg|png)$/)
const coord = z.number().min(0).max(1000)
const point = z.tuple([coord, coord])
const target = z.strictObject({
  id, name: label, polygon: z.array(point).min(3), anchor: point,
  waypoint: id, visibleIf: id.optional(), image: media.optional()
})
const scene = z.strictObject({
  id, background: media, points: z.array(z.strictObject({id, at: point})).min(1),
  exits: z.array(z.strictObject({target: id, to: id, entry: id})),
  targets: z.array(target)
})
const effect = z.discriminatedUnion('type', [
  z.strictObject({type:z.literal('flag'), flag:id}),
  z.strictObject({type:z.literal('move'), item:id, location:id}),
  z.strictObject({type:z.literal('say'), dialogue:id}),
  z.strictObject({type:z.literal('practice'), unit:id})
])
export const chapter = z.strictObject({
  schemaVersion:z.literal(1), id, title:label, revision:z.int().positive(),
  startScene:id, finishFlag:id, flags:z.array(id), units:z.array(id),
  scenes:z.array(scene).min(1),
  items:z.array(z.strictObject({id, location:id, image:media})),
  dialogues:z.array(z.strictObject({id, text:label})),
  rules:z.array(z.strictObject({
    verb:z.enum(['gehen','reden','ansehen','nehmen','benutzen','geben','öffnen','schließen','drücken']),
    target:id, with:id.optional(), requires:id.optional(), effects:z.array(effect).min(1)
  })).min(1)
})
export type Chapter = z.infer<typeof chapter>

// Cross-references and external assets require a second pass after structural validation.
export function validate(input:unknown, exists:(path:string)=>boolean): Chapter {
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
  const places = new Set(['inventory','consumed'])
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
  // Conditions are positive flags only. Two rules on one command may both match.
  unique(c.rules.map(r=>[r.verb,r.target,r.with].join('/')),'Befehl')
  for (const r of c.rules) {
    for (const key of [r.target,r.with]) if (key)
      check(targets.has(key)||items.has(key),'Ziel fehlt: '+key)
    if (r.requires) flag(r.requires)
    for (const e of r.effects) {
      switch (e.type) {
        case 'flag': flag(e.flag); break
        case 'move':
          check(items.has(e.item),'Gegenstand fehlt: '+e.item)
          check(places.has(e.location),'Ort fehlt: '+e.location)
          break
        case 'say': check(dialogues.has(e.dialogue),'Dialog fehlt: '+e.dialogue); break
        case 'practice': check(units.has(e.unit),'Unit fehlt: '+e.unit); break
      }
    }
  }
  check(c.rules.some(r=>r.effects.some(e=>e.type==='flag' && e.flag===c.finishFlag)),
    'Abschlussflag wird nie gesetzt')
  if (errors.length) throw new Error(errors.join('\n'))
  return c
}
