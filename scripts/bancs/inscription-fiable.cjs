require('./_porte-banc.cjs');
// Vraie app et faux service d'inscription : ni compte ni email de production.
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
const dist=process.env.BANC_DIST||path.join(__dirname,'../../dist');
// (20 déc., codes-anti-robot) Le nombre de cases vient de LA règle (src/codeEmail/regle.js), jamais un « 6 » en dur.
const LONGUEUR_CODE=Number((fs.readFileSync(path.join(__dirname,'../../src/codeEmail/regle.js'),'utf8').match(/export const LONGUEUR_CODE = (\d+)/)||[])[1]);
(async()=>{
 const serveur=http.createServer((req,res)=>{
  let fichier=new URL(req.url,'http://localhost').pathname;if(fichier==='/')fichier='/index.html';
  const p=path.join(dist,fichier);if(!fs.existsSync(p)){res.writeHead(404);return res.end();}
  res.setHeader('Content-Type',p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':p.endsWith('.html')?'text/html':'application/octet-stream');res.end(fs.readFileSync(p));
 });
 await new Promise(r=>serveur.listen(0,'127.0.0.1',r));const origine='http://127.0.0.1:'+serveur.address().port;
 const nav=await chromium.launch({executablePath:process.env.VRM_CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{for(const largeur of [320,390,1512])for(const mode of ['confirmation','incertain']){
  const p=await nav.newPage({viewport:{width:largeur,height:900}});let appels=0,liberer,corps,retour;
  await p.route('**/*',async r=>{
   const u=r.request().url(),json=(status,data)=>r.fulfill({status,json:data});
   if(u.includes('/auth/v1/signup')){appels++;corps=r.request().postDataJSON();retour=new URL(u).searchParams.get('redirect_to');await new Promise(resolve=>{liberer=resolve;});return json(mode==='confirmation'?200:503,mode==='confirmation'?{id:'11111111-1111-4111-8111-111111111111'}:{message:'Service indisponible'});}
   if(u.includes('/auth/v1/settings'))return json(200,{external:{},mailer_autoconfirm:false});
   if(u.includes('/rest/v1/')){assert.equal(r.request().method(),'GET','Aucune donnée de test en base');return json(200,[]);}
   if(u.includes('/api/'))return json(200,{});
   if(u.startsWith(origine+'/'))return r.continue();return r.abort();
  });
  await p.goto(origine+'/?inscription');await p.locator('input[type=email]').fill('Client@exemple.test');await p.getByPlaceholder('Mot de passe',{exact:true}).fill('Secret1234');
  assert.equal(await p.getByRole('textbox',{name: /^Adresse e-?mail$/}).count(),1,'Libellé email permanent');
  const secret=p.locator('#vrm-cx-password');
  assert.equal(await secret.getAttribute('type'),'password');
  await p.getByRole('button',{name:'Afficher le mot de passe',exact:true}).click();
  assert.equal(await secret.getAttribute('type'),'text');
  assert.equal(await secret.inputValue(),'Secret1234','Afficher conserve la saisie');
  await p.getByRole('button',{name:'Masquer le mot de passe',exact:true}).click();
  assert.equal(await secret.getAttribute('type'),'password');
  assert.equal(await p.locator('#vrm-cx-regles [data-valide=true]').count(),2,'Les règles reflètent la saisie');
  await secret.fill('abc');
  assert.equal(await p.locator('#vrm-cx-regles [data-valide=true]').count(),0);
  // (23 déc., train app 6 — audit légal, « six pièges ») La case « J’ai 18 ans ou plus » est exigée d'abord : sans elle, l'alerte
  // le dit et rien ne part ; cochée, la règle du mot de passe juge la saisie.
  await p.getByRole('button',{name:'Créer mon compte',exact:true}).click();
  await p.getByRole('alert').filter({hasText:'18 ans'}).waitFor();
  assert.equal(appels,0,'Sans la case 18 ans, aucune inscription ne part');
  await p.locator('[data-case-majeur] input[type=checkbox]').check();
  await p.getByRole('button',{name:'Créer mon compte',exact:true}).click();
  await p.getByRole('alert').filter({hasText:'au moins 10 caractères'}).waitFor();
  assert.equal(appels,0,'Un mot de passe incomplet ne lance pas une inscription');
  await secret.fill('Secret1234');
  assert.equal(await p.getByRole('alert').count(),0,'L’erreur précédente disparaît pendant la correction');
  assert.equal(await p.getByRole('button',{name:'Mot de passe oublié ?',exact:true}).count(),0,'Pas de diversion de récupération pendant la création');
  await p.screenshot({path:`/tmp/vrm-inscription-${largeur}.png`,fullPage:true});
  await p.evaluate(()=>{const f=document.querySelector('[data-connexion] form');f.requestSubmit();f.requestSubmit();});
  for(let i=0;i<100&&!liberer;i++)await p.waitForTimeout(20);
  assert.ok(liberer);await p.waitForTimeout(100);assert.equal(appels,1,'Une seule demande pour les deux validations');
  assert.equal(await p.locator('input[type=email]').isDisabled(),true);assert.equal(await p.getByPlaceholder('Mot de passe',{exact:true}).isDisabled(),true);
  assert.equal(corps.email,'client@exemple.test');assert.equal(new URL(retour).origin,origine);
  liberer();
  // (16 déc., onboarding) Compte créé, adresse à confirmer : l'étape « Vérifie ton e-mail » (six cases, l'adresse, le code de Mail).
  if(mode==='confirmation'){
    await p.locator('[data-code-email] [data-code-champ]').waitFor();
    assert.equal((await p.locator('[data-code-adresse]').innerText()).trim(),'client@exemple.test','L’étape du code dit l’adresse');
    assert.equal(await p.locator('[data-code-champ]').getAttribute('autocomplete'),'one-time-code');
    assert.ok(LONGUEUR_CODE>=6);assert.equal(await p.locator('[data-code-case]').count(),LONGUEUR_CODE);
  }else{
    await p.getByRole('status').filter({hasText:'Je ne peux pas confirmer le résultat'}).waitFor();
    assert.equal(await p.getByRole('button',{name:'Se connecter',exact:true}).isEnabled(),true);
  }
  assert.equal(await p.getByRole('alert').count(),0,'Un résultat incertain ne devient pas un faux échec définitif');
  assert.equal(await p.evaluate(()=>localStorage.getItem('vrm_session')),null,'Aucune session inventée avant confirmation');
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await p.close();console.log(`OK inscription ${largeur}px · ${mode} : demande unique, identité figée pendant la demande, état clair et connexion accessible.`);
 }}finally{await nav.close();await new Promise(r=>serveur.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
