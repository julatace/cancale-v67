const {chromium}=require('/home/user/cancale-v67/node_modules/playwright');const fs=require('fs');
(async()=>{const [k,n]=(process.env.PART||'0/1').split('/').map(Number);const br=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--no-sandbox']});const pg=await br.newPage({viewport:{width:1440,height:948},deviceScaleFactor:Number(process.env.DSF||1)});const er=[];pg.on('pageerror',e=>er.push(e.message));
await pg.goto('file://'+__dirname+'/maquette.html');const L=await pg.evaluate(()=>EC.map(e=>e.h));fs.mkdirSync(__dirname+'/s',{recursive:true});
for(let i=0;i<L.length;i++){if(i%n!==k)continue;await pg.evaluate(h=>aller(h),L[i]);await pg.waitForTimeout(280);
const d=await pg.evaluate(()=>{const c=document.getElementById('cadre').getBoundingClientRect(),o=[];const z=[...document.querySelectorAll('#cadre .zone,#cadre .fe>.c,#cadre .pa section,#cadre .g,#cadre .outils,#cadre .tete')];for(const e of z)if(e.scrollWidth>e.clientWidth+1)o.push(e.className+':'+(e.scrollWidth-e.clientWidth));for(const e of document.querySelectorAll('#cadre button'))if(e.offsetParent&&!e.closest('.mn')&&!e.textContent.trim()&&!e.getAttribute('aria-label')&&!e.matches('.sw'))o.push('sansnom');return o;});
if(d.length)console.log(L[i],[...new Set(d)].join(' '));
await pg.screenshot({path:`${__dirname}/s/${String(i).padStart(3,'0')}.jpg`,type:'jpeg',quality:88,clip:{x:0,y:48,width:1440,height:900}});}
if(k===0)console.log('ecrans',L.length);if(er.length)console.log('ERREURS',[...new Set(er)]);await br.close();})();
