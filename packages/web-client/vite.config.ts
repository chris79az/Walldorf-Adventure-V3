import {existsSync,readFileSync} from 'node:fs'
import {defineConfig} from 'vite'
// Die Schulwörter gehen als Datei mit. Der Server übernimmt sie in die Datenbank.
const words=import.meta.dirname+'/../../content/privat/schulwoerter.json'
export default defineConfig({plugins:[{name:'schulwoerter',generateBundle(){if(existsSync(words))this.emitFile({type:'asset',fileName:'schulwoerter.json',source:readFileSync(words)})}}],
 build:{target:['es2022','safari16'],rollupOptions:{input:['index.html','editor.html'].map(f=>import.meta.dirname+'/'+f)}}})
