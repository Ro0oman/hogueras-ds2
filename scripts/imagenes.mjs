// Descarga de la wiki de Fextralife la miniatura de cada área del menú de viaje ("<Área>-area.png")
// y la guarda en public/img/areas/<id>.<ext>. Uso: node scripts/imagenes.mjs [--force]
// Fuente: https://darksouls2.wiki.fextralife.com (se cita en el pie y en el README).
import {readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync} from 'node:fs';
const data=JSON.parse(readFileSync('src/hogueras.json','utf8'));
const WIKI='https://darksouls2.wiki.fextralife.com/';
const UA={'user-agent':'Mozilla/5.0 (fan site image sync)'};
// nombres de página que no coinciden con area_en
const PAGE={'Brightstone Cove Tseldora':'Brightstone Cove Tseldora','Shulva, Sanctum City':'Shulva, Sanctum City','Frozen Eleum Loyce':'Frozen Eleum Loyce'};
const force=process.argv.includes('--force');
mkdirSync('public/img/areas',{recursive:true});
const have=new Set(readdirSync('public/img/areas').map(f=>f.replace(/\.\w+$/,'')));
const miss=[];
for(const a of data.areas){
 if(have.has(a.id)&&!force)continue;
 const page=(PAGE[a.area_en]||a.area_en).replace(/ /g,'+').replace(/'/g,'%27').replace(/,/g,'%2C');
 try{
  const html=await (await fetch(WIKI+page,{headers:UA})).text();
  const m=[...html.matchAll(/src="(\/file\/darksouls2\/[^"]*?-area\.(png|jpe?g))"/gi)][0]
       ||[...html.matchAll(/src="(https:\/\/static\d?\.fextralifeimages\.com\/file\/darksouls2\/[^"]*?-area\.(png|jpe?g))"/gi)][0];
  if(!m)throw new Error('sin imagen -area en '+WIKI+page);
  const src=m[1].startsWith('http')?m[1]:'https://static0.fextralifeimages.com'+m[1];
  const r=await fetch(src,{headers:UA});if(!r.ok)throw new Error(r.status+' '+src);
  const ext=m[2].toLowerCase().replace('jpeg','jpg');
  writeFileSync(`public/img/areas/${a.id}.${ext}`,Buffer.from(await r.arrayBuffer()));
  console.log('ok ',a.id,'<-',src);
 }catch(e){miss.push(a.id);console.log('FALTA',a.id,e.message)}
 await new Promise(r=>setTimeout(r,400));
}
console.log(miss.length?`Faltan ${miss.length}: ${miss.join(', ')}`:'Todas las áreas tienen imagen.');
