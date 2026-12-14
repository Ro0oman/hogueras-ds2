// Genera public/og.png (1200x630) con el fondo cálido y el título. Uso: node scripts/og.mjs
import {chromium} from 'playwright';
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1200,height:630}});
await p.setContent(`<style>@font-face{font-family:G;src:url(file://${process.cwd()}/public/fonts/eb-garamond-latin-600-normal.woff2)}body{margin:0;width:1200px;height:630px;display:grid;place-items:center;text-align:center;color:#f1ece2;font:600 76px/1.1 G,serif;background:radial-gradient(60% 55% at 50% 100%,rgba(255,150,50,.7),transparent 70%),linear-gradient(#2a160a,#5b3517 60%,#1a0f07)}small{display:block;margin-top:18px;font:400 34px G;color:#e0a24a;letter-spacing:.08em}</style><div>Hogueras de Drangleic<small>DARK SOULS II · 77 BONFIRES · 77 HOGUERAS</small></div>`);
await p.waitForTimeout(300);await p.screenshot({path:'public/og.png'});await b.close();
