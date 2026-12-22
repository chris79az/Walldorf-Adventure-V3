import {expect,test} from 'vitest'
import {check,markdown,type Input,type Media} from '../packages/check/index.ts'
import {explore} from '../packages/adventure-core/solver.ts'
import {cast,geometry,logic,make} from './fixtures/v2.ts'

const size:Record<string,Media>={'assets/raum.png':{width:800,height:400,alpha:false},'assets/hof.png':{width:800,height:400,alpha:false},
 'assets/kiste-offen.png':{width:120,height:110,alpha:true}}
type Loose=any
type Parts={l:Loose;g:Loose;c:Loose[];images:Record<string,Media|null|undefined>}
function run(damage:(p:Parts)=>void=()=>{},limit?:number){
 const p:Parts={l:logic(),g:geometry(),c:cast(),images:{...size}}
 damage(p)
 const input:Input={logic:p.l,geometry:p.g,characters:p.c,characterImage:()=>({width:80,height:80,alpha:true}),
  image:path=>path in p.images?p.images[path]:{width:80,height:40,alpha:true}}
 return check(input,limit)
}
const rule=(l:Loose,verb:string,target:string)=>l.rules.find((r:Loose)=>r.verb===verb&&r.target===target)
const object=(l:Loose,id:string)=>l.objects.find((o:Loose)=>o.id===id)

test('fehlerfreies Beispiel ist grün und beide verlangten Wege sind belegt',()=>{
 const r=run()
 expect(r.findings).toEqual([]);expect(r.result).toBe('gruen')
 expect(r.solutions.map(s=>s.name)).toEqual(['Kürzester Weg','Selbst gebaut','Chefin hilft'])
 expect(r.solutions[1]!.steps).toContain('Benutzen: Griff mit Klinge')
 expect(r.solutions[2]!.steps).toContain('Antwort „Machst du sie auf?“')
 expect(r.solutions[2]!.steps).not.toContain('Benutzen: Griff mit Klinge')
 expect(r.generic).toContain('Nehmen · Kiste')
})

const red:[string,string,(p:Parts)=>void][]=[
 ['Schreibfehler im Aufbau','Aufbau',({l})=>{l.titel='Falsch'}],
 ['Geometrie mit falschem Typ','Aufbau',({g})=>{g.scenes[0].size='groß'}],
 ['fehlendes Bild','Verweis oder Platzierung',({images})=>{images['assets/klinge.png']=undefined}],
 ['Gegenstand schwebt neben der Ablage','Verweis oder Platzierung',({g})=>{g.scenes[0].placements[0].at=[300,80]}],
 ['Standpunkt versperrt','Verweis oder Platzierung',({g})=>{g.scenes[0].obstacles=[[[270,90],[280,90],[280,210],[270,210]]]}],
 ['Hintergrund verzerrt','Seitenverhältnis',({images})=>{images['assets/raum.png']={width:800,height:500,alpha:false}}],
 ['kein Abschluss','Entwurf',({l})=>{delete l.finish}],
 ['nicht lösbar','Nicht lösbar',({l})=>{rule(l,'öffnen','test-kiste').requires=['test-auf','test-geholfen'];l.dialogues.find((d:Loose)=>d.id==='test-frage').choices.splice(1,1);delete l.solutions}],
 ['verlangter Weg fehlt','Lösungsweg fehlt',({l})=>{l.dialogues.find((d:Loose)=>d.id==='test-frage').choices.splice(1,1)}],
 ['Text für ansehen fehlt','Pflichttext fehlt',({l})=>{delete object(l,'test-kiste').answers}],
 ['Text für ansehen fehlt nur im Inventar','Pflichttext fehlt',({l})=>{delete object(l,'test-dreher').answers}],
 ['Text für reden fehlt','Pflichttext fehlt',({l})=>{l.rules=l.rules.filter((r:Loose)=>r.verb!=='reden');delete l.solutions}],
 ['Sperrgrund fehlt','Sperrgrund fehlt',({l})=>{delete rule(l,'öffnen','test-kiste').blocked}],
 ['stumme Aktion','Keine Rückmeldung',({l})=>{rule(l,'nehmen','test-klinge').effects.pop()}],
 ['Szene nie erreichbar','Unerreichbar',({l})=>{l.scenes[0].exits=[]}],
 ['Antwort nach dem letzten Satz','Gespräch nach dem Abschluss',({l})=>{l.rules.push({verb:'drücken',target:'test-chefin',effects:[{type:'flag',flag:'test-fertig'},{type:'say',dialogue:'test-frage'}]})}],
 ['Objekt erscheint nie','Unerreichbar',({l})=>{l.flags.push('test-nie');object(l,'test-chefin').visibleIf='test-nie';delete l.solutions}]
]
test.each(red)('rot: %s',(_,kind,damage)=>{
 const r=run(damage)
 expect(r.result).toBe('rot')
 expect(r.findings.filter(f=>f.level==='rot').map(f=>f.kind)).toContain(kind)
})

