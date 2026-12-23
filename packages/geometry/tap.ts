import {inside,type Point} from './path.ts'
// Welches Ziel meint ein Finger? Rein rechnerisch, Spiel und Prüfer benutzen dieselbe Funktion.
export const FINGER=44 // Bildschirmpunkte, so groß ist jedes Ziel mindestens
export type Spot={id:string; polygon:readonly Point[]}
// Kleinstes Handy, für das geprüft wird: So groß erscheint eine Szene dort je Bildpunkt.
export const phone=([w,h]:readonly [number,number])=>Math.min(390/w,238/h)

// spots in Zeichenreihenfolge, das letzte liegt oben. scale: Bildschirmpunkte je Bildpunkt.
// direct: was die Oberfläche schon als getroffen meldet, etwa über das goldene Zeichen.
// reach: Hat der Spieler schon eine Aktion gewählt, zählt auch ein Tipp neben allen Zielen, so viele Bildschirmpunkte weit.
export const REACH=32
export function aimed(tap:Point,spots:readonly Spot[],scale:number,direct?:string,reach=0):string | undefined {
  const list=spots.map(s=>{
    const xs=s.polygon.map(p=>p[0]),ys=s.polygon.map(p=>p[1]),l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys)
    const ex=Math.max(0,(FINGER/scale-(r-l))/2),ey=Math.max(0,(FINGER/scale-(b-t))/2)
    const near=tap[0]>=l-ex && tap[0]<=r+ex && tap[1]>=t-ey && tap[1]<=b+ey
    // Abstand zum Rand zuerst, bei Gleichstand zur Mitte
    const gap=Math.hypot(Math.max(l-tap[0],0,tap[0]-r),Math.max(t-tap[1],0,tap[1]-b))
    return {id:s.id,near,tiny:ex>0 && ey>0,gap,middle:Math.hypot((l+r)/2-tap[0],(t+b)/2-tap[1]),hit:inside(tap,s.polygon as Point[])}
  })
  const top=list.find(s=>s.id===direct) ?? list.filter(s=>s.hit).at(-1)
  if (top?.tiny) return top.id
  // Etwas Winziges in etwas Großem gewinnt auch knapp daneben. Neben allem anderen zählt jedes Ziel in Fingergröße.
  const close=list.filter(s=>s.near && (s.tiny || !top)).sort((a,b)=>a.gap-b.gap || a.middle-b.middle)
  const next=reach?list.filter(s=>s.gap*scale<=reach).sort((a,b)=>a.gap-b.gap || a.middle-b.middle)[0]:undefined
  return close[0]?.id ?? top?.id ?? next?.id
}
