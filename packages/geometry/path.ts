// Wegsuche auf begehbaren Flächen. Rein rechnerisch, ohne DOM und ohne Kapitelwissen.
export type Point = readonly [number, number]
export type Ground = { walkable:Point[][]; obstacles:Point[][] }

const dist=(a:Point,b:Point)=>Math.hypot(a[0]-b[0],a[1]-b[1])

export function inside([x,y]:Point,poly:Point[]):boolean {
  let hit=false
  for (let i=0,j=poly.length-1;i<poly.length;j=i++) {
    const [ax,ay]=poly[i]!, [bx,by]=poly[j]!
    if ((ay>y)!==(by>y) && x<(bx-ax)*(y-ay)/(by-ay)+ax) hit=!hit
  }
  return hit
}

export const free=(p:Point,g:Ground)=>
  g.walkable.some(w=>inside(p,w)) && !g.obstacles.some(o=>inside(p,o))

function clear(a:Point,b:Point,g:Ground):boolean {
  const n=Math.max(1,Math.ceil(dist(a,b)/2))
  for (let i=0;i<=n;i++)
    if (!free([a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n],g)) return false
  return true
}

// Tipps neben den Boden führen zum nächstgelegenen begehbaren Punkt.
export function nearest(p:Point,g:Ground):Point | null {
  if (free(p,g)) return p
  let best:Point | null=null
  for (const poly of [...g.walkable,...g.obstacles]) poly.forEach((a,i)=>{
    const b=poly[(i+1)%poly.length]!
    const dx=b[0]-a[0], dy=b[1]-a[1], len=Math.hypot(dx,dy)
    if (!len) return
    const u=Math.max(.01,Math.min(.99,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/len**2))
    for (const side of [-2,2]) {
      const q:Point=[a[0]+dx*u-dy/len*side,a[1]+dy*u+dx/len*side]
      if (free(q,g) && (!best || dist(p,q)<dist(p,best))) best=q
    }
  })
  return best
}

// Ecken knapp neben den Kanten genügen als Zwischenpunkte für den kürzesten Weg.
function corners(g:Ground):Point[] {
  return [...g.walkable,...g.obstacles].flatMap(poly=>poly.flatMap((p,i)=>{
    const a=poly[(i+poly.length-1)%poly.length]!, b=poly[(i+1)%poly.length]!
    const la=dist(a,p)||1, lb=dist(b,p)||1
    let x=(a[0]-p[0])/la+(b[0]-p[0])/lb, y=(a[1]-p[1])/la+(b[1]-p[1])/lb
    const l=Math.hypot(x,y)
    if (l<.01) return []
    x/=l; y/=l
    return ([[p[0]+x*4,p[1]+y*4],[p[0]-x*4,p[1]-y*4]] as Point[]).filter(q=>free(q,g))
  }))
}

export function planner(g:Ground) {
  const nodes=corners(g)
  const links=nodes.map((a,i)=>nodes.flatMap((b,j)=>i!==j && clear(a,b,g) ? [j] : []))
  // Liefert die Punkte nach dem Start oder null, wenn kein Weg existiert.
  return (from:Point,to:Point):Point[] | null=>{
    const start=nearest(from,g), goal=nearest(to,g)
    if (!start || !goal) return null
    if (clear(start,goal,g)) return [goal]
    const cost=nodes.map(n=>clear(start,n,g) ? dist(start,n) : Infinity)
    const via=nodes.map(()=>-1), open=new Set(nodes.keys())
    let end=-1, best=Infinity
    while (open.size) {
      let i=-1
      for (const k of open) if (i<0 || cost[k]!<cost[i]!) i=k
      if (cost[i]!>=best) break
      open.delete(i)
      const rest=dist(nodes[i]!,goal)
      if (cost[i]!+rest<best && clear(nodes[i]!,goal,g)) { best=cost[i]!+rest; end=i }
      for (const j of links[i]!) {
        const c=cost[i]!+dist(nodes[i]!,nodes[j]!)
        if (c<cost[j]!) { cost[j]=c; via[j]=i }
      }
    }
    if (end<0) return null
    const path=[goal]
    for (let i=end;i>=0;i=via[i]!) path.unshift(nodes[i]!)
    return path
  }
}
