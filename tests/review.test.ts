import { expect,test } from 'vitest'
import { validate, type Chapter } from '../packages/schema/index.ts'
import { resolveCommand,start,select,type State } from '../packages/adventure-core/index.ts'
import { solve } from '../packages/adventure-core/solver.ts'
import { reference } from './reference.ts'

// The four Chani stages are fixture data only.
function stages() {
  const c=reference()
  c.flags.push('laufband','rueckgabe')
  const rows = [
    {requires:['laufband','abgegeben','rueckgabe'],line:'danke'},
    {requires:['laufband','abgegeben'],unless:['rueckgabe','fertig'],inInventory:['zettel'],line:'bereit'},
    {requires:['laufband'],unless:['rueckgabe'],line:'licht'},
    {line:'frage'}
  ]
  c.rules = c.rules.filter(r=>r.verb!=='reden')
  for (const {line,...guard} of rows) c.rules.push({
    verb:'reden',target:'chani',...guard,effects:[{type:'say',dialogue:line}]
  })
  return c
}

test('Chani / erste passende Regel für vier Phasen, alle Bedingungen gelten zusammen',()=>{
  const c=validate(stages(),()=>true)
  function response(flags:string[],inBag=false) {
    const s=start(c)
    s.flags=flags
    if (inBag) s.locations.zettel='inventory'
    return resolveCommand(s,c,{verb:'reden',target:'chani'}).events
  }
  expect(response([])).toMatchObject([{dialogue:'frage'}])
  expect(response(['laufband'])).toMatchObject([{dialogue:'licht'}])
  expect(response(['laufband','abgegeben'])).toMatchObject([{dialogue:'licht'}])
  expect(response(['laufband'],true)).toMatchObject([{dialogue:'licht'}])
  expect(response(['laufband','abgegeben'],true)).toMatchObject([{dialogue:'bereit'}])
  expect(response(['laufband','abgegeben','rueckgabe'],true)).toMatchObject([{dialogue:'danke'}])
})

test('Unbekannte oder widersprüchliche Listen ablehnen',()=>{
  const c=stages()
  const rule=c.rules.at(-1)!
  rule.requires=['strom','offen']
  rule.unless=['abgegeben','offen']
  expect(()=>validate(c,()=>true)).toThrow(/Widersprüchliche/)
  rule.unless=['gibt-es-nicht']
  expect(()=>validate(c,()=>true)).toThrow(/Flag fehlt/)
  rule.unless=[]
  rule.inInventory=['marke','fremd']
  expect(()=>validate(c,()=>true)).toThrow(/Gegenstand fehlt/)
})

test('Solver verwendet Inventarlisten und betrachtet nicht nur die erste Regel',()=>{
  const c=reference()
  const r=c.rules.find(r=>r.verb==='öffnen')!
  c.rules.unshift({...r,inInventory:['zettel','marke'],effects:[{type:'say',dialogue:'zu'}]})
  expect(solve(validate(c,()=>true))).toMatchObject({complete:true,deadEnds:0})
  r.inInventory=['zettel','marke']
  c.rules.shift()
  expect(solve(validate(c,()=>true)).solution).toBeNull()
})

test('Zielantwort ohne Regel / erst laufen, dann antworten, Stand unverändert',()=>{
  const data=reference()
  const fach=data.scenes[0]!.targets.find(t=>t.id==='fach')!
  fach.answers={drücken:'Der Sandsack gewinnt.'}
  const c=validate(data,()=>true)
  const s={...start(c),point:'eingang'}
  const result=resolveCommand(s,c,{verb:'drücken',target:'fach'})
  expect(result).toEqual({ok:false,state:s,reason:'Der Sandsack gewinnt.',events:[
    {type:'walk',room:'kantine',point:'stand'},
    {type:'reply',text:'Der Sandsack gewinnt.'}
  ]})
  expect(s.point).toBe('eingang')
})

test('Sperrgrund vor Zielantwort, kein Laufen zu verborgenen Zielen',()=>{
  const c=reference()
  c.scenes[0]!.targets.find(t=>t.id==='fach')!.answers={öffnen:'Nein.'}
  const s={...start(c),point:'eingang'}
  const r=resolveCommand(s,c,{verb:'öffnen',target:'fach'})
  expect(r.events).toMatchObject([{type:'walk'},{type:'reply',text:expect.stringContaining('Marke')}])
  expect(resolveCommand(s,c,{verb:'nehmen',target:'zettel'}).events).toEqual([])
})

test('Standardantworten variieren reproduzierbar, ohne Spielzüge zu erzeugen',()=>{
  const c=reference(), s=start(c)
  const action={verb:'reden',target:'fach'} as const
  const attempt=(n:number)=>resolveCommand(s,c,action,n)
  expect(attempt(0)).toEqual(attempt(0))
  expect(attempt(0).events).not.toEqual(attempt(1).events)
  expect(attempt(1).state).toBe(s)
})

function combine(c:Chapter,s:State,a:string,b:string) {
  const first=select(s,c,{verb:'benutzen'},{pick:a})
  expect(first.selection.first).toBe(a)
  const cmd=select(s,c,first.selection,{pick:b}).command!
  return resolveCommand(s,c,cmd)
}
test('Benutzen / zweites Ziel zuerst, gleiche Sperre, gleiche Wirkung, Geben bleibt gerichtet',()=>{
  const c=reference()
  const s={...start(c),room:'parkplatz',point:'eingang'}
  s.locations.zettel='inventory'
  const run=()=>combine(c,s,'leser','zettel')
  expect(run().ok).toBe(false)
  expect(run()).toEqual(combine(c,s,'zettel','leser'))
  s.flags.push('strom')
  expect(run().ok).toBe(true)
  expect(run()).toEqual(combine(c,s,'zettel','leser'))
  const a=start(c)
  a.locations.marke='inventory'
  expect(resolveCommand(a,c,{verb:'geben',target:'chani',with:'marke'}).ok).toBe(false)
})

