// «¿Puedo jugar con mi amigo?»: DS1 compara nivel y arma; DS2, la memoria de almas. Los datos se guardan en este navegador (…-online)
(()=>{
 const f=document.getElementById('onf');if(!f)return;
 const G=document.body.dataset.g,K=G+'-online',C=JSON.parse(document.getElementById('ont').textContent),T=C.t,$=id=>document.getElementById(id);
 const num=n=>n.toLocaleString(document.documentElement.lang==='es'?'es-ES':'en-US',{useGrouping:'always'}),pon=(s,o)=>s.replace(/\{(\w+)\}/g,(_,k)=>o[k]);
 const val=(k,a,b)=>Math.min(b,Math.max(a,Math.floor(+f.elements[k].value)||a));
 const lee=()=>{try{return JSON.parse(localStorage.getItem(K)||'null')||{}}catch{return {}}};
 const di=(clase,t,l)=>{const v=$('onv');v.className='onv '+clase;v.querySelector('b').textContent=t;v.querySelector('p').textContent=l};
 let pinta;
 if(G==='ds1'){
  /* opciones de mejora según el tipo de arma: índice = nivel de mejora, valor = nivel de emparejamiento */
  const opciones=q=>{const s=f.elements['m'+q],v=+s.value||0,L=C.tipos[f.elements['t'+q].value];s.replaceChildren(...L.map((_,i)=>new Option(i?'+'+i:T.sin,i)));s.value=Math.min(v,L.length-1)};
  const s=lee();for(const q of ['1','2']){if(C.tipos[s['t'+q]])f.elements['t'+q].value=s['t'+q];opciones(q);for(const k of ['n','m'])if(Number.isInteger(s[k+q]))f.elements[k+q].value=s[k+q];f.elements['t'+q].addEventListener('change',()=>opciones(q))}
  const r=x=>10+Math.floor(x/10),ve=(h,x)=>Math.abs(h-x)<=r(h);
  pinta=()=>{
   const a=val('n1',1,713),b=val('n2',1,713),wa=C.tipos[f.elements.t1.value][+f.elements.m1.value],wb=C.tipos[f.elements.t2.value][+f.elements.m2.value];
   const tu=ve(a,b),el=ve(b,a),arma=wb>=C.arma[wa][0]&&wb<=C.arma[wa][1];
   if((tu||el)&&arma)di('si',T.si,tu&&el?T.ambos:tu?T.soloTu:T.soloEl);
   else di('no',T.no,[tu||el?'':T.porNivel,arma?'':T.porArma,T.clave].filter(Boolean).join(' '));
   let x=a,y=a;while(x>1&&ve(x-1,a))x--;while(y<713&&ve(y+1,a))y++;
   const i=Math.floor(a/10),R=(p,q)=>pon(T.rango,{a:num(Math.max(1,p)),b:num(Math.min(713,q))}),[p,q]=C.arma[wa];
   $('r0').textContent=R(a-r(a),a+r(a));$('r1').textContent=R(x,y);$('r2').textContent=R(a-i,a+20+i);$('r3').textContent=pon(T.armas,{a:p,b:q});
   return {n1:a,n2:b,t1:f.elements.t1.value,t2:f.elements.t2.value,m1:+f.elements.m1.value,m2:+f.elements.m2.value};
  };
 }else{
  const M=C.tramos,tr=x=>{let i=M.length-1;while(M[i]>x)i--;return i},fin=i=>i+1<M.length?M[i+1]-1:999999999;
  const s=lee();for(const k of ['a1','a2'])if(Number.isInteger(s[k]))f.elements[k].value=s[k];
  pinta=()=>{
   const a=val('a1',0,999999999),b=val('a2',0,999999999),i=tr(a),j=tr(b);
   const llega=(yo,otro,[d,u])=>otro>=yo-d&&otro<=yo+u;
   $('ontr').textContent=pon(T.tramo,{n:i+1,a:num(M[i]),b:num(fin(i))})+(i+1<M.length?' '+pon(T.falta,{x:num(M[i+1]-a)}):'');
   const ok={};document.querySelectorAll('#onc td[data-k]').forEach(c=>{const y=c.dataset.q==='1'?llega(i,j,C.obj[c.dataset.k]):llega(j,i,C.obj[c.dataset.k]);c.textContent=y?'✓ '+T.s:'✕ '+T.n;c.className=y?'si':'no';if(y)ok[c.dataset.k.endsWith('r')?'con':'sin']=1});
   di(ok.sin?'si':ok.con?'casi':'no',ok.sin?T.si:ok.con?T.casi:T.no,ok.sin?T.siP:ok.con?T.casiP:T.noP);
   document.querySelectorAll('[data-r]').forEach(c=>{const [d,u]=C.obj[c.dataset.r];c.textContent=pon(T.rango,{a:num(M[Math.max(0,i-d)]),b:num(fin(Math.min(M.length-1,i+u)))})});
   document.querySelectorAll('.tramos li').forEach((e,n)=>e.classList.toggle('yo',n===i));
   return {a1:a,a2:b};
  };
 }
 let t;
 f.addEventListener('input',()=>{const d=pinta();try{localStorage.setItem(K,JSON.stringify(d))}catch{}clearTimeout(t);t=setTimeout(()=>{try{window.umami?.track('online-calc')}catch{}},2000)});
 f.addEventListener('submit',e=>e.preventDefault());
 pinta();
})();
