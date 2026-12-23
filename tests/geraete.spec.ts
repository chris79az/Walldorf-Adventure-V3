import {readFileSync} from 'node:fs'
import {expect,test,type Browser} from '@playwright/test'
import {explore} from '../packages/adventure-core/solver.ts'
import {resolveCommand,start,type Command,type State} from '../packages/adventure-core/index.ts'
import {chapters,Player} from './spieler.ts'
// Das ganze Spiel mit Passwort und Datenbank. Jeder Kontext ist ein eigenes Gerät, jeder Test hat seinen eigenen Spieler.
const HOME='http://127.0.0.1:4369'
const [c,second]=(JSON.parse(readFileSync('content/start.json','utf8')) as {kapitel:string[]}).kapitel.map(id=>chapters.find(c=>c.logic.id===id)!) as [Player['c'],Player['c']]
const e=explore(c.chapter,50000),path=e.trace(e.goals[0]!),begin=start(c.chapter)
const after=(list:Command[],from:State=begin)=>list.reduce((s,cmd)=>resolveCommand(s,c.chapter,cmd).state,from)
async function device(browser:Browser,n:number){
 const page=await (await browser.newContext({baseURL:HOME})).newPage()
 await page.goto('/');await page.locator('input[type=password]').fill('test-geheim');await page.getByRole('button',{name:'Öffnen'}).tap()
 const p=new Player(page,c,'@test-'+n)
 await expect(page.locator('dialog h2')).toHaveText('Wer spielt?');return p
}
async function join(browser:Browser,n:number){
 const p=await device(browser,n)
 await p.page.getByRole('button',{name:'Test '+n,exact:true}).tap();await p.ready();p.height=await p.stage()
 await expect(p.page.locator('#solo')).toHaveText('Test '+n);return p
}
const room=async(p:Player)=>{const s=await p.state();return s&&[s.room,[...s.flags].sort(),s.locations]}
const look=(s:State)=>[s.room,[...s.flags].sort(),s.locations]
const synced=(p:Player)=>expect.poll(()=>p.page.evaluate(k=>{const n=JSON.parse(localStorage.getItem(k)??'{}');return !n.answers?.length&&!Object.values(n.saves??{}).some((s:any)=>s.open)},'walldorf.v3-abgleich'+p.name),{timeout:20000}).toBe(true)
const wake=(p:Player)=>p.page.evaluate(()=>{document.dispatchEvent(new Event('visibilitychange'))})
const half=Math.ceil(path.length/2)

