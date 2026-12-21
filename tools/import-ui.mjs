// Kopiert nur die allgemeinen GUI-Grafiken aus dem ersten Repo (Stand b684803...). Führt dort nichts aus.
import {readFileSync,mkdirSync,writeFileSync,copyFileSync} from 'node:fs'
import {join,dirname} from 'node:path'
if(!process.argv[2])throw Error('Pfad zum ersten Repository fehlt')
const base=join(process.argv[2],'public'), out='packages/web-client/public'
const lines=readFileSync(join(base,'adventure.css'),'utf8').split('\n')
const css=lines.slice(149,506).join('\n').replace('url(./ui-art/reference-icons.webp)','none')
if(!css.includes('@font-face')||!css.includes('button-normal.webp')||!css.endsWith('}'))
 throw Error('Abweichender Stand des Originalentwurfs')
for(const path of new Set([...css.match(/ui-art\/gui\/[\w./-]+\.webp/g),'ui-art/gui/logo.webp'])){
 if(path.includes('..'))throw Error('Ungültiger Bildpfad')
 mkdirSync(dirname(join(out,path)),{recursive:true})
 copyFileSync(join(base,path),join(out,path))
}
writeFileSync(join(out,'original.css'),css)
writeFileSync(join(out,'font.css'),css.match(/@font-face\s*\{[^}]*\}/)[0])
