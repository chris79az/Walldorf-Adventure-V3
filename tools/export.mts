import { mkdirSync, writeFileSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { chapter, validate } from '../packages/schema/index.ts'

const root = 'content/chapters'
const dirs = readdirSync(root,{withFileTypes:true}).filter(d=>d.isDirectory())
if (!dirs.length) throw Error('Keine Kapitel gefunden')
for (const d of dirs) {
  const base = join(root,d.name)
  const data:unknown = JSON.parse(readFileSync(join(base,'chapter.json'),'utf8'))
  const c = validate(data, p=>{
    const f = statSync(join(base,p),{throwIfNoEntry:false})
    return !!f?.isFile() && f.size>0
  })
  if (c.id!==d.name) throw Error('Ordner und Kapitel-ID unterscheiden sich: '+d.name)
  console.log(c.id, c.scenes.length, 'Räume geprüft')
}
mkdirSync('dist',{recursive:true})
writeFileSync('dist/chapter.schema.json', JSON.stringify(z.toJSONSchema(chapter),null,2)+'\n')
