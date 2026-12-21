import { ids, type Chapter } from '../schema/index.ts'
import { choices, inventory, visibleTargets, type State } from './state.ts'
export * from './state.ts'

type Rule = Chapter['rules'][number]
export type Verb = Rule['verb']
export type Action = { verb:Verb; target:string; with?:string }
export type Command = Action | { answer:string } | { cancel:true }
type Feedback = {type:'walk'; room:string; point:string} | {type:'reply'; text:string}
export type GameEvent =
  | Feedback
  | {type:'enter'; room:string; point:string}
  | {type:'say'; dialogue:string; text:string}
  | {type:'move'; item:string; location:string; recipient?:string}
  | {type:'practice'; unit:string}
  | {type:'word'; en:string}
  | {type:'finished'}
export type Result =
  // generic: kein eigener Text. standard = übliche Antwort, blocked = Sperrgrund fehlt im Kapitel.
  | {ok:false; state:State; reason:string; events:Feedback[]; generic?:'standard' | 'blocked'}
  | {ok:true; state:State; events:GameEvent[]}

const fallback:Record<Verb,[string,string,...string[]]> = {
  gehen:['Dort komme ich nicht hin.','Da führt kein Weg hin.'],
  reden:['Davon bekomme ich wohl keine Antwort.','Heute wohl nicht in Plauderlaune.'],
  ansehen:['Da fällt mir nichts Besonderes auf.','Sieht ganz normal aus.'],
  nehmen:['Das lasse ich lieber hier.','Das bleibt, wo es ist.'],
  benutzen:['Das passt so nicht zusammen.','Dafür brauche ich wohl etwas anderes.'],
  geben:['Dafür brauche ich einen passenden Empfänger.','Das behalte ich erst mal.'],
  öffnen:['Wie soll ich das aufbekommen?','Ich finde keinen Griff.'],
  schließen:['Da gibt es nichts zu schließen.','Das kann ich so nicht zumachen.'],
  drücken:['Das ist kein Knopf.','Mehr Kraft hilft hier auch nicht.']
}

function matches(rule:Rule,action:Action) {
  if (rule.verb!==action.verb) return false
  if (rule.target===action.target && rule.with===action.with) return true
  return action.verb==='benutzen' && rule.target===action.with && rule.with===action.target
}

export function allowed(rule:Rule,s:State) {
  return ids(rule.requires).every(f=>s.flags.includes(f)) &&
    ids(rule.unless).every(f=>!s.flags.includes(f)) &&
    ids(rule.inInventory).every(i=>s.locations[i]==='inventory')
}

// Local rejection count selects a line without touching the shared snapshot.
function standard(verb:Verb,n:number) {
  const variants=fallback[verb]
  return variants[Number.isSafeInteger(n) ? Math.abs(n)%variants.length : 0]!
}

export function resolveCommand(s:State,c:Chapter,cmd:Command,replyIndex=s.turn):Result {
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
        case 'practice': case 'word': events.push({...effect}); break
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
  const bag = inventory(s)
  const action:Action = cmd.verb==='gehen' && cmd.with===undefined && bag.includes(cmd.target)
    ? {verb:'ansehen',target:cmd.target} : cmd
  const target = targets.find(t=>t.id===action.target)
  function walk(point:string) {
    next.point=point
    if (point!==s.point) events.push({type:'walk',room:s.room,point})
  }

  if (action.verb==='gehen') {
    if (action.with!==undefined) return reject(standard('gehen',replyIndex))
    if (target) walk(target.waypoint)
    else if (room.points.some(p=>p.id===action.target)) walk(action.target)
    else return reject(standard('gehen',replyIndex))
    const exit = room.exits.find(e=>e.target===action.target)
    if (exit) {
      next.room=exit.to
      next.point=exit.entry
      events.push({type:'enter',room:exit.to,point:exit.entry})
    }
    return done()
  }

  if (!target && !bag.includes(action.target)) return reject('Das ist gerade nicht erreichbar.')
  const other = targets.find(t=>t.id===action.with)
  if (action.with!==undefined && !other && !bag.includes(action.with))
    return reject('Das zweite Ziel ist nicht erreichbar.')

  const candidates = c.rules.filter(r=>matches(r,action))
  const rule = candidates.find(r=>allowed(r,s))
  // For a two-object command use the authored order, even when clicked in reverse.
  const route=rule ?? candidates[0]
  const focus=targets.find(t=>t.id===route?.with) ?? other ?? target

  function decline(reason?:string,missing=false):Result {
    const verb=action.verb
    const key=route?.target ?? action.target
    const source=targets.find(t=>t.id===key) ?? c.scenes.flatMap(r=>r.targets).find(t=>t.id===key)
    const item=c.items.find(i=>i.id===key)
    const own=reason ?? source?.answers?.[verb] ?? item?.answers?.[verb] ?? focus?.answers?.[verb]
    const text=own ?? standard(verb,replyIndex)
    // A refused action has presentation events only, no committed move or turn.
    const feedback:Feedback[]=[]
    if (focus && focus.waypoint!==s.point)
      feedback.push({type:'walk',room:s.room,point:focus.waypoint})
    feedback.push({type:'reply',text})
    return {ok:false,state:s,reason:text,events:feedback,
      ...(missing ? {generic:'blocked' as const} : own===undefined ? {generic:'standard' as const} : {})}
  }
  if (action.verb==='nehmen' && !target) return decline('Das habe ich schon.')
  if (action.verb==='geben' && (!bag.includes(action.target) || !other))
    return decline('Erst einpacken und dann jemanden auswählen.')
  if (!rule) {
    if (!route) return decline()
    if (ids(route.unless).some(f=>s.flags.includes(f))) return decline('Das ist schon erledigt.')
    return decline(route.blocked ?? 'Dafür fehlt noch etwas.',!route.blocked)
  }
  if (focus) walk(focus.waypoint)
  return apply(rule.effects)
}

// Selection is local to the player. Partial sentences never mutate shared state.
export type Selection = {verb:Verb; first?:string}
export type Input = {verb:Verb} | {pick:string; combine?:boolean} | {cancel:true}
export function select(s:State,c:Chapter,selection:Selection,input:Input):
  {selection:Selection; command?:Action; reason?:string} {
  const reset:Selection = {verb:'gehen'}
  if ('cancel' in input) return {selection:reset}
  if ('verb' in input) return {selection:{verb:input.verb}}
  const {verb,first} = selection
  const target = input.pick
  if (!first && verb==='gehen' && inventory(s).includes(target))
    return {selection:reset,command:{verb:'ansehen',target}}
  const pair=verb==='benutzen' && c.rules.some(r=>r.verb===verb &&
    r.with!==undefined && (r.target===target || r.with===target))
  const direct=pair && c.rules.some(r=>r.verb===verb && !r.with && r.target===target && allowed(r,s))
  if (!first && (verb==='geben' || (pair && (!direct || input.combine)))) {
    if (!inventory(s).includes(target) &&
        (verb==='geben' || !visibleTargets(s,c).some(t=>t.id===target)))
      return {selection,reason:'Bitte einen verfügbaren Gegenstand auswählen.'}
    return {selection:{verb,first:target}}
  }
  return {selection:reset,command:first ? {verb,target:first,with:target} : {verb,target}}
}
