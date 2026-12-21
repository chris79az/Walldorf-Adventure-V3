import {existsSync,mkdirSync,readdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import sharp from 'sharp'
import {z} from 'zod'
import {check,markdown,type Media} from '../packages/check/index.ts'
import {files} from '../packages/schema/v2.ts'

// npm run pruefen [Kapitelordner …]   Bericht je Kapitel nach dist/pruefbericht. Rot beendet mit Fehler.
// --bauen: auch Bilder, die nicht im öffentlichen Repo liegen, müssen da sein.
const args=process.argv.slice(2),build=args.includes('--bauen'),root='content/chapters',people='content/characters'
const read=(p:string):unknown=>JSON.parse(readFileSync(p,'utf8'))
const folders=(p:string)=>readdirSync(p,{withFileTypes:true}).filter(d=>d.isDirectory()).map(d=>join(p,d.name))
const known=new Map<string,Media|undefined>()
async function scan(dir:string){
 if(existsSync(dir))for(const f of readdirSync(dir,{recursive:true}) as string[])if(/\.(webp|png|svg)$/.test(f)){
  const p=join(dir,f)
  try{const m=await sharp(p).metadata();known.set(p,{width:m.width,height:m.height,alpha:!!m.hasAlpha})}
  catch{console.log('Bild nicht lesbar: '+p)}
 }
}
const chosen=args.filter(a=>!a.startsWith('--')),chapters=chosen.length?chosen:folders(root),cast=folders(people)
if(!chapters.length)throw Error('Keine Kapitel gefunden')
for(const d of [...chapters,...cast])await scan(join(d,'assets'))
mkdirSync('dist/pruefbericht',{recursive:true})
writeFileSync('dist/chapter.schema.json',JSON.stringify(z.toJSONSchema(files),null,2)+'\n')
const characters=cast.map(d=>read(join(d,'character.json')))
for(const dir of chapters){
 const r=check({logic:read(join(dir,'chapter_logic.json')),geometry:read(join(dir,'scene_geometry.json')),characters,
  image:p=>known.get(join(dir,p))??(!build&&p.startsWith('assets/privat/')?null:undefined),
  characterImage:(id,p)=>known.get(join(people,id,p))??(build?undefined:null)})
 if(r.id!==dir.split('/').at(-1)){
  r.findings.unshift({level:'rot',kind:'Ordnername',where:dir,text:'Ordner und Kapitel-ID „'+r.id+'“ unterscheiden sich.'});r.result='rot'
 }
 const out=join('dist/pruefbericht',dir.split('/').at(-1)+'.md')
 writeFileSync(out,markdown(r))
 const n=(l:string)=>r.findings.filter(f=>f.level===l).length
 console.log({rot:'🔴',gelb:'🟡',gruen:'🟢'}[r.result]+' '+r.id+' · '+n('rot')+' Fehler · '+n('gelb')+' Hinweise · '+r.states+' Spielstände · '+out)
 for(const f of r.findings)console.log('   '+(f.level==='rot'?'🔴':'🟡')+' '+f.kind+' · '+f.where+' · '+f.text+(f.steps?.length?' ['+f.steps.join(' → ')+']':''))
 if(r.result==='rot')process.exitCode=1
}
