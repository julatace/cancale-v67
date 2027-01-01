process.env.BANC_PORT='12110';require('./_porte-banc.cjs');
const path=require('path');const P = require('./design-passe.cjs'); const { fabriquerDemo } = require('./_base-demo-v4.cjs'); const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const S=process.argv[2];
(async()=>{await new Promise((r)=>P.srv.listen(P.PORT,r));
const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage', '--use-angle=swiftshader'] });
const o=await P.ouvrir(nav,{W:1512,sombre:true,b:fabriquerDemo(),url:'/?tab=annonces',dsf:1,ls:{vrm_aide_installation:JSON.stringify({vue:true,visites:99})}});const pg=o.pg;
await pg.waitForSelector('[data-tt-plus]',{timeout:60000});await pg.waitForTimeout(3000);
await pg.screenshot({path:S+'/cap/gr0.png'});
let n=-1;const suite=[];await pg.evaluate(()=>{document.activeElement&&document.activeElement.blur();scrollTo(0,0)});
for(let k=0;k<120;k++){await pg.keyboard.press('Tab');const a=await pg.evaluate(()=>{const a=document.activeElement;return [a.tagName,a.className.toString().slice(0,40),(a.getAttribute('aria-label')||a.innerText||'').slice(0,40).replace(/\n/g,' '),!!a.closest('[data-tt-ligne]')&&a.matches('[data-tt-ligne],[data-tt-ligne] *')]});suite.push(a.join('|'));if(a[3]&&n<0)n=k+1;if(n>0&&k>n+4)break;}
console.log('tab',n,suite.slice(-12).join('\n'));
await pg.evaluate(()=>{document.activeElement&&document.activeElement.blur();scrollTo(0,0)});
const inv=()=>pg.evaluate(()=>[...document.querySelectorAll('[role=dialog],aside,[data-n-poussee],[data-fd-v4-plus],[data-fd-actions-ouvrir],[data-fiche-ecran]')].filter(e=>e.getClientRects().length).map(e=>e.outerHTML.slice(0,200)));
await pg.locator('.px-carte-plus [data-tt-plus]').first().click();await pg.waitForTimeout(800);
await pg.screenshot({path:S+'/cap/gr1.png'});
await pg.locator('[data-tt-plus-choix="fiche"]').filter({visible:true}).first().click();await pg.waitForTimeout(6000);
await pg.screenshot({path:S+'/cap/gr2.png'});console.log('apres',(await inv()).join('\n'),pg.url());
await nav.close();process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
