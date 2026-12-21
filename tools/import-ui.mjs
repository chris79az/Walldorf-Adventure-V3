// Source: local checkout of chris79az/walldorf-adventure at b684803ff83108ba20eab53f53dc22f587377bac.
// Only copy GUI resources. Never execute code from the source checkout.
import { readFileSync, mkdirSync, writeFileSync, copyFileSync } from 'node:fs'
import { join,dirname } from 'node:path'
if (!process.argv[2]) throw Error('Pfad zum ersten Repository fehlt')
const base=join(process.argv[2],'public')
const out='packages/web-client/public'
const read=p=>readFileSync(join(base,p),'utf8')
const lines=read('adventure.css').split('\n')
const css=lines.slice(149,506).join('\n').replace('url(./ui-art/reference-icons.webp)','none')
if (!css.includes('@font-face') || !css.includes('button-normal.webp') || !css.endsWith('}'))
  throw Error('Abweichender Stand des Originalentwurfs')
for (const path of new Set([...css.match(/ui-art\/gui\/[\w./-]+\.webp/g),
  'ui-art/gui/logo.webp','duo.webp','chani.webp','characters/carlos-directions.webp',
  ...['kantine','parkplatz','zettel','abschluss'].map(n=>'levels/zap-koffer/'+n+'.webp')])) {
  if (path.includes('..')) throw Error('Ungültiger Bildpfad')
  mkdirSync(dirname(join(out,path)),{recursive:true})
  copyFileSync(join(base,path),join(out,path))
}
const carlos=read('figures.mjs').split(' carlos:{')[1].split(' alex:{')[0]
const family=read('engine/family-art.mjs').split('export const familyPoses=')[1].trim()
const chani=JSON.parse(family.slice(0,-1)).chani
const parts=[...carlos.matchAll(/'(M[^']+)'/g)].map(m=>m[1])
if (parts.length!==3 || !chani.parts.length) throw Error('Figurenmasken nicht gefunden')
const cast={chani,carlos:{parts,frame:'355 491 445 445',portrait:'22 491 400 400',src:'duo.webp',width:744,height:936}}
writeFileSync(join(out,'cast.json'),JSON.stringify(cast))
writeFileSync(join(out,'original.css'),css)
