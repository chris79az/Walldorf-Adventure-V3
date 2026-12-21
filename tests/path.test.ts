import {expect,test} from 'vitest'
import {free,nearest,planner,type Point} from '../packages/geometry/path.ts'
const ground={walkable:[[[0,0],[200,0],[200,100],[0,100]]] as Point[][],
 obstacles:[[[80,-10],[120,-10],[120,70],[80,70]]] as Point[][]}
test('gerader Weg ohne Hindernis',()=>expect(planner(ground)([10,90],[190,90])).toEqual([[190,90]]))
test('Weg führt um das Hindernis und bleibt überall auf dem Boden',()=>{
 const from:Point=[10,20],path=planner(ground)(from,[190,20])!
 expect(path.length).toBeGreaterThan(1)
 let a=from
 for(const b of path){
  for(let i=0;i<=50;i++)expect(free([a[0]+(b[0]-a[0])*i/50,a[1]+(b[1]-a[1])*i/50],ground)).toBe(true)
  a=b
 }
})
test('Tipp neben den Boden führt zum nächsten freien Punkt',()=>{
 const p=nearest([50,400],ground)!
 expect(free(p,ground)).toBe(true);expect(p[0]).toBeCloseTo(50,0)
})
test('getrennte Flächen haben keinen Weg',()=>{
 const split={walkable:ground.walkable,obstacles:[[[80,-10],[120,-10],[120,110],[80,110]]] as Point[][]}
 expect(planner(split)([10,50],[190,50])).toBeNull()
})
