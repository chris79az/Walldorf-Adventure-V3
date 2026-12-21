import { mkdirSync, writeFileSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { assemble, files } from '../packages/schema/v2.ts'

const read=(p:string):unknown=>JSON.parse(readFileSync(p,'utf8'))
const folders=(p:string)=>readdirSync(p,{withFileTypes:true}).filter(d=>d.isDirectory()).map(d=>d.name)
const file=(p:string)=>{ const f=statSync(p,{throwIfNoEntry:false}); return !!f?.isFile() && f.size>0 }
const root='content/chapters', people='content/characters'
const cast=folders(people).map(d=>read(join(people,d,'character.json')))
// Figurenbilder und assets/privat kommen erst beim Bauen dazu. Ohne lokalen Import werden sie nur gemeldet.
const open=new Set<string>()
for (const name of folders(root)) {
  const base=join(root,name), exists=(p:string)=>{
    const f=join(base,p), there=file(f)
    if (!there && p.startsWith('assets/privat/')) { open.add(f); return true }
    return there
  }
  const c=assemble(read(join(base,'chapter_logic.json')),read(join(base,'scene_geometry.json')),cast,exists,
    (who,p)=>{ const f=join(people,who,p); if (!file(f)) open.add(f); return true })
  const id=c.logic.id, note=c.logic.scenes.length+' Szenen geprüft'+(c.draft ? ' · ENTWURF ohne Abschluss, nicht freigebbar' : '')
  if (id!==name) throw Error('Ordner und Kapitel-ID unterscheiden sich: '+name)
  console.log(id+' · '+note)
}
for (const f of open) console.log('Beim Bauen zu prüfen: '+f)
mkdirSync('dist',{recursive:true})
// --bilder: beim Bauen müssen alle Bilder wirklich da sein.
if (process.argv.includes('--bilder') && open.size) throw Error('Bilder fehlen')
writeFileSync('dist/chapter.schema.json',JSON.stringify(z.toJSONSchema(files),null,2)+'\n')
