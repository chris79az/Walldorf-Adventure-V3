import {assemble,type Loaded} from '../schema/v2.ts'
import type {Word} from '../vocab-core/index.ts'
import {wordsKey} from './store.ts'
// Kapitel und Figuren werden allein über ihre Ordner gefunden.
type Files=Record<string,unknown>
const logic=import.meta.glob('../../content/chapters/*/chapter_logic.json',{eager:true,import:'default'}) as Files
const geometry=import.meta.glob('../../content/chapters/*/scene_geometry.json',{eager:true,import:'default'}) as Files
const cast=import.meta.glob('../../content/characters/*/character.json',{eager:true,import:'default'}) as Files
const media=import.meta.glob('../../content/{chapters,characters}/*/assets/**/*.{webp,png,svg}',
 {eager:true,query:'?url',import:'default'}) as Record<string,string>
const root='../../content/'
export const chapters=Object.keys(logic).map(p=>p.split('/').at(-2)!)
// Welche Kapitel zum Spiel gehören, steht in content/start.json. Das erste startet ohne Angabe.
const wanted=Object.values(import.meta.glob('../../content/start.json',{eager:true,import:'default'}))[0] as {kapitel?:string[]}|undefined
export const first=wanted?.kapitel?.find(k=>chapters.includes(k))??chapters[0]!
// Kapitel des Spiels in fester Reihenfolge. Andere lassen sich nur über die Adresse öffnen.
export const series=(wanted?.kapitel??[]).filter(k=>chapters.includes(k))
 .map(k=>({id:k,title:(logic[root+'chapters/'+k+'/chapter_logic.json'] as {title:string}).title}))
export const characterImage=(id:string,path:string)=>media[root+'characters/'+id+'/'+path]
export const chapterImage=(id:string,path:string)=>media[root+'chapters/'+id+'/'+path]
export const figures=Object.values(cast)
// Rohdaten für den Editor, ohne Prüfung. Immer als Kopie.
export const raw=(id:string)=>structuredClone({logic:logic[root+'chapters/'+id+'/chapter_logic.json'],
 geometry:geometry[root+'chapters/'+id+'/scene_geometry.json']})
export const chapterImages=(id:string)=>Object.keys(media).filter(p=>p.startsWith(root+'chapters/'+id+'/'))
 .map(p=>p.slice((root+'chapters/'+id+'/').length))
// Schulwörter kommen aus der Datenbank, zuletzt gelesen beim Start. Sonst gilt die Liste vom Bauen, ohne beide reichen die Wörter des Kapitels.
const fromServer=()=>{try{return (JSON.parse(localStorage.getItem(wordsKey)??'null') as {list?:Word[]}|null)?.list}catch{return undefined}}
export const schoolWords=fromServer()??(Object.values(import.meta.glob('../../content/privat/schulwoerter.json',{eager:true,import:'default'}))[0]??[]) as Word[]
export function load(id:string):Loaded{
 const dir=root+'chapters/'+id+'/'
 if(!logic[dir+'chapter_logic.json'])throw Error('Kapitel nicht gefunden: '+id)
 return assemble(logic[dir+'chapter_logic.json'],geometry[dir+'scene_geometry.json'],Object.values(cast),
  p=>!!chapterImage(id,p),(who,p)=>!!characterImage(who,p))
}
