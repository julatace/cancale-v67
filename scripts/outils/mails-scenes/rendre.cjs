const fs=require('fs'),path=require('path');const { chromium } = require('/home/user/wt/mails-cycle/node_modules/playwright');
(async()=>{const [,,dir,out]=process.argv;const nav=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--no-sandbox','--use-angle=swiftshader']});
for(const f of fs.readdirSync(dir).filter(x=>x.endsWith('.html'))){const t=f.startsWith('tuile');const p=await nav.newPage({viewport:{width:t?280:600,height:t?200:360},deviceScaleFactor:2});
await p.goto('file://'+path.join(dir,f));await p.waitForTimeout(300);await p.screenshot({path:path.join(out,f.replace('.html','.png'))});await p.close();}
await nav.close();})();
