// Progreso de la partida (hogueras, jefes, objetos y pasos de misión). Nada sale del navegador.
// Claves de localStorage: …-lit (la del menú), …-boss, …-col, …-mis, …-notas y …-perfiles (las partidas que no están en uso)
(()=>{
 const G=document.body.dataset.g,K={lit:G+'-lit',boss:G+'-boss',col:G+'-col',mis:G+'-mis'},N=G+'-notas',MU=G+'-muertes',P=G+'-perfiles',$=id=>document.getElementById(id),$$=q=>[...document.querySelectorAll(q)];
 const txt=JSON.parse($('ptxt')?.textContent||'{}'),tr=(n,d)=>{try{window.umami?.track(n,d)}catch{}};
 const leer=k=>{try{return localStorage.getItem(k)}catch{return null}},poner=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}};
 const lista=t=>{try{const a=JSON.parse(t||'[]');return Array.isArray(a)?a:[]}catch{return []}};
 const get=k=>new Set(lista(leer(K[k]))),put=(k,s)=>poner(K[k],JSON.stringify([...s]));
 const muertes=()=>{try{const o=JSON.parse(leer(MU)||'{}'),r={};for(const [k,v] of Object.entries(o||{}))if(/^[\w-]{1,60}$/.test(k)&&Number.isInteger(v)&&v>0)r[k]=Math.min(v,9999);return r}catch{return {}}};
 const boxes=$$('.ck input'),D=$('pdat')?JSON.parse($('pdat').textContent):null;
 let filter='';
 function sync(){
  const S={};for(const k in K)S[k]=get(k);
  boxes.forEach(b=>{const on=S[b.dataset.k].has(b.value);b.checked=on;b.closest('li').classList.toggle('done',on)});
  $$('.pbar').forEach(p=>{const k=p.dataset.k,ids=D?.ids[k],n=ids?ids.filter(x=>S[k].has(x)).length:boxes.filter(b=>b.dataset.k===k&&b.checked).length,t=+p.dataset.total;p.querySelector('.pn0').textContent=n;p.querySelector('s').style.width=100*n/t+'%'});
  if(D)panel(S);
  pintaMuertes();
  siguiente();apply();document.dispatchEvent(new Event('partida'));
 }
 /* muertes contra cada jefe */
 function pintaMuertes(){
  const m=muertes(),e=Object.entries(m),n=e.reduce((a,x)=>a+x[1],0),t=$('mtot');
  $$('.mu').forEach(x=>{const v=m[x.dataset.mu]||0;x.querySelector('b').textContent=v;x.querySelector('[data-d="-1"]').disabled=!v});
  if(t){t.hidden=!n;t.querySelector('b').textContent=n;const p=e.sort((a,b)=>b[1]-a[1])[0],j=p&&D?.j.find(x=>x.id===p[0]);t.querySelector('span').textContent=j?` · ${txt.peor}: ${j.n} (${p[1]})`:''}
 }
 document.addEventListener('click',e=>{const b=e.target.closest('.mu button');if(!b)return;const id=b.closest('.mu').dataset.mu,m=muertes();if(!id)return;const v=(m[id]||0)+ +b.dataset.d;if(v>0)m[id]=v;else delete m[id];poner(MU,JSON.stringify(m));pintaMuertes();if(b.dataset.d==='1')tr('boss-death',{boss:id,count:v})});
 /* ruta: señala la primera hoguera obligatoria sin marcar */
 function siguiente(){
  const b=$('pnext');if(!b)return;
  const li=$$('.rl>li'),alguna=li.some(x=>x.classList.contains('done')),n=li.find(x=>!x.classList.contains('done')&&!x.dataset.opt)||li.find(x=>!x.classList.contains('done'));
  li.forEach(x=>x.classList.toggle('next',alguna&&x===n));b.hidden=!alguna||!n;if(n)b.href='#'+n.id;
 }
 /* mi partida: tarjetas «siguiente», zonas y misiones */
 function panel(S){
  const f=D.b.filter(x=>!S.lit.has(x.id)),b=f.find(x=>!x.o)||f[0],g=D.j.filter(x=>!S.boss.has(x.id)),j=g.find(x=>!x.o)||g[0];
  const carta=(el,x,k)=>{el.classList.toggle('fin',!x);el.querySelector('h3').textContent=x?x.n:txt.fin;el.querySelector('.nz').textContent=x?x.z:'';el.querySelector('.nt').textContent=x?x.t:'';const im=el.querySelector('img');im.hidden=!x?.i;if(x?.i)im.src=x.i;const a=el.querySelector('.na a');a.hidden=!x;if(x)a.href=x.u;const bt=el.querySelector('.na button');bt.hidden=!x;bt.dataset.id=x?.id||'';const mu=el.querySelector('.mu');if(mu){mu.hidden=!x;mu.dataset.mu=x?.id||''}};
  carta($('nb'),b);carta($('nj'),j);
  $$('.zc').forEach(z=>{const ids=z.dataset.ids.split(' '),n=ids.filter(i=>S.lit.has(i)).length;z.querySelector('small').textContent=`${n}/${ids.length}`;z.querySelector('s').style.width=100*n/ids.length+'%';z.classList.toggle('full',n===ids.length)});
  $$('[data-q]').forEach(q=>{const t=+q.dataset.n;let n=0;for(let i=1;i<=t;i++)if(S.mis.has(q.dataset.q+'-'+i))n++;q.querySelector('.qn').textContent=`${n}/${t}`;q.querySelector('s').style.width=100*n/t+'%'});
 }
 function apply(){
  $$('.jf').forEach(l=>{l.hidden=filter==='left'?l.classList.contains('done'):!!filter&&l.dataset.t!==filter});
  $$('.jl').forEach(o=>{o.closest('section').hidden=![...o.children].some(l=>!l.hidden)});
 }
 const marca=(k,id,on)=>{const s=get(k);on?s.add(id):s.delete(id);put(k,s);sync();const ev={lit:['bonfire-lit','bonfire-unlit'],boss:['boss-done','boss-undone'],col:['item-done','item-undone'],mis:['quest-step','quest-step-undone']}[k][on?0:1];tr(ev,{id,count:s.size,via:'list'})};
 document.addEventListener('change',e=>{const b=e.target;if(b.matches('.ck input'))marca(b.dataset.k,b.value,b.checked)});
 $$('.na button').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.id)marca(b.dataset.k,b.dataset.id,true)}));
 $$('.jfil button').forEach(b=>b.addEventListener('click',()=>{filter=b.dataset.f;$$('.jfil button').forEach(x=>x.setAttribute('aria-pressed',x===b));apply()}));
 /* notas */
 const nt=$('notas');let st;
 if(nt){nt.value=leer(N)||'';nt.addEventListener('input',()=>{clearTimeout(st);st=setTimeout(()=>{$('nmsg').textContent=poner(N,nt.value)?txt.notaOk:txt.noGuarda},400)});addEventListener('pagehide',()=>poner(N,nt.value))}
 /* varias partidas: la activa vive en las claves de siempre; las demás, guardadas en «perfiles» */
 const foto=()=>{const o={};for(const k in K)o[k]=[...get(k)];o.notas=nt?nt.value:leer(N)||'';o.muertes=muertes();return o};
 const cargar=o=>{for(const k in K)put(k,new Set(o?.[k]||[]));poner(N,o?.notas||'');poner(MU,JSON.stringify(o?.muertes||{}));if(nt)nt.value=o?.notas||'';sync()};
 const perf=()=>{try{const p=JSON.parse(leer(P)||'null');if(p&&typeof p.act==='string'&&p.otros&&typeof p.otros==='object')return p}catch{}return {act:txt.p1,otros:{}}};
 const sel=$('psel');
 function perfiles(){if(!sel)return;const p=perf();sel.replaceChildren(...[p.act,...Object.keys(p.otros)].map(n=>new Option(n,n,n===p.act,n===p.act)));$('pdel').hidden=!Object.keys(p.otros).length}
 if(sel){
  perfiles();
  sel.addEventListener('change',()=>{const p=perf(),n=sel.value;if(n===p.act)return;const o=p.otros[n];delete p.otros[n];p.otros[p.act]=foto();p.act=n;poner(P,JSON.stringify(p));cargar(o);perfiles();tr('profile-switch')});
  $('pnew').addEventListener('click',()=>{const n=(prompt(txt.pideNombre)||'').trim().slice(0,30),p=perf();if(!n)return;if(n===p.act||Object.hasOwn(p.otros,n)||n==='__proto__'){alert(txt.existe);return}p.otros[p.act]=foto();p.act=n;poner(P,JSON.stringify(p));cargar(null);perfiles();tr('profile-new')});
  $('pdel').addEventListener('click',()=>{const p=perf(),r=Object.keys(p.otros);if(!r.length||!confirm(txt.borrar.replace('{p}',p.act)))return;p.act=r[0];const o=p.otros[r[0]];delete p.otros[r[0]];poner(P,JSON.stringify(p));cargar(o);perfiles();tr('profile-delete')});
 }
 /* copia de seguridad de la partida activa */
 $('pexp')?.addEventListener('click',()=>{
  const o=foto(),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({juego:G,hogueras:o.lit,jefes:o.boss,objetos:o.col,misiones:o.mis,muertes:o.muertes,notas:o.notas},null,1)],{type:'application/json'}));
  a.download=G+'-partida.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);tr('progress-export');
 });
 $('pimp')?.addEventListener('change',async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{
   if(f.size>2e5)throw 0;
   const d=JSON.parse(await f.text()),ok=a=>Array.isArray(a)&&a.length<500&&a.every(x=>typeof x==='string'&&/^[\w-]{1,120}$/.test(x));
   d.objetos??=[];d.misiones??=[];d.notas??='';d.muertes??={};
   if(d.juego!==G||![d.hogueras,d.jefes,d.objetos,d.misiones].every(ok)||typeof d.notas!=='string'||typeof d.muertes!=='object'||Array.isArray(d.muertes))throw 0;
   const h=foto();if((h.lit.length||h.boss.length||h.col.length||h.mis.length||h.notas||Object.keys(h.muertes).length)&&!confirm(txt.ask))return;
   cargar({lit:d.hogueras,boss:d.jefes,col:d.objetos,mis:d.misiones,muertes:d.muertes,notas:d.notas});$('pmsg').textContent=txt.ok;tr('progress-import');
  }catch{$('pmsg').textContent=txt.bad}
 });
 const copia=async t=>{try{await navigator.clipboard.writeText(t)}catch{const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.append(a);a.select();const ok=document.execCommand('copy');a.remove();if(!ok)throw 0}};
 /* compartir el progreso: menú del móvil o, si no hay, al portapapeles */
 $('pshare')?.addEventListener('click',async()=>{
  const m=Object.values(muertes()).reduce((a,b)=>a+b,0),n=k=>{const s=get(k);return D.ids[k].filter(x=>s.has(x)).length};
  const text=txt.comparte.replace('{b}',n('lit')).replace('{B}',D.ids.lit.length).replace('{j}',n('boss')).replace('{J}',D.ids.boss.length)+(m?txt.comparteM.replace('{m}',m):'');
  try{if(navigator.share&&matchMedia('(pointer:coarse)').matches)await navigator.share({text,url:txt.url});else{await copia(text+' '+txt.url);$('smsg').textContent=txt.copiado}tr('progress-share')}catch(e){if(e?.name!=='AbortError')$('smsg').textContent=txt.noCopia}
 });
 /* pantalla siempre encendida mientras la página está a la vista */
 const wk=$('pwake');
 if(wk&&'wakeLock' in navigator){
  let lock=null,quiere=false;wk.hidden=false;
  const pide=async()=>{try{lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>{lock=null;if(!quiere)wk.setAttribute('aria-pressed','false')})}catch{quiere=false}wk.setAttribute('aria-pressed',quiere)};
  wk.addEventListener('click',()=>{quiere=!quiere;if(quiere){pide();tr('wake-lock')}else{lock?.release();wk.setAttribute('aria-pressed','false')}});
  document.addEventListener('visibilitychange',()=>{if(quiere&&!lock&&document.visibilityState==='visible')pide()});
 }
 addEventListener('storage',e=>{if(Object.values(K).includes(e.key)||e.key===MU)sync();if(e.key===P)perfiles();if(e.key===N&&nt&&document.activeElement!==nt)nt.value=e.newValue||''});
 addEventListener('pageshow',sync);sync();
})();
