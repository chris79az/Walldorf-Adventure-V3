import { z } from 'zod'
import type { Chapter } from '../schema/index.ts'

const snapshot = z.strictObject({
  version:z.literal(1), chapter:z.string(), revision:z.int().positive(),
  turn:z.int().nonnegative(), room:z.string(), point:z.string(),
  locations:z.record(z.string(),z.string()), flags:z.array(z.string()),
  dialogue:z.string().nullable(), finished:z.boolean()
})
export type State = z.infer<typeof snapshot>

export function start(c:Chapter): State {
  const room = c.scenes.find(r=>r.id===c.startScene)!
  return {
    version:1, chapter:c.id, revision:c.revision, turn:0, room:room.id,
    point:room.points[0]!.id, flags:[], finished:false, dialogue:null,
    locations:Object.fromEntries(c.items.map(i=>[i.id,i.location]))
  }
}

export function inventory(s:State):string[] {
  return Object.keys(s.locations).filter(id=>s.locations[id]==='inventory')
}

export function visibleTargets(s:State,c:Chapter) {
  return c.scenes.find(r=>r.id===s.room)!.targets.filter(t=>
    (!t.visibleIf || s.flags.includes(t.visibleIf)) &&
    (!Object.hasOwn(s.locations,t.id) || s.locations[t.id]===s.room))
}

export function choices(s:State,c:Chapter) {
  return c.dialogues.find(d=>d.id===s.dialogue)?.choices ?? []
}

export function save(s:State):string {
  return JSON.stringify(s)
}

// Only V3 snapshots enter here. An incompatible save must stay available for migration.
export function restore(raw:string,c:Chapter):State {
  const s = snapshot.parse(JSON.parse(raw))
  if (s.chapter!==c.id || s.revision!==c.revision)
    throw Error('Kapitel oder Revision abweichend. Original erhalten und Zuordnung klären.')
  const room = c.scenes.find(r=>r.id===s.room)
  if (!room?.points.some(p=>p.id===s.point)) throw Error('Ungültiger Standort')
  if (Object.keys(s.locations).length!==c.items.length ||
      c.items.some(i=>!Object.hasOwn(s.locations,i.id) ||
        !['inventory','consumed','none'].includes(s.locations[i.id]!) &&
        !c.scenes.some(r=>r.id===s.locations[i.id] && r.targets.some(t=>t.id===i.id))))
    throw Error('Ungültige Objektorte')
  if (new Set(s.flags).size!==s.flags.length || s.flags.some(f=>!c.flags.includes(f)) ||
      s.finished!==s.flags.includes(c.finishFlag)) throw Error('Ungültige Zustandsflags')
  if (s.dialogue!==null && (s.finished || !choices(s,c).length)) throw Error('Ungültiger Dialog')
  return s
}
