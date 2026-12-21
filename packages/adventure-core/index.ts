import type { Chapter } from '../schema/index.ts'
import { choices, inventory, visibleTargets, type State } from './state.ts'
export * from './state.ts'

type Rule = Chapter['rules'][number]
export type Verb = Rule['verb']
export type Action = { verb:Verb; target:string; with?:string }
export type Command = Action | { answer:string } | { cancel:true }
export type GameEvent =
  | {type:'walk'; room:string; point:string}
  | {type:'enter'; room:string; point:string}
  | {type:'say'; dialogue:string; text:string}
  | {type:'move'; item:string; location:string; recipient?:string}
  | {type:'practice'; unit:string}
  | {type:'finished'}
export type Result =
  | {ok:false; state:State; reason:string; events:[]}
  | {ok:true; state:State; events:GameEvent[]}

const fallback:Record<Verb,string> = {
  gehen:'Dort komme ich nicht hin.',
  reden:'Davon bekomme ich wohl keine Antwort.',
  ansehen:'Da fällt mir nichts Besonderes auf.',
  nehmen:'Das lasse ich lieber hier.',
  benutzen:'Das passt so nicht zusammen.',
  geben:'Dafür brauche ich einen passenden Empfänger.',
  öffnen:'Wie soll ich das aufbekommen?',
  schließen:'Da gibt es nichts zu schließen.',
  drücken:'Das ist kein Knopf.'
}

export function resolveCommand(s:State,c:Chapter,cmd:Command):Result {
  const reject = (reason:string):Result=>({ok:false,state:s,reason,events:[]})
  if (s.chapter!==c.id || s.revision!==c.revision) return reject('Falscher Kapitelstand.')
  if (s.finished) return reject('Das Kapitel ist beendet.')
  const next:State = {...s,turn:s.turn+1,flags:[...s.flags],locations:{...s.locations}}
  const events:GameEvent[] = []
  const done = ():Result=>({ok:true,state:next,events})

  function apply(effects:Rule['effects']) {
    for (const effect of effects) {
      switch (effect.type) {
        case 'flag':
          if (!next.flags.includes(effect.flag)) next.flags.push(effect.flag)
          break
        case 'clear':
          next.flags = next.flags.filter(f=>f!==effect.flag)
          break
        case 'move':
          next.locations[effect.item] = effect.location
          if ('verb' in cmd && cmd.verb==='geben' && effect.item===cmd.target)
            events.push({...effect,recipient:cmd.with})
          else events.push({...effect})
          break
        case 'say': {
          const dialogue = effect.after && next.flags.includes(effect.after.flag)
            ? effect.after.dialogue : effect.dialogue
          const line = c.dialogues.find(d=>d.id===dialogue)!
          events.push({type:'say',dialogue,text:line.text})
          next.dialogue = line.choices ? line.id : null
          break
        }
        case 'practice': events.push({...effect}); break
      }
    }
    next.flags.sort()
    if (next.flags.includes(c.finishFlag)) {
      next.finished=true
      next.dialogue=null
      events.push({type:'finished'})
    }
    return done()
  }

  if (s.dialogue!==null) {
    next.dialogue=null
    if ('cancel' in cmd) return done()
    if (!('answer' in cmd)) return reject('Erst antworten oder das Gespräch verlassen.')
    const option = choices(s,c).find(o=>o.id===cmd.answer)
    return option ? apply(option.effects) : reject('Diese Antwort steht nicht zur Wahl.')
  }
  if (!('verb' in cmd)) return reject('Es läuft kein Gespräch.')
  const room = c.scenes.find(r=>r.id===s.room)!
  const targets = visibleTargets(s,c)
  const target = targets.find(t=>t.id===cmd.target)
  const bag = inventory(s)
  function walk(point:string) {
    next.point=point
    if (point!==s.point) events.push({type:'walk',room:s.room,point})
  }

  if (cmd.verb==='gehen') {
    if (cmd.with!==undefined) return reject(fallback.gehen)
    if (target) walk(target.waypoint)
    else if (room.points.some(p=>p.id===cmd.target)) walk(cmd.target)
    else return reject(fallback.gehen)
    const exit = room.exits.find(e=>e.target===cmd.target)
    if (exit) {
      next.room=exit.to
      next.point=exit.entry
      events.push({type:'enter',room:exit.to,point:exit.entry})
    }
    return done()
  }

  if (!target && !bag.includes(cmd.target)) return reject('Das ist gerade nicht erreichbar.')
  const other = targets.find(t=>t.id===cmd.with)
  if (cmd.with!==undefined && !other && !bag.includes(cmd.with))
    return reject('Das zweite Ziel ist nicht erreichbar.')
  if (cmd.verb==='nehmen' && !target) return reject('Das habe ich schon.')
  if (cmd.verb==='geben' && (!bag.includes(cmd.target) || !other))
    return reject('Erst einpacken und dann jemanden auswählen.')
  const rule = c.rules.find(r=>r.verb===cmd.verb && r.target===cmd.target && r.with===cmd.with)
  if (!rule) return reject(fallback[cmd.verb])
  if (rule.unless && s.flags.includes(rule.unless)) return reject('Das ist schon erledigt.')
  if (rule.requires && !s.flags.includes(rule.requires))
    return reject(rule.blocked ?? 'Dafür fehlt noch etwas.')
  const focus = other ?? target
  if (focus) walk(focus.waypoint)
  return apply(rule.effects)
}

// Selection is local to the player. Partial sentences never mutate shared state.
export type Selection = {verb:Verb; first?:string}
export type Input = {verb:Verb} | {pick:string} | {cancel:true}
export function select(s:State,c:Chapter,selection:Selection,input:Input):
  {selection:Selection; command?:Action; reason?:string} {
  const reset:Selection = {verb:'gehen'}
  if ('cancel' in input) return {selection:reset}
  if ('verb' in input) return {selection:{verb:input.verb}}
  const {verb,first} = selection
  const target = input.pick
  if (!first && (verb==='geben' || (verb==='benutzen' &&
    c.rules.some(r=>r.verb===verb && r.target===target && r.with!==undefined)))) {
    if (!inventory(s).includes(target) &&
        (verb==='geben' || !visibleTargets(s,c).some(t=>t.id===target)))
      return {selection,reason:'Bitte einen verfügbaren Gegenstand auswählen.'}
    return {selection:{verb,first:target}}
  }
  return {selection:reset,command:first ? {verb,target:first,with:target} : {verb,target}}
}
