// Nur für die Prüfung auf GitHub: Private Bilder fehlen dort. Diese leeren Flächen in passender Größe ersetzen sie,
// damit der Tipp-Test laufen kann. Vorhandene Dateien bleiben unberührt, nichts davon wird ausgeliefert.
import {existsSync,mkdirSync,readdirSync,readFileSync} from 'node:fs'
import {dirname,join} from 'node:path'
import sharp from 'sharp'
const json=p=>JSON.parse(readFileSync(p,'utf8')),root='content'
let made=0
async function blank(path,[w,h],alpha){
 if(existsSync(path))return
 mkdirSync(dirname(path),{recursive:true});made++
 await sharp({create:{width:Math.round(w),height:Math.round(h),channels:4,background:{r:120,g:130,b:140,alpha:alpha?.4:1}}}).webp().toFile(path)
}
for(const id of readdirSync(join(root,'characters'))){
 const dir=join(root,'characters',id),c=json(join(dir,'character.json'))
 if(c.portrait)await blank(join(dir,c.portrait),[200,200],false)
 for(const p of c.body?.parts??[])await blank(join(dir,p.image),p.box.slice(2),true)
}
for(const id of readdirSync(join(root,'chapters'))){
 const dir=join(root,'chapters',id),g=json(join(dir,'scene_geometry.json')),l=json(join(dir,'chapter_logic.json')),at=p=>join(dir,p)
 for(const s of g.scenes){
  await blank(at(s.background),s.size,false)
  for(const p of s.placements){
   if(p.image)await blank(at(p.image),[200,160],true)
   for(const v of p.states??[])if(v.image)await blank(at(v.image),v.box.slice(2),true)
  }
 }
 for(const o of l.objects)if(o.icon)await blank(at(o.icon),[200,160],true)
 for(const m of l.map)for(const p of [m.image,m.locked])if(p)await blank(at(p),[400,300],false)
}
console.log(made+' Ersatzbilder für die Prüfung')
