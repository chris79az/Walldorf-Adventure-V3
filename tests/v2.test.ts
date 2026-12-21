import {expect,test} from 'vitest'
import {readdirSync,readFileSync} from 'node:fs'
import {assemble,scaleAt} from '../packages/schema/v2.ts'
import {solve} from '../packages/adventure-core/solver.ts'
import {logic,geometry,cast} from './fixtures/v2.ts'
const make=(l:unknown=logic(),g:unknown=geometry(),there=()=>true)=>assemble(l,g,cast(),there,there)
test('getrennte Dateien ergeben ein lösbares Kapitel',()=>{
 const r=make()
 expect(r.draft).toBe(false)
 expect(solve(r.chapter)).toMatchObject({complete:true,deadEnds:0})
})
test('ohne Abschluss gilt das Kapitel als Entwurf',()=>{
 const l=logic();delete l.finish
 expect(make(l).draft).toBe(true)
})
test('Textänderung lässt die Geometrie unverändert',()=>{
 const l=logic();l.dialogues[0]!.text='Anders.'
 expect(make(l).geometry).toEqual(make().geometry)
})
test('Perspektive skaliert nach Fußhöhe',()=>expect(scaleAt(make().geometry.scenes[0]!,150)).toBeCloseTo(.75))
test('Fehler nennen Szene und ID',()=>{
 const a=geometry();a.scenes[0]!.placements[0]!.object='test-fremd'
 expect(()=>make(logic(),a)).toThrow('test-raum/test-fremd')
 const b=geometry();b.scenes[0]!.obstacles=[[[150,90],[200,90],[200,210],[150,210]]]
 expect(()=>make(logic(),b)).toThrow('Standpunkt nicht erreichbar: test-raum/test-knopf')
 const c=geometry();c.scenes[0]!.placements[0]!.stand=[310,20]
 expect(()=>make(logic(),c)).toThrow('nicht auf begehbarem Boden')
 expect(()=>make(logic(),geometry(),()=>false)).toThrow('Bild')
 const d=logic();d.objects[0]!.id='inventory'
 expect(()=>make(d)).toThrow('Reserviertes Wort')
})
test('Oberfläche kennt keine Kapitelinhalte',()=>{
 const ids=new Set<string>(),read=(p:string)=>JSON.parse(readFileSync(p,'utf8'))
 for(const c of readdirSync('content/chapters')){
  try{const l=read('content/chapters/'+c+'/chapter_logic.json')
   ids.add(c);for(const v of [...l.scenes,...l.objects,...l.dialogues])ids.add(v.id);for(const f of l.flags)ids.add(f)
  }catch(e){if((e as {code?:string}).code!=='ENOENT')throw e}
 }
 for(const c of readdirSync('content/characters',{withFileTypes:true}))if(c.isDirectory())ids.add(c.name)
 expect(ids.size).toBeGreaterThan(3)
 for(const dir of ['packages/web-client','packages/geometry','packages/schema','packages/adventure-core'])
  for(const f of readdirSync(dir))if(/\.(ts|html|css)$/.test(f)){
   const code=readFileSync(dir+'/'+f,'utf8')
   for(const id of ids)expect(new RegExp(`['"\`#]${id}['"\`]`).test(code),f+' enthält '+id).toBe(false)
  }
})
