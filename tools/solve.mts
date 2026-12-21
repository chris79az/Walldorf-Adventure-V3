import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { solve } from '../packages/adventure-core/solver.ts'
import { assemble } from '../packages/schema/v2.ts'

// Ohne Angabe werden alle Kapitel geprüft. Mit --weg erscheint der kürzeste Lösungsweg.
const args=process.argv.slice(2), root='content/chapters', people='content/characters'
const read=(p:string):unknown=>JSON.parse(readFileSync(p,'utf8'))
const chosen=args.filter(a=>!a.startsWith('--'))
const cast=readdirSync(people,{withFileTypes:true}).filter(d=>d.isDirectory()).map(d=>read(join(people,d.name,'character.json')))
const step=(c:object)=>Object.values(c).join(' · ')
for (const base of chosen.length ? chosen : readdirSync(root).map(d=>join(root,d))) {
  const c=assemble(read(join(base,'chapter_logic.json')),read(join(base,'scene_geometry.json')),cast,
    p=>p.startsWith('assets/privat/') || existsSync(join(base,p)),()=>true)
  if (c.draft) { console.log(c.logic.id+' · ENTWURF, nicht freigebbar'); continue }
  const r=solve(c.chapter), ok=r.complete && r.solution && r.deadEnds===0
  console.log(c.logic.id+' · '+r.states+' Zustände · '+(r.complete ? (r.solution ? 'lösbar in '+r.solution.length+' Schritten' : 'NICHT LÖSBAR')+' · Sackgassen: '+r.deadEnds : 'Suchlimit erreicht, nicht bestanden'))
  if (r.complete && r.example) console.log('Weg in die Sackgasse:\n  '+r.example.map(step).join('\n  '))
  if (args.includes('--weg') && r.solution) console.log(r.solution.map(s=>'  '+step(s)).join('\n'))
  if (!ok) process.exitCode=1
}
