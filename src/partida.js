// Progreso de la partida (hogueras, jefes, objetos y pasos de misión). Nada sale del navegador.
// Claves de localStorage: …-lit (la del menú), …-boss, …-col, …-mis, …-notas y …-perfiles (las partidas que no están en uso)
(()=>{
 const G=document.body.dataset.g,K={lit:G+'-lit',boss:G+'-boss',col:G+'-col',mis:G+'-mis'},N=G+'-notas',P=G+'-perfiles',$=id=>document.getElementById(id),$$=q=>[...document.querySelectorAll(q)];
 const txt=JSON.parse($('ptxt')?.textContent||'{}'),tr=(n,d)=>{try{window.umami?.track(n,d)}catch{}};
 const leer=k=>{try{return localStorage.getItem(k)}catch{return null}},poner=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}};
 const lista=t=>{try{const a=JSON.parse(t||'[]');return Array.isArray(a)?a:[]}catch{return []}};
 const get=k=>new Set(lista(leer(K[k]))),put=(k,s)=>poner(K[k],JSON.stringify([...s]));
 const boxes=$$('.ck input'),D=$('pdat')?JSON.parse($('pdat').textContent):null;
 let filter='';
 function sync(){
  const S={};for(const k in K)S[k]=get(k);
  boxes.forEach(b=>{const on=S[b.dataset.k].has(b.value);b.checked=on;b.closest('li').classList.toggle('done',on)});
  $$('.pbar').forEach(p=>{const k=p.dataset.k,ids=D?.ids[k],n=ids?ids.filter(x=>S[k].has(x)).length:boxes.filter(b=>b.dataset.k===k&&b.checked).length,t=+p.dataset.total;p.querySelector('.pn0').textContent=n;p.querySelector('s').style.width=100*n/t+'%'});
  if(D)panel(S);
  siguiente();apply();document.dispatchEvent(new Event('partida'));
 }
 /* ruta: señala la primera hoguera obligatoria sin marcar */
 function siguiente(){
  const b=$('pnext');if(!b)return;
  const li=$$('.rl>li'),alguna=li.some(x=>x.classList.contains('done')),n=li.find(x=>!x.classList.contains('done')&&!x.dataset.opt)||li.find(x=>!x.classList.contains('done'));
  li.forEach(x=>x.classList.toggle('next',alguna&&x===n));b.hidden=!alguna||!n;if(n)b.href='#'+n.id;
 }
 /* mi partida: tarjetas «siguiente», zonas y misiones */
 function panel(S){
  const f=D.b.filter(x=>!S.lit.has(x.id)),b=f.find(x=>!x.o)||f[0],g=D.j.filter(x=>!S.boss.has(x.id)),j=g.find(x=>!x.o)||g[0];
  const carta=(el,x,k)=>{el.classList.toggle('fin',!x);el.querySelector('h3').textContent=x?x.n:txt.fin;el.querySelector('.nz').textContent=x?x.z:'';el.querySelector('.nt').textContent=x?x.t:'';const im=el.querySelector('img');im.hidden=!x?.i;if(x?.i)im.src=x.i;const a=el.querySelector('a');a.hidden=!x;if(x)a.href=x.u;const bt=el.querySelector('button');bt.hidden=!x;bt.dataset.id=x?.id||''};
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
 $$('.ncard button').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.id)marca(b.dataset.k,b.dataset.id,true)}));
 $$('.jfil button').forEach(b=>b.addEventListener('click',()=>{filter=b.dataset.f;$$('.jfil button').forEach(x=>x.setAttribute('aria-pressed',x===b));apply()}));
 /* notas */
 const nt=$('notas');let st;
 if(nt){nt.value=leer(N)||'';nt.addEventListener('input',()=>{clearTimeout(st);st=setTimeout(()=>{$('nmsg').textContent=poner(N,nt.value)?txt.notaOk:txt.noGuarda},400)});addEventListener('pagehide',()=>poner(N,nt.value))}
 /* varias partidas: la activa vive en las claves de siempre; las demás, guardadas en «perfiles» */
 const foto=()=>{const o={};for(const k in K)o[k]=[...get(k)];o.notas=nt?nt.value:leer(N)||'';return o};
 const cargar=o=>{for(const k in K)put(k,new Set(o?.[k]||[]));poner(N,o?.notas||'');if(nt)nt.value=o?.notas||'';sync()};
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
  const o=foto(),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({juego:G,hogueras:o.lit,jefes:o.boss,objetos:o.col,misiones:o.mis,notas:o.notas},null,1)],{type:'application/json'}));
  a.download=G+'-partida.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);tr('progress-export');
 });
 $('pimp')?.addEventListener('change',async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{
   if(f.size>2e5)throw 0;
   const d=JSON.parse(await f.text()),ok=a=>Array.isArray(a)&&a.length<500&&a.every(x=>typeof x==='string'&&/^[\w-]{1,120}$/.test(x));
   d.objetos??=[];d.misiones??=[];d.notas??='';
   if(d.juego!==G||![d.hogueras,d.jefes,d.objetos,d.misiones].every(ok)||typeof d.notas!=='string')throw 0;
   const h=foto();if((h.lit.length||h.boss.length||h.col.length||h.mis.length||h.notas)&&!confirm(txt.ask))return;
   cargar({lit:d.hogueras,boss:d.jefes,col:d.objetos,mis:d.misiones,notas:d.notas});$('pmsg').textContent=txt.ok;tr('progress-import');
  }catch{$('pmsg').textContent=txt.bad}
 });
 addEventListener('storage',e=>{if(Object.values(K).includes(e.key))sync();if(e.key===P)perfiles();if(e.key===N&&nt&&document.activeElement!==nt)nt.value=e.newValue||''});
 addEventListener('pageshow',sync);sync();
})();
