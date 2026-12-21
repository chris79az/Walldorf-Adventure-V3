import { choices, resolveCommand, start, type Command, type State } from './index.ts'
import type { Chapter } from '../schema/index.ts'

type Node = {
  state:State
  incoming:Set<number>
  via?:{parent:number; command:Command}
}
type Search = { states:number; solution:Command[] | null }
export type Report = Search & (
  | {complete:false; reason:'limit'; deadEnds:null}
  | {complete:true; deadEnds:number; example:Command[] | null}
)

// Only turn is excluded: no rule reads the turn counter. Object order follows
// the validated item list, flags are sets. Point and active dialogue are kept.
function key(s:State,c:Chapter):string {
  return JSON.stringify([s.room,s.point,s.dialogue,s.finished,[...s.flags].sort(),
    c.items.map(item=>s.locations[item.id])])
}

// Only the resolver decides legality. Other verbs/targets are rejections
// (identical state) and cannot contribute new graph edges.
function* commands(s:State,c:Chapter):Generator<Command> {
  if (s.dialogue!==null) {
    yield {cancel:true}
    for (const o of choices(s,c)) yield {answer:o.id}
    return
  }
  const room = c.scenes.find(r=>r.id===s.room)!
  for (const t of [...room.points,...room.targets]) yield {verb:'gehen',target:t.id}
  for (const r of c.rules)
    yield r.with ? {verb:r.verb,target:r.target,with:r.with} : {verb:r.verb,target:r.target}
}

// Breadth first for the shortest witness, then reverse traversal from ALL goals.
// A reachable cycle without a route to any goal is a dead end as well.
export function solve(c:Chapter,limit=10000):Report {
  if (!Number.isSafeInteger(limit) || limit<1) throw Error('Ungültige Suchgrenze')
  const initial=start(c)
  const nodes:Node[]=[{state:initial,incoming:new Set()}]
  const ids=new Map([[key(initial,c),0]])
  const goals:number[]=[]
  function trace(id:number):Command[] {
    const path:Command[]=[]
    let via=nodes[id]!.via
    while (via) {
      path.push(via.command)
      via=nodes[via.parent]!.via
    }
    return path.reverse()
  }
  const solution=()=>goals.length ? trace(goals[0]!) : null
  for (let i=0;i<nodes.length;i++) {
    const {state}=nodes[i]!
    if (state.finished) continue
    for (const command of commands(state,c)) {
      const result=resolveCommand(state,c,command)
      if (!result.ok) continue
      const next=result.state
      const signature=key(next,c)
      let id=ids.get(signature)
      if (id===undefined) {
        if (nodes.length>=limit) return {
          complete:false,reason:'limit',states:nodes.length,solution:solution(),deadEnds:null
        }
        id=nodes.length
        ids.set(signature,id)
        nodes.push({state:next,incoming:new Set(),via:{parent:i,command}})
        if (next.finished) goals.push(id)
      }
      nodes[id]!.incoming.add(i)
    }
  }
  const reachable=new Set(goals)
  const queue=[...goals]
  for (let i=0;i<queue.length;i++) {
    for (const predecessor of nodes[queue[i]!]!.incoming) {
      if (reachable.has(predecessor)) continue
      reachable.add(predecessor)
      queue.push(predecessor)
    }
  }
  const stranded=nodes.findIndex((_,i)=>!reachable.has(i))
  return {complete:true,states:nodes.length,solution:solution(),
    deadEnds:nodes.length-reachable.size,example:stranded<0 ? null : trace(stranded)}
}
