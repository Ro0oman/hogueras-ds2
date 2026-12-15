// Comprobaciones de SEO sobre dist/ (ejecutar tras `node build.mjs`). Sale con código 1 si hay errores.
import {readFileSync,existsSync,readdirSync,statSync} from 'node:fs';
import {join} from 'node:path';
const SITE=(process.env.SITE_URL||'https://ds2bonfires.romandev.app').replace(/\/$/,'');
const files=[];(function walk(d){for(const f of readdirSync(d)){const p=join(d,f);statSync(p).isDirectory()?walk(p):f==='index.html'&&files.push(p)}})('dist');
const errs=[],warns=[],titles=new Map(),descs=new Map();
const pathOf=f=>'/'+f.replace(/\\/g,'/').replace(/^dist\//,'').replace(/index\.html$/,'');
const known=new Set(files.map(pathOf));
const dec=t=>t&&t.replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
const get=(h,re)=>dec((h.match(re)||[])[1]);
for(const f of files){
 const p=pathOf(f);if(p==='/')continue;const h=readFileSync(f,'utf8');
 const t=get(h,/<title>([^<]*)<\/title>/),d=get(h,/<meta name="description" content="([^"]*)"/);
 const e=m=>errs.push(`${p}: ${m}`),w=m=>warns.push(`${p}: ${m}`);
 if(!t)e('sin <title>');else{if(t.length>70)w(`title largo (${t.length})`);(titles.get(t)||titles.set(t,[]).get(t)).push(p)}
 if(!d)e('sin meta description');else{if(d.length<60)w(`description corta (${d.length})`);if(d.length>165)e(`description larga (${d.length})`);(descs.get(d)||descs.set(d,[]).get(d)).push(p)}
 const canon=get(h,/<link rel="canonical" href="([^"]*)"/);if(canon!==SITE+p)e(`canonical ${canon}`);
 const h1=(h.match(/<h1[ >]/g)||[]).length;if(h1!==1)e(`${h1} h1`);
 const alts=[...h.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map(m=>[m[1],m[2]]);
 if(!alts.some(a=>a[0]==='x-default'))e('sin hreflang x-default');
 for(const [lg,u] of alts){const q=u.replace(SITE,'');if(!known.has(q))e(`hreflang ${lg} apunta a ${q} (no existe)`);
  else if(lg!=='x-default'){const o=readFileSync(join('dist',q,'index.html'),'utf8');if(!o.includes(`hreflang="${p.split('/')[1]}" href="${SITE}${p}"`)&&lg!==p.split('/')[1])e(`hreflang no recíproco con ${q}`)}}
 for(const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)){try{JSON.parse(m[1])}catch{e('JSON-LD inválido')}}
 if(!/<script type="application\/ld\+json">/.test(h))e('sin JSON-LD');
 if(!get(h,/<meta property="og:image" content="([^"]*)"/))e('sin og:image');
 for(const m of h.matchAll(/<a [^>]*href="(\/[^"#?]*)"/g)){const u=m[1];if(/\.[a-z0-9]+$/i.test(u))continue;if(!known.has(u))e(`enlace roto ${u}`)}
}
for(const [k,v] of titles)if(v.length>1)errs.push(`title repetido en ${v.length} páginas: ${k}`);
for(const [k,v] of descs)if(v.length>1)errs.push(`description repetida en ${v.length} páginas: ${k.slice(0,60)}…`);
if(!existsSync('dist/sitemap.xml'))errs.push('falta sitemap.xml');else{
 const sm=readFileSync('dist/sitemap.xml','utf8'),locs=[...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1].replace(SITE,''));
 if(locs.length!==known.size-1)errs.push(`sitemap: ${locs.length} URL y ${known.size-1} páginas`);
 for(const u of locs)if(!known.has(u))errs.push(`sitemap: ${u} no existe`)}
const rb=existsSync('dist/robots.txt')&&readFileSync('dist/robots.txt','utf8');if(!rb||!rb.includes(`Sitemap: ${SITE}/sitemap.xml`))errs.push('robots.txt sin Sitemap');
console.log(`${files.length-1} páginas revisadas · ${errs.length} errores · ${warns.length} avisos`);
errs.slice(0,25).forEach(x=>console.log('ERROR',x));warns.slice(0,10).forEach(x=>console.log('aviso',x));
process.exit(errs.length?1:0);
