// Zugangsschutz für Testadressen. Das Passwort liegt nur als Secret PASSWORT in Cloudflare.
// OFFEN "ja" in wrangler.jsonc schaltet ihn ab, jeder andere Wert wieder ein.
// Nur Pfade innerhalb dieser Seite, sonst führt ein präparierter Link nach dem Anmelden woanders hin.
const inside=(ziel)=>{try{const u=new URL(ziel,'https://hier');return u.origin==='https://hier'&&!u.pathname.startsWith('//')&&u.pathname!=='/zugang'?u.pathname+u.search:'/'}catch{return '/'}}
const safe=s=>s.replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const page=(wrong,ziel='/')=>new Response(`<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Testzugang</title>
<style>body{font:18px system-ui;background:#020c16;color:#fff4d8;max-width:340px;margin:18vh auto;padding:0 20px}input,button{font:inherit;width:100%;box-sizing:border-box;padding:12px;margin-top:12px;border-radius:10px;border:1px solid #8799ac}button{background:#e59818;color:#07121b;font-weight:600}</style>
<h1>Walldorf Test</h1><form method="post" action="/zugang"><input type="hidden" name="danach" value="${safe(ziel)}"><label>Passwort<input type="password" name="passwort" autocomplete="current-password" autocapitalize="none" required></label><button>Öffnen</button></form>${wrong?'<p>Das Passwort stimmt nicht.</p>':''}</html>`,
 {status:wrong?403:401,headers:{'content-type':'text/html;charset=utf-8','cache-control':'no-store','x-robots-tag':'noindex'}})
const digest=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('walldorf-test:'+s)))].map(b=>b.toString(16).padStart(2,'0')).join('')
const serve=async(request,env)=>{
 const asset=await env.ASSETS.fetch(request),response=new Response(asset.body,asset)
 response.headers.set('x-robots-tag','noindex')
 return response
}
export default{async fetch(request,env){
 if(env.OFFEN==='ja'){
  if(new URL(request.url).pathname==='/zugang')return new Response(null,{status:303,headers:{location:'/'}})
  return serve(request,env)
 }
 if(!env.PASSWORT)return new Response('Testzugang nicht eingerichtet.',{status:503})
 const key=await digest(env.PASSWORT),url=new URL(request.url)
 if(request.method==='POST'&&url.pathname==='/zugang'){
  const form=await request.formData(),given=String(form.get('passwort')??'').trim(),ziel=inside(String(form.get('danach')??'/'))
  if(await digest(given)!==key)return page(true,ziel)
  return new Response(null,{status:303,headers:{location:ziel,'set-cookie':`zugang=${key}; Path=/; Max-Age=7776000; HttpOnly; Secure; SameSite=Lax`}})
 }
 if(!(request.headers.get('cookie')??'').split(/;\s*/).includes('zugang='+key))return page(false,inside(url.pathname+url.search))
 return serve(request,env)
}}