test('Sackgasse mit genauen Schritten dorthin',()=>{
 const r=run(({l})=>{l.rules.unshift({verb:'geben',target:'test-klinge',with:'test-chefin',effects:[
  {type:'move',item:'test-klinge',location:'consumed'},{type:'say',dialogue:'test-nimm'}]})
  l.dialogues.find((d:Loose)=>d.id==='test-frage').choices.splice(1,1);delete l.solutions})
 const f=r.findings.find(f=>f.kind==='Sackgasse')!
 expect(f.steps).toEqual(['Nehmen: Klinge','Geben: Klinge an Chefin'])
 expect(markdown(r)).toContain('2. Geben: Klinge an Chefin')
})
test('Nehmen darf etwas aus einer Kulisse holen, von einem Gegenstand verlangt es weiter den Besitzwechsel',()=>{
 const take=(target:string)=>run(({l})=>{l.rules.push({verb:'nehmen',target,effects:[{type:'say',dialogue:'test-nimm'}]})}).findings.some(f=>f.text.includes('Besitzwechsel fehlt'))
 expect([take('test-kiste'),take('test-griff')]).toEqual([false,true])
})
test('Suchlimit gilt nie als bestanden',()=>{
 const r=run(()=>{},5)
 expect(r.result).toBe('rot');expect(r.findings[0]!.kind).toBe('Suchlimit')
})
test('jeder erreichbare Stand wurde besucht, Speichern bleibt überall gleich',()=>{
 const e=explore(make().chapter)
 expect(e.complete).toBe(true);expect(run().states).toBe(e.states.length)
 expect(e.states.some(s=>s.dialogue!==null)&&e.states.some(s=>s.finished)).toBe(true)
})

