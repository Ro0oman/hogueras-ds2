// Comprueba antes del despliegue que los vídeos de src/videos.json siguen existiendo y se pueden incrustar.
// Falla (código 1) si un vídeo fue borrado, es privado o ya no deja incrustarse, o si algún segundo
// cae fuera de su duración. Si YouTube no responde (red), solo avisa: no bloquea el despliegue.
import {readFileSync} from 'node:fs';
const V=JSON.parse(readFileSync('src/videos.json','utf8'));
const ids=new Set(JSON.parse(readFileSync('src/hogueras.json','utf8')).areas.flatMap(a=>a.hogueras.map(h=>h.id)));
const errs=[],warns=[];
const get=async(u,o={})=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);try{return await fetch(u,{...o,signal:c.signal})}finally{clearTimeout(t)}};
for(const [lang,{videos,marks}] of Object.entries(V)){
 const maxMark={};
 for(const [id,[v,s]] of Object.entries(marks)){
  if(!ids.has(id))errs.push(`${lang}: la hoguera «${id}» no existe`);
  if(!videos[v])errs.push(`${lang}: ${id} usa el vídeo ${v}, que no está en "videos"`);
  if(!Number.isInteger(s)||s<0)errs.push(`${lang}: ${id} tiene un segundo no válido (${s})`);
  maxMark[v]=Math.max(maxMark[v]||0,s);
 }
 for(const [v,info] of Object.entries(videos)){
  try{
   const r=await get(`https://www.youtube.com/oembed?url=${encodeURIComponent('https://www.youtube.com/watch?v='+v)}&format=json`);
   if(r.status===404)errs.push(`${lang}: el vídeo ${v} (${info.by}) ya no existe o es privado`);
   else if(r.status===401||r.status===403)errs.push(`${lang}: el vídeo ${v} (${info.by}) ya no permite incrustarse`);
   else if(!r.ok)warns.push(`${lang}: oEmbed de ${v} respondió ${r.status}`);
   else{
    const p=await get(`https://www.youtube.com/watch?v=${v}`,{headers:{'accept-language':'en','user-agent':'Mozilla/5.0'}});
    const m=(await p.text()).match(/"lengthSeconds":"(\d+)"/);
    if(m&&maxMark[v]>=+m[1])errs.push(`${lang}: hay un segundo (${maxMark[v]}) fuera de la duración del vídeo ${v} (${m[1]} s); ¿lo han recortado?`);
    else if(!m)warns.push(`${lang}: no pude leer la duración de ${v}`);
   }
  }catch(e){warns.push(`${lang}: sin respuesta de YouTube para ${v} (${e.name}); no se comprobó`)}
 }
}
for(const w of warns)console.warn('AVISO  '+w);
for(const e of errs)console.error('ERROR  '+e);
const n=Object.values(V).reduce((a,x)=>a+Object.keys(x.videos).length,0);
console.log(errs.length?`✗ ${errs.length} problema(s) con los vídeos`:`✓ ${n} vídeo(s) comprobados`);
process.exit(errs.length?1:0);
