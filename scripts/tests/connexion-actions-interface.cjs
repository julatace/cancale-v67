// Vrai AuthScreen, services d’authentification entièrement simulés.
require('../_source-app.cjs').brancher(); // (8 nov.) App.jsx découpé : sa lecture texte rend aussi src/ecrans/*.jsx
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { build } = require("esbuild"),
  { chromium } = require("playwright");
(async () => {
  const root = path.resolve(__dirname, "../.."),
    s = fs.readFileSync(path.join(root, "src/App.jsx"), "utf8"),
    a = s.indexOf("function AuthScreen()"),
    b = s.indexOf("// Carte d'accueil affichée", a);
  assert(a > 0 && b > a);
  const bundle = await build({
    stdin: {
      resolveDir: root,
      loader: "jsx",
      contents: `import React from'react';import{createRoot}from'react-dom/client';import{tr,ajouterSourceApp}from'./src/i18n/index.js';import ChoixLangue from'./src/i18n/ChoixLangue.jsx';import frApp from'./src/i18n/langues/fr.js';import{lireApercuParrain,codeParrainSaisi,etatCodeSaisi}from'./src/parrainage/parrainage.js';import{CLE_PARRAIN,CODE_PARRAIN_RE}from'./src/abonnement/etatAbonnement.js';import{traduireErreurOAuth}from'./src/auth/erreursOAuthTraduites.js';import{estIphone}from'./src/aideInstallation.js';/* (30 déc.) l'erreur de retour, traduite */import{CLE_PAYS,paysDevine,paysLu,paysOrdonnes,nomPays,valeurPays}from'./src/pays.js';/* (22 déc.) le pays confirmé à l'inscription *//* (22 déc.) code de parrainage tapé à l'inscription */import{MDP_MIN,raisonMotDePasse,CLE_RAISON,REGLES_AFFICHEES}from'./src/auth/regleMotDePasse.js';import{compteInconnuOtp}from'./src/auth/reponsesNeutres.js';/* (16 déc., securite-connexion) la règle du mot de passe et le lien muet, importés par Connexion.jsx */import CodeEmail from'./src/codeEmail/CodeEmail.jsx';import{Pourquoi}from'./src/natif/Actions.jsx';/* (18 déc., connexion-encre) le « Pourquoi ? » sous le sous-titre et sous l'exemple, importé par Connexion.jsx *//* (16 déc., onboarding) l'étape du code, chargée à la demande dans l'app */ajouterSourceApp(frApp);
 const C={text:'#223d41',muted:'#647676',bg:'#f2f5f0',card:'#fff',border:'#dce4de',accent:'#315e62',warn:'#946d27',danger:'#a33c36',onAccent:'#fff'},AUTH_REDIRECT=null,CLOISONNE=true,__lier=null;
 const sondeLectureSansCompte=async()=>false,useSecondesRestantes=()=>0,useCaptcha=()=>({statut:'pret'}),captchaActif=()=>false,confirmRequired=()=>false,CaptchaConnexion=()=>null,LiensLegaux=()=>null,BrandMark=()=>null,VrmLogo=()=>null;/* (3 déc., icones-minimales) le logo de l'écran est le mot VRM (VrmLogo d'App.jsx) */
 const etatAuthSettings=()=>({statut:'pret'}),onAuthSettingsChange=()=>()=>{},loadAuthSettings=async()=>{};
 const OAUTH_PROVIDERS=[{id:'google',label:'Google'},{id:'discord',label:'Discord'}],providerEnabled=()=>true,delaiDemandeEmail=()=>null,TEXTE_DELAI_EMAIL_BOUTON='',texteDelaiEmail=()=>'',save=()=>{};
 let PARRAIN_DU_LIEN='';let PARTENAIRE_DU_LIEN='';const QrOrdinateur=()=>null;/* (14 nov., lot 119) la connexion par QR a son propre banc ; ici, les actions du formulaire *//* (16 nov., parcours-vert) programme partenaire (15 nov.) : aucun code partenaire arrivé par le lien */const codeParrainGarde=()=>'';/* (14 nov.) lot 54 : aucun code de parrainage arrivé ni gardé (App.jsx sans lien) ; l'aperçu du parrain est la vraie fonction, jamais appelée sans code */
 let RECOVERY_PENDING=false;let __lierConnexion=null,__lierRetourPerime=false;const oublierLierConnexion=()=>{__lierConnexion=null;};window.forcerRecuperation=()=>{RECOVERY_PENDING=true;window.remonter();};
 window.appels=[];window.attentes={};const demande=(action)=>{window.appels.push(action);return new Promise((resolve,reject)=>{window.attentes[action]={resolve,reject};});};
 const oauthStart=p=>demande(p),authSignIn=()=>demande('connexion'),authSignUp=()=>demande('inscription'),authReset=()=>demande('reset'),authSetPassword=()=>demande('motdepasse'),authResendConfirm=()=>demande('renvoyer'),authMagicLink=()=>demande('lien'),authConfirmFromLink=()=>demande('confirmer');
 ${s.slice(a, b)}
 const root=createRoot(document.getElementById('root'));let cle=0;window.remonter=()=>{window.appels=[];root.render(<AuthScreen key={++cle}/>);};window.remonter();`,
    },
    bundle: true,
    write: false,
    loader: { ".css": "empty" },
    logLevel: "silent",
  });
  const browser = await chromium.launch({
    executablePath: process.env.VRM_CHROMIUM_PATH || "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    for (const width of [320, 390, 1512]) {
      const p = await browser.newPage({ viewport: { width, height: 900 } });
      p.setDefaultTimeout(6000);
      const erreurs = [];
      p.on("pageerror", (e) => erreurs.push(e.message));
      await p.emulateMedia({ reducedMotion: "reduce" });
      await p.setContent(
        '<style>body{margin:0;font-family:Arial}</style><div id="root"></div>',
      );
      await p.addScriptTag({ content: bundle.outputFiles[0].text });
      const resoudre = async (action, reponse) =>
        p.evaluate(
          ({ action, reponse }) => window.attentes[action].resolve(reponse),
          { action, reponse },
        );
      const appels = () => p.evaluate(() => window.appels);
      await p
        .getByRole("button", { name: "Continuer avec Google", exact: true })
        .waitFor();
      await p.evaluate(() => {
        const b = [...document.querySelectorAll("button")].find((b) =>
          b.textContent.includes("Continuer avec Google"),
        );
        b.click();
        b.click();
      });
      await p
        .getByRole("button", { name: "Ouverture de Google…", exact: true })
        .waitFor();
      assert.deepEqual(await appels(), ["google"]);
      assert.equal(
        await p
          .getByRole("button", { name: "Continuer avec Discord", exact: true })
          .isDisabled(),
        true,
      );
      await resoudre("google", { ok: false, error: "Connexion annulée." });
      await p
        .getByRole("alert")
        .filter({ hasText: "Connexion annulée" })
        .waitFor();
      assert.equal(
        await p
          .getByRole("button", { name: "Continuer avec Google", exact: true })
          .isEnabled(),
        true,
      );
      await p
        .getByRole("button", { name: "Continuer avec Discord", exact: true })
        .click();
      await p
        .getByRole("button", { name: "Ouverture de Discord…", exact: true })
        .waitFor();
      await resoudre("discord", { ok: true });
      await p.evaluate(() =>
        window.dispatchEvent(
          new PageTransitionEvent("pageshow", { persisted: true }),
        ),
      );
      assert.equal(
        await p
          .getByRole("button", { name: "Continuer avec Discord", exact: true })
          .isEnabled(),
        true,
      );
      await p
        .getByLabel(/^Adresse e-?mail$/)
        .fill("client@exemple.test");
      await p.getByLabel("Mot de passe", { exact: true }).fill("Six123");
      await p
        .getByRole("button", { name: "Se connecter", exact: true })
        .click();
      await p
        .getByRole("button", { name: "Connexion…", exact: true })
        .waitFor();
      assert.ok(
        (await appels()).includes("connexion"),
        "Un ancien mot de passe de six caractères atteint le service",
      );
      await resoudre("connexion", {
        ok: false,
        needsConfirm: true,
        error: "Email non confirmé",
      });
      // (16 déc., onboarding) Adresse pas confirmée ⇒ l'étape « Vérifie ton e-mail » (src/codeEmail/CodeEmail.jsx) :
      // « Rien reçu ? Renvoyer le code », et sous « Pourquoi ? » le lien de connexion et le lien à coller.
      await p.locator("[data-code-renvoyer]").waitFor();
      await p.evaluate(() => {
        const b = document.querySelector("[data-code-renvoyer]");
        b.click();
        b.click();
      });
      assert.equal((await appels()).filter((x) => x === "renvoyer").length, 1);
      assert.equal(
        await p.locator("[data-code-lien-connexion]").isDisabled(),
        true,
      );
      await resoudre("renvoyer", { ok: false, error: "Envoi indisponible." });
      await p
        .getByRole("alert")
        .filter({ hasText: "Envoi indisponible" })
        .waitFor();
      await p.locator("[data-code-pourquoi] summary").click();
      await p.locator("[data-code-lien-connexion]").click();
      await resoudre("lien", { ok: true });
      await p
        .getByRole("status")
        .filter({ hasText: "le lien de connexion vient de partir" })
        .waitFor();
      await p
        .locator("[data-code-lien]")
        .fill("https://exemple.test/?token_hash=fictif");
      await p.evaluate(() => {
        const b = document.querySelector("[data-code-lien-ok]");
        b.click();
        b.click();
      });
      assert.equal((await appels()).filter((x) => x === "confirmer").length, 1);
      await resoudre("confirmer", { ok: true, connected: false });
      await p
        .getByRole("status")
        .filter({
          hasText: "Adresse confirmée. Tu peux maintenant te connecter",
        })
        .waitFor();
      assert.equal(await p.locator("[data-code-email]").count(), 0);
      assert.equal(
        await p
          .getByRole("button", { name: "Se connecter", exact: true })
          .isEnabled(),
        true,
      );
      // Une exception inattendue doit aussi libérer les actions.
      await p
        .getByRole("button", { name: "Se connecter", exact: true })
        .click();
      await p.evaluate(() =>
        window.attentes.connexion.reject(Error("panne simulée")),
      );
      await p
        .getByRole("alert")
        .filter({ hasText: "La demande n’a pas pu être confirmée" })
        .waitFor();
      assert.equal(
        await p
          .getByRole("button", { name: "Se connecter", exact: true })
          .isEnabled(),
        true,
      );
      assert.equal(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
      );
      await p
        .getByRole("button", { name: "Se connecter", exact: true })
        .click();
      await resoudre("connexion", { ok: false, needsConfirm: true });
      // (16 déc., onboarding) Le lien se colle sous « Pourquoi ? » de l'étape du code.
      await p.locator("[data-code-pourquoi] summary").click();
      await p
        .locator("[data-code-lien]")
        .fill(
          "https://vrm.center/recuperation.html#type=recovery&token_hash=fictif",
        );
      await p.locator("[data-code-lien-ok]").click();
      await resoudre("confirmer", {
        ok: false,
        recovery: true,
        error: "Ce lien sert à changer ton mot de passe.",
      });
      await p
        .getByRole("heading", { name: "Mot de passe oublié", exact: true })
        .waitFor();
      // (8 nov.) Plus de « Ouvrir la récupération dans VRM, puis colle le lien
      // reçu » : la phrase dit d'ouvrir le lien depuis l'e-mail.
      assert.equal(
        await p.getByRole("link", { name: "Ouvrir la récupération dans VRM" }).count(),
        0,
      );
      assert.equal(await p.getByText(/colle le lien reçu/i).count(), 0);
      assert.equal(await p.locator("[data-code-email]").count(), 0);
      await p.evaluate(() => window.forcerRecuperation());
      await p
        .getByRole("heading", { name: "Nouveau mot de passe", exact: true })
        .waitFor();
      assert.equal(
        await p.getByLabel(/^Adresse e-?mail$/).count(),
        0,
        "Le lien de récupération affiche le bon formulaire avant même le retour global",
      );
      assert.deepEqual(erreurs, []);
      await p.close();
      console.log(
        "OK audit actions " +
          width +
          "px : OAuth, retour navigateur, ancien mot de passe, renvoi, lien et confirmation, demandes uniques et reprise après exception.",
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