const yellow:[string,string,(p:Parts)=>void][]=[
 ['Ziele überlappen','Ziele überlappen',({g})=>{g.scenes[0].placements[1].hotspot=[[215,40],[260,40],[260,120],[215,120]]}],
 ['Zeichen zu nah','Zeichen zu nah',({g})=>{g.scenes[0].placements[1].marker=[232,36]}],
 ['Gegenstand riesig','Größe auffällig',({g})=>{g.scenes[0].placements[0].widthCm=95}],
 ['Figur zu klein','Größe auffällig',({c})=>{c[0].heightCm=40}],
 ['Maßstab der Ablage unpassend','Größe auffällig',({g})=>{g.scenes[0].surfaces[0].pxPerCm=3}],
 ['Gegenstand verdeckt','Verdeckt',({g})=>{g.scenes[0].foreground=[{base:190,polygon:[[100,50],[180,50],[180,99],[100,99]]}]}],
 ['Gegenstand ragt aus dem Bild','Am Bildrand',({g})=>{g.scenes[0].surfaces[0].polygon=[[0,60],[180,60],[180,95],[0,95]];g.scenes[0].placements[0].at=[4,80]}],
 ['Icon nicht freigestellt','Nicht freigestellt',({images})=>{images['assets/griff.png']={width:80,height:40,alpha:false}}],
 ['Zustandsbild verzerrt','Seitenverhältnis',({images})=>{images['assets/kiste-offen.png']={width:200,height:110,alpha:true}}],
 ['Hinweis fehlt','Kein Hinweis',({l})=>{l.hints.pop()}],
 ['Regel verdeckt eine andere','Nie benutzt',({l})=>{l.rules.push({...rule(l,'reden','test-chefin'),inInventory:'test-dreher'})}],
 ['Wortfragen direkt hintereinander','Fragen zu dicht',({l})=>{rule(l,'benutzen','test-dreher').effects.push({type:'word',en:'door'})}],
 ['Fortschritt kann wieder sinken','Fortschritt sinkt',({l})=>{l.progress.steps.push({unless:'test-auf'},{unless:'test-auf'},{unless:'test-auf'});l.progress.total+=3}],
 ['Geschafft, aber die Anzeige ist nicht voll','Fortschritt unvollständig',({l})=>{l.progress.total++}],
 ['Ort ohne Szene auf der Karte','Ort ohne Szene',({l})=>{l.map.push({name:'Test',image:l.map[0].image,blocked:'Zu.'})}],
 ['Zeichen auf dem Gegenstand','Zeichen verdeckt Gegenstand',({g})=>{const p=g.scenes[0].placements.find((p:any)=>p.image);p.marker=[...p.at];p.marker[1]-=5;const [x,y]=p.at;p.hotspot=[[x-20,y-30],[x+20,y-30],[x+20,y],[x-20,y]]}],
 ['Gegenstand muss umständlich angetippt werden','Unnatürliche Aktion',({l})=>{l.rules=l.rules.filter((r:Loose)=>!(r.verb==='benutzen'&&r.target==='test-kiste'))}],
 ['Lesen klappt nur mit Benutzen','Unnatürliche Aktion',({l})=>{l.flags.push('test-gelesen');l.progress.steps.push({requires:'test-gelesen'});l.progress.total++
  l.rules.push({verb:'benutzen',target:'test-griff',with:'test-kiste',effects:[{type:'flag',flag:'test-gelesen'},{type:'say',dialogue:'test-tipp'}]})}],
 ['Übergeben klappt nur mit dem Gegenstand','Unnatürliche Aktion',({l})=>{l.flags.push('test-bekommen');l.progress.steps.push({requires:'test-bekommen'});l.progress.total++
  l.rules.push({verb:'geben',target:'test-griff',with:'test-chefin',effects:[{type:'move',item:'test-griff',location:'consumed'},{type:'flag',flag:'test-bekommen'},{type:'say',dialogue:'test-tipp'}]})}],
 ['Zweimal reden, dazwischen nur einstecken','Gespräch doppelt',({l})=>{l.flags.push('test-eins','test-zwei');l.progress.steps.push({requires:'test-eins'},{requires:'test-zwei'});l.progress.total+=2
  l.rules.unshift({verb:'reden',target:'test-chefin',requires:'test-eins',unless:'test-zwei',inInventory:'test-klinge',effects:[{type:'flag',flag:'test-zwei'},{type:'say',dialogue:'test-tipp'}]},
   {verb:'reden',target:'test-chefin',unless:'test-eins',effects:[{type:'flag',flag:'test-eins'},{type:'say',dialogue:'test-tipp'}]})}],
 ['Person ohne eigenen Satz für Nehmen','Satz für Dinge bei einer Person',({l})=>{delete object(l,'test-chefin').answers.nehmen}],
 ['Offener Zustand reagiert nur am Rand','Reagiert nicht überall',({g})=>{const v=g.scenes[0].placements.find((p:Loose)=>p.object==='test-kiste').states[0];v.hotspot=[[300,40],[360,40],[360,50],[300,50]]}],
 ['Einstecken klappt nur mit Benutzen','Unnatürliche Aktion',({l})=>{object(l,'test-griff').start='none';delete l.solutions;l.progress.steps.push({moved:'test-griff'});l.progress.total++
  l.rules.unshift({verb:'drücken',target:'test-kiste',unless:'test-auf',effects:[{type:'move',item:'test-griff',location:'inventory'},{type:'say',dialogue:'test-nimm'}]})}],
 ['Dialog nie benutzt','Nie benutzt',({l})=>{l.dialogues.push({id:'test-rest',speaker:'test-held',text:'Rest.'})}]
]
test.each(yellow)('gelb: %s',(_,kind,damage)=>{
 const r=run(damage)
 expect(r.findings.map(f=>f.level+' '+f.kind)).toContain('gelb '+kind)
 expect(r.result,JSON.stringify(r.findings)).toBe('gelb')
})
test('Bilder, die erst beim Bauen kommen, werden aufgelistet',()=>{
 const r=run(({images})=>{images['assets/griff.png']=null})
 expect(r.result).toBe('gruen');expect(r.later).toEqual(['assets/griff.png'])
})
