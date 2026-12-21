// Schneidet die Figuren aus dem privaten ersten Repo frei. Ergebnis bleibt lokal (siehe .gitignore).
// Aufruf: node content/characters/import.mjs <Pfad zum ersten Repo>
import {mkdirSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import sharp from 'sharp'
if(!process.argv[2])throw Error('Pfad zum ersten Repository fehlt')
const base=join(process.argv[2],'public'), here=import.meta.dirname, sheet=join(base,'duo.webp')
const read=id=>JSON.parse(readFileSync(join(here,id,'character.json'),'utf8'))
const masks=[...readFileSync(join(base,'figures.mjs'),'utf8').split(' carlos:{')[1].split(' alex:{')[0]
 .matchAll(/'(M[^']+)'/g)].map(m=>m[1])
const {width,height}=await sharp(sheet).metadata()
const portraits={carlos:[22,491,400,400],alex:[24,1,398,398]}
for(const [id,[left,top,w,h]] of Object.entries(portraits)){
 mkdirSync(join(here,id,'assets'),{recursive:true})
 await sharp(sheet).extract({left,top,width:w,height:h}).resize(200,200).webp({quality:88}).toFile(join(here,id,'assets/portrait.webp'))
}
const parts=read('carlos').body.parts
if(masks.length!==parts.length)throw Error('Figurenmasken passen nicht zu character.json')
for(const [i,p] of parts.entries()){
 const mask=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><path d="${masks[i]}"/></svg>`)
 const cut=await sharp(sheet).ensureAlpha().composite([{input:mask,blend:'dest-in'}]).png().toBuffer()
 const [left,top,w,h]=p.box
 await sharp(cut).extract({left,top,width:w,height:Math.min(h,height-top)}).extend({bottom:Math.max(0,top+h-height),background:'#0000'})
  .webp({quality:92}).toFile(join(here,'carlos',p.image))
}
console.log('Figuren importiert')
