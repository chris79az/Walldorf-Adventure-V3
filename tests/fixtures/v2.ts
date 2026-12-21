import {readFileSync} from 'node:fs'
import {assemble} from '../../packages/schema/v2.ts'
// Das Beispielkapitel steht in docs/KAPITEL_FORMAT.md und wird hier mitgetestet. So veraltet es nicht.
export const guide=readFileSync('docs/KAPITEL_FORMAT.md','utf8')
const block=(file:string)=>{
 const m=guide.match(new RegExp('<!-- '+file+' -->\\s*```json\\n([\\s\\S]*?)```'))
 if(!m)throw Error('Beispiel fehlt in der Doku: '+file)
 return m[1]!
}
type Loose=any
export const logic=():Loose=>JSON.parse(block('chapter_logic.json'))
export const geometry=():Loose=>JSON.parse(block('scene_geometry.json'))
export const cast=():Loose[]=>[JSON.parse(block('character.json'))]
export const make=(l:unknown=logic(),g:unknown=geometry(),there=()=>true)=>assemble(l,g,cast(),there,there)
