import {allowed,inventory,resolveCommand,type Action,type State,type Verb} from './index.ts'
import type {Chapter} from '../schema/index.ts'

// Übersetzt „Benutzen“ in den gemeinten Befehl. Oberfläche und Testspieler verwenden dieselben Funktionen.
const DIRECT:Verb[]=['benutzen','öffnen','schließen','drücken']

// null: ein Gegenstand aus dem Inventar, für den erst ein zweites Ziel gewählt wird.
export function useAction(s:State,c:Chapter,id:string):Action|null{
 const rules=c.rules.filter(r=>r.target===id&&!r.with&&DIRECT.includes(r.verb))
 const rule=rules.find(r=>allowed(r,s))
 if(inventory(s).includes(id)&&!rule)return null
 return {verb:(rule??rules[0])?.verb??'benutzen',target:id}
}
export function pairAction(c:Chapter,first:string,second:string,isFigure:boolean):Action{
 const known=(v:Verb)=>c.rules.some(r=>r.verb===v&&(r.target===first&&r.with===second||v==='benutzen'&&r.target===second&&r.with===first))
 return {verb:known('geben')||isFigure&&!known('benutzen')?'geben':'benutzen',target:first,with:second}
}
// Nach dem Abschluss darf man sich weiter umsehen: ansehen, reden, Orte wechseln. An Zuständen und Gegenständen ändert sich nichts mehr.
export type Epilogue={state:State;text?:string;dialogue?:string}
export function afterwards(s:State,c:Chapter,action:Action,turn=0):Epilogue{
 const open:State={...s,finished:false}
 if(action.verb==='gehen'){
  const r=resolveCommand(open,c,action,turn)
  return r.ok?{state:{...r.state,finished:true}}:{state:s,text:r.reason}
 }
 for(const a of [...(action.verb==='reden'?[action]:[]),{verb:'ansehen',target:action.target} as Action]){
  const r=resolveCommand(open,c,a,turn)
  if(!r.ok){if(a.verb==='ansehen')return {state:s,text:r.reason};continue}
  const said=r.events.find(e=>e.type==='say')
  // Eine Frage mit Auswahl hätte keine Folgen mehr und bleibt deshalb weg.
  if(said&&!c.dialogues.find(d=>d.id===said.dialogue)!.choices)return {state:s,dialogue:said.dialogue}
 }
 return {state:s,text:'Hier ist alles erledigt.'}
}
