import {expect,test} from 'vitest'
import {aimed,FINGER,REACH} from '../packages/geometry/tap.ts'
import type {Point} from '../packages/geometry/path.ts'
const box=(id:string,x:number,y:number,w:number,h:number)=>({id,polygon:[[x,y],[x+w,y],[x+w,y+h],[x,y+h]] as Point[]})
const big=box('groß',0,0,200,200),small=box('klein',100,100,20,20),other=box('zweites',135,100,20,20),tall=box('person',300,0,30,200)
const at=(x:number,y:number,direct?:string)=>aimed([x,y],[big,small,other,tall],1,direct)
test('ein kleines Ziel ist fingergroß, auch mitten in einem großen',()=>{
 expect(at(110,110)).toBe('klein');expect(at(110,130)).toBe('klein');expect(at(92,110)).toBe('klein')
 expect(at(110,135)).toBe('groß');expect(at(30,30)).toBe('groß')
})
test('zwischen zwei kleinen Zielen gewinnt das nähere',()=>{expect(at(126,110)).toBe('klein');expect(at(129,110)).toBe('zweites')})
test('eine schmale Person wird breiter, nimmt einem getroffenen Ziel aber nichts weg',()=>{
 expect(at(295,50)).toBe('person');expect(at(290,50)).toBeUndefined()
 expect(aimed([198,50],[big,box('person',202,0,30,200)],1)).toBe('groß')
})
test('weit daneben bleibt daneben, das goldene Zeichen zählt immer',()=>{
 expect(at(250,300)).toBeUndefined();expect(at(250,300,'klein')).toBe('klein');expect(FINGER).toBe(44)
})
test('mit gewählter Aktion zählt auch ein Tipp knapp neben ein großes Ziel, aber nie statt eines getroffenen',()=>{
 expect(aimed([100,225],[big,tall],1)).toBeUndefined();expect(aimed([100,225],[big,tall],1,undefined,REACH)).toBe('groß')
 expect(aimed([100,240],[big,tall],1,undefined,REACH)).toBeUndefined();expect(aimed([190,100],[big,box('daneben',201,90,60,60)],1,undefined,REACH)).toBe('groß')
})
test('auf kleinen Bildschirmen wächst die Fläche im Bild mit',()=>expect(aimed([110,160],[small],.4)).toBe('klein'))
