// Avisa a Bing, Yandex y otros (protocolo IndexNow) de las páginas del sitemap publicado.
// Uso, después de un despliegue: node scripts/indexnow.mjs [ruta que deben contener las URL]
// La clave es pública por diseño: demuestra que el sitio es nuestro porque está en public/<clave>.txt
import {readFileSync,readdirSync} from 'node:fs';
const SITE=(process.env.SITE_URL||readFileSync('build.mjs','utf8').match(/SITE_URL\|\|'([^']+)'/)[1]).replace(/\/$/,''),host=new URL(SITE).host;
const f=readdirSync('public').find(x=>/^[0-9a-f]{32}\.txt$/.test(x)),key=f.slice(0,-4);
const vivo=await fetch(`${SITE}/${f}`);if(!vivo.ok||(await vivo.text()).trim()!==key){console.error('La clave aún no está publicada en '+SITE);process.exit(1)}
const filtro=process.argv[2]||'',urlList=[...(await(await fetch(SITE+'/sitemap.xml')).text()).matchAll(/<loc>([^<]+)/g)].map(m=>m[1]).filter(u=>u.includes(filtro));
const r=await fetch('https://api.indexnow.org/indexnow',{method:'POST',headers:{'content-type':'application/json; charset=utf-8'},body:JSON.stringify({host,key,keyLocation:`${SITE}/${f}`,urlList})});
console.log(`${host}: ${urlList.length} URL enviadas → ${r.status} ${r.statusText}`);process.exit(r.ok?0:1);
