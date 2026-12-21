import {allowed,inventory,type Action,type State,type Verb} from './index.ts'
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
