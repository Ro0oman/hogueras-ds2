// Uso sin conexión. Páginas: primero la red y, si falla o tarda, la copia. Imágenes, fuentes, CSS y JS: primero la copia.
const V='__V__',PAG='pag-'+V,EST='est-v1',FONDOS=['/img/fondo-menu.webp','/img/fondo-bg.webp'];
const BASE=l=>[`/${l}/`,`/${l}/ruta/`,`/${l}/jefes/`,`/${l}/partida/`,`/${l}/equipo/`,`/${l}/online/`].map(u=>l==='en'?u.replace('ruta','route').replace('jefes','bosses').replace('partida','progress').replace("equipo","gear"):u).concat(`/${l}/details.json`,`/${l}/data.json`);
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==PAG&&x!==EST).map(x=>caches.delete(x)))).then(()=>caches.open(EST)).then(async c=>{for(const q of await c.keys())if(new URL(q.url).search)await c.delete(q)}).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{const l=e.data?.lang;if(l!=='es'&&l!=='en')return;e.waitUntil(caches.open(PAG).then(async c=>{for(const u of BASE(l))if(!await c.match(u))await c.add(u).catch(()=>{});
 /* y lo que esas páginas necesitan para verse: estilos, scripts, fuentes y fondos */
 const e=await caches.open(EST),q=new Set(['/fonts/eb-garamond-latin-400-normal.woff2','/fonts/eb-garamond-latin-600-normal.woff2','/favicon.svg',...FONDOS]);
 for(const u of BASE(l).slice(0,6)){const r=await c.match(u);if(r)for(const m of (await r.text()).matchAll(/(?:href|src)="(\/[\w-]+\.(?:css|js)\?v=\w+)"/g))q.add(m[1])}
 for(const u of q)if(!await e.match(u))await e.add(u).catch(()=>{})}))});
const guarda=async(n,q,r)=>{if(r.ok&&r.status===200&&!r.redirected){const c=await caches.open(n);await c.put(q,r.clone())}return r};
self.addEventListener('fetch',e=>{
 const q=e.request,u=new URL(q.url);
 if(q.method!=='GET'||u.origin!==location.origin||q.headers.has('range')||/\.(mp3|xml|txt)$/.test(u.pathname)||u.pathname==='/sw.js')return;
 if(/\.(css|js|woff2|webp|png|jpg|svg|ico)$/.test(u.pathname)){e.respondWith(caches.match(q).then(c=>c||fetch(q).then(r=>guarda(EST,q,r))));return}
 const red=fetch(q).then(r=>guarda(PAG,q,r));
 e.waitUntil(red.catch(()=>{}));
 e.respondWith((async()=>{
  const tarde=new Promise(r=>setTimeout(r,3500));
  const r=await Promise.race([red.catch(()=>null),tarde]);if(r)return r;
  const c=await caches.match(q,{ignoreSearch:true});if(c)return c;
  try{return await red}catch{if(q.mode==='navigate'){const l=u.pathname.startsWith('/en')?'en':'es';const p=await caches.match(BASE(l)[3]);if(p)return Response.redirect(BASE(l)[3])}return Response.error()}
 })());
});
