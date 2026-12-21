import {expect,test} from '@playwright/test'
import {explore} from '../packages/adventure-core/solver.ts'
import {inventory,resolveCommand,start,type State} from '../packages/adventure-core/index.ts'
import {applies} from '../packages/schema/v2.ts'
import {chapters,Player,styled} from './spieler.ts'

const TAPS=Number(process.env.TIPPS??1500)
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
  await p.tap('dialog button','Von vorn spielen')
  await expect.poll(async()=>{const s=(await p.state())!;return {room:s.room,flags:s.flags,bag:inventory(s)}})
   .toEqual({room:begin.room,flags:[],bag:inventory(begin)})
  await expect(page.locator('#xp')).toHaveText(String(xp))
 }))

 test('jeder Ausgang funktioniert beim Antippen, mit jeder Aktion',async({page})=>{
  const p=new Player(page,c)
  for(const r of c.logic.scenes)for(const x of r.exits){
   if(!c.geometry.scenes.find(g=>g.id===r.id)!.placements.some(q=>q.object===x.object))continue
   const need=c.logic.objects.find(o=>o.id===x.object)!.visibleIf
   const s=e.states.find(s=>s.room===r.id&&!s.finished&&s.dialogue===null&&(!need||s.flags.includes(need)))!
   for(const verb of ['Nehmen','Ansehen','Reden','Benutzen']){
    await p.open(s);await p.tap('#actions button',verb);await p.object(x.object)
    await expect.poll(async()=>(await p.state())?.room,{message:r.id+' → '+x.to+' mit '+verb}).toBe(x.to)
   }
  }
  expect(p.errors).toEqual([])
 })

 test('alle Texte passen auf kleine und große Handys',async({page})=>{
  test.skip(!styled,'Braucht die Schrift aus dem ersten Repo')
  const p=new Player(page,c),texts=[...c.logic.dialogues.map(d=>d.text),...c.logic.hints.map(h=>h.text)]
  for(const [width,height] of [[375,553],[390,664],[430,800]] as const){
   await page.setViewportSize({width,height});await p.open()
   for(const t of texts){
    await page.evaluate(t=>{document.querySelector('#line span')!.textContent=t},t)
    await p.sane(width+'×'+height+' · '+t)
   }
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
  await expect(page.locator('dialog')).toBeHidden()
  expect([...p.errors,...other.errors]).toEqual([])
 })

 for(const seed of [1,2])test('Wildklicker '+seed+' · '+TAPS+' Tipps, danach noch lösbar',async({page})=>{
  let n=seed*7919;const random=()=>(n=(n*16807)%2147483647)/2147483647
  const p=new Player(page,c);await p.open()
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
  // Aus diesem Durcheinander heraus zu Ende spielen
  await page.reload();await p.ready()
  if(await page.locator('dialog h2',{hasText:'Geschafft!'}).isVisible())await p.tap('dialog button','Von vorn spielen')
  await page.waitForTimeout(300);await p.exercise()
  const s=(await p.state())??begin
  if(!s.finished){
   const rest=explore(c.chapter,50000,s)
   expect(rest.goals.length,'noch lösbar').toBeGreaterThan(0)
   await p.play(rest.trace(rest.goals[0]!),s)
  }
  await expect(page.locator('dialog h2')).toHaveText('Geschafft!',{timeout:15000})
 })
})
