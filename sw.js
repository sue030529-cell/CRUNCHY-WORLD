const root=self.registration.scope
const version='cw-pages-1'
const shell=new URL('index.html',root).href
const immutable=/^[a-z-]+-[a-f0-9]{12}\.(js|json)$/
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(version)
 const html=await fetch(shell,{cache:'reload'})
 const text=await html.clone().text()
 const engine=text.match(/engineURL="(play-[\da-f]{12}\.js)"/)
 if(!html.ok||!engine||!text.endsWith('</html>'))throw Error('Incomplete game')
 await cache.add(new URL(engine[1],root).href)
 await cache.put(shell,html)
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET'||!req.url.startsWith(root))return
 const name=req.url.slice(root.length).split('?')[0]
 if(immutable.test(name)){
  event.respondWith((async()=>{
   const cache=await caches.open(version),hit=await cache.match(req)
   if(hit)return hit
   const res=await fetch(req)
   if(res.ok&&res.status===200)await cache.put(req,res.clone()).catch(()=>{})
   return res
  })())
 }else if(req.mode==='navigate'&&(!name||name==='index.html')){
  const cache=caches.open(version)
  const refresh=(async()=>{
   const response=await fetch(req,{cache:'no-cache'})
   if(!response.ok)throw Error('offline')
   const text=await response.clone().text()
   if(!text.endsWith('</html>'))throw Error('incomplete')
   const engine=text.match(/engineURL="(play-[\da-f]{12}\.js)"/)
   const db=await cache
   if(engine&&!await db.match(root+engine[1]))await db.add(root+engine[1])
   await db.put(shell,response.clone())
   return response
  })()
  event.waitUntil(refresh.catch(()=>{}))
  event.respondWith((async()=>{
   const hit=await (await cache).match(shell)
   if(!hit)return refresh
   if(new URL(req.url).searchParams.has('v'))return Promise.race([refresh.catch(()=>hit),new Promise(r=>setTimeout(()=>r(hit),1800))])
   return hit
  })())
 }
})
