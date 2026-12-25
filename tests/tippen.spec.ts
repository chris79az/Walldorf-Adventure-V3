import {existsSync,readFileSync} from 'node:fs'
import {expect,test} from '@playwright/test'
import {explore} from '../packages/adventure-core/solver.ts'
import {inventory,resolveCommand,start,visibleTargets,type Action,type State} from '../packages/adventure-core/index.ts'
import {applies,current} from '../packages/schema/v2.ts'
import {aimed,FINGER} from '../packages/geometry/tap.ts'
import {inside,type Point} from '../packages/geometry/path.ts'
import {currentQuestion,spelled,units} from '../packages/vocab-core/index.ts'
import {chapters,Player,styled} from './spieler.ts'

const lessons=units(existsSync('content/privat/schulwoerter.json')?JSON.parse(readFileSync('content/privat/schulwoerter.json','utf8')):[])
const TAPS=Number(process.env.TIPPS??1500)
const series=(JSON.parse(readFileSync('content/start.json','utf8')) as {kapitel:string[]}).kapitel.map(id=>chapters.find(c=>c.logic.id===id)!)
test('Kapitelwahl: jedes Kapitel behält seinen Stand, vom Abschluss geht es weiter',async({page})=>{
 for(const [i,c] of series.entries()){
  const p=new Player(page,c),done=explore(c.chapter,50000).states.find(s=>s.finished)!,next=series[i+1]
  await p.open(done);await expect(page.locator('dialog h2')).toHaveText('Geschafft!')
  await expect(page.locator('dialog')).toContainText(c.logic.progress.total+'/'+c.logic.progress.total)
  expect(await page.locator('dialog button').allTextContents()).toEqual([...next?['Weiter: '+next.logic.title]:[],'Von vorn spielen','Umsehen'])
  if(next){
   await p.tap('dialog button','Weiter: '+next.logic.title);await expect(page.locator('#title')).toHaveText(next.logic.title);await p.ready()
   await expect(page.locator('#progress')).toHaveText('0/'+next.logic.progress.total)
   // Geschafftes ist in der Auswahl zu erkennen, Angefangenes nicht.
   await p.tap('#chapter');await expect(page.locator('dialog button',{hasText:c.logic.title})).toHaveText(c.logic.title+' · geschafft');await expect(page.locator('dialog button',{hasText:next.logic.title})).toHaveText(next.logic.title+' · hier bist du')
   await p.sane('Kapitelwahl');await p.tap('dialog button',c.logic.title+' · geschafft');await expect(page.locator('#title')).toHaveText(c.logic.title);await p.ready()
   expect((await p.state())!.finished).toBe(true)
   // Die Adresse ohne Angabe öffnet, was zuletzt gespielt wurde.
   await p.closeWindow();await p.tap('#chapter');await p.tap('dialog button',next.logic.title);await expect(page.locator('#title')).toHaveText(next.logic.title);await p.ready()
   await page.goto('/');await p.ready();await expect(page.locator('#title')).toHaveText(next.logic.title)
  }
  expect(p.errors).toEqual([])
 }
})
test('Zurück im Browser führt ins Kapitel davor, auch von der Startadresse aus',async({page})=>{
 const [a,b]=series,p=new Player(page,a!)
 await page.goto('/');await p.ready();await expect(page.locator('#title')).toHaveText(a!.logic.title)
 await p.tap('#chapter');await p.tap('dialog button',b!.logic.title);await expect(page.locator('#title')).toHaveText(b!.logic.title);await p.ready()
 await page.goBack();await expect(page.locator('#title')).toHaveText(a!.logic.title);await p.ready()
 await page.goForward();await expect(page.locator('#title')).toHaveText(b!.logic.title)
 expect(p.errors).toEqual([])
})
test('jeder Kapitelname ist oben ganz zu lesen',async({page})=>{
 test.skip(!styled,'braucht die echte Schrift')
 for(const c of chapters)for(const [width,height] of [[320,568],[375,553],[390,844],[430,932],[844,390],[1366,768]] as const){
  await page.setViewportSize({width,height});const p=new Player(page,c);await p.open();await p.sane(c.logic.id+' '+width+'x'+height)
 }
})
// Beim ersten Versuch bricht das Bild ab, beim zweiten kommt es spät.
test('langsame Leitung: der alte Ort bleibt stehen, bis der neue vollständig da ist',async({page})=>{
 const c=series.find(c=>c.logic.scenes.length>1)!,p=new Player(page,c),e=explore(c.chapter,50000)
 const s=e.states.find(s=>!s.finished&&s.dialogue===null&&c.logic.scenes.find(r=>r.id===s.room)!.exits.some(x=>visibleTargets(s,c.chapter).some(t=>t.id===x.object)))!
 const exit=c.logic.scenes.find(r=>r.id===s.room)!.exits.find(x=>visibleTargets(s,c.chapter).some(t=>t.id===x.object))!
 const stem=c.geometry.scenes.find(g=>g.id===exit.to)!.background.split('/').at(-1)!.split('.')[0]!
 let tries=0
 await page.route(u=>u.pathname.split('/').at(-1)!.startsWith(stem+'-'),async route=>{if(!tries++)return route.abort();await new Promise(done=>setTimeout(done,9000));await route.continue()})
 const name=(id:string)=>c.logic.scenes.find(r=>r.id===id)!.name
 await p.open(s);tries=0;await page.reload();await p.ready()
 await p.command({verb:'gehen',target:exit.object},s)
 await expect(page.locator('#intention')).toHaveText(name(exit.to)+' wird geladen …',{timeout:9000});await expect(page.locator('#stage')).toHaveAttribute('aria-label',name(s.room))
 await expect(page.locator('#stage')).toHaveAttribute('aria-label',name(exit.to),{timeout:20000});expect(tries).toBeGreaterThan(1);expect(p.errors).toEqual([])
})
for(const c of chapters)test.describe(c.logic.id,()=>{
 const e=explore(c.chapter,50000),begin=start(c.chapter)
 const ways=[{name:'kürzester Weg',goal:e.goals[0]!},...(c.logic.solutions??[]).map(w=>({name:w.name,
  goal:e.goals.find(g=>applies(w.when,e.states[g]!,c.logic)&&c.logic.solutions!.every(o=>o===w||!applies(o.when,e.states[g]!,c.logic)))!}))]

 ways.forEach((w,n)=>test('durchspielen · '+w.name,async({page})=>{
  const p=new Player(page,c);await p.open()
  await p.sane('Start')
  await p.play(e.trace(w.goal),begin,n%2===0)
  // Der Abschluss kommt von selbst.
  await expect(page.locator('dialog h2')).toHaveText('Geschafft!',{timeout:15000})
  const xp=(await p.learned())?.xp??0
  if(n%2)expect(xp).toBe(0)
  await expect(page.locator('dialog')).toContainText(xp+' XP')
  if(n===0){
   // Umsehen: Objekte antworten weiter, das Fenster drängt sich nicht wieder vor, der Stand bleibt.
   const end=await p.state(),here=c.geometry.scenes.find(g=>g.id===end!.room)!.placements.map(q=>q.object)
   await p.tap('dialog button','Umsehen')
   const thing=c.logic.objects.find(o=>here.includes(o.id)&&o.type==='scenery'&&!o.visibleIf)??c.logic.objects.find(o=>here.includes(o.id)&&o.type==='figure')!
   await p.object(thing.id)
   await expect(page.locator('#line')).toBeVisible();await expect(page.locator('dialog')).toBeHidden()
   expect((await p.state())!.flags).toEqual(end!.flags)
   await p.restart()
  }else{
   // Nie ohne Rückfrage: Abbrechen lässt alles, wie es ist.
   await p.tap('dialog button','Von vorn spielen');await p.tap('dialog button','Abbrechen');expect((await p.state())!.finished).toBe(true)
   await p.restart()
  }
  await expect.poll(async()=>{const s=(await p.state())!;return {room:s.room,flags:s.flags,bag:inventory(s)}})
   .toEqual({room:begin.room,flags:[],bag:inventory(begin)})
  await expect(page.locator('#xp')).toHaveText(String(xp))
 }))

 test('jeder Ort ist über die Karte erreichbar, im Bild gibt es keine Ausgänge',async({page})=>{
  const p=new Player(page,c),key='walldorf.v3.'+c.logic.id
  for(const r of c.logic.scenes)for(const x of r.exits){
   const need=c.logic.objects.find(o=>o.id===x.object)!.visibleIf
   const s=e.states.find(s=>s.room===r.id&&!s.finished&&s.dialogue===null&&(!need||s.flags.includes(need)))!
   await p.open(s);expect(await page.locator(`#zones [data-object="${x.object}"]`).count()).toBe(0)
   const spot=c.logic.map.findIndex(m=>m.scene===x.to)
   await p.tap('#tabs button','Karte');await p.tap('#tray button',c.logic.map[spot]!.name)
   await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)!).room,key),{message:r.id+' → '+x.to}).toBe(x.to)
   await expect(page.locator('#place')).toHaveText(`Ort ${spot+1} / ${c.logic.map.length}`)
  }
  expect(p.errors).toEqual([])
 })

 test('freiwillig üben: starten, aufhören, weitermachen, Punkte nur einmal am Tag',async({page})=>{
  const p=new Player(page,c),dialog=page.locator('dialog')
  // Ohne die privaten Schulwörter, etwa auf GitHub, braucht es eine Lage, in der die Geschichte schon drei Wörter kennt.
  const known=(s:State)=>c.logic.words.filter(w=>!w.when||applies(w.when,s,c.logic)).length
  await p.open(e.states.find(s=>!s.finished&&s.dialogue===null&&s.turn>0&&known(s)>2)!)
  const train=async()=>{await p.tap('#tabs button','Vokabeln');await p.tap('#tray .start');await expect(dialog).toContainText(/Wort 1 von \d/)}
  await train();await p.answerWord(true);await p.tap('dialog button','Aufhören')
  await expect(dialog).toBeHidden();await expect(page.locator('#xp')).toHaveText('10')
  expect((await p.learned())!.runs[c.logic.id]!.queue).toEqual([])
  await train();await page.reload();await p.ready();await expect(dialog).toContainText(/Wort 1 von \d/)
  await page.keyboard.press('Escape');await expect(dialog).toBeHidden()
  await train();await p.exercise(true);await expect(dialog).toBeHidden()
  const l=(await p.learned())!;expect(l.xp).toBe(10*Object.values(l.words).filter(w=>w.ok).length)
  // Die Übung der Geschichte bleibt davon unberührt.
  expect(l.runs[c.logic.id]?.asked??[]).toEqual([])
  // Mitten zwischen Antwort und „Nächstes Wort“ kommt der Testspieler genauso weiter wie ein Mensch.
  await train();await p.answerWord(true);await p.exercise(true);await expect(dialog).toBeHidden()
  expect(p.errors).toEqual([])
 })

 test('Wort legen: zurücknehmen, falsch und richtig, passt auf jedes Handy, auch mit Tastatur',async({page})=>{
  const p=new Player(page,c),dialog=page.locator('dialog'),slots=page.locator('dialog .slots button'),check=page.locator('dialog button',{hasText:'Prüfen'})
  const s=e.states.find(s=>!s.finished&&s.dialogue===null&&s.turn>0)!,W=[['station','Bahnhof'],['shopping list','Einkaufszettel'],['tree','Baum'],['make-up','Schminke'],['main course','Hauptgericht']]
  // Fünf Wörter, die gestern richtig waren. So stehen sie nach dem Mischen im Speicher.
  const laid=(en:string,de:string)=>({en,de,options:[en,'x'],letters:spelled(en).reverse()})
  const deal=async(free:boolean)=>{
   await p.open(s)
   await page.evaluate(([k,v])=>localStorage.setItem(k!,v!),['walldorf.v3-lernen',JSON.stringify({version:1,xp:0,paid:{},words:{},runs:{[c.logic.id]:{asked:[],
    queue:[{kind:'practice',unit:'',answers:[],...(free?{free:true}:{}),questions:W.map(([en,de])=>laid(en!,de!))}]}}})])
   await page.reload();await p.ready();if(!await dialog.isVisible())await p.tap('#line')
   await expect(dialog).toContainText('Wort 1 von 5')
  }
  for(const [width,height] of [[320,568],[390,664],[844,390]] as const){
   await page.setViewportSize({width,height});await deal(false)
   for(let n=0;n<5;n++){
    await expect(check).toBeDisabled()
    const q=currentQuestion((await p.learned())!,c.logic.id)!
    await p.lay(q,n!==1,false)
    // Alle Felder eines Wortes stehen in einer Zeile, nichts läuft aus dem Fenster.
    expect(await page.evaluate(()=>[...document.querySelectorAll('.slots span')].every(g=>new Set([...g.children].map(b=>Math.round(b.getBoundingClientRect().bottom))).size<3&&g.getBoundingClientRect().right<=document.querySelector('dialog')!.getBoundingClientRect().right))).toBe(true)
    await p.sane(width+'×'+height+' · '+q.en)
    // Ein gelegter Buchstabe geht zurück. Dann fehlt er, und geprüft wird noch nicht.
    if(n===0){
     const c0=(await slots.first().textContent())!
     await slots.first().tap();await expect(slots.first()).toHaveText('');await expect(check).toBeDisabled()
     await p.tap('dialog .letters button:not(:disabled)',c0);await expect(check).toBeEnabled()
    }
    // Ein Doppeltipp auf „Prüfen“ drückt die Lösung nicht weg.
    const b=(await check.boundingBox())!;for(let i=0;i<2;i++)await p.tapAt(b.x+b.width/2,b.y+b.height/2)
    await expect(page.locator('.verdict')).toContainText(n!==1?'Richtig!':'Leider nicht.');await expect(page.locator('.verdict')).toContainText(q.en)
    await expect(page.locator('.slots .wrong')).toHaveCount(n!==1?0:2);await p.sane(width+'×'+height+' · '+q.en+' geprüft')
    await p.tap('dialog button',n<4?'Nächstes Wort':'Weiterspielen')
   }
   expect((await p.learned())!.xp).toBe(40)
  }
  // Neuladen mitten im Legen: dieselbe Frage, dieselben Buchstaben, noch kein Versuch verbraucht. Dann mit der Tastatur.
  await page.setViewportSize({width:390,height:664});await deal(true)
  const pile=await page.locator('.letters button').allTextContents();await p.tap('.letters button');await page.reload();await p.ready()
  expect(await page.locator('.letters button').allTextContents()).toEqual(pile)
  await page.keyboard.type('statx');await expect(slots).toHaveText(['s','t','a','t','','',''])
  await page.keyboard.press('Backspace');await page.keyboard.type('tion');await expect(check).toBeEnabled()
  await page.keyboard.press('Enter');await expect(page.locator('.verdict')).toContainText('Richtig!')
  expect(p.errors).toEqual([])
 })

 test('Unit wählen: Übersicht, nur Wörter dieser Unit, Wahl und Lernstand bleiben',async({page})=>{
  test.skip(!lessons.length,'Braucht die privaten Schulwörter')
  const p=new Player(page,c),dialog=page.locator('dialog'),unit=lessons[2]!,all=unit.words.map(w=>w.en)
  await p.open(e.states.find(s=>!s.finished&&s.dialogue===null&&s.turn>0)!)
  await p.tap('#tabs button','Vokabeln');await p.tap('#tray .choose')
  await expect(page.locator('.units button')).toHaveCount(lessons.length+2)
  const card=page.locator('.units button',{hasText:unit.name}).first()
  await expect(card).toContainText('0 von '+all.length+' richtig');await card.tap()
  await expect(page.locator('.list p')).toHaveCount(all.length);await expect(page.locator('.list .neu')).toHaveCount(all.length)
  await p.tap('dialog button','Jetzt üben');await expect(dialog).toContainText('Wort 1 von 5 · '+unit.name)
  const seen:string[]=[]
  for(let n=0;n<10;n++){
   const q=(await p.learned())!.runs[c.logic.id]!.queue[0]!;if(q.kind!=='practice')throw Error('keine Übung')
   seen.push(q.questions[q.answers.length]!.en);await p.answerWord(n!==4)
   if(n===4)await p.tap('dialog button','Noch fünf')
  }
  for(const w of seen)expect(all).toContain(w)
  // Das falsche Wort kommt gleich in der nächsten Runde wieder.
  expect(new Set(seen).size).toBe(9);expect(seen.slice(5)).toContain(seen[4])
  await p.tap('dialog button','Weiterspielen');await expect(dialog).toBeHidden()
  await page.reload();await p.ready();await p.tap('#tabs button','Vokabeln')
  await expect(page.locator('#tray .start')).toContainText(unit.name);await expect(page.locator('#tray .choose')).toContainText('9 von '+all.length+' richtig')
  await p.tap('#tray .choose');await card.tap();await expect(page.locator('.list .richtig')).toHaveCount(9)
  await p.tap('dialog button','Zurück');await expect(page.locator('.units')).toBeVisible()
  await page.locator('.units button',{hasText:'Gemischt'}).tap();await expect(dialog).toContainText('Wort 1 von 5');await p.tap('dialog button','Aufhören')
  await expect(page.locator('#tray .start')).toContainText('Gemischt')
  expect(p.errors).toEqual([])
 })

 test('steht die Figur vor einem Ziel, verdeckt sie auch dessen Zeichen',async({page})=>{
  const p=new Player(page,c)
  let checked=0
  for(const room of c.logic.scenes)for(const s of [e.states.find(s=>s.room===room.id&&!s.finished&&s.dialogue===null&&s.turn>0),e.states.findLast(s=>s.room===room.id&&!s.finished&&s.dialogue===null)])if(s){
   const ids=visibleTargets(s,c.chapter).map(t=>t.id).filter(id=>c.geometry.scenes.find(g=>g.id===s.room)!.placements.some(q=>q.object===id)&&c.logic.objects.find(o=>o.id===id)!.type!=='figure')
   for(const id of ids){
    await p.open(s);await p.object(id);await expect(page.locator('#line')).toBeVisible();checked++
    const wrong=await page.evaluate(()=>{
     const a=document.querySelector('#actor')!.getBoundingClientRect(),mid=a.left+a.width/2
     return [...document.querySelectorAll('#zones [data-object]')].filter(g=>{
      const sign=g.querySelector<SVGElement>('.sign')!,r=sign.querySelector('use')!.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2
      return sign.getAttribute('visibility')!=='hidden'&&g.querySelector('polygon')!.getBoundingClientRect().bottom<a.bottom-8&&Math.abs(x-mid)<a.width*.3&&y>a.top&&y<a.bottom
     }).map(g=>g.getAttribute('data-object'))
    })
    expect(wrong,s.room+' vor '+id).toEqual([])
   }
  }
  expect(checked).toBeGreaterThan(0);expect(p.errors).toEqual([])
 })

 test('ein Finger genügt: knapp daneben trifft kleine Dinge, eine Person antippen heißt reden',async({page})=>{
  const p=new Player(page,c),answer=(s:State,a:Action)=>{const r=resolveCommand(s,c.chapter,a);return r.ok?r.events.flatMap(e=>e.type==='say'?[e.text]:[]).at(-1)!:r.reason}
  const seen=new Set<string>()
  for(const s of e.states.filter(s=>!s.finished&&s.dialogue===null))for(const t of visibleTargets(s,c.chapter)){
   const o=c.logic.objects.find(o=>o.id===t.id)!,place=c.geometry.scenes.find(g=>g.id===s.room)!.placements.find(q=>q.object===t.id)
   if(!place||seen.has(t.id))continue
   seen.add(t.id);await p.open(s)
   // Ein Punkt knapp außerhalb, an dem nach der gemeinsamen Regel dieses Ziel gemeint ist
   const [k,dx,dy]=await page.evaluate(()=>{const m=document.querySelector<SVGSVGElement>('#stage')!.getScreenCTM()!;return [m.a,m.e,m.f]}) as [number,number,number]
   const spots=c.geometry.scenes.find(g=>g.id===s.room)!.placements.filter(q=>visibleTargets(s,c.chapter).some(v=>v.id===q.object)).map(q=>({id:q.object,polygon:current(q,s,c.logic).hotspot as Point[]}))
   const mine=spots.find(q=>q.id===t.id)!.polygon,xs=mine.map(q=>q[0]),ys=mine.map(q=>q[1]),l=Math.min(...xs),r=Math.max(...xs),u=Math.min(...ys),b=Math.max(...ys)
   const tiny=(r-l)*k<FINGER&&(b-u)*k<FINGER,off=5/k
   const beside=([[(l+r)/2,b+off],[l-off,(u+b)/2],[r+off,(u+b)/2],[(l+r)/2,u-off]] as Point[]).find(q=>!spots.some(v=>inside(q,v.polygon))&&aimed(q,spots,k)===t.id)
   if(o.type==='figure'){
    if(await page.locator('#line').isVisible())await page.locator('#line').tap()
    // Die Anzeige sagt vorher, was der Tipp auslöst, auch wenn nur die Maus darauf zeigt.
    const point=(word:string)=>page.evaluate(id=>document.querySelector(`#zones [data-object="${id}"]`)!.dispatchEvent(new PointerEvent('pointerenter',{pointerType:'mouse'})),t.id)
     .then(()=>expect(page.locator('#intention'),t.id).toHaveText(word+' '+o.name))
    await point('Reden');await p.tap('#actions button','Ansehen');await point('Ansehen');await p.open(s)
    await p.object(t.id);await expect(page.locator('#line span'),t.id).toHaveText(answer(s,{verb:'reden',target:t.id}))
    await p.open(s);await p.tap('#actions button','Ansehen');await p.object(t.id);await expect(page.locator('#line span'),t.id+' selbst angesehen').toHaveText(answer(s,{verb:'ansehen',target:t.id}))
   }else if(tiny&&beside){
    if(await page.locator('#line').isVisible())await page.locator('#line').tap()
    await page.locator('#line').tap({timeout:300}).catch(()=>{})
    await p.tapAt(beside[0]*k+dx,beside[1]*k+dy);await expect(page.locator('#line span'),t.id+' knapp daneben').toHaveText(answer(s,{verb:'ansehen',target:t.id}))
   }
  }
  expect(p.errors).toEqual([])
 })

 for(const motion of ['reduce','no-preference'] as const)test('Hinweise-Knopf reagiert bei jedem Druck sichtbar · Bewegung '+motion,async({page})=>{
  await page.emulateMedia({reducedMotion:motion})
  const p=new Player(page,c),talking=e.states.find(s=>s.dialogue!==null&&!s.finished)
  for(const s of [e.states.find(s=>s.turn>0&&s.dialogue===null&&!s.finished)!,...talking?[talking]:[],e.states.find(s=>s.finished)!]){
   await p.open(s);await p.closeWindow();await page.waitForTimeout(700)
   // Zählt, was wirklich auf dem Bildschirm aufblendet. Derselbe Satz ohne Aufblenden sah aus wie keine Reaktion.
   await page.evaluate(()=>{const w=window as unknown as {seen:string[]};w.seen=[];document.addEventListener('animationstart',a=>w.seen.push(a.animationName+' '+(a.target as Element).id))})
   for(let n=1;n<4;n++){
    await p.tap('footer button','Hinweise');await page.waitForTimeout(700)
    const seen=await page.evaluate(()=>(window as unknown as {seen:string[]}).seen.filter(x=>x.startsWith('appear')))
    if(s.dialogue===null){
     expect(seen.filter(x=>x==='appear line')).toHaveLength(n)
     await expect(page.locator('#line b')).toHaveText('HINWEIS');await expect(page.locator('#line span')).toHaveText(c.logic.hints.find(h=>applies(h.when,s,c.logic))!.text)
    }else{
     expect(seen.filter(x=>x==='appear line')).toHaveLength(n)
     await expect(page.locator('#line b')).toHaveText('HINWEIS');await expect(page.locator('#line span')).toContainText('Antwort')
    }
    await p.sane('Hinweis')
   }
  }
 })

 test('alle Texte passen auf kleine und große Handys',async({page})=>{
  test.skip(!styled,'Braucht die Schrift aus dem ersten Repo')
  const p=new Player(page,c),texts=[...new Set([...c.logic.dialogues.map(d=>d.text),...c.logic.hints.map(h=>h.text),
   ...c.logic.objects.flatMap(o=>Object.values(o.answers??{})),...c.logic.rules.flatMap(r=>r.blocked??[]),...c.logic.map.flatMap(m=>typeof m.blocked==='string'?m.blocked:m.blocked.map(b=>b.text))])]
  for(const [width,height] of [[375,553],[390,664],[430,800]] as const){
   await page.setViewportSize({width,height});await p.open()
   for(const t of texts){
    await page.evaluate(t=>{document.querySelector('#line span')!.textContent=t},t)
    await p.sane(width+'×'+height+' · '+t)
   }
   await p.tap('#tabs button','Vokabeln');await p.sane(width+'×'+height+' · Vokabeln')
   await p.tap('#tray .choose');await p.sane(width+'×'+height+' · Units');await p.closeWindow()
  }
 })

 const practises=[...c.logic.rules,...c.logic.dialogues.flatMap(d=>d.choices??[])].some(r=>r.effects.some(x=>x.type==='practice'))
 test('„Kurz üben“ übersteht Neuladen, Zurück und einen zweiten Tab',async({page,context})=>{
  test.skip(!practises,'Dieses Kapitel hat keine Übung')
  const p=new Player(page,c);await p.open()
  let s:State=begin
  const open=async()=>(await p.learned())?.runs[c.logic.id]?.queue[0]?.kind==='practice'
  const path=e.trace(e.goals[0]!)
  while(!await open()&&path.length){
   const cmd=path.shift()!,r=resolveCommand(s,c.chapter,cmd)
   if('verb' in cmd&&cmd.verb==='gehen'&&r.state.room===s.room){s=r.state;continue}
   await p.command(cmd,s);s=r.state
   await expect.poll(async()=>(await p.state())?.turn).toBeGreaterThan(0)
   await expect.poll(async()=>{const now=await p.state();return now&&[now.room,now.dialogue,[...now.flags].sort(),now.locations]}).toEqual([s.room,s.dialogue,[...s.flags].sort(),s.locations])
   if(!await open())await p.exercise()
  }
  expect(await open()).toBe(true)
  const before=(await p.learned())!.xp
  await p.answerWord(true);await p.tap('dialog button','Nächstes Wort');await p.answerWord(false)
  await page.reload();await p.ready()
  await expect(page.locator('dialog')).toContainText('Wort 3 von 5')
  await page.goto('about:blank');await page.goBack();await p.ready()
  await expect(page.locator('dialog')).toContainText('Wort 3 von 5')
  // Wegdrücken geht nicht
  for(let i=0;i<4;i++)await page.keyboard.press('Escape')
  await expect(page.locator('dialog')).toContainText('Wort 3 von 5')
  // Zweiter Tab: dieselbe Frage bringt nur einmal Punkte.
  const other=new Player(await context.newPage(),c);await other.open()
  await expect(other.page.locator('dialog')).toContainText('Wort 3 von 5')
  await p.answerWord(true)
  await expect(other.page.locator('dialog')).toContainText('Wort 4 von 5')
  await other.answerWord(true)
  await expect(page.locator('dialog')).toContainText('Wort 5 von 5')
  await p.answerWord(true)
  expect((await p.learned())!.xp-before).toBe(40)
  await p.tap('dialog button','Weiterspielen')
  // War das der letzte Schritt, steht sofort der Abschluss da. Sonst geht es im Bild weiter.
  if((await p.state())!.finished)await expect(page.locator('dialog h2')).toHaveText('Geschafft!')
  else await expect(page.locator('dialog')).toBeHidden()
  expect([...p.errors,...other.errors]).toEqual([])
 })

 test('nichts wirkt eingefroren: jeder Tipp bekommt eine Antwort und geht nicht verloren',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'})
  const p=new Player(page,c),line=page.locator('#line span'),free=e.states.filter(s=>!s.finished&&s.dialogue===null)
  const things=(s:State)=>visibleTargets(s,c.chapter).filter(t=>c.geometry.scenes.find(g=>g.id===s.room)!.placements.some(q=>q.object===t.id)&&c.logic.objects.find(o=>o.id===t.id)!.type!=='figure')
  const look=(s:State,id:string)=>{const r=resolveCommand(s,c.chapter,{verb:'ansehen',target:id});return r.ok?r.events.flatMap(x=>x.type==='say'?[x.text]:[]).at(-1)!:r.reason}
  const causing=(type:string)=>{for(const s of free)for(const r of c.logic.rules){
   const cmd={verb:r.verb,target:r.target,...r.with?{with:r.with}:{}} as Action
   if(['nehmen','reden'].includes(r.verb)&&visibleTargets(s,c.chapter).some(t=>t.id===r.target)){const next=resolveCommand(s,c.chapter,cmd);if(next.ok&&!next.state.finished&&next.state.dialogue===null&&next.events.some(x=>x.type===type))return {s,cmd,next:next.state}}
  }}
  // Mitten im Gespräch: Die Figur sagt, dass jemand wartet. Danach steht die Frage wieder da.
  const talk=e.states.find(s=>s.dialogue!==null&&!s.finished&&things(s).length)
  if(talk){
   await p.open(talk);await p.object(things(talk)[0]!.id);await expect(line).toContainText('Antwort')
   await page.locator('#line').tap();await expect(line).toHaveText(c.logic.dialogues.find(d=>d.id===talk.dialogue)!.text)
   // Der Text bleibt stehen, solange die Antwort fehlt, auch beim Tipp auf den Text oder auf „Sprechblase“.
   for(const knob of ['#line','#talk','#talk']){await page.locator(knob).tap();await expect(page.locator('#line')).toBeVisible();await expect(page.locator('#talk')).toHaveAttribute('aria-pressed','true')}
   // Gleich nach dem Gespräch sind die vier Knöpfe bereit.
   const at=await page.evaluate(()=>[...document.querySelectorAll('.menu button')].filter(b=>['Gespräch beenden','Nehmen'].includes(b.textContent!)).map(b=>{const r=b.getBoundingClientRect();return [b.textContent,r.x+r.width/2,r.y+r.height/2]})) as [string,number,number][]
   for(const name of ['Gespräch beenden','Nehmen']){const [,x,y]=at.find(a=>a[0]===name)!;await p.tapAt(x,y)}
   await expect(page.locator('#actions .active')).toHaveText('Nehmen')
  }
  // Wer unterwegs schon den nächsten Knopf drückt, bekommt die Antwort trotzdem, und der Knopf bleibt gewählt.
  const s=free.find(s=>things(s).length&&s.turn>0)!,far=things(s).at(-1)!.id
  await p.open(s);await page.locator('#line').tap();await p.object(far);await p.tap('#actions button','Reden')
  await expect(line).toHaveText(look(s,far),{timeout:12000});await expect(page.locator('#line')).toBeVisible();await expect(page.locator('#actions .active')).toHaveText('Reden')
  // Aktion gewählt und weit neben alles getippt: Die Figur fragt nach, der Knopf bleibt gewählt.
  await p.open(s);await page.locator('#line').tap();await p.tap('#actions button','Nehmen')
  const empty=await page.evaluate(()=>{
   // Nur im Bild, nicht auf dem Rand daneben.
   const stage=document.querySelector<SVGSVGElement>('#stage')!,m=stage.getScreenCTM()!,v=stage.viewBox.baseVal,b={x:m.e,y:m.f,width:v.width*m.a,height:v.height*m.d},zones=[...document.querySelectorAll('#zones [data-object]')].map(z=>z.getBoundingClientRect()),out:number[][]=[]
   for(let i=1;i<30;i++)for(let j=1;j<30;j++){
    const x=b.x+b.width*i/30,y=b.y+b.height*j/30,free=Math.min(...zones.map(z=>Math.hypot(Math.max(z.left-x,0,x-z.right),Math.max(z.top-y,0,y-z.bottom))))
    if(document.elementFromPoint(x,y)?.closest('#stage'))out.push([x,y,free])
   }
   return out.sort((a,b)=>b[2]!-a[2]!)[0]!
  })
  if(empty[2]!>34){await p.tapAt(empty[0]!,empty[1]!);await expect(line).toHaveText('Was soll ich nehmen?');await expect(page.locator('#actions .active')).toHaveText('Nehmen')}
  // „Kurz üben“ schiebt sich davor, danach geschieht genau das, was angetippt war.
  const drill=causing('practice'),after=drill&&things(drill.next)[0]
  if(drill&&after){
   await p.open(drill.s);await p.command(drill.cmd,drill.s);await expect.poll(async()=>(await p.state())!.flags.join()).toBe(drill.next.flags.join())
   await expect(page.locator('#line')).toHaveClass(/more/);await p.object(after.id);await expect(page.locator('dialog.practice')).toBeVisible()
   await p.exercise();await expect(line).toHaveText(look(drill.next,after.id),{timeout:12000})
   // Auch wenn mitten in der Übung neu geladen wird.
   await p.open(drill.s);await p.command(drill.cmd,drill.s);await expect.poll(async()=>(await p.state())!.flags.join()).toBe(drill.next.flags.join())
   await p.object(after.id);await expect(page.locator('dialog.practice')).toBeVisible();await p.answerWord(true)
   await page.reload();await p.ready();await p.exercise();await expect(line).toHaveText(look(drill.next,after.id),{timeout:12000})
  }
  // Neu geladen bei offener Wortfrage: Der Satz passt zu dem, was darunter steht.
  const word=causing('word')
  if(word){
   await p.open(word.s);await p.command(word.cmd,word.s);await expect(page.locator('#tray.quiz')).toBeVisible({timeout:12000})
   await page.reload();await p.ready();await expect(line).toContainText('Erst noch das Wort')
   // Nach dem Laden gab es keinen Doppeltipp, die Antworten reagieren sofort.
   expect(await page.locator('.still').count()).toBe(0)
  }
  // Abschluss: „weiter“ steht sofort da. Nach „Umsehen“ führt ein Knopf zurück, auch nach dem Reden.
  const last=e.trace(e.goals[0]!).at(-1)!,before=e.states.find(s=>!s.finished&&resolveCommand(s,c.chapter,last).state.finished)!
  await p.open(before);await p.command(last,before);await expect.poll(async()=>(await p.state())!.finished,{timeout:12000}).toBe(true);await p.exercise()
  // Nach einer Übung ganz am Ende öffnet sich der Abschluss von selbst, sonst steht „weiter“ da. Eins von beiden sofort.
  await expect(page.locator('dialog[open],#line.more').first()).toBeVisible({timeout:1000})
  if(!await page.locator('dialog[open]').isVisible())await page.locator('#line').tap()
  await expect(page.locator('dialog h2')).toHaveText('Geschafft!',{timeout:1000})
  await p.tap('dialog button','Umsehen');await p.tap('#tray .next')
  const follow=series[series.indexOf(c)+1]
  if(series.includes(c)&&follow){await expect(page.locator('#title')).toHaveText(follow.logic.title);await p.ready()}
  else{await expect(page.locator('dialog h2')).toHaveText('Geschafft!');if(series.includes(c))await expect(page.locator('dialog p')).toContainText('das letzte Kapitel')}
  expect(p.errors).toEqual([])
 })

 test('Computer und quer gehalten: alles im Fenster, nichts abgeschnitten',async({page})=>{
  const p=new Player(page,c),states=[...c.logic.scenes.map(r=>e.states.findLast(s=>s.room===r.id&&!s.finished&&s.dialogue===null)),e.states.find(s=>s.dialogue!==null&&!s.finished)]
  for(const [width,height] of [[1920,1080],[1440,900],[1366,768],[1024,768],[844,390]] as const){
   await page.setViewportSize({width,height})
   for(const s of states)if(s){
    await p.open(s);await p.sane(width+'×'+height+' · '+s.room)
    const out=await page.evaluate(()=>['header','#stage','.speech','.menu','footer'].filter(q=>{const r=document.querySelector(q)!.getBoundingClientRect();return r.top<-1||r.left<-1||r.bottom>innerHeight+1||r.right>innerWidth+1}))
    expect(out,width+'×'+height+' · '+s.room+' ragt hinaus').toEqual([])
    if(s.dialogue===null&&styled){await p.tap('#tabs button','Vokabeln');await p.sane(width+'×'+height+' · Vokabeln');await p.tap('#tray .choose');await p.sane(width+'×'+height+' · Units');await p.closeWindow()}
   }
  }
  expect(p.errors).toEqual([])
 })

 test('neuer Tipp unterwegs ersetzt das alte Ziel',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'})
  const p=new Player(page,c);await p.open()
  const g=c.geometry.scenes.find(g=>g.id===begin.room)!,from=g.entries[0]!.at
  const far=g.placements.filter(q=>c.logic.objects.find(o=>o.id===q.object)!.type!=='exit'&&!c.logic.objects.find(o=>o.id===q.object)!.visibleIf)
   .sort((a,b)=>Math.hypot(b.stand[0]-from[0],b.stand[1]-from[1])-Math.hypot(a.stand[0]-from[0],a.stand[1]-from[1]))[0]!
  await page.locator('#line').tap();await page.locator('#line').tap({timeout:500}).catch(()=>{})
  await p.object(far.object);await page.waitForTimeout(120)
  const back=await page.evaluate(at=>{
   const s=document.querySelector<SVGSVGElement>('#stage')!,q=new DOMPoint(at[0]!,at[1]!).matrixTransform(s.getScreenCTM()!)
   for(const dx of [0,15,30,45,-15,-30])if(!document.elementFromPoint(q.x+dx,q.y+4)?.closest('#zones g'))return [q.x+dx,q.y+4]
   return [q.x,q.y]
  },from)
  await p.tapAt(back[0]!,back[1]!)
  await page.waitForTimeout(3500)
  await expect(page.locator('#line'),'die alte Aktion darf nicht mehr ausgeführt werden').toBeHidden()
  // Ohne Umlenken kommt die Antwort.
  await p.object(far.object);await expect(page.locator('#line')).toBeVisible({timeout:12000})
 })

 // Der zweite Durchgang läuft mit echter Laufbewegung.
 for(const seed of [1,2])test('Wildklicker '+seed+' · '+TAPS+' Tipps, danach noch lösbar',async({page})=>{
  if(seed===2)await page.emulateMedia({reducedMotion:'no-preference'})
  let n=seed*7919;const random=()=>(n=(n*16807)%2147483647)/2147483647
  const p=new Player(page,c);await p.open()
  // Ein Sprung ins nächste Kapitel gehört zum Test der Kapitelwahl, nicht hierher.
  await page.route(u=>u.searchParams.has('kapitel')&&u.searchParams.get('kapitel')!==c.logic.id,r=>r.abort('aborted'))
  const {width,height}=page.viewportSize()!;let xp=0
  for(let i=0;i<TAPS;i++){
   // Die Hälfte trifft gezielt Bedienelemente, der Rest geht irgendwohin. Manchmal doppelt, selten Neuladen.
   const spots=random()<.5?await page.evaluate(()=>[...document.querySelectorAll(document.querySelector('dialog[open]')?'dialog button':'button,#zones g[role],#line')]
    .map(e=>e.getBoundingClientRect()).filter(r=>r.width).map(r=>[r.x+r.width/2,r.y+r.height/2])):[]
   const [x,y]=spots.length?spots[Math.floor(random()*spots.length)]!:[random()*width,random()*height]
   if(x!<0||y!<0||x!>width||y!>height)continue
   await p.tapAt(x!,y!);if(random()<.15)await p.tapAt(x!,y!)
   if(random()<.004){await page.reload();await p.ready()}
   if(i%100===99){
    const l=await p.learned(),s=await p.state()
    expect(p.errors).toEqual([]);expect(l?.xp??0).toBeGreaterThanOrEqual(xp);xp=l?.xp??0
    if(s)expect(e.states.some(k=>k.room===s.room&&k.dialogue===s.dialogue&&k.flags.join()===s.flags.join()&&JSON.stringify(k.locations)===JSON.stringify(s.locations)),'Stand nach '+(i+1)+' Tipps ist nach den Regeln möglich').toBe(true)
   }
  }
  // Ohne Neuladen aus diesem Durcheinander heraus zu Ende spielen. Ein Hänger der Oberfläche fällt so auf.
  await page.waitForTimeout(6000)
  await expect.poll(()=>page.evaluate(()=>(document.querySelector('main') as HTMLElement).inert)).toBe(false)
  // Nach einer Übung geht es mit dem weiter, was zuletzt angetippt war. Das kann wieder etwas auslösen.
  for(let i=0;i<3;i++){await p.closeWindow();await p.exercise();await page.waitForTimeout(3500)}
  await p.closeWindow()
  if((await p.state())?.finished)await p.restart()
  p.height=await p.stage()
  const s=(await p.state())??begin
  {
   const rest=explore(c.chapter,50000,s)
   expect(rest.goals.length,'noch lösbar').toBeGreaterThan(0)
   await p.play(rest.trace(rest.goals[0]!),s)
  }
  await expect(page.locator('dialog h2')).toHaveText('Geschafft!',{timeout:20000})
 })
})
