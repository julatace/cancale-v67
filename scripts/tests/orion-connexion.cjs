// Vrai popup et adaptateur de la base 5.319 ; APIs natives à rappels/hybrides simulées. Pas de promesse de prise en charge des API uniquement à promesses.
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict'),{chromium}=require('playwright');
const racine=process.env.VRM_UI_ROOT||path.resolve(__dirname,'../..');
// 5.415 (21 nov., « on peut faire les deux ») : le formulaire est visible d'emblée ; l'aide touche un éventuel lien d'avant.
// 5.594 (10 déc., UN bouton « Se connecter avec VRM ») : le formulaire e-mail est replié dessous ; l'aide le déplie.
const formulaire=async p=>{const l=p.locator('[data-autre-moyen]');if(await l.count())await l.first().click();const d=p.locator('details.cx-autre:not([open]) > summary');if(await d.count())await d.first().click();return p.locator('#mdpForm').isVisible();};
(async()=>{
 const html=fs.readFileSync(path.join(racine,'vinted-sync-extension/popup.html'),'utf8').replace('<script src="popup.js">','<script src="compat-orion.js"></script><script src="popup.js">').replace('<script src="parcours-popup.js"></script>','');
 const srv=http.createServer((q,r)=>{if(q.url==='/logo-vrm-96.png'){r.setHeader('Content-Type','image/png');return r.end(fs.readFileSync(path.join(racine,'vinted-sync-extension/logo-vrm-96.png')));}r.setHeader('Content-Type',q.url.includes('.js')?'text/javascript; charset=utf-8':'text/html; charset=utf-8');if(q.url.startsWith('/compat-orion.js'))return r.end(fs.readFileSync(path.join(racine,'scripts/extension-orion/compat-orion.js')));if(q.url.startsWith('/popup.js'))return r.end(fs.readFileSync(path.join(racine,'vinted-sync-extension/popup.js')));if(/^\/(vrm-ui|vrm-accueil)\.js/.test(q.url))return r.end(fs.readFileSync(path.join(racine,'vinted-sync-extension',q.url.slice(1).split('?')[0])));r.end(html);});
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+srv.address().port;
 const nav=await chromium.launch({executablePath:process.env.VRM_CHROMIUM_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),args:['--no-sandbox']});let n=0;
 try{for(const mode of ['hybride','rappel'])for(const carte of [false]){ // 5.332 : sur Orion la carte ne pose jamais d'iframe (popup.html?mode=carte charge le formulaire de la carte)
  const p=await nav.newPage({viewport:{width:390,height:844}});p.setDefaultTimeout(5000);
  await p.addInitScript(({mode})=>{
   window.actions=[];window.ouvertures=0;window.etat=sessionStorage.getItem('etat')||'attente';window.connecte=sessionStorage.getItem('connecte')==='oui';const natif=window.setTimeout;window.setTimeout=(f,ms,...a)=>natif(f,ms===25000?1000:ms,...a);
   const reponse=m=>{window.actions.push(m);if(m.action==='authEtat')return{ok:true,connecte:window.connecte,email:window.connecte?'vendeur@example.test':''};if(m.action==='authLogin'){if(window.etat==='muet')return new Promise(()=>{});if(window.etat==='refus')return{ok:false,error:'Email ou mot de passe incorrect.'};if(window.etat==='rejete')throw Error('Port fermé');return new Promise(r=>window.finLogin=()=>{window.connecte=true;sessionStorage.setItem('connecte','oui');r({ok:true,email:'vendeur@example.test'});});}return{ok:true,accorde:true};};
   const asyncApi=fn=>function(...a){const cb=typeof a.at(-1)==='function'?a.pop():null;const retour=Promise.resolve().then(()=>fn(...a));if(cb)retour.then(cb);return mode==='hybride'?retour:undefined;};
   window.chrome={runtime:{id:'orion-fixture',lastError:null,getManifest:()=>({version:'5.320.0'}),sendMessage:asyncApi(reponse)},storage:{local:{get:mode==='hybride'?async()=>({}):(k,cb)=>cb?.({})}},tabs:{query:asyncApi(()=>[{url:'https://www.vinted.fr/'}]),create:asyncApi(()=>window.ouvertures++),update:asyncApi(()=>window.ouvertures++)}};
   window.open=()=>{window.ouvertures++;return{};};
  },{mode});
  await p.goto(base+(carte?'/?mode=carte':'/'));assert.equal(await formulaire(p),true);n++;if(process.env.SHOTS&&mode==='rappel'){fs.mkdirSync(process.env.SHOTS,{recursive:true});await p.screenshot({path:path.join(process.env.SHOTS,'orion-formulaire-'+(carte?'carte':'icone')+'.png'),fullPage:true});}await p.locator('#mail').fill('vendeur@example.test');await p.locator('#pw').fill('mot-de-passe-fictif');await p.locator('#inBtn').click();await p.waitForFunction(()=>typeof window.finLogin==='function');await p.locator('#pw').press('Enter');assert.equal(await p.evaluate(()=>window.actions.filter(m=>m.action==='authLogin').length),1);n++;
  await p.evaluate(()=>window.finLogin());await p.locator('[data-accueil-fenetre][data-tel15]').waitFor();assert.equal(await p.evaluate(()=>window.ouvertures),0);assert.equal(await p.locator('#pw').count(),0);assert.equal(await p.evaluate(()=>window.actions.find(m=>m.action==='authLogin').ouvrir),false);n+=3;
  // 15 déc. (Julien : « sur iPhone juste le logo, le robot et ce que l'extension a capté ») : connectée, la fenêtre d'Orion
  //    montre le logo (en-tête), le robot et ses captures — plus « Ouvrir VRM » ni l'e-mail ; « Se déconnecter » reste.
  await p.locator('[data-ac-telephone] .act-robot').waitFor();assert.equal(await p.locator('#tete img.logo').count(),1);assert.equal(await p.locator('#vrmBtn, #panneauBtn').count(),0);assert.equal(await p.locator('[data-se-deconnecter]').count(),1);n++;
  await p.reload();await p.locator('[data-ac-telephone] .act-robot').waitFor();assert.equal(await p.evaluate(()=>window.ouvertures),0);n++;
  if(process.env.SHOTS){fs.mkdirSync(process.env.SHOTS,{recursive:true});await p.screenshot({path:path.join(process.env.SHOTS,`orion-connecte-${mode}-${carte?'carte':'icone'}.png`)});}
  for(const etat of ['refus']){
   await p.evaluate(etat=>{window.connecte=false;window.etat=etat;sessionStorage.setItem('connecte','non');sessionStorage.setItem('etat',etat);},etat);await p.reload();assert.equal(await formulaire(p),true);n++;await p.locator('#mail').fill('vendeur@example.test');await p.locator('#pw').fill('essai-fictif');await p.locator('#inBtn').click();await p.locator('#authErr').waitFor();assert.match(await p.locator('#authErr').innerText(),/incorrect/);n++;assert.equal(await p.locator('#inBtn').isEnabled(),true);assert.equal(await p.evaluate(()=>window.ouvertures),0);n+=2;
  }
  await p.close();
 }}finally{await nav.close();await new Promise(r=>srv.close(r));}console.log(n+' contrôles : connexion sans ouvrir VRM, APIs natives à rappels ou hybrides de la base précédente, refus et double clic. Aucun iPhone réel testé.');
})().catch(e=>{console.error(e);process.exitCode=1;});
