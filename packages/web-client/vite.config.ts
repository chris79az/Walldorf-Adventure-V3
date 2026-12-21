import {defineConfig} from 'vite'
export default defineConfig({build:{target:['es2022','safari16'],rollupOptions:{input:['index.html','editor.html'].map(f=>import.meta.dirname+'/'+f)}}})
