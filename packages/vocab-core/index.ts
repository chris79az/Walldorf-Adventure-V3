import {z} from 'zod'

// Wörter, Fragen und Lernstand. Reine Logik ohne Oberfläche. Die Uhrzeit kommt von außen.
// Verändert nie den Abenteuerstand. Alle Funktionen liefern einen neuen Lernstand zurück.
export type Word={en:string;de:string;unit?:string|undefined;means?:string[]|undefined}
export const XP={word:30,practice:10} as const
export const ROUND=5,CHOICES=3
// Lernkasten 1 bis 5. Falsch: sofort wieder dran. Richtig: frühestens nach so vielen Tagen.
const DAYS=[0,0,1,3,8,30]

// letters: gemischte Buchstaben. Dann wird das Wort gelegt statt ausgewählt.
const question=z.strictObject({en:z.string(),de:z.string(),options:z.array(z.string()).min(2),letters:z.array(z.string()).min(3).optional()})
const item=z.discriminatedUnion('kind',[
 z.strictObject({kind:z.literal('word'),question}),
 z.strictObject({kind:z.literal('practice'),unit:z.string(),questions:z.array(question).min(1),answers:z.array(z.boolean()),
  free:z.literal(true).optional()}) // freiwillig: darf abgebrochen werden
])
const count=z.int().nonnegative()
const learning=z.strictObject({
 version:z.literal(1), xp:count,
 words:z.record(z.string(),z.strictObject({seen:count,ok:count,bad:count,box:z.int().min(1).max(5),last:z.number(),due:z.number()})),
 unit:z.string().optional(), // gewählte Unit der Schulwörter, ohne Angabe gemischt
 paid:z.record(z.string(),z.string()), // Je Wort und Art zählt am Tag nur der erste Versuch, ob richtig oder falsch.
 runs:z.record(z.string(),z.strictObject({asked:z.array(z.string()),queue:z.array(item)}))
})
export type Question=z.infer<typeof question>
export type Item=z.infer<typeof item>
export type Learning=z.infer<typeof learning>

export const empty=():Learning=>({version:1,xp:0,words:{},paid:{},runs:{}})
export function parse(raw:string):Learning{
 const l=learning.parse(JSON.parse(raw))
 for(const r of Object.values(l.runs))for(const q of r.queue)
  if(q.kind==='practice'&&q.answers.length>=q.questions.length)throw Error('Ungültige Übung')
 return l
}

const id=(en:string)=>en.toLowerCase()
const meanings=(w:Word)=>[w.de,...w.means??[]].flatMap(t=>t.split(/[,;/]/)).map(t=>t.trim().toLowerCase()).filter(Boolean)
// Grobe Wortart am Deutschen: Nomen groß, Verben enden auf -n. Dazu, ob das Englische groß beginnt oder aus mehreren Wörtern besteht.
// Sonst verrät schon die Form die Lösung.
const sort=(w:Word)=>(/^\p{Lu}/u.test(w.de)?'nomen':/\p{Ll}n$/u.test(w.de)?'verb':'sonst')+(/^\p{Lu}/u.test(w.en)?' groß':'')+(/\s/.test(w.en)?' mehrere':'')
const run=(l:Learning,chapter:string)=>l.runs[chapter]??{asked:[],queue:[]}
const withRun=(l:Learning,chapter:string,r:Learning['runs'][string]):Learning=>({...l,runs:{...l.runs,[chapter]:r}})
function shuffle<T>(list:T[],random:()=>number):T[]{
 const a=[...list]
 for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j]!,a[i]!]}
 return a
}
const unique=(list:Word[])=>{const seen=new Set<string>();return list.filter(w=>!seen.has(id(w.en))&&seen.add(id(w.en)))}

