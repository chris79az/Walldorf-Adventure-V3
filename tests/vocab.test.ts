import {expect,test} from 'vitest'
import {answer,ask,choose,currentQuestion,empty,leave,letters,offer,parse,pending,prefer,replay,restartRun,spelled,standing,units,type Entry,type Learning,type Word} from '../packages/vocab-core/index.ts'
// Erfundene Kapitel- und Schulwörter
const words:Word[]=[['lamp','Lampe'],['door','Tür'],['lever','Hebel'],['spring','Feder'],['yard','Hof'],['workshop','Werkstatt']].map(([en,de])=>({en:en!,de:de!}))
const school:Word[]=[{en:'walk',de:'laufen',means:['gehen']},{en:'go',de:'gehen'},{en:'light',de:'Lampe'},{en:'cat',de:'Katze'},{en:'dog',de:'Hund'},{en:'sing',de:'singen'},{en:'jump',de:'springen'}]
const NOW=new Date(2026,5,10,12).getTime(),DAY=864e5
const seeded=(n=1)=>()=>(n=(n*16807)%2147483647)/2147483647
const src=(now=NOW)=>({words,school,now})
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
test('gelegt wird nur, was zuletzt richtig war, neue und zuletzt falsche Wörter stehen zur Auswahl',()=>{
 const only={words:words.slice(0,5),school:[],now:NOW},practise={kind:'practice',unit:'test-bereich'} as const
 let l=offer(empty(),C,practise,only)
 const list=(l:Learning)=>{const i=pending(l,C)!;return i.kind==='practice'?i.questions:[]}
 expect(list(l).every(q=>!q.letters)).toBe(true)
 const missed=right(l);l=answer(l,C,wrong(l),NOW)!.learning;while(pending(l,C))l=answer(l,C,right(l),NOW)!.learning
 l=offer(restartRun(l,C),C,practise,{...only,now:NOW+DAY})
 for(const q of list(l)){
  expect(!!q.letters).toBe(q.en!==missed)
  if(q.letters){expect([...q.letters].sort()).toEqual(spelled(q.en).sort());expect(q.letters.join('')).not.toBe(q.en)}
 }
 // Neuladen ändert nichts, ein älterer Stand ohne Buchstaben bleibt gültig.
 expect(parse(JSON.stringify(l))).toEqual(l)
 while(!currentQuestion(l,C)!.letters)l=answer(l,C,right(l),NOW+DAY)!.learning
 const en=right(l),turned=[...en].reverse().join('')
 // Fremde Buchstaben und die Antworten der Auswahl zählen hier nicht. Falsch gelegt bringt nichts, richtig 10 XP.
 expect(answer(l,C,'banana',NOW+DAY)).toBeUndefined();expect(answer(l,C,wrong(l),NOW+DAY)).toBeUndefined()
 expect(answer(l,C,turned,NOW+DAY)!.result).toMatchObject({ok:false,xp:0});expect(answer(l,C,en,NOW+DAY)!.result).toMatchObject({ok:true,xp:10})
 // Die einzelne Wortfrage der Geschichte bleibt bei drei Antworten.
 expect(currentQuestion(offer(restartRun(l,C),C,{kind:'word',en},{...only,now:NOW+DAY}),C)!.letters).toBeUndefined()
})
test('legen lassen sich Wörter und feste Ausdrücke mit 3 bis 12 Buchstaben, nie schon fertig gemischt',()=>{
 for(const en of ['be','Ms','congratulations','aaa','12th','café',''])expect(letters(en,seeded())).toBeUndefined()
 for(const en of ['cat','bus stop','make-up',"don't",'see','abab'])for(let n=1;n<60;n++){
  const mixed=letters(en,seeded(n))!
  expect([...mixed].sort()).toEqual(spelled(en).sort());expect(mixed.join('')).not.toBe(spelled(en).join(''))
 }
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
test('ein Wort des Kapitels behält seine Bedeutung aus der Geschichte, auch neben einem gleichen Schulwort',()=>{
 const own:Word[]=[{en:'key',de:'Schlüssel'},...['bag','car','boot'].map((en,i)=>({en,de:'Ding'+i,unit:'test-auto'}))]
 const l=offer(empty(),C,{kind:'practice',unit:'test-auto'},{words:own,school:[{en:'key',de:'Taste'},...school],now:NOW}),i=pending(l,C)!
 expect(i.kind==='practice'&&i.questions.map(q=>q.de)).not.toContain('Taste')
})
test('ein Schulplatz bleibt für Neues, so kommen mit der Zeit alle Schulwörter dran',()=>{
 const many:Word[]=Array.from({length:120},(_,i)=>({en:'word'+String.fromCharCode(97+i%26,97+Math.floor(i/26)),de:'Wort'+i}))
 let l=empty();const seen=new Set<string>()
 for(let d=0;d<130;d++){
  const now=NOW+d*DAY;l=offer(restartRun(l,C),C,{kind:'practice',unit:'test-bereich'},{words,school:many,now})
  for(let i=0;i<5;i++){seen.add(right(l));l=answer(l,C,right(l),now)!.learning}
 }
 expect(many.filter(w=>seen.has(w.en))).toHaveLength(120)
})
test('ein Wort steigt nur auf, wenn es fällig ist',()=>{
 let l=empty()
 const again=(now:number)=>{l=offer(restartRun(l,C),C,{kind:'word',en:'door'},src(now));l=answer(l,C,'door',now)!.learning;return l.words.door!.box}
 expect([again(NOW),again(NOW+1),again(NOW+2),again(NOW+DAY),again(NOW+DAY+1),again(NOW+4*DAY)]).toEqual([2,2,2,3,3,4])
})
test('falsche Antworten passen in Wortart und Großschreibung, soweit möglich',()=>{
 const list:Word[]=[{en:'German',de:'Deutsch'},{en:'English',de:'Englisch'},{en:'Maths',de:'Mathematik'},{en:'hear',de:'hören'},{en:'eat',de:'essen'},{en:'write',de:'schreiben'},{en:'over',de:'über'},{en:'knife',de:'Messer'}]
 for(let n=1;n<80;n++){
  expect(ask(list[0]!,list,[],seeded(n)).options.sort()).toEqual(['English','German','Maths'])
  expect(ask(list[3]!,list,[],seeded(n)).options.sort()).toEqual(['eat','hear','write'])
 }
})
test('nach falscher Antwort bringt ein Neustart am selben Tag keine Punkte, am nächsten schon',()=>{
 for(const what of [{kind:'word',en:'door'},{kind:'practice',unit:'test-bereich'}] as const){
  const asked=new Set<string>(),good:{en:string;xp:number}[]=[]
  let l=offer(empty(),C,what,src());while(pending(l,C)){asked.add(right(l));l=answer(l,C,wrong(l),NOW)!.learning}
  l=offer(restartRun(l,C),C,what,src(NOW+1));while(pending(l,C)){const r=answer(l,C,right(l),NOW+1)!;good.push({en:r.result.question.en,xp:r.result.xp});l=r.learning}
  // Nur ein Wort, das heute noch gar nicht dran war, bringt Punkte.
  for(const g of good)expect(g.xp>0).toBe(!asked.has(g.en))
  l=offer(restartRun(l,C),C,what,src(NOW+DAY));while(pending(l,C))l=answer(l,C,right(l),NOW+DAY)!.learning
  expect(l.xp).toBeGreaterThan(10)
 }
})
test('Neustarten würfelt die Antworten am selben Tag nicht neu',()=>{
 const what={kind:'word',en:'lever'} as const,first=offer(empty(),C,what,src())
 for(let i=1;i<5;i++)expect(currentQuestion(offer(restartRun(first,C),C,what,src(NOW+i*1000)),C)).toEqual(currentQuestion(first,C))
 const days=new Set(Array.from({length:20},(_,d)=>currentQuestion(offer(empty(),C,what,src(NOW+d*DAY)),C)!.options.join()))
 expect(days.size).toBeGreaterThan(5)
})
test('freiwillig üben: beliebig oft, abbrechbar, sperrt nie die Übung der Geschichte',()=>{
 let l=offer(empty(),C,{kind:'free'},src())
 expect((pending(l,C) as {free?:boolean}).free).toBe(true);expect(offer(l,C,{kind:'free'},src())).toBe(l)
 l=answer(l,C,right(l),NOW)!.learning;expect(parse(JSON.stringify(l))).toEqual(l)
 l=leave(l,C);expect(pending(l,C)).toBeUndefined();expect(l.xp).toBe(10)
 expect(pending(offer(l,C,{kind:'free'},src()),C)).toBeDefined()
 const story=offer(l,C,{kind:'practice',unit:'test-bereich'},src())
 expect(pending(story,C)).toBeDefined();expect(leave(story,C)).toBe(story)
})

const books:Word[]=[...Array.from({length:7},(_,i)=>({en:'alpha'+'abcdefg'[i],de:'Eins'+'abcdefg'[i],unit:'Unit A'})),...Array.from({length:4},(_,i)=>({en:'beta'+'abcd'[i],de:'Zwei'+'abcd'[i],unit:'Unit B'}))]
test('Units: Reihenfolge des Buchs, nur Wörter der gewählten Unit, falsche zuerst wieder',()=>{
 expect(units(books).map(u=>[u.name,u.words.length])).toEqual([['Unit A',7],['Unit B',4]])
 const from={words,school:books,now:NOW},round=(l:Learning)=>offer(l,C,{kind:'free',unit:'Unit A'},from)
 let l=round(empty()),i=pending(l,C)!
 if(i.kind!=='practice')throw Error()
 expect(i.questions).toHaveLength(5);expect(i.questions.every(q=>q.en.startsWith('alpha')&&q.options.every(o=>o.startsWith('alpha')))).toBe(true)
 const missed=currentQuestion(l,C)!.en
 l=answer(l,C,wrong(l),NOW)!.learning
 while(pending(l,C))l=answer(l,C,right(l),NOW)!.learning
 expect(standing(l,{en:missed,de:''})).toBe('falsch');expect(standing(l,books.at(-1)!)).toBe('neu')
 l=round(l);i=pending(l,C)!
 expect(i.kind==='practice'&&i.questions.map(q=>q.en)).toContain(missed)
 // Eine kleine Unit ergibt eine kleine Runde.
 const small=pending(offer(empty(),C,{kind:'free',unit:'Unit B'},from),C)!
 expect(small.kind==='practice'&&small.questions.length).toBe(4)
})
test('die gewählte Unit gilt auch für „Kurz üben“, ohne Wahl kommt alles dran',()=>{
 const from={words,school:books,now:NOW},drawn=(l:Learning)=>{const i=pending(offer(l,C,{kind:'practice',unit:''},from),C)!;return i.kind==='practice'?i.questions.map(q=>q.en).filter(en=>/alpha|beta/.test(en)):[]}
 expect(drawn(prefer(empty(),'Unit B'))).toHaveLength(2);expect(drawn(prefer(empty(),'Unit B')).every(en=>en.startsWith('beta'))).toBe(true)
 expect(drawn(prefer(empty(),'gibt es nicht'))).toHaveLength(2)
 expect(prefer(prefer(empty(),'Unit B')).unit).toBeUndefined();expect(parse(JSON.stringify(prefer(empty(),'Unit B'))).unit).toBe('Unit B')
})
test('sicher ist ein Wort erst, wenn es an zwei Tagen richtig war',()=>{
 let l=empty();const once=(now:number)=>{l=offer(restartRun(l,C),C,{kind:'word',en:'door'},src(now));l=answer(l,C,'door',now)!.learning;return standing(l,words[1]!)}
 expect(once(NOW)).toBe('richtig');expect(once(NOW)).toBe('richtig');expect(once(NOW+DAY)).toBe('sicher')
})

test('feste Ausdrücke stehen neben anderen Ausdrücken, nie neben einem Teil von sich selbst',()=>{
 const list:Word[]=[['wait','warten'],['wait for','warten auf'],['talk to','sprechen mit'],['go with','passen zu'],['think about','denken über'],['cat','Katze'],['bus','Bus'],['bus stop','Haltestelle'],['shop window','Schaufenster'],['flea market','Flohmarkt'],['dog','Hund']].map(([en,de])=>({en:en!,de:de!}))
 for(let n=1;n<200;n++){
  const long=ask(list[1]!,list,[],seeded(n)).options,noun=ask(list[7]!,list,[],seeded(n)).options,short=ask(list[0]!,list,[],seeded(n)).options
  expect(long.every(o=>o.includes(' '))).toBe(true);expect([...noun].sort()).toEqual(['bus stop','flea market','shop window'])
  expect(long).not.toContain('wait');expect(short).not.toContain('wait for')
 }
})
test('aus den Einträgen entsteht genau derselbe Lernstand, auch von zwei Geräten',()=>{
 let l=empty(),n=0;const log:Entry[]=[]
 for(let d=0;d<12;d++)for(const what of [{kind:'practice',unit:'test-bereich'},{kind:'word',en:'door'},{kind:'free'}] as const){
  const now=NOW+d*DAY+n*60000;l=offer(restartRun(l,C),C,what,src(now))
  while(pending(l,C)){const r=answer(l,C,n++%4?right(l):currentQuestion(l,C)!.letters?right(l).split('').reverse().join(''):wrong(l),now+n)!;l=r.learning;log.push(r.entry)}
 }
 expect(l.xp).toBeGreaterThan(300);expect(replay(l,log)).toEqual(l)
 // Die Reihenfolge der Übertragung spielt keine Rolle, offene Fragen und Unit bleiben.
 const open=offer(prefer(l,'Unit A'),C,{kind:'free'},src(NOW+99*DAY));expect(replay(open,[...log.filter((_,i)=>i%2),...log.filter((_,i)=>!(i%2))])).toEqual(open)
})
