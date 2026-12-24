import {existsSync,readdirSync,readFileSync} from 'node:fs'
import {defineConfig} from 'vite'
// Die Schulwörter gehen als Datei mit. Der Server übernimmt sie in die Datenbank.
const content=import.meta.dirname+'/../../content/',words=content+'privat/schulwoerter.json'
// Titel und Wörter der Kapitel für den Elternbereich
const chapters=()=>JSON.stringify(readdirSync(content+'chapters').map(d=>content+'chapters/'+d+'/chapter_logic.json').filter(existsSync).map(f=>{
 const c=JSON.parse(readFileSync(f,'utf8')) as {id:string;title:string;words:{en:string;de:string}[]};return {id:c.id,title:c.title,words:c.words.map(({en,de})=>({en,de}))}
}))
export default defineConfig({plugins:[{name:'schulwoerter',generateBundle(){this.emitFile({type:'asset',fileName:'kapitel.json',source:chapters()});if(existsSync(words))this.emitFile({type:'asset',fileName:'schulwoerter.json',source:readFileSync(words)})}}],
 build:{target:['es2022','safari16'],rollupOptions:{input:['index.html','editor.html'].map(f=>import.meta.dirname+'/'+f)}}})