// Falsche Antworten kommen erst aus der eigenen Liste und haben dieselbe Wortart. Gleiche Bedeutung ist ausgeschlossen.
export function ask(w:Word,own:Word[],other:Word[],random:()=>number):Question{
 // „wait“ und „wait for“ stehen nie nebeneinander.
 const taken=[w],within=(a:Word,b:Word)=>` ${id(b.en)} `.includes(` ${id(a.en)} `)
 const fits=(v:Word)=>!taken.some(t=>within(t,v)||within(v,t)||meanings(t).some(m=>meanings(v).includes(m)))
 for(const same of [true,false])for(const list of [own,other])for(const v of shuffle(list,random))
  if(taken.length<CHOICES&&(sort(v)===sort(w))===same&&fits(v))taken.push(v)
 return {en:w.en,de:w.de,options:shuffle(taken.map(t=>t.en),random)}
}

// Ein Wort lässt sich legen, wenn es 3 bis 12 Buchstaben hat. Leerzeichen, Bindestrich und Apostroph stehen schon da.
export const LAY={min:3,max:12} as const
const letter=/[A-Za-z]/
export const spelled=(en:string)=>[...en].filter(c=>letter.test(c))
export function letters(en:string,random:()=>number):string[]|undefined{
 const own=spelled(en)
 if(!/^[A-Za-z]+(?:[ '’-][A-Za-z]+)*$/.test(en)||own.length<LAY.min||own.length>LAY.max||new Set(own).size<2)return
 // Die Buchstaben liegen nie schon in der richtigen Reihenfolge.
 for(let mixed=shuffle(own,random);;mixed=[...mixed.slice(1),mixed[0]!])if(mixed.join('')!==own.join(''))return mixed
}

// Reihenfolge: zuletzt falsche und wieder fällige Wörter, dann neue, dann die am längsten nicht geübten.
function ranked(l:Learning,list:Word[],now:number){
 const rank=(w:Word)=>{const s=l.words[id(w.en)];return !s?[1,0]:s.due<=now?[0,s.box]:[2,s.last]}
 const all=unique(list).map((w,i)=>({w,r:rank(w),i})).sort((a,b)=>a.r[0]!-b.r[0]!||a.r[1]!-b.r[1]!||a.i-b.i)
 return {open:all.filter(x=>x.r[0]!<2).map(x=>x.w),rest:all.filter(x=>x.r[0]===2).map(x=>x.w)}
}
// Fünf Wörter: drei aus dem Kapitel, ein fälliges und ein neues Schulwort. Fehlt etwas, füllt der Rest auf.
// Der feste Platz für Neues sorgt dafür, dass mit der Zeit wirklich alle Schulwörter drankommen.
export function choose(l:Learning,own:Word[],school:Word[],now:number):Word[]{
 const fresh=(w:Word)=>!l.words[id(w.en)],known=new Set(own.map(w=>id(w.en))),a=ranked(l,own,now),b=ranked(l,school.filter(w=>!known.has(id(w.en))),now)
 return unique([...a.open.slice(0,3),...b.open.filter(w=>!fresh(w)).slice(0,1),...b.open.filter(fresh).slice(0,1),...b.open.slice(0,ROUND-3),...a.open,...b.open,...a.rest,...b.rest]).slice(0,ROUND)
}
// Schulwörter nach Unit, in der Reihenfolge des Buchs.
export function units(school:Word[]):{name:string;words:Word[]}[]{
 const list=new Map<string,Word[]>()
 for(const w of unique(school))if(w.unit)list.set(w.unit,[...list.get(w.unit)??[],w])
 return [...list].map(([name,words])=>({name,words}))
}
export const prefer=(l:Learning,unit?:string):Learning=>{const {unit:_,...rest}=l;return unit?{...rest,unit}:rest}
// Wie gut ein Wort sitzt. „sicher“ heißt: an mindestens zwei verschiedenen Tagen richtig.
export type Standing='neu'|'falsch'|'richtig'|'sicher'
export function standing(l:Learning,w:Word):Standing{const s=l.words[id(w.en)];return !s?'neu':s.box<2?'falsch':s.box<3?'richtig':'sicher'}
// Fünf Wörter nur aus einer Unit: erst falsche und fällige, dann neue, dann die am längsten nicht geübten.
export function drill(l:Learning,list:Word[],now:number):Word[]{const r=ranked(l,list,now);return [...r.open,...r.rest].slice(0,ROUND)}

// Wörter eines Übungsbereichs. Ist keinem Wort der Bereich zugeordnet, gelten alle Wörter des Kapitels.
export const pool=(words:Word[],unit:string)=>{const own=words.filter(w=>w.unit===unit);return own.length?own:words}

export type Occasion={kind:'word';en:string}|{kind:'practice';unit:string}|{kind:'free';unit?:string}
export type Source={words:Word[];school:Word[];now:number}
// Dieselbe Frage sieht den ganzen Tag gleich aus. Sonst verrät sich die Lösung beim Neustarten: Nur sie bliebe immer stehen.
function fixed(text:string){
 let n=2166136261
 for(const c of text)n=Math.imul(n^c.charCodeAt(0),16777619)
 return ()=>{n=Math.imul(n^n>>>15,2246822507)+0x6d2b79f5|0;return ((n^n>>>13)>>>0)/4294967296}
}
const day=(now:number)=>{const d=new Date(now);return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-')}
// Merkt eine Frage vor. Jeder Anlass der Geschichte kommt je Durchgang nur einmal, auch wenn die Aktion wiederholt wird.
// Freiwillig üben geht beliebig oft, solange nichts anderes offen ist.
export function offer(l:Learning,chapter:string,what:Occasion,s:Source):Learning{
 const r=run(l,chapter),free=what.kind==='free',unit=what.kind==='word'?'':what.unit??''
 const key=what.kind==='word'?'word:'+id(what.en):free?'free':'practice:'+unit
 if(free?r.queue.length:r.asked.includes(key))return l
 let next:Item
 const dice=(what:string)=>fixed(chapter+'|'+what+'|'+day(s.now)),make=(w:Word,a:Word[],b:Word[])=>ask(w,a,b,dice(key+'|'+id(w.en)))
 if(what.kind==='word'){
  const w=s.words.find(w=>id(w.en)===id(what.en))
  if(!w)return l
  next={kind:'word',question:make(w,s.words,s.school)}
 }else{
  // Ein Wort des Kapitels gilt überall mit seiner Bedeutung aus der Geschichte, auch in einem anderen Übungsbereich.
  // Die gewählte Unit gilt auch für die Schulwörter, die in der Geschichte vorkommen.
  const inUnit=(name?:string)=>s.school.filter(w=>w.unit===name),mine=free?[]:inUnit(l.unit),school=mine.length?mine:s.school
  const only=free&&unit?inUnit(unit):undefined
  const own=new Set(only?[]:s.words.map(w=>id(w.en))),chosen=only?drill(l,only,s.now):choose(l,free?s.words:pool(s.words,unit),school.filter(w=>!own.has(id(w.en))),s.now)
  if(!chosen.length)return l
  next={kind:'practice',unit,answers:[],...(free?{free:true as const}:{}),questions:shuffle(chosen,dice(key))
   .map(w=>{
    const q=own.has(id(w.en))?make(w,s.words,s.school):make(w,s.school.filter(v=>v.unit===w.unit),[...s.school,...s.words])
    // Was zuletzt richtig war, wird beim Wiederholen gelegt. Neue und zuletzt falsche Wörter kommen zur Auswahl.
    const lay=(l.words[id(w.en)]?.box??0)>1?letters(w.en,dice(key+'|'+id(w.en)+'|legen')):undefined
    return lay?{...q,letters:lay}:q
   })}
 }
 return withRun(l,chapter,{asked:free?r.asked:[...r.asked,key],queue:[...r.queue,next]})
}

export const pending=(l:Learning,chapter:string):Item|undefined=>run(l,chapter).queue[0]
export function currentQuestion(l:Learning,chapter:string):Question|undefined{
 const i=pending(l,chapter)
 return i?.kind==='practice'?i.questions[i.answers.length]:i?.question
}

// Was die offene Frage heute noch bringt. Nach dem ersten Versuch des Tages nichts mehr.
export function worth(l:Learning,chapter:string,now:number):number{
 const i=pending(l,chapter),q=currentQuestion(l,chapter)
 return i&&q&&l.paid[i.kind+':'+id(q.en)]!==day(now)?XP[i.kind]:0
}

const same=(a:string[],b:string[])=>[...a].sort().join('')===[...b].sort().join('')
// Eine Antwort als Eintrag. Punkte und Lernkasten ergeben sich allein aus der Reihe dieser Einträge.
export type Entry={word:string;kind:'word'|'practice';ok:boolean;chapter:string;at:number;day:string}
type Book=Pick<Learning,'xp'|'words'|'paid'>
function book(l:Book,e:Entry){
 // Vor der Fälligkeit bleibt ein richtiges Wort, wo es ist. Sonst wäre es nach vier Fragen am selben Tag „gelernt“.
 const old=l.words[e.word],early=e.ok&&!!old&&old.due>e.at,box=early?old.box:e.ok?Math.min(5,Math.max(2,(old?.box??0)+1)):1
 const bill=e.kind+':'+e.word,already=l.paid[bill]===e.day,xp=e.ok&&!already?XP[e.kind]:0
 l.xp+=xp;l.paid[bill]=e.day
 l.words[e.word]={seen:(old?.seen??0)+1,ok:(old?.ok??0)+Number(e.ok),bad:(old?.bad??0)+Number(!e.ok),box,last:e.at,due:early?old.due:e.at+DAYS[box]!*864e5}
 return {xp,already}
}
// Rechnet den Lernstand aus allen Antworten neu, etwa wenn auf zwei Geräten geübt wurde. Offene Fragen und Unit bleiben.
export function replay(l:Learning,entries:Entry[]):Learning{
 const next={...l,xp:0,words:{},paid:{}}
 for(const e of [...entries].sort((a,b)=>a.at-b.at))book(next,e)
 return next
}

export type Answered={ok:boolean;question:Question;xp:number;already:boolean
 round?:{right:number;total:number;done:boolean}}
// Ein Versuch. Das Ergebnis zählt sofort, die Frage ist damit weg.
export function answer(l:Learning,chapter:string,text:string,now:number):{learning:Learning;result:Answered;entry:Entry}|undefined{
 const r=run(l,chapter),i=r.queue[0],q=currentQuestion(l,chapter)
 if(!i||!q||!(q.letters?same(spelled(text),q.letters):q.options.includes(text)))return
 const ok=text===q.en,entry:Entry={word:id(q.en),kind:i.kind,ok,chapter,at:now,day:day(now)}
 const next:Learning={...l,words:{...l.words},paid:{...l.paid}},{xp,already}=book(next,entry)
 const answers=i.kind==='practice'?[...i.answers,ok]:[],done=i.kind==='word'||answers.length===i.questions.length
 return {entry,learning:withRun(next,chapter,{asked:r.asked,queue:done?r.queue.slice(1):[{...i,answers} as Item,...r.queue.slice(1)]}),
  result:{ok,question:q,xp,already,...(i.kind==='practice'?{round:{right:answers.filter(Boolean).length,total:i.questions.length,done}}:{})}}
}
// Nur freiwilliges Üben lässt sich beenden. Beantwortete Wörter zählen trotzdem.
export function leave(l:Learning,chapter:string):Learning{
 const r=run(l,chapter),i=r.queue[0]
 return i?.kind==='practice'&&i.free?withRun(l,chapter,{...r,queue:r.queue.slice(1)}):l
}
// Neuer Durchgang: Anlässe beginnen von vorn, Lernstand und Punkte bleiben.
export function restartRun(l:Learning,chapter:string):Learning{
 const {[chapter]:_,...runs}=l.runs
 return {...l,runs}
}
