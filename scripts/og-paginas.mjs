// Imágenes para compartir (1200x630) de las páginas principales, guías y misiones → public/img/og/<idioma>-<página>.jpg
// Uso: node build.mjs && node scripts/og-paginas.mjs [--todas] && node build.mjs   (solo crea las que faltan; con --todas las rehace)
// Necesita Google Chrome; otra ruta, en CHROME.
import {readFileSync,readdirSync,existsSync,mkdirSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {spawn} from 'node:child_process';import {join,resolve} from 'node:path';import {tmpdir} from 'node:os';import {pathToFileURL} from 'node:url';
const CH=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome'].find(existsSync);
if(!CH){console.error('No encuentro Chrome: pon su ruta en CHROME');process.exit(1)}
const todas=process.argv.includes('--todas'),P='public/img/og';mkdirSync(P,{recursive:true});
const SEC=['ruta','jefes','partida','equipo','online','misiones','wiki','blog','route','bosses','progress','gear','quests'],HIJOS=['misiones','quests','blog'];
const pags=[];for(const l of ['es','en']){pags.push([l,'']);for(const s of SEC){const d=join('dist',l,s);if(!existsSync(join(d,'index.html')))continue;pags.push([l,s]);if(HIJOS.includes(s))for(const x of readdirSync(d,{withFileTypes:true}))if(x.isDirectory())pags.push([l,s+'/'+x.name])}}
const uri=p=>`data:image/${p.endsWith('.svg')?'svg+xml':'webp'};base64,${readFileSync(p).toString('base64')}`;
const fondo=['public/img/fondo.webp','public/img/areas/majula.webp'].find(existsSync),font=readFileSync('public/fonts/eb-garamond-latin-400-normal.woff2').toString('base64');
const haz=pags.map(([l,s])=>({l,s,f:join(P,`${l}-${s.replace(/\//g,'-')||'inicio'}.jpg`)})).filter(x=>todas||!existsSync(x.f));
if(!haz.length){console.log('No falta ninguna');process.exit(0)}
const tmp=mkdtempSync(join(tmpdir(),'og-')),port=9300+Math.floor(Math.random()*500),ch=spawn(CH,['--headless=new','--disable-gpu','--no-first-run',`--remote-debugging-port=${port}`,`--user-data-dir=${tmp}`,'about:blank'],{stdio:'ignore'});
const w=ms=>new Promise(r=>setTimeout(r,ms));let ws;for(let i=0;i<60&&!ws;i++){await w(200);try{ws=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t=>t.type==='page')?.webSocketDebuggerUrl}catch{}}
const s=new WebSocket(ws);await new Promise(r=>s.onopen=r);let id=0;const Q={};s.onmessage=e=>{const m=JSON.parse(e.data);if(m.id)Q[m.id](m.result)};const cmd=(method,params={})=>new Promise(r=>{Q[++id]=r;s.send(JSON.stringify({id,method,params}))});
await cmd('Page.enable');await cmd('Emulation.setDeviceMetricsOverride',{width:1200,height:630,deviceScaleFactor:1,mobile:false});
const {frameTree}=await cmd('Page.getFrameTree');
for(const x of haz){
 const h=readFileSync(join('dist',x.l,x.s,'index.html'),'utf8'),sitio=h.match(/og:site_name" content="([^"]*)/)[1];
 const h1=x.s?h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1].replace(/<[^>]+>/g,''):h.match(/<title>([^<]*)/)[1].split(':')[0],kick=x.s?(h.match(/class="kick">([\s\S]*?)<\/p>/)?.[1]||'').replace(/<[^>]+>/g,'').split('·').pop().trim():'';
 const hero=h.match(/<figure class="hero[^>]*><img src="([^"]+)"[^>]*width="(\d+)" height="(\d+)"/),alto=hero&&+hero[3]>+hero[2],im=hero&&existsSync('public'+hero[1])?uri('public'+hero[1]):'';
 const html=`<meta charset="utf-8"><style>@font-face{font-family:G;src:url(data:font/woff2;base64,${font})}*{box-sizing:border-box}body{margin:0;width:1200px;height:630px;position:relative;overflow:hidden;font-family:G,Georgia,serif;color:#f3eee3;background:#141619}
.f{position:absolute;inset:0;background:url(${uri(fondo)}) center/cover}.v{position:absolute;inset:0;background:linear-gradient(90deg,rgba(12,12,13,.9) 30%,rgba(12,12,13,.12))}
.m{position:absolute;inset:22px;border:2px solid #a08a55;box-shadow:inset 0 0 0 4px #0c0c0d,inset 0 0 0 5px #6e5e3c}
.i{position:absolute;right:64px;top:50%;transform:translateY(-50%);border:2px solid #a08a55;background:#0c0d0e;object-fit:cover;${alto?'width:255px;height:510px':'width:430px;height:300px;object-fit:contain'}}
.t{position:absolute;left:76px;top:0;bottom:0;width:${im?(alto?750:590):960}px;display:flex;flex-direction:column;justify-content:center}.k{font-size:31px;color:#d9b768;margin:0 0 14px}h1{margin:0;font-weight:400;line-height:1.08;font-size:${h1.length>62?56:h1.length>38?66:84}px;text-wrap:balance}
.s{display:flex;align-items:center;gap:16px;margin-top:38px;font-size:32px;color:#cfc8b8}.s img{width:52px}</style><div class="f"></div><div class="v"></div><div class="m"></div>${im?`<img class="i" src="${im}">`:''}<div class="t">${kick?`<p class="k">${kick}</p>`:''}<h1>${h1}</h1><div class="s"><img src="${uri('public/favicon.svg')}">${sitio}</div></div>`;
 await cmd('Page.setDocumentContent',{frameId:frameTree.frame.id,html});await cmd('Runtime.evaluate',{expression:'document.fonts.ready.then(()=>Promise.all([...document.images].map(i=>i.decode().catch(()=>{}))))',awaitPromise:true});
 const r=await cmd('Page.captureScreenshot',{format:'jpeg',quality:74});writeFileSync(x.f,Buffer.from(r.data,'base64'));
}
console.log(haz.length+' imágenes en '+P);ch.kill();await w(300);try{rmSync(tmp,{recursive:true,force:true})}catch{}process.exit(0);