test('auf einem Gerät anfangen, auf dem anderen weiterspielen und zurück',async({browser})=>{
 const a=await join(browser,1),mid=await a.play(path.slice(0,half),begin);await synced(a)
 const b=await join(browser,1);expect(await room(b)).toEqual(look(mid));expect((await b.learned())!.xp).toBe((await a.learned())!.xp);expect((await b.learned())!.words).toEqual((await a.learned())!.words)
 const end=await b.play(path.slice(half),mid);await synced(b)
 // Das erste Gerät liegt noch offen da. Beim Zurückkommen holt es den neuen Stand.
 await wake(a);await expect.poll(async()=>(await a.state())?.finished,{timeout:15000}).toBe(true);await a.ready()
 expect(await room(a)).toEqual(look(end));expect((await a.learned())!.xp).toBe((await b.learned())!.xp)
 await expect(a.page.locator('dialog h2')).toHaveText('Geschafft!')
 // Weiter im nächsten Kapitel: Ein neues Gerät öffnet gleich das zuletzt gespielte.
 await b.tap('dialog button','Weiter: '+second.logic.title);await b.page.waitForURL(/kapitel=/);await b.ready()
 const s=explore(second.chapter,50000),q=new Player(b.page,second,b.name);q.height=await q.stage();await q.play(s.trace(s.goals[0]!).slice(0,2),start(second.chapter));await synced(b)
 const d=await join(browser,1);await expect(d.page).toHaveTitle(/Walldorf/);await expect(d.page.locator('#title')).toHaveText(second.logic.title)
 expect([...a.errors,...b.errors,...d.errors]).toEqual([])
})
test('ohne Netz läuft das Spiel weiter, danach ist alles gesichert',async({browser})=>{
 const a=await join(browser,2);let s=await a.play(path.slice(0,2),begin);await synced(a)
 await a.page.context().setOffline(true);s=await a.play(path.slice(2,half),s)
 await a.tap('#tabs button','Vokabeln');await a.tap('#tray .start');await a.exercise();const xp=(await a.learned())!.xp;expect(xp).toBeGreaterThan(0)
 await a.tap('footer button','Spielstand');await expect(a.page.locator('dialog')).toContainText('wird später gesichert',{timeout:15000});await a.sane('Spielstand ohne Netz');await a.closeWindow()
 await a.page.context().setOffline(false);await synced(a)
 await a.tap('footer button','Spielstand');await expect(a.page.locator('dialog')).toContainText('gilt auf jedem Gerät');await a.closeWindow()
 const b=await join(browser,2);expect(await room(b)).toEqual(look(s));expect((await b.learned())!.xp).toBe(xp);expect(b.errors).toEqual([])
})
for(const here of [true,false])test('getrennt weitergespielt: der Spieler entscheidet, '+(here?'dieser Stand bleibt':'der andere gilt')+', XP zählen von beiden',async({browser})=>{
 const n=here?3:4,a=await join(browser,n),s=await a.play(path.slice(0,1),begin);await synced(a)
 const b=await join(browser,n);await a.page.context().setOffline(true)
 const mine=await a.play(path.slice(1,3),s),theirs=await b.play(path.slice(1,half),s);await synced(b);const other=(await b.learned())!
 await a.tap('#tabs button','Vokabeln');await a.tap('#tray .start');await a.exercise();expect((await a.learned())!.xp).toBeGreaterThan(0)
 await a.page.context().setOffline(false)
 await expect(a.page.locator('dialog h2')).toHaveText('Zwei Spielstände',{timeout:20000});await a.sane('Zwei Spielstände')
 // Bis zur Entscheidung ist auf keiner Seite etwas überschrieben.
 expect(await room(a)).toEqual(look(mine));await wake(b);await b.page.waitForTimeout(800);expect(await room(b)).toEqual(look(theirs))
 await a.tap('dialog button',here?'Diesen hier behalten':'Den vom anderen Gerät nehmen')
 if(!here)await a.page.waitForLoadState();await a.ready();await synced(a);await expect.poll(()=>room(a)).toEqual(look(here?mine:theirs))
 await wake(b);await b.page.waitForTimeout(1500);await b.ready();expect(await room(b)).toEqual(look(here?mine:theirs))
 const both=(await a.learned())!;expect(await b.learned()).toMatchObject({xp:both.xp,words:both.words});for(const w of Object.keys(other.words))expect(both.words[w]!.seen).toBeGreaterThanOrEqual(other.words[w]!.seen)
 expect(both.xp).toBeGreaterThanOrEqual(other.xp);expect([...a.errors,...b.errors]).toEqual([])
})
test('Spieler wechseln: jeder hat seinen eigenen Stand, nichts vermischt sich',async({browser})=>{
 const a=await join(browser,5),s=await a.play(path.slice(0,3),begin)
 await a.tap('#solo');await expect(a.page.locator('dialog h2')).toHaveText('Du spielst als Test 5');await a.sane('Spieler')
 await a.tap('dialog button','Spieler wechseln');await expect(a.page.locator('dialog h2')).toHaveText('Wer spielt?')
 await a.page.getByRole('button',{name:'Test 6',exact:true}).tap()
 const b=new Player(a.page,c,'@test-6');await b.ready();await expect(b.page.locator('#solo')).toHaveText('Test 6');await expect(b.page.locator('#xp')).toHaveText('0')
 expect(await b.state()).toBeUndefined();b.height=await b.stage();await b.play(path.slice(0,1),begin)
 await b.tap('#solo');await b.tap('dialog button','Spieler wechseln');await a.page.getByRole('button',{name:'Test 5',exact:true}).tap()
 await a.ready();expect(await room(a)).toEqual(look(s));expect(a.errors).toEqual([])
})
test('Namen aussuchen: passt auf jedes Handy, lässt sich nicht wegdrücken und hat Zeit',async({browser})=>{
 const p=await device(browser,7),{page}=p
 for(const [width,height] of [[320,568],[390,664],[844,390]] as const){
  await page.setViewportSize({width,height})
  for(const name of ['Test 1','Test 9']){const b=page.getByRole('button',{name,exact:true});await b.scrollIntoViewIfNeeded();await expect(b).toBeInViewport({ratio:1})}
 }
 await page.keyboard.press('Escape');await page.keyboard.press('Escape');await expect(page.locator('dialog h2')).toHaveText('Wer spielt?')
 await page.waitForTimeout(16000);await expect(page.locator('#boot')).not.toContainText('konnte nicht starten')
 await page.getByRole('button',{name:'Test 7',exact:true}).tap();await p.ready();expect(p.errors).toEqual([])
})
