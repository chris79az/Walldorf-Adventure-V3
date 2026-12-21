import source from '../../content/chapters/zap-test/playable.json' with {type:'json'}
import {validate} from '../schema/index.ts'
import type {State} from '../adventure-core/index.ts'
import mark from '../../content/chapters/zap-test/assets/marke.svg?url'

const asset='/levels/zap-koffer/'
export const itemImages:Record<string,string>={marke:mark,zettel:asset+'zettel.webp'}
export const rooms:Record<string,string>={kantine:'SAP-Kantine',parkplatz:'Ladeparkplatz'}
export const words=[['fork','Gabel'],['knife','Messer'],['bowl','Schüssel'],['waiter','Kellner'],['dessert','Nachtisch']]
const files=import.meta.glob('../../content/chapters/zap-test/assets/*')
export const chapter=validate(source,path=>'../../content/chapters/zap-test/'+path in files)
export const sceneImage=(id:string)=>asset+id+'.webp'
export function progress(s:State){
  return [s.locations.marke!=='kantine',s.flags.includes('abgegeben'),
    s.flags.includes('offen')||s.locations.zettel==='inventory',s.locations.zettel==='inventory',
    s.flags.includes('strom'),s.flags.includes('geprueft'),s.finished].filter(Boolean).length
}
export function hint(s:State){
  if(s.finished)return 'Der Koffer ist abgeholt.'
  if(s.locations.zettel!=='inventory'){
    if(s.room==='parkplatz')return 'In der Kantine weiß Chani, wo der Abholzettel ist.'
    if(s.flags.includes('offen'))return 'Nimm den blauen Zettel aus dem Fundfach.'
    if(s.flags.includes('abgegeben'))return 'Das Fundfach ist entriegelt. Öffne es.'
    if(s.locations.marke==='inventory')return 'Gib Chani die Abholmarke aus deinem Inventar.'
    return 'Auf dem Tisch liegt eine goldene Marke. Nimm sie mit.'
  }
  if(s.room==='kantine')return 'Geh zum Ladeparkplatz. Dort steht der Leser.'
  if(s.flags.includes('geprueft'))return 'Drücke die grüne Bestätigung.'
  return s.flags.includes('strom')?'Benutze den Zettel mit dem Leser.':'Drücke die rote Taste.'
}

export function scenery(s:State){
  const open=s.flags.includes('offen'), unlocked=s.flags.includes('abgegeben')
  const on=s.flags.includes('strom'),ready=s.flags.includes('geprueft')
  return s.room==='kantine' ? `
    <path d="M804 293H942L990 331L942 369H804Z" fill="#16293a" stroke="#f8ce62" stroke-width="5"/>
    <text x="888" y="343">PARKEN</text>
    ${s.locations.marke==='kantine'?'<image href="'+mark+'" x="321" y="359" width="87" height="87"/>':''}
    <ellipse cx="153" cy="741" rx="131" ry="15" opacity=".3"/>
    <g stroke="#0a1422" stroke-width="7" stroke-linejoin="round">
      <path d="M28 513L57 485H258V722L230 745H28Z" fill="#182737"/>
      <rect x="28" y="511" width="201" height="233" rx="13" fill="url(#metal)"/>
      <rect x="44" y="558" width="168" height="129" rx="9" fill="#07101f"/>
      ${open?'<path d="M44 559L6 532V711L44 685Z" fill="url(#metal)"/>':
       '<rect x="44" y="558" width="168" height="129" rx="9" fill="#4a637b"/><path d="M91 609H164" stroke-width="15"/>'}
      <circle cx="128" cy="715" r="13" fill="${unlocked?'#70ffb3':'#d83632'}"/>
    </g><text x="129" y="545" style="font-size:28px">FUNDFACH</text>
    ${open&&s.locations.zettel==='kantine'?'<image href="'+itemImages.zettel+'" x="68" y="567" width="125" height="100"/>':''}`:
    `<path d="M956 250H787L741 290L787 330H956Z" fill="#16293a" stroke="#f8ce62" stroke-width="5"/>
    <text x="864" y="302">KANTINE</text>
    <g stroke="#091424" stroke-width="8">
      <rect x="634" y="687" width="280" height="107" rx="14" fill="#273849"/>
      <rect x="574" y="573" width="400" height="161" rx="23" fill="url(#metal)"/>
      <circle cx="646" cy="651" r="44" fill="#e13931"/>
      <path d="M646 621V648M631 633a24 24 0 1 0 30 0" fill="none" stroke="white"/>
      <rect x="713" y="597" width="123" height="111" rx="9" fill="#131b2b"/>
      <path d="M727 680H820" stroke-width="13" stroke="#bacedc"/>
      <rect x="724" y="614" width="100" height="39" fill="${on?'#76f89f':'#394858'}"/>
      <circle cx="905" cy="651" r="44" fill="${ready?'#16cd61':'#426453'}"/>
      <path d="M884 650l16 16 26-32" stroke="white" fill="none"/>
    </g><text x="774" y="773">ABHOLUNG</text>`
}
