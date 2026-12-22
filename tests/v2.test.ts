import {expect,test} from 'vitest'
import {existsSync,readdirSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {z} from 'zod'
import {applies,barred,current,files,RESERVED,scaleAt} from '../packages/schema/v2.ts'
import {resolveCommand,save,start,visibleTargets,type Command,type State} from '../packages/adventure-core/index.ts'
import {solve} from '../packages/adventure-core/solver.ts'
import {convert,open,storeKey} from '../packages/web-client/store.ts'
import {geometry,guide,logic,make} from './fixtures/v2.ts'

const play=(c:ReturnType<typeof make>,list:Command[],from=start(c.chapter))=>list.reduce((s:State,cmd)=>{
 const r=resolveCommand(s,c.chapter,cmd)
 if(!r.ok)throw Error(r.reason)
 return r.state
},from)

test('Beispiel aus der Doku ist gültig und ohne Sackgasse lösbar',()=>{
 const r=make()
 expect(r.draft).toBe(false)
 expect(solve(r.chapter)).toMatchObject({complete:true,deadEnds:0})
})
test('Start im Inventar und neuer Gegenstand durch Kombinieren',()=>{
 const c=make(),first=start(c.chapter)
 expect(first.locations).toMatchObject({'test-griff':'inventory','test-dreher':'none'})
 const s=play(c,[{verb:'nehmen',target:'test-klinge'},{verb:'benutzen',target:'test-klinge',with:'test-griff'}])
 expect(s.locations).toEqual({'test-griff':'consumed','test-klinge':'consumed','test-dreher':'inventory'})
})
test('Zustand wechselt Bild gemeinsam mit dem Spielstand',()=>{
 const c=make(),p=c.geometry.scenes[0]!.placements.find(p=>p.object==='test-kiste')!,s=start(c.chapter)
 expect(current(p,s,c.logic).overlay).toBeUndefined()
 expect(current(p,{...s,flags:['test-auf']},c.logic).overlay?.image).toBe('assets/kiste-offen.png')
})
test('Anzeigebedingung verlangt alles Angegebene',()=>{
 const c=make(),s=start(c.chapter)
 expect(applies({},s,c.logic)).toBe(true)
 expect(applies({moved:'test-klinge'},s,c.logic)).toBe(false)
 expect(applies({scene:'test-raum',inInventory:'test-griff',unless:'test-auf'},s,c.logic)).toBe(true)
 expect(applies({scene:'test-hof',inInventory:'test-griff'},s,c.logic)).toBe(false)
})
test('Gesperrter Ort nennt den Grund, der gerade gilt',()=>{
 const l=logic(),m=l.map[0]!
 m.blocked=[{when:{requires:'test-auf'},text:'Zweiter Grund.'},{when:{},text:'Erster Grund.'}]
 const c=make(l),s=start(c.chapter),place=c.logic.map[0]!
 expect(barred(place,s,c.logic)).toBe('Erster Grund.')
 expect(barred(place,{...s,flags:['test-auf']},c.logic)).toBe('Zweiter Grund.')
 expect(barred({...place,blocked:'Immer.'},s,c.logic)).toBe('Immer.')
 // Ohne leeres `when` am Ende gäbe es Lagen ganz ohne Antwort.
 m.blocked=[{when:{requires:'test-auf'},text:'Nur manchmal.'}]
 expect(()=>make(l)).toThrow(/leeres when/)
})
test('Ausgang ohne Platz bleibt über die Karte begehbar, Rückweg funktioniert',()=>{
 const c=make(),there=play(c,[{verb:'gehen',target:'test-tuer'}])
 expect(there.room).toBe('test-hof')
 expect(play(c,[{verb:'gehen',target:'test-zurueck'}],there).room).toBe('test-raum')
 expect(visibleTargets(start(c.chapter),c.chapter).some(t=>t.id==='test-tuer')).toBe(true)
})
test('ohne Abschluss gilt das Kapitel als Entwurf',()=>{
 const l=logic();delete l.finish
 expect(make(l).draft).toBe(true)
})
test('Textänderung lässt die Geometrie unverändert',()=>{
 const l=logic();l.dialogues[0].text='Anders.'
 expect(make(l).geometry).toEqual(make().geometry)
})
test('Perspektive skaliert nach Fußhöhe',()=>expect(scaleAt(make().geometry.scenes[0]!,150)).toBeCloseTo(.75))

const broken:[string,string,(l:ReturnType<typeof logic>,g:ReturnType<typeof geometry>)=>void][]=[
 ['fremdes Objekt','test-raum/test-fremd',(_,g)=>{g.scenes[0].placements[0].object='test-fremd'}],
 ['versperrter Standpunkt','Standpunkt nicht erreichbar: test-raum/test-kiste',(_,g)=>{g.scenes[0].obstacles=[[[270,90],[280,90],[280,210],[270,210]]]}],
 ['Standpunkt in der Luft','nicht auf begehbarem Boden',(_,g)=>{g.scenes[0].placements[1].stand=[330,20]}],
 ['Gegenstand neben der Ablage','Außerhalb der Ablagefläche test-bank: test-raum/test-klinge',(_,g)=>{g.scenes[0].placements[0].at=[300,80]}],
 ['Gegenstand ohne Platz','Platz fehlt in scene_geometry.json: test-raum/test-klinge',(_,g)=>{g.scenes[0].placements.shift()}],
 ['Zustand ohne Geometrie','Zustand fehlt in scene_geometry.json',(_,g)=>{delete g.scenes[0].placements[1].states}],
 ['reserviertes Wort','Reserviertes Wort',l=>{l.objects[0].id='inventory'}],
 ['Hinweis mit unbekanntem Zustand','hints 1',l=>{l.hints[0].when.requires='test-fremd'}],
 ['unbekannter Sprecher','Figur fehlt: test-niemand',l=>{l.dialogues[0].speaker='test-niemand'}],
 ['Gegenstand ohne Icon','item braucht icon',l=>{delete l.objects[0].icon}]
]
test.each(broken)('erkennt: %s',(_,message,damage)=>{
 const l=logic(),g=geometry();damage(l,g)
 expect(()=>make(l,g)).toThrow(message)
})
test('fehlende Bilder werden gemeldet',()=>expect(()=>make(logic(),geometry(),()=>false)).toThrow('Bild'))

test('Spielstand: laden, unlesbaren behalten, alten übernehmen',()=>{
 const c=make(),s=play(c,[{verb:'nehmen',target:'test-klinge'}]),key=storeKey(c.logic.id)
 expect(open(k=>k===key?save(s):null,c)).toMatchObject({state:s,fresh:false,safe:true})
 expect(open(k=>k===key?'kaputt':null,c)).toMatchObject({fresh:true,safe:false})
 const from={key:'alt',chapter:'test-alt',revision:7},l=logic();l.previous=[from]
 const old=JSON.stringify({...s,chapter:'test-alt',revision:7,point:'weg',flags:['test-weg']})
 const next=make(l),taken=open(k=>k==='alt'?old:null,next)
 expect(taken.fresh).toBe(false)
 expect(taken.state).toMatchObject({room:'test-raum',flags:[],locations:{'test-klinge':'inventory'}})
 expect(()=>convert(old,{...from,revision:8},next)).toThrow()
})

test('Doku nennt jede Bedingung, jeden Effekt, jede Aktion und jedes reservierte Wort',()=>{
 const schema=z.toJSONSchema(files) as unknown as {properties:{logic:{properties:Record<string,{items:{properties:Record<string,unknown>}}>}}}
 const rule=schema.properties.logic.properties.rules!.items.properties as {verb:{enum:string[]};effects:{items:{oneOf?:Kind[];anyOf?:Kind[]}}}
 type Kind={properties:{type:{const:string}}}
 const when=(schema.properties.logic.properties.hints!.items.properties.when as {properties:object}).properties
 const kinds=(rule.effects.items.oneOf??rule.effects.items.anyOf)!.map(k=>k.properties.type.const)
 expect(kinds.length).toBe(6)
 const guards=Object.keys(rule).filter(k=>!['verb','effects','target','with'].includes(k))
 for(const word of [...kinds,...rule.verb.enum,...Object.keys(when),...guards,...RESERVED])
  expect(guide,word+' fehlt in docs/KAPITEL_FORMAT.md').toContain('`'+word+'`')
})

test('Engine, Werkzeuge und Tests kennen keine Kapitelinhalte',()=>{
 const own=new Set<string>(),read=(p:string)=>JSON.parse(readFileSync(p,'utf8'))
 for(const c of readdirSync('content/chapters')){
  const l=read(join('content/chapters',c,'chapter_logic.json'))
  own.add(c);for(const v of [...l.scenes,...l.objects,...l.dialogues])own.add(v.id)
  for(const f of [...l.flags,...l.units])own.add(f)
 }
 for(const c of readdirSync('content/characters'))if(existsSync(join('content/characters',c,'character.json')))own.add(c)
 expect(own.size).toBeGreaterThan(20)
 for(const id of own)expect(id.startsWith('test-'),id+' ist für Tests reserviert').toBe(false)
 const found:string[]=[]
 for(const dir of ['packages','tools','tests'])for(const f of readdirSync(dir,{recursive:true}) as string[]){
  if(!/\.(m?ts|mjs|html|css|json)$/.test(f)||/node_modules|(^|\/)(dist|public)\//.test(f))continue
  const code=readFileSync(join(dir,f),'utf8')
  for(const id of own)if(new RegExp(`(['"\`])${id}\\1`).test(code))found.push(dir+'/'+f+': '+id)
 }
 expect(found).toEqual([])
})

test('Wortübungen verweisen auf vorhandene Wörter und brauchen genug davon',()=>{
 const broken=(change:(l:ReturnType<typeof logic>)=>void)=>{const l=logic();change(l);return ()=>make(l)}
 const asks=(l:ReturnType<typeof logic>)=>l.rules.find((r:{effects:{type:string}[]})=>r.effects.at(-1)!.type==='word').effects
 expect(broken(()=>{})).not.toThrow()
 expect(broken(l=>{asks(l).at(-1).en='banana'})).toThrow(/Wort fehlt/)
 expect(broken(l=>{l.words.splice(0,1)})).toThrow(/fünf Wörter/)
 expect(broken(l=>{l.words.push({en:'Box',de:'Karton'})})).toThrow(/Wort doppelt/)
 expect(broken(l=>{l.words.push({en:'chest',de:'Kiste'})})).toThrow(/Bedeutung doppelt/)
 expect(broken(l=>{l.words[0].unit='test-fremd'})).toThrow(/Unit fehlt/)
 expect(broken(l=>{asks(l).push({type:'practice',unit:'test-werkzeug'})})).toThrow(/Mehrere Wortübungen/)
})
test('Ausgänge stehen nie im Bild, Orte wechselt man nur über die Karte',()=>{
 const l=logic();l.rules.push({verb:'öffnen',target:'test-tuer',effects:[{type:'say',dialogue:'test-klick'}]})
 expect(()=>make(l)).toThrow(/Ausgang greift nie/)
 const g=geometry();g.scenes[0].placements.push({object:'test-tuer',hotspot:[[10,10],[60,10],[60,60]],marker:[30,30],stand:g.scenes[0].entries[0].at})
 expect(()=>make(logic(),g)).toThrow(/Ausgang gehört nicht ins Bild/)
 const m=logic();m.map=m.map.filter((x:{scene?:string})=>x.scene!=='test-hof')
 expect(()=>make(m)).toThrow(/fehlt auf der Karte/)
})
