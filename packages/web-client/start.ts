import {choose,who} from './store.ts'
import {players,status,sync} from './sync.ts'

// Erst der Name, dann der neueste Stand, dann das Spiel.
const modal=document.querySelector('dialog')!,html=document.documentElement
// Browser schließen ein Fenster beim zweiten „Zurück“ trotzdem. Dann geht es gleich wieder auf.
const stay=()=>{if(!modal.open)modal.showModal()}
function ask(title:string,text:string,options:[string,()=>void][]){
 const h=document.createElement('h2'),p=document.createElement('p');h.textContent=title;p.textContent=text
 modal.replaceChildren(h,p);modal.className='who';html.dataset.wait='1'
 for(const [label,click] of options){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=click;modal.append(b)}
 modal.addEventListener('close',stay);if(!modal.open)modal.showModal();modal.focus()
}
async function begin(){
 modal.removeEventListener('close',stay);modal.close();modal.className='';modal.replaceChildren();delete html.dataset.wait
 await import('./app.ts')
}
async function start():Promise<void>{
 if(who){
  // Bei schlechtem Netz beginnt das Spiel nach vier Sekunden trotzdem. Der Abgleich läuft dann nebenher weiter.
  await Promise.race([sync(),new Promise(done=>setTimeout(done,4000))])
  if(status()==='spieler'){choose();return location.reload()}
  if(status()==='zugang')return location.reload()
  return begin()
 }
 const list=await players()
 if(list==='netz')return ask('Keine Verbindung','Das Spiel braucht zum Start Internet.',[['Noch einmal versuchen',()=>location.reload()]])
 if(list==='ohne')return begin()
 if(!list.length)return ask('Noch keine Spieler','Es ist noch kein Name angelegt.',[['Für Eltern',()=>location.assign('/eltern')],['Noch einmal versuchen',()=>location.reload()]])
 ask('Wer spielt?','Tippe auf deinen Namen.',list.map(p=>[p.name,()=>{
  // Speichert der Browser nichts, geht es ohne Namen weiter. Das Spiel sagt dann, dass der Stand verloren geht.
  if(choose(p))location.reload();else void begin()
 }]))
}
void start()
