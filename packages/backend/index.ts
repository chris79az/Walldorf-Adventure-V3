import type {Env} from './db.ts'
import {handle} from './gate.ts'
import {page} from './html.ts'
// Cloudflare erlaubt hier nur den Server selbst, keine weiteren Exporte.
export default {fetch:(r:Request,env:Env)=>handle(r,env).catch((e:unknown)=>{
 console.error(e)
 return new URL(r.url).pathname.startsWith('/api/')?new Response('{"error":"gestört"}',{status:503,headers:{'content-type':'application/json'}})
  :page(503,'Walldorf Adventure','<p><a style="color:#ffd545" href="">Noch einmal versuchen</a></p>','Das Spiel ist gerade nicht erreichbar.')
})}
