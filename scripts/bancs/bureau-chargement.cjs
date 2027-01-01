process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';   // (1er janv. 2027) l'écran des vendeurs
require('./_porte-banc.cjs');
// Build réel, comptes fictifs : aucune connexion ni écriture de production.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const TB = require('./tous-boutons.cjs');
(async () => {
  await TB.demarrer();
  const browser = await chromium.launch({executablePath: process.env.VRM_CHROMIUM_PATH || '/usr/bin/chromium', args:['--no-sandbox','--use-angle=swiftshader']});
  try {
    for (const width of (process.env.BUREAU_LARGEURS||'320,390,1024,1280,1512,1920').split(',').map(Number)) {
      const {ctx,pg} = await TB.ouvrirPage(browser,width<768);
      await pg.setViewportSize({width,height:950});
      for (const tab of (process.env.BUREAU_ONGLETS||'journee,dashboard,settings,annonces,ventes,achats,messages').split(',')) {
        await pg.goto(`http://localhost:${TB.PORT}/?tab=${tab}`,{waitUntil:'domcontentloaded'});
        await TB.attendreCoque(pg);
        if(process.env.BUREAU_MUTATION==='fil-etroit') await pg.addStyleTag({content:'html body .vrm-message-workspace{grid-template-columns:300px minmax(0,1fr) 280px!important}html body .vrm-message-workspace>.vrm-msg-fiche{display:flex!important}'});
        if(process.env.BUREAU_MUTATION==='journee-etroite') await pg.waitForSelector('[data-v3-journee]').then((e)=>e.evaluate((x)=>x.style.setProperty('width','700px','important')));
        if(process.env.BUREAU_MUTATION==='geste-sur-chiffre') await pg.addStyleTag({content:'html body .vrm-main [data-v2-geste-jour]{position:relative!important;left:-700px!important}'});
        await pg.waitForTimeout(450);
        const box = await pg.evaluate(() => {
          const main=document.querySelector('.vrm-main');
          const rect=s=>{const r=document.querySelector(s)?.getBoundingClientRect();return r?{left:r.left,right:r.right,top:r.top,width:r.width}:null};
          return {overflow:document.documentElement.scrollWidth>innerWidth+1,main:main?.getBoundingClientRect().width,chat:rect('.vrm-chat-column'),fiche:rect('.vrm-msg-fiche'),recherche:rect('.vrm-barre-recherche'),filtres:rect('.vrm-barre-haut-droite')};
        });
        assert.equal(box.overflow,false,`${width} ${tab} : pas de défilement horizontal de page`);
        // (1er janv. 2027) « Aujourd'hui » n'a plus `.vrm-day-layout` ni ses trois colonnes (16 nov.) : depuis décembre, l'écran est le
        // chiffre à gauche, LE geste du jour à droite, puis le graphe, l'argent et les dernières ventes sur toute la largeur. Les règles
        // jugées sont les mêmes : la largeur du bureau sert, le geste est à côté du résumé sans chevauchement, tout se voit en haut.
        if(tab==='journee' && width>=1024) {
          const j=await pg.waitForFunction(()=>{const q=s=>{const e=[...document.querySelectorAll('.vrm-main '+s)].find(x=>x.getClientRects().length);if(!e)return null;const r=e.getBoundingClientRect();return{left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width}};
            const o={page:q('[data-v3-journee]'),chiffre:q('[data-v2-chiffres]'),gros:q('[data-v4-gros]'),geste:q('[data-v2-geste-jour]'),graphe:q('[data-v4-courbe]'),argent:q('[data-v2-bloc-attente]'),photos:q('[data-v2-dernieres]')};return Object.values(o).every(Boolean)?o:null;},null,{timeout:15000}).then(h=>h.jsonValue(),()=>null);
          if(process.env.BANC_CAPTURES) await pg.screenshot({path:require('path').join(process.env.BANC_CAPTURES,`bureau-${width}-journee.png`)}).catch(()=>{});
          assert.ok(j,`${width} : le chiffre, le geste du jour, le graphe, l'argent et les dernières ventes sont rendus`);
          const g=j.page.left-(await pg.evaluate(()=>document.querySelector('.vrm-main').getBoundingClientRect().left)),d=width-j.page.right;
          assert.ok(j.page.width>=box.main*.85&&Math.abs(g-d)<=24,`${width} : la journée utilise la largeur du bureau (${Math.round(j.page.width)} sur ${Math.round(box.main)}, marges ${Math.round(g)} et ${Math.round(d)})`);
          assert.ok(j.graphe.width>=j.page.width-2&&j.photos.width>=j.page.width-2,`${width} : le graphe et les dernières ventes prennent toute la largeur`);
          assert.ok(j.chiffre.right<=j.geste.left+1&&j.geste.right<=j.page.right+1,`${width} : le geste à côté du chiffre, sans chevauchement (${JSON.stringify(j)})`);
          assert.ok(Math.abs(j.geste.top-j.chiffre.top)<35&&j.gros.bottom<475&&j.geste.bottom<475,`${width} : le chiffre et le geste se voient en haut (${JSON.stringify(j)})`);
          assert.ok(j.chiffre.bottom<=j.graphe.top+1&&j.graphe.bottom<=j.argent.top+1&&j.argent.bottom<=j.photos.top+1,`${width} : les blocs se suivent, aucun sur un autre`);
        }
        if(tab==='messages' && width>=1024 && box.chat) {
          assert.ok(box.chat.width>=400,`${width} : le fil garde une largeur lisible`);
          if(width<1440 && box.fiche) assert.equal(box.fiche.width,0,`${width} : la fiche ne comprime pas le fil`);
        }
        if(width>=1024 && box.filtres?.width && box.recherche) assert.ok(box.recherche.right<=box.filtres.left+1,`${width} ${tab} : recherche et filtres séparés`);
        if(tab==='ventes' && width>=1024) {
          await pg.waitForSelector('[data-toutes-vente]',{state:'attached',timeout:15000}).catch(()=>{});   // (1er janv.) l'état, jamais un délai : machine chargée, la liste arrive après la coque
          assert.ok(await pg.locator('[data-toutes-vente]').count()>0,'les ventes de la fixture sont réellement affichées');
          // (26 nov., zero-rouge-bancs) Ventes à l'ordinateur = le TABLEAU de travail natif (`.n-tt-ordi`, 25 nov.) : une vente est une
          // rangée `tr[data-tt-ligne]`, ses informations des cellules `td[data-tt-col]` ; le choix du site vit dans le filtre du
          // tableau (plus de bouton « Vinted » dans la barre du haut). Mêmes règles : des colonnes, le vrai titre visible, aucune
          // cellule sur une autre.
          // (5 déc., audit-site-3) Mesuré : 450 ms après la coque, Ventes est encore DERRIÈRE son attente (src/AttenteEcran.jsx :
          // l'écran est monté, caché en `visibility:hidden` sous son squelette) — la cellule « article » existe, son texte n'est pas
          // encore visible ({"width":240.9,"texte":0}). On attend l'ÉTAT, jamais un délai : l'attente de Ventes levée ET la cellule
          // visible avec son texte. 15 s sans ⇒ c'est l'app qui est en cause, dit tel quel.
          const leve=await pg.waitForFunction(()=>{const a=document.querySelector('[data-attente-ecran="ventes"]');if(a&&a.getAttribute('data-attente')==='attente')return false;const c=document.querySelector('tr[data-tt-ligne] td[data-tt-col="article"]');return !!c&&getComputedStyle(c).visibility!=='hidden'&&(c.innerText||'').trim().length>0;},null,{timeout:15000}).then(()=>true,()=>false);
          assert.ok(leve,`${width} ventes : en 15 s, l'attente de Ventes ne s'est pas levée ou le titre de la vente ne s'est pas affiché (l'app, pas le banc)`);
          const colonnes=await pg.locator('tr[data-tt-ligne]').first().evaluate(e=>[...e.querySelectorAll('td[data-tt-col]')].filter(c=>c.getBoundingClientRect().width>0).length);
          assert.ok(colonnes>=3,'les informations des ventes ont leurs colonnes ('+colonnes+')');
          const titre=await pg.locator('tr[data-tt-ligne] td[data-tt-col="article"]').first().evaluate(e=>({width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height,clip:getComputedStyle(e).clip,texte:(e.innerText||'').trim().length}));
          assert.ok(titre.width>100&&titre.height>10&&titre.clip==='auto'&&titre.texte>0,'le vrai titre reste visible en colonnes');
          const chevauchement=await pg.locator('tr[data-tt-ligne]').evaluateAll(rows=>rows.some(row=>{
            const nodes=[...row.children].filter(e=>getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden');
            const r=nodes.map(e=>e.getBoundingClientRect()).filter(r=>r.width&&r.height);
            return r.some((a,i)=>r.slice(i+1).some(b=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2));
          }));
          assert.equal(chevauchement,false,`${width} : les cellules des ventes ne se chevauchent pas`);
        }
        console.log(`✅ ${width}px ${tab}`);
      }
      await ctx.close();
    }
    for(const reducedMotion of ['no-preference','reduce']) {
      const {ctx,pg}=await TB.ouvrirPage(browser,true);
      await pg.emulateMedia({reducedMotion});
      let release; const gate=new Promise(r=>release=r);
      await pg.route(/\/assets\/App-[^/]+\.js(?:\?.*)?$/,async route=>{await gate;await route.continue()});
      await pg.goto(`http://localhost:${TB.PORT}/?tab=journee`,{waitUntil:'domcontentloaded'});
      try {
        await pg.locator('[data-demarrage-vrm]').waitFor({state:'visible'});
        assert.match(await pg.locator('[data-demarrage-vrm] [role=status]').innerText(),/Ouverture de VRM/);   // (30 nov., chargements) le même mot que l’écran d’index.html (tr « demarrage.ouverture »)
        const animation=await pg.locator('.vrm-demarrage-rail > span').evaluate(e=>getComputedStyle(e).animationName);
        assert.equal(animation==='none',reducedMotion==='reduce','respect de la réduction des animations');
        // (4 déc.) Le logo doit SE CHARGER : on lui laisse 10 s (machine de CI chargée), jamais « pas chargé = vert ».
        assert.ok(await pg.waitForFunction(()=>{const e=document.querySelector('[data-demarrage-vrm] img');return !!e&&e.complete&&e.naturalWidth>0;},null,{timeout:10000}).then(()=>true,()=>false),'logo chargé');
      } finally {release()}
      await TB.attendreCoque(pg);
      await pg.locator('[data-demarrage-vrm]').waitFor({state:'detached'});
      console.log(`✅ chargement réel et arrivée dans l’app (${reducedMotion})`);
      await ctx.close();
    }
  } finally {await browser.close()}
  process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
