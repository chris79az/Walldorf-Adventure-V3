import {expect,test} from 'vitest'
import {answer,ask,choose,currentQuestion,empty,offer,parse,pending,restartRun,type Learning,type Word} from '../packages/vocab-core/index.ts'
// Erfundene Kapitel- und Schulwörter
const words:Word[]=[['lamp','Lampe'],['door','Tür'],['lever','Hebel'],['spring','Feder'],['yard','Hof'],['workshop','Werkstatt']].map(([en,de])=>({en:en!,de:de!}))
const school:Word[]=[{en:'walk',de:'laufen',means:['gehen']},{en:'go',de:'gehen'},{en:'light',de:'Lampe'},{en:'cat',de:'Katze'},{en:'dog',de:'Hund'},{en:'sing',de:'singen'},{en:'jump',de:'springen'}]
const NOW=new Date(2026,5,10,12).getTime(),DAY=864e5
const seeded=(n=1)=>()=>(n=(n*16807)%2147483647)/2147483647
const src=(now=NOW,seed=1)=>({words,school,now,random:seeded(seed)})
const C='test-kapitel'
const wrong=(l:Learning)=>{const q=currentQuestion(l,C)!;return q.options.find(o=>o!==q.en)!}
const right=(l:Learning)=>currentQuestion(l,C)!.en

test('Frage: drei verschiedene Antworten, genau eine richtig, keine gleiche Bedeutung',()=>{
 for(let n=1;n<200;n++){
  for(const w of words){
   const q=ask(w,words,school,seeded(n))
   expect(new Set(q.options).size).toBe(3);expect(q.options.filter(o=>o===w.en)).toHaveLength(1)
   if(w.en==='lamp')expect(q.options).not.toContain('light')
  }
  const q=ask(school[0]!,school,words,seeded(n))
  expect(q.options).not.toContain('go')
  expect(q.options.filter(o=>['walk','sing','jump'].includes(o))).toHaveLength(3) // gleiche Wortart
 }
})
test('die richtige Antwort steht nicht immer an derselben Stelle',()=>{
 const places=new Set(Array.from({length:60},(_,n)=>ask(words[0]!,words,school,seeded(n+1)).options.indexOf('lamp')))
 expect(places.size).toBe(3)
})
test('Wortfrage: richtig 30 XP, falsch 0 XP, danach ist sie weg',()=>{
 const l=offer(empty(),C,{kind:'word',en:'door'},src())
 const good=answer(l,C,right(l),NOW)!,bad=answer(l,C,wrong(l),NOW)!
 expect(good.result).toMatchObject({ok:true,xp:30});expect(good.learning.xp).toBe(30)
 expect(bad.result).toMatchObject({ok:false,xp:0});expect(bad.learning.xp).toBe(0)
 for(const r of [good,bad]){expect(pending(r.learning,C)).toBeUndefined();expect(answer(r.learning,C,'door',NOW)).toBeUndefined()}
})
test('derselbe Anlass kommt je Durchgang nur einmal',()=>{
 let l=offer(empty(),C,{kind:'word',en:'door'},src())
 l=answer(l,C,wrong(l),NOW)!.learning
 expect(offer(l,C,{kind:'word',en:'door'},src())).toBe(l)
 expect(pending(offer(restartRun(l,C),C,{kind:'word',en:'door'},src()),C)).toBeDefined()
})
test('Kurz üben: fünf Wörter, je ein Versuch, auch mit fünf Fehlern zu Ende',()=>{
 let l=offer(empty(),C,{kind:'practice',unit:'test-bereich'},src())
 const seen=new Set<string>()
 for(let i=1;i<=5;i++){
  seen.add(right(l))
  const r=answer(l,C,wrong(l),NOW)!
  expect(r.result.round).toEqual({right:0,total:5,done:i===5});l=r.learning
 }
 expect(seen.size).toBe(5);expect(l.xp).toBe(0);expect(pending(l,C)).toBeUndefined()
})
test('Neuladen nach Wort 2 geht bei Wort 3 mit denselben Antworten weiter',()=>{
 let l=offer(empty(),C,{kind:'practice',unit:'test-bereich'},src())
 const third=(pending(l,C) as {questions:unknown[]}).questions[2]
 l=answer(l,C,right(l),NOW)!.learning;l=answer(l,C,wrong(l),NOW)!.learning
 const again=parse(JSON.stringify(l))
 expect(again).toEqual(l);expect(currentQuestion(again,C)).toEqual(third);expect(again.xp).toBe(10)
})
test('drei Kapitelwörter und zwei Schulwörter, falsche zuerst wieder',()=>{
 const known=new Set(words.map(w=>w.en)),first=choose(empty(),words,school,NOW)
 expect(first.filter(w=>known.has(w.en))).toHaveLength(3);expect(first).toHaveLength(5)
 let l=offer(empty(),C,{kind:'word',en:'workshop'},src());l=answer(l,C,wrong(l),NOW)!.learning
 expect(choose(l,words,school,NOW+1)[0]!.en).toBe('workshop')
})
test('heute gekonnte Wörter kommen erst wieder, wenn sonst nichts übrig ist',()=>{
 let l=offer(empty(),C,{kind:'word',en:'lamp'},src());l=answer(l,C,right(l),NOW)!.learning
 expect(choose(l,words,school,NOW+1).map(w=>w.en)).not.toContain('lamp')
 expect(choose(l,words,school,NOW+DAY)[0]!.en).toBe('lamp')
 expect(choose(l,words.slice(0,5),[],NOW+1).at(-1)!.en).toBe('lamp')
})
test('ohne Schulwörter reichen die Wörter des Kapitels',()=>
 expect(choose(empty(),words,[],NOW)).toHaveLength(5))
test('neu beginnen bringt für dasselbe Wort am selben Tag keine zweiten Punkte',()=>{
 let l=empty()
 for(const [now,xp] of [[NOW,30],[NOW+1000,30],[NOW+DAY,60]] as const){
  l=offer(restartRun(l,C),C,{kind:'word',en:'door'},src(now));const r=answer(l,C,'door',now)!
  l=r.learning;expect(l.xp).toBe(xp);expect(r.result.already).toBe(now===NOW+1000)
 }
})
test('fremde Antwort zählt nicht, beschädigter Stand wird erkannt',()=>{
 const l=offer(empty(),C,{kind:'word',en:'door'},src())
 expect(answer(l,C,'banana',NOW)).toBeUndefined()
 expect(()=>parse('{"version":1}')).toThrow()
 expect(()=>parse(JSON.stringify({...l,xp:-5}))).toThrow()
})
test('zwei Anlässe warten hintereinander, andere Kapitel bleiben getrennt',()=>{
 let l=offer(offer(empty(),C,{kind:'word',en:'door'},src()),C,{kind:'practice',unit:'test-bereich'},src())
 expect(pending(l,C)!.kind).toBe('word');expect(pending(l,'test-anderes')).toBeUndefined()
 l=answer(l,C,right(l),NOW)!.learning
 expect(pending(l,C)!.kind).toBe('practice')
})
