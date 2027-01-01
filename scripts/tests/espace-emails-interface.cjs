// Vrai EmailsSetting et vrais composants, services remplacés par des données inventées.
require('../_source-app.cjs').brancher(); // (8 nov.) App.jsx découpé : sa lecture texte rend aussi src/ecrans/*.jsx
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { build } = require("esbuild"),
  { chromium } = require("playwright");
(async () => {
  const root = path.resolve(__dirname, "../.."),
    s = fs.readFileSync(path.join(root, "src/App.jsx"), "utf8");
  const a = s.indexOf("function EmailsSetting({onComptes})"),
    b = s.indexOf("function ConnexionsSetting(", a);
  assert(a > 0 && b > a);
  const bundle = await build({
    stdin: {
      resolveDir: root,
      loader: "jsx",
      contents: `import __vrmFrApp from'./src/i18n/langues/fr.js';import{ajouterSourceApp as __vrmSource,tr}from'./src/i18n/index.js';/* (11 déc.) les adresses de réception parlent par tr() depuis fix-mails-cycle */__vrmSource(__vrmFrApp);/* (13 nov.) le français de l'app, comme App.jsx le pose (traduction) */
import React,{useState,useEffect,useRef}from'react';import{BoutonBase}from'./src/composants/Bouton.jsx';import{createRoot}from'react-dom/client';import EspaceEmails from'./src/EspaceEmails.jsx';import SuiviReceptionEmails from'./src/ReceptionEmails.jsx';import{normAdresse,ADRESSE_COLLECTRICE}from'./api/_lib/proprietaire-email.js';import{EtatPanne}from'./src/composants/EtatPanne.jsx';import{ChampRecherche}from'./src/composants/ChampRecherche.jsx';import{PAS_SU,L,VERBES}from'./src/libelles.js';
const C={text:'#223d41',muted:'#647676',bg:'#f2f5f0',card:'#fff',border:'#dce4de',accent:'#315e62',warn:'#946d27',danger:'#a33c36',onAccent:'#fff'};
const useStateCle=(k,f)=>useState(f),load=()=>({}),save=()=>{},onCloudReady=()=>()=>{},JournalEmails=()=>null,Avancement=()=>null,compteAvancement=()=>'',phrasePersonne=()=>null,askText=async()=>'',SUPABASE_URL='',SB_CONFLICT='',withOwner=x=>x,enTeteSession=()=>({}),demanderPreuveAdresse=async()=>({etat:null}),estAdresseCollectrice=()=>false;
/* (21 nov.) le relais Bouton de App.jsx (EmailsSetting l'utilise depuis la refonte), sans icônes */const Bouton=(props)=> <BoutonBase {...props} rendreIcone={()=>null}/>;
const AUTH={user:{id:'a'}},DEMANDE_ADRESSES={on:false},Icon=()=> <span aria-hidden="true">·</span>,REGLAGE_PAS_LU='Lecture indisponible';
const PREUVE_LIGNE={prouvee:{t:'Confirmée'},attente:{t:'À confirmer',geste:'Confirmer'}};
window.q={emails:Array.from({length:13},(_,i)=>({id:'q'+i,sujet:'Colis à retirer '+i,raison:i===12?'Motif exceptionnel':'Adresse à confirmer'})),cloisonnee:true};
const useMisDeCote=()=>window.q,lireMisDeCote=async()=>window.q,lireReglage=async()=>({adresses:{'boutique@example.test':{},'seconde@example.test':{}}}),lireAdressesVues=async()=>[],lirePreuvesAdresses=async()=>({cloisonnee:true,installation:false,adresses:{'boutique@example.test':{etat:'prouvee',retenue:true}}}),sbAuth=()=>({Authorization:'Bearer fictif'}),estRelaisApple=()=>false,toast=()=>{},askConfirm=async()=>false;
window.lectures=0;window.ecritures=0;window.fetch=async(url,o={})=>{if(o.method&&o.method!=='GET'){window.ecritures++;throw Error('Aucune écriture attendue');}window.lectures++;return{ok:true,json:async()=>({ok:true,emails:[{id:'e1',subject:'Bordereau de ta vente',adresses:['boutique@example.test'],compte:{id:'11',nom:'Ma boutique'},etat:'integre',type:'bordereau',at:new Date().toISOString()}],adresses:[{adresse:'boutique@example.test',declaree:true,comptes:[{id:'11',nom:'Ma boutique'}],derniereReception:new Date().toISOString()},{adresse:'seconde@example.test',declaree:true,comptes:[{id:'12',nom:'Seconde boutique'}]}],dernierEmail:new Date().toISOString(),/* (1er janv.) « Oui, tes e-mails arrivent » exige depuis le 29 déc. un e-mail de CE vendeur (src/emailsApercu.js) : le serveur envoie ce champ */collecteur:{dernierSucces:new Date().toISOString()}})};};
${s.slice(a, b)}
const root=createRoot(document.getElementById('root'));window.afficher=()=>root.render(<EmailsSetting key={window.vue||'normal'} onComptes={()=>{}}/>);window.afficher();`,
    },
    bundle: true,
    // (4 déc., selecteur-comptes) La Réception montre LE choix de compte (logos des sites) : le CSS nomme `/brands/*` par son
    // ADRESSE, qui reste externe (la règle commune : scripts/bancs/_esbuild-app.cjs, EXTERNES_APP).
    external: require("../bancs/_esbuild-app.cjs").EXTERNES_APP,
    write: false,
    outfile: "/tmp/vrm-espace-email.js",
    logLevel: "silent",
  });
  const browser = await chromium.launch({
    executablePath: process.env.VRM_CHROMIUM_PATH || "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  let n = 0;
  const check = (v, m) => {
    assert.ok(v, m);
    n++;
  };
  try {
    for (const width of [320, 390, 1512]) {
      const p = await browser.newPage({ viewport: { width, height: 900 } }),
        errs = [];
      p.on("pageerror", (e) => errs.push(e.message));
      await p.setContent(
        '<style>body{margin:0;background:#f2f5f0;font-family:Arial}#root{max-width:1000px;margin:24px auto;padding:12px;box-sizing:border-box}button{cursor:pointer}</style><div id="root"></div>',
      );
      for (const f of bundle.outputFiles)
        if (f.path.endsWith(".css")) await p.addStyleTag({ content: f.text });
        else await p.addScriptTag({ content: f.text });
      await p
        .locator(".vrm-reception-liste")
        .getByText("Bordereau de ta vente", { exact: true })
        // (2 nov.) La liste vit repliée sous l'Aperçu : présente, pas affichée.
        .waitFor({ state: "attached" });
      await p.locator('[data-apercu-reponse="oui"]').waitFor();
      p.setDefaultTimeout(8000);
      const nav = p.getByRole("navigation", { name: /^Rubriques des e-?mails$/ });
      check(
        !(await p.locator("[data-reglage-adresses]").isVisible()),
        "la réception ne mélange plus les réglages",
      );
      check(
        !(await p.locator('[data-email-panneau="a-traiter"]').isVisible()),
        "la quarantaine ne mélange plus la réception",
      );
      await nav.getByRole("button", { name: /Comptes et transfert/ }).click();
      await p.locator("[data-reglage-adresses]").waitFor({ state: "visible" });
      check(
        !(await p
          .getByRole("heading", { name: "Configurer le transfert d’un compte" })
          .isVisible()),
        "le guide ne surcharge pas la liste des comptes",
      );
      await p
        .getByRole("button", {
          name: "Régler le transfert de boutique@example.test",
          exact: true,
        })
        .click();
      check(
        await p
          .getByRole("heading", { name: "Configurer le transfert d’un compte" })
          .isVisible(),
        "guide dans la rubrique comptes",
      );
      await p.waitForFunction(
        () =>
          document.querySelector(".vrm-reception-parcours select")?.value ===
          "boutique@example.test",
      );
      check(
        (await p
          .getByRole("combobox", { name: "Compte et adresse", exact: true })
          .inputValue()) === "boutique@example.test",
        "le bouton ouvre directement la bonne adresse",
      );
      await p.getByRole('combobox',{name:'Compte et adresse',exact:true}).selectOption('seconde@example.test');
      await p.getByRole('button',{name:'Régler le transfert de boutique@example.test',exact:true}).click();
      await p.waitForFunction(()=>document.querySelector('.vrm-reception-parcours select')?.value==='boutique@example.test');
      check(await p.getByRole('combobox',{name:'Compte et adresse',exact:true}).inputValue()==='boutique@example.test','configurer depuis une ligne ne conserve pas le mauvais compte');
      await p.getByRole("button", { name: /4\. Activer le transfert/ }).click();
      await p
        .getByRole("combobox", { name: "Ma messagerie", exact: true })
        .selectOption("outlook");
      await nav.getByRole("button", { name: /Réception/ }).click();
      await nav.getByRole("button", { name: /Comptes et transfert/ }).click();
      check(
        (await p
          .getByRole("combobox", { name: "Ma messagerie", exact: true })
          .inputValue()) === "outlook",
        "la configuration conserve sa progression entre rubriques",
      );
      // (20 déc., décision de Julien) « C'est à moi » n'existe plus : même avec 13 e-mails rendus par une route
      // d'AVANT (window.q), ni raccourci, ni rubrique « À rattacher », ni bouton « C'est à moi ».
      await nav.getByRole("button", { name: /Réception/ }).click();
      check(
        (await p.getByRole("button", { name: /Vérifier les e-?mails mis de côté/ }).count()) === 0 &&
          (await nav.getByRole("button", { name: /À rattacher/ }).count()) === 0,
        "plus de raccourci ni de rubrique « À rattacher »",
      );
      check(
        (await p.getByRole("button", { name: /C[’']est à moi/ }).count()) === 0 &&
          (await p.locator('[data-email-panneau="a-traiter"], [data-emails-mis-de-cote]').count()) === 0,
        "aucun « C’est à moi », aucun e-mail mis de côté proposé",
      );
      await p.evaluate(() =>
        window.dispatchEvent(new Event("vrm:ouvrir-adresses")),
      );
      // (20 déc.) on ATTEND le rendu (le CI est plus lent que l'ordinateur) : invisible après 5 s = rouge.
      check(
        await p.locator("[data-reglage-adresses]").waitFor({ state: "visible", timeout: 5000 }).then(() => true, () => false),
        "le raccourci existant ouvre toujours les adresses",
      );
      check(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "aucun débordement horizontal",
      );
      check(
        (await p.evaluate(() => window.ecritures)) === 0,
        "la navigation ne rejoue aucun email (aucune réclamation)",
      );
      check(
        (await p.evaluate(() => window.lectures)) === 1,
        "les rubriques ne multiplient pas les lectures",
      );
      check(errs.length === 0, "aucune erreur React");
      await p.screenshot({
        path: "/tmp/vrm-emails-comptes-" + width + ".png",
        fullPage: true,
      });
      await nav.getByRole("button", { name: /Réception/ }).click();
      await p.screenshot({
        path: "/tmp/vrm-emails-reception-" + width + ".png",
        fullPage: true,
      });
      await p.evaluate(() => {
        window.q = { emails: [], cloisonnee: true };
        window.vue = "vide";
        window.afficher();
      });
      check(
        !/à rattacher/i.test(await p.locator("body").innerText()),
        "lu, vide : rien « à rattacher » non plus",
      );
      await p.evaluate(() => {
        window.q = null;
        window.vue = "panne";
        window.afficher();
      });
      check(
        !/à rattacher/i.test(await p.locator("body").innerText()) && errs.length === 0,
        "route muette : rien « à rattacher », aucune erreur (il n'y a rien à réclamer)",
      );
      await p.close();
    }
  } finally {
    await browser.close();
  }
  console.log(n + " contrôles de l’espace emails réussis");
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
