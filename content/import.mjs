// Holt Bilder, die nicht im öffentlichen Repo liegen, unverändert aus dem ersten Repo. Ergebnis bleibt lokal (siehe .gitignore).
// Aufruf: node content/import.mjs <Pfad zum ersten Repo>
// Kapitel nennen ihre Bilder in bilder.json: {"assets/privat/name.webp": "pfad/im/ersten/repo/public.webp"}
import {copyFileSync,existsSync,mkdirSync,readdirSync,readFileSync,writeFileSync} from 'node:fs'
import {dirname,join} from 'node:path'
import sharp from 'sharp'
if(!process.argv[2])throw Error('Pfad zum ersten Repository fehlt')
const base=join(process.argv[2],'public'),here=import.meta.dirname,json=p=>JSON.parse(readFileSync(p,'utf8'))
const paths=t=>[...t.matchAll(/'(M[^']+)'/g)].map(m=>m[1])
const code=readFileSync(join(base,'figures.mjs'),'utf8'),duo=code.split(' carlos:{')[1].split(' alex:{')
const family=JSON.parse(readFileSync(join(base,'engine/family-art.mjs'),'utf8').split('export const familyPoses=')[1].trim().slice(0,-1))
const figures={
 carlos:{src:'duo.webp',portrait:[22,491,400,400],masks:paths(duo[0])},
 // Diese Figuren stehen nur. Alle Teile werden zu einem Bild zusammengesetzt.
 alex:{src:'duo.webp',portrait:[24,1,398,398],masks:[paths(duo[1].split('\n };')[0]).join(' ')]},
 chani:{src:'chani.webp',portrait:[0,0,900,900],masks:[family.chani.parts.join(' ')]},
 opa:{src:'opa.webp',portrait:[0,0,990,990],masks:[family.opa.parts.join(' ')]}
}
for(const [id,f] of Object.entries(figures)){
 const sheet=join(base,f.src),dir=join(here,'characters',id),{width,height}=await sharp(sheet).metadata()
 const [left,top,w,h]=f.portrait,{parts}=json(join(dir,'character.json')).body
 mkdirSync(join(dir,'assets'),{recursive:true})
 await sharp(sheet).extract({left,top,width:w,height:h}).flatten({background:'#fdeed9'}).resize(200,200).webp({quality:88}).toFile(join(dir,'assets/portrait.webp'))
 if(f.masks.length!==parts.length)throw Error('Figurenmasken passen nicht zu character.json: '+id)
 for(const [i,p] of parts.entries()){
  const mask=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><path d="${f.masks[i]}"/></svg>`)
  const cut=await sharp(sheet).ensureAlpha().composite([{input:mask,blend:'dest-in'}]).png().toBuffer()
  const [x,y,pw,ph]=p.box
  await sharp(cut).extract({left:x,top:y,width:pw,height:Math.min(ph,height-y)}).extend({bottom:Math.max(0,y+ph-height),background:'#0000'})
   .webp({quality:92}).toFile(join(dir,p.image))
 }
}
for(const c of readdirSync(join(here,'chapters'))){
 const list=join(here,'chapters',c,'bilder.json')
 if(existsSync(list))for(const [to,from] of Object.entries(json(list))){
  if((to+from).includes('..')||!to.startsWith('assets/privat/'))throw Error('Ungültiger Bildpfad in '+list)
  mkdirSync(dirname(join(here,'chapters',c,to)),{recursive:true});copyFileSync(join(base,from),join(here,'chapters',c,to))
 }
}
// Schulwörter: Wörter und feste Ausdrücke, keine Sätze. Die Liste liegt nie im öffentlichen Repo, dort steht nur, was an einzelnen Wörtern berichtigt wird.
const single=t=>/^\p{L}+(?:['’-]\p{L}+)*$/u.test(t),phrase=t=>/^\p{L}+(?:['’ -]\p{L}+){0,3}$/u.test(t),words=[],known=new Set(),dir=join(base,'schulwoerter')
const fix=json(join(here,'schulwoerter-korrektur.json')),drop=new Set(fix.weglassen),plain=t=>t.replace(/\([^)]*\)/g,'').replace(/\s+/g,' ').trim(),letters=t=>t.toLowerCase().replace(/[^\p{L}]/gu,'')
let unit=''
for(const file of existsSync(dir)?readdirSync(dir).filter(f=>f.endsWith('.txt')):[])for(const line of readFileSync(join(dir,file),'utf8').split(/\r?\n/)){
 const head=line.match(/^#\s*unit\s*:\s*(.+)$/i)
 if(head)unit=head[1].trim()
 if(line.startsWith('#')||!line.includes('='))continue
 const [left,right]=line.split('=').map(t=>t.trim()),raw=left.split('/')[0].trim(),en=fix.schreibweise[raw]??raw
 const means=(fix.bedeutung[en]??right).split(/[,;/]/).map(t=>t.trim()).filter(Boolean),listed=right.split(/[,;/]/).map(t=>t.trim()).filter(Boolean)
 // Am liebsten ein einzelnes deutsches Wort, sonst der erste Eintrag der Liste.
 const de=fix.bedeutung[en]??listed.find(t=>single(t)&&!/^(der|die|das|ein|eine)$/i.test(t))??listed.find(t=>/\p{L}{2}/u.test(t))
 // Gleich geschriebene Wörter wie „Pizza“ sind keine sinnvolle Frage.
 if(!phrase(en)||!de||letters(en)===letters(de)||known.has(en.toLowerCase())||drop.has(en))continue
 known.add(en.toLowerCase())
 // Wörter, die beide richtig sein könnten, teilen ein Kennzeichen und erscheinen nie in derselben Frage.
 const apart=fix['nie-zusammen'].filter(p=>p.includes(en)).map(p=>p.join('+'))
 words.push({en,de,means:[...new Set([...listed,...means,...[...listed,...means].map(plain).filter(Boolean),...apart])],unit})
}
for(const en of [...drop,...Object.keys(fix.bedeutung),...fix['nie-zusammen'].flat()])if(existsSync(dir)&&!drop.has(en)&&!known.has(en.toLowerCase()))console.log('Korrektur ohne Wort: '+en)
mkdirSync(join(here,'privat'),{recursive:true});writeFileSync(join(here,'privat/schulwoerter.json'),JSON.stringify(words))
console.log('Bilder und '+words.length+' Schulwörter importiert')