test('Gehen im Inventar wird Ansehen, explizite Verben bleiben aktiv',()=>{
  const c=reference(),s=start(c)
  s.locations.zettel='inventory'
  const cmd={verb:'gehen',target:'zettel'} as const
  expect(select(s,c,{verb:'gehen'},{pick:'zettel'}).command).toEqual({...cmd,verb:'ansehen'})
  expect(resolveCommand(s,c,cmd)).toEqual(resolveCommand(s,c,{...cmd,verb:'ansehen'}))
  expect(select(s,c,{verb:'öffnen'},{pick:'zettel'}).command?.verb).toBe('öffnen')
})

test('Zwei sichtbare Ziele / beide Reihenfolgen laufen zum gleichen Standpunkt',()=>{
  const data=reference()
  data.scenes[0]!.targets.find(t=>t.id==='fach')!.waypoint='eingang'
  data.rules.push({verb:'benutzen',target:'marke',with:'fach',effects:[{type:'say',dialogue:'frage'}]})
  const c=validate(data,()=>true),s=start(c)
  const forward=combine(c,s,'marke','fach')
  expect(forward.events).toMatchObject([{type:'walk',point:'eingang'},{type:'say'}])
  expect(combine(c,s,'fach','marke')).toEqual(forward)
})

test('Inventarpaar / beide Objekte nötig, gleiche Wirkung, direkte Aktion bleibt verfügbar',()=>{
  const data=reference()
  data.items.forEach(i=>i.location='inventory')
  data.rules.push(
    {verb:'benutzen',target:'marke',effects:[{type:'say',dialogue:'hinweis'}]},
    {verb:'benutzen',target:'zettel',with:'marke',inInventory:['marke','zettel'],effects:[{type:'flag',flag:'gefragt'}]}
  )
  const c=validate(data,()=>true),s=start(c)
  const direct=select(s,c,{verb:'benutzen'},{pick:'marke'})
  expect(direct.command).toEqual({verb:'benutzen',target:'marke'})
  const first=select(s,c,{verb:'benutzen'},{pick:'marke',combine:true})
  const second=select(s,c,first.selection,{pick:'zettel'})
  const result=resolveCommand(s,c,second.command!)
  expect(result.state.flags).toEqual(['gefragt'])
  expect(result).toEqual(combine(c,s,'zettel','marke'))
})

test('Benutzen / umgedrehte Regeln mit verschiedenen Bedingungen nach Kapitelreihenfolge',()=>{
  const data=reference()
  data.rules.unshift({verb:'benutzen',target:'leser',with:'zettel',requires:['strom','gefragt'],
    effects:[{type:'say',dialogue:'danke'}]})
  const c=validate(data,()=>true)
  const s={...start(c),room:'parkplatz',flags:['strom','gefragt']}
  s.locations.zettel='inventory'
  const first=combine(c,s,'zettel','leser')
  expect(first.events).toMatchObject([{dialogue:'danke'}])
  expect(combine(c,s,'leser','zettel')).toEqual(first)
  s.flags=['strom']
  expect(combine(c,s,'leser','zettel').state.flags).toContain('geprueft')
})

test('Gleiche Bedingungen bleiben auch bei umgekehrten Listen und Zielen ein Duplikat',()=>{
  const data=reference()
  data.rules[2]!.requires=['strom','gefragt']
  data.rules.push({...data.rules[2]!,target:'leser',with:'zettel',requires:['gefragt','strom']})
  expect(()=>validate(data,()=>true)).toThrow(/Befehl doppelt/)
})

test('Inventarantwort ohne Szenenziel und ohne Laufweg',()=>{
  const data=reference()
  data.items.push({id:'ticket',location:'inventory',image:'assets/zettel.svg',answers:{ansehen:'Reihe vier.'}})
  const c=validate(data,()=>true)
  expect(resolveCommand(start(c),c,{verb:'gehen',target:'ticket'}).events)
    .toEqual([{type:'reply',text:'Reihe vier.'}])
})

test('Antworten akzeptieren nur gültige Verben und echte Texte',()=>{
  const data=reference()
  const t=data.scenes[0]!.targets[0]!
  t.answers={drücken:'  '}
  expect(()=>validate(data,()=>true)).toThrow()
  Object.assign(t,{answers:{springen:'Nein'}})
  expect(()=>validate(data,()=>true)).toThrow()
})

test('Alle Inventarbedingungen müssen gleichzeitig erfüllt sein',()=>{
  const data=reference()
  data.rules.unshift({verb:'reden',target:'chani',inInventory:['zettel','marke'],
    effects:[{type:'say',dialogue:'bereit'}]})
  const c=validate(data,()=>true),s=start(c)
  const talk=()=>resolveCommand(s,c,{verb:'reden',target:'chani'}).events
  s.locations.marke='inventory'
  expect(talk()).toMatchObject([{dialogue:'frage'}])
  s.locations.zettel='inventory'
  expect(talk()).toMatchObject([{dialogue:'bereit'}])
  s.locations.marke='consumed'
  expect(talk()).toMatchObject([{dialogue:'frage'}])
})
