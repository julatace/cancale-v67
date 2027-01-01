#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « LES SIX PIÈGES D'UNE APP FAITE AVEC L'IA » (22 déc. 2026, audit-legal)
//  Rapport : docs/passation/2026-12-22-audit-legal.md. Ce n'est pas un avis d'avocat : il garde les
//  points que le rapport dit tenus, pour qu'aucune session ne les défasse sans le voir.
//    P1 âge        : « J'ai 18 ans ou plus » exigé à l'inscription par e-mail ET pour un compte neuf Google / Discord ;
//                    CGU : réservé aux majeurs, déclaration ; les mots en 5 langues.
//    P2 tiers      : aucune police, aucun script, aucune feuille de style chargés d'un autre site par une page
//                    (index.html, pages publiques, pages légales, aide) ni par le build (dist/, s'il existe) ;
//                    seule exception nommée : la vérification anti-robot (Turnstile) de verif-extension.js.
//    P3 traceurs   : aucun outil de mesure / pub / « session replay » d'un tiers, aucun cookie écrit, pas de Stripe.js ;
//                    la mesure d'usage reste chargée à part, dite dans cookies.html, coupable dans Paramètres.
//    P4 e-mails    : chaque modèle du cycle est transactionnel OU porte « ne plus recevoir » ; chaque envoi
//                    facultatif pose List-Unsubscribe (+ One-Click) ; expéditeur nommé « VRM » ; chaque lien de
//                    désinscription mène à une route qui EXISTE (mode= servi par api/compte.js), jeton relu.
//    P5 paiement   : prix, durée, renouvellement JUSTE AVANT le bouton ; chez Stripe, la phrase « commande avec
//                    obligation de paiement » (5 langues), gardée sans la case CGV ; deux cases (CGV + accès
//                    immédiat / rétractation) ; « Résilier » en 3 touchers au plus de partout (Menu ⇒ « Résilier mon
//                    abonnement » ⇒ confirmation). P2g : le fond de la carte des ventes attend « Afficher la carte ».
//    P6 images     : chaque image de public/ a une origine connue ; logos des sites : Simple Icons CC0 ou dessinés
//                    pour VRM, la phrase « pas affilié » ; mentions légales : le contact DSA, la liste des champs.
//  node scripts/audit-six-pieges.cjs              le contrôle
//  node scripts/audit-six-pieges.cjs --mutations  chaque mutation (en mémoire) doit le faire tomber
//  AUDIT_RACINE=<arbre>                            un autre arbre (git archive d'avant : doit être rouge)
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');

const R = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : path.join(__dirname, '..');
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];

// Un fichier lu, éventuellement muté en mémoire (`MUT` = { fichier: [de, vers] }).
let MUT = {};
const lire = (f) => {
  let t = '';
// (28 déc., decoupe) App.jsx découpé (src/ecrans/*.jsx) : « src/App.jsx » se lit en entier, chaque morceau recollé à sa place (tel qu'écrit).
  try { t = f === 'src/App.jsx' ? require('./_source-app.cjs').sourceAppCode(R) : fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; }
  const m = MUT[f];
  if (m) { if (t.split(m[0]).length !== 2) throw new Error(`ancre de mutation introuvable ou pas unique dans ${f}`); t = t.replace(m[0], m[1]); }
  return t;
};
// Les commentaires retirés (juger la règle, pas un commentaire qui la cite) : // en fin de ligne et /* … */ et {/* … */}.
const sansCommentaires = (t) => t.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const existe = (f) => fs.existsSync(path.join(R, f));
const lister = (d, filtre) => { const out = []; const p = path.join(R, d); if (!fs.existsSync(p)) return out; for (const e of fs.readdirSync(p, { withFileTypes: true })) { const rel = path.join(d, e.name); if (e.isDirectory()) out.push(...lister(rel, filtre)); else if (!filtre || filtre(rel)) out.push(rel); } return out; };

function controles() {
  const res = [];
  const dit = (ok, m, d) => res.push({ ok: !!ok, m, d });

  // ── P1 · âge ────────────────────────────────────────────────────────────
  {
    const cx = sansCommentaires(lire('src/ecrans/Connexion.jsx'));
    dit(/function CaseMajeur\(/.test(cx) && /mode==='up' && <CaseMajeur\b/.test(cx), 'P1a la case « 18 ans ou plus » est rendue sur l’écran d’inscription');
    const garde = cx.indexOf("if (mode === 'up' && !majeur)"), appel = cx.search(/authSignUp\(email, pw, (?:prenom|''),(?: (?:paysInscr|null),)? majeur(?:, codeCreateur)?\)/);   /* (1er janv.) le prénom et le pays ne se demandent plus à l’inscription : '' et null */   /* (23 déc.) + le « Code créateur » tapé (partenaires) */   // (23 déc., train 6) + le pays confirmé (international-22dec)
    dit(garde > 0 && appel > garde, 'P1b sans la case cochée, l’inscription ne part pas (garde avant authSignUp)');
    dit(/majeur === true \? \{ majeur_declare:/.test(cx), 'P1c la déclaration (datée) suit le compte (user_metadata.majeur_declare)');
    const porte = cx.slice(cx.indexOf('function PorteNouveauOAuth('), cx.indexOf('function PorteMfa('));
    dit(/<CaseMajeur coche=\{majeur\}/.test(porte) && /data-nouveau-oauth="continuer" disabled=\{!majeur\}/.test(porte) && /if \(majeur\) onContinuer\(\)/.test(porte), 'P1d un compte neuf Google / Discord déclare aussi ses 18 ans avant d’entrer');
    const manque = LANGUES.filter((l) => { const t = lire(`src/i18n/langues/${l}.js`); return !/"auth\.majeur\.case":\s*"[^"]*18/.test(t) || !/"auth\.majeur\.requis":/.test(t) || !/"auth\.cgu\.mails":/.test(t); });
    dit(!manque.length, 'P1e les mots de la case et de l’info e-mails en 5 langues', manque.join(', '));
    const cgu = lire('public/legal/cgu.html');
    dit(/réservé aux personnes majeures/.test(cgu) && /tu déclares avoir 18 ans ou plus/.test(cgu), 'P1f CGU : service réservé aux majeurs, déclaration à l’inscription');
    dit(/18 ans ou plus/.test(lire('public/legal/confidentialite.html')), 'P1g confidentialité, « Mineurs » : la déclaration et ce qui est fait d’un compte de mineur');
  }

  // ── P2 · rien chargé d'un autre site par une page ou le build ─────────────
  {
    const EXT = /(?:<script[^>]+src=["']https?:\/\/|<link[^>]+href=["']https?:\/\/(?![^"']*vrm\.center)[^"']*["'][^>]*rel=["']?(?:stylesheet|preload|modulepreload)|<link[^>]+rel=["']?(?:stylesheet|preload|modulepreload)["']?[^>]+href=["']https?:\/\/(?!vrm\.center)|@import\s+url\(\s*["']?https?:|url\(\s*["']?https?:\/\/[^)]*\.(?:woff2?|ttf|otf)|fonts\.googleapis|fonts\.gstatic|use\.typekit|fonts\.bunny)/i;
    const pages = ['index.html', ...lister('public', (f) => /\.html?$/i.test(f) && !/\/recettes\//.test(f))];
    const fautes = pages.filter((f) => EXT.test(lire(f)));
    dit(pages.length > 20 && !fautes.length, `P2a aucune page (${pages.length}) ne charge police, script ou style d’un autre site`, fautes.join(', '));
    const css = [...lister('src', (f) => /\.css$/.test(f)), ...lister('public', (f) => /\.css$/.test(f))];
    const fautesCss = css.filter((f) => EXT.test(lire(f)));
    dit(css.length > 5 && !fautesCss.length, `P2b aucune feuille de style (${css.length}) n’importe une police d’un autre site`, fautesCss.join(', '));
    dit(/@fontsource\/inter/.test(lire('package.json')) && existe('src/design/polices/inter-latin-wght-normal.woff2'), 'P2c les polices sont hébergées par VRM (fontsource, woff2 du dépôt)');
    // Les scripts publics : un seul chargement d'un autre site, nommé (Turnstile, anti-robot, dans le cadre de l'extension).
    const js = lister('public', (f) => /\.js$/.test(f) && !/\/legal\/editeur\.js$/.test(f));
    const fautesJs = js.filter((f) => /\.src\s*=\s*['"]https?:\/\//.test(lire(f)) && f !== path.join('public', 'verif-extension.js'));
    dit(!fautesJs.length, 'P2d aucun script public ne charge un script d’un autre site (seule exception : verif-extension.js, Turnstile)', fautesJs.join(', '));
    // Le service worker : ce qu'il met en cache (addAll / add / fetch d'une adresse écrite) n'est jamais d'un autre site.
    const sw = sansCommentaires(lire('public/sw.js'));
    dit(sw.length > 100 && !/(?:addAll|\.add|importScripts|fetch)\(\s*\[?[^)]*['"`]https?:\/\/(?!vrm\.center)/i.test(sw), 'P2e le service worker ne met en cache ni ne charge rien d’un autre site');
    if (existe('dist/index.html')) {
      const d = ['dist/index.html', ...lister('dist/assets', (f) => /\.css$/.test(f))];
      const fd = d.filter((f) => EXT.test(lire(f)));
      dit(!fd.length, `P2f le BUILD (${d.length} fichiers) : ni police ni feuille d’un autre site`, fd.join(', '));
    }
  }

  // ── P2g · la carte des ventes : le fond (OpenFreeMap) attend SON toucher (22 déc., demande du coordinateur) ──
  {
    const cv = sansCommentaires(lire('src/CarteVentes.jsx'));
    const rp = sansCommentaires(lire('src/natif/RetraitsPoints.jsx'));
    dit(/if \(!visible \|\| !demande\) return undefined;/.test(cv) && /\}, \[visible, demande\]\);/.test(cv)
      && /data-cv-afficher="" onClick=\{\(\) => \{[^}]*setDemande\(true\)/.test(cv) && (cv.match(/poserFond\(/g) || []).length === 1,
      'P2g carte des ventes : le fond ne se charge qu’après « Afficher la carte »');
    dit(/\{carte && reperes\.length \? <CartePoints/.test(rp) && /useState\(false\)/.test(rp.slice(rp.indexOf('const [carte, setCarte]'), rp.indexOf('const [carte, setCarte]') + 60)),
      'P2h carte des points relais : montée seulement après son bouton « Carte »');
  }

  // ── P3 · aucun traceur ──────────────────────────────────────────────────
  {
    const TRACEURS = /googletagmanager|google-analytics\.com|gtag\(|connect\.facebook\.net|fbq\(|hotjar|clarity\.ms|fullstory|logrocket|mouseflow|smartlook|posthog|mixpanel|segment\.(?:io|com)|amplitude\.com|plausible\.io|matomo|browser\.sentry-cdn|js\.stripe\.com|tiktok\.com\/i18n\/pixel|snap\.licdn/i;
    const fichiers = ['index.html', ...lister('src', (f) => /\.(jsx?|css|html)$/.test(f) && !/\/i18n\//.test(f)), ...lister('public', (f) => /\.(js|html)$/.test(f))];
    // (23 déc., merge du main — landing-seo) La mesure des parcours est PRÉPARÉE et ÉTEINTE (src/accueil/mesureParcours.js, réglée
    // dans src/accueil-reglages.js) : ces deux fichiers ne sont tolérés QUE tant que les deux identifiants valent `null`
    // (rien n'est chargé, aucun bandeau). Un identifiant posé ⇒ ils redeviennent des fautes ici : la décision revient à Julien.
    const REG = sansCommentaires(lire('src/accueil-reglages.js'));
    const mesureEteinte = /export const MESURE_CLARITY_ID = null;/.test(REG) && /export const MESURE_POSTHOG_CLE = null;/.test(REG);
    const PREPARES = new Set(['src/accueil/mesureParcours.js', 'src/accueil-reglages.js']);
    dit(mesureEteinte, 'P3a0 la mesure des parcours préparée reste ÉTEINTE (MESURE_CLARITY_ID et MESURE_POSTHOG_CLE à null)');
    const fautes = fichiers.filter((f) => TRACEURS.test(sansCommentaires(lire(f))) && !(mesureEteinte && PREPARES.has(f.replace(/\\/g, '/'))));
    dit(fichiers.length > 200 && !fautes.length, `P3a aucun outil de mesure, de pub ou de « session replay » d’un tiers (${fichiers.length} fichiers)`, fautes.slice(0, 5).join(', '));
    const cookies = fichiers.filter((f) => /document\.cookie\s*=/.test(sansCommentaires(lire(f))));
    dit(!cookies.length, 'P3b aucun cookie écrit par l’app ou les pages', cookies.join(', '));
    const app = sansCommentaires(lire('src/App.jsx'));
    dit(/\^https:\\\/\\\/\(checkout\|billing\)\\\.stripe\\\.com\\\//.test(app), 'P3c Stripe : une redirection vers checkout.stripe.com après le clic, jamais Stripe.js dans la page');
    const ck = lire('public/legal/cookies.html');
    dit(/Aider à améliorer VRM/.test(ck) && /aucun cookie/i.test(ck), 'P3d cookies.html dit la mesure d’usage (sans cookie) et qu’il n’y a aucun cookie');
    const reg = lire('src/ecrans/Reglages.jsx');
    dit(/id:'usage-aide', type:'switch'/.test(reg) && /if \(!on\) localStorage\.removeItem\(CLE_LOT_USAGE\)/.test(reg), 'P3e la mesure d’usage se coupe dans Paramètres (et le lot en attente est effacé)');
    const col = sansCommentaires(lire('src/usage/collecte.js'));
    dit(/export function usageAutorise\(\)/.test(col) && /o\.on === false/.test(col), 'P3f « coupé » est relu à chaque compte et chaque envoi (usageAutorise)');
    // (28 déc., decoupe) le DÉMARRAGE est App.jsx lui-même (le fichier, sans les écrans à la demande recollés).
    dit(!/^import[^\n]*usage\/collecte/m.test(fs.readFileSync(path.join(R, 'src/App.jsx'), 'utf8')) && !/^import[^\n]*usage\/collecte/m.test(lire('src/main.jsx')), 'P3g la mesure d’usage n’est pas dans le démarrage (import à la demande)');
  }

  // ── P4 · e-mails facultatifs : expéditeur, « ne plus recevoir » qui marche ─
  {
    const cy = lire('api/_lib/cycle-mails.js');
    const modeles = [...cy.matchAll(/^\s*'([\w-]+)': \{ k: '[^']+'[^\n]*$/gm)];
    const sans = modeles.filter((m) => !/transactionnel: true/.test(m[0]) && !/desinscription: true/.test(m[0])).map((m) => m[1]);
    dit(modeles.length >= 20 && !sans.length, `P4a chaque modèle du cycle (${modeles.length}) est transactionnel ou porte « ne plus recevoir »`, sans.join(', '));
    dit(/if \(M\.desinscription && !desinscription\) return null;/.test(cy), 'P4b une relance sans lien de désinscription ne part pas');
    // (24 déc., mails-lissage) Les relances d'essai partent par la FILE (api/_lib/mails-file.js) : l'en-tête est posé là, au
    // départ, pour tout e-mail qui porte `desinscription` ; chaque relance le lui donne (2 envois ⇒ 2 `desinscription:`).
    const fileLU = sansCommentaires(lire('api/_lib/mails-file.js'));
    const parFile = /'List-Unsubscribe': `<\$\{m\.desinscription\}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click'/.test(fileLU);
    const relDes = (sansCommentaires(lire('api/_lib/relances-essai.js')).match(/await enfiler\([^\n]*\n?[^\n]*desinscription: lien/g) || []).length;
    dit(parFile && relDes >= 2, 'P4c la file pose List-Unsubscribe + One-Click, et chaque relance d’essai lui donne son lien', `file ${parFile} · relances ${relDes}`);
    const envois = { 'api/_lib/cycle-mails.js': 1, 'api/_lib/bilan-semaine-mail.js': 1, 'api/_lib/bilan-mois.js': 0 };
    const fautesLU = [];
    for (const f of Object.keys(envois)) {
      const t = sansCommentaires(lire(f));
      const n = (t.match(/'List-Unsubscribe': `<\$\{[^}]+\}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click'/g) || []).length;
      if (n < Math.max(1, envois[f])) fautesLU.push(`${f} (${n})`);
    }
    // bilan-mois : son envoi passe l'en-tête par ship-reminders (deux cron) ou par lui-même.
    dit(!fautesLU.length, 'P4c chaque envoi facultatif pose List-Unsubscribe + One-Click (RFC 8058)', fautesLU.join(', '));
    const fautesNom = [];
    for (const f of ['api/compte.js', 'api/ship-reminders.js', ...lister('api/_lib', (x) => /\.js$/.test(x))]) {
      const lignes = lire(f).split('\n');
      lignes.forEach((l, i) => { if (/de: (?:process\.)?env\.RELANCES_EXPEDITEUR,/.test(l) && !/seulementConnexion: true/.test(l) && !/nomDe: /.test(l + (lignes[i + 1] || ''))) fautesNom.push(`${f}:${i + 1}`); });
    }
    dit(!fautesNom.length, 'P4d chaque e-mail de VRM porte le nom d’expéditeur « VRM »', fautesNom.join(', '));
    const routes = new Set([...sansCommentaires(lire('api/compte.js')).matchAll(/mode === '([\w-]+)'/g)].map((m) => m[1]));
    const liens = [['api/_lib/relances-essai.js', 'lienDesinscription'], ['api/_lib/bilan-mois.js', 'lienBilan'], ['api/_lib/bilan-semaine-mail.js', 'lienSemaine']];
    const casses = [];
    for (const [f, nom] of liens) {
      const t = lire(f); const m = new RegExp(`${nom} = [\\s\\S]{0,240}?\\/api\\/compte\\?mode=([\\w-]+)&d=`).exec(t);
      if (!m || !routes.has(m[1])) casses.push(`${nom} → ${m ? m[1] : '?'}`);
    }
    dit(routes.size > 20 && !casses.length, 'P4e chaque lien « ne plus recevoir » mène à une route servie par api/compte.js', casses.join(', '));
    const page = lire('api/compte.js');
    dit(/if \(m === 'GET'\) \{\s*return pageDesinscription\(res, 200, [^\n]*'question', `\/api\/compte\?mode=relances&d=\$\{encodeURIComponent\(d\)\}&page=1`\)/.test(page) && /const ok = await ecrireChoixRelance\(owner, false\);/.test(page), 'P4f le lien ouvert (GET) n’écrit rien, un bouton (POST) désinscrit : un antivirus qui suit le lien ne désinscrit pas');
  }

  // ── P5 · paiement ───────────────────────────────────────────────────────
  {
    const api = lire('api/compte.js');
    const bloc = (/export const MESSAGE_PAIEMENT_STRIPE = \{([\s\S]*?)\n\};/.exec(api) || [])[1] || '';
    const mots = { fr: /commande avec obligation de paiement/, en: /order with an obligation to pay/, es: /pedido con obligación de pago/, it: /ordine con obbligo di pagamento/, de: /zahlungspflichtige Bestellung/ };
    const manque = LANGUES.filter((l) => { const ligne = (new RegExp(`\\n  ${l}: \\(an\\) => [^\\n]+`).exec(bloc) || [''])[0]; return !mots[l].test(ligne) || !/14/.test(ligne) || !/\$\{an \?/.test(ligne); });
    dit(bloc && !manque.length, 'P5a chez Stripe, juste au-dessus de « S’abonner » : « commande avec obligation de paiement », renouvellement, résiliation, 14 jours (5 langues)', manque.join(', '));
    const s = sansCommentaires(api);
    dit(/submit: \{ message: \(MESSAGE_PAIEMENT_STRIPE\[langueStripe\] \|\| MESSAGE_PAIEMENT_STRIPE\.fr\)\(!!annuel\) \}/.test(s), 'P5b la phrase part dans CHAQUE session de paiement (custom_text.submit, mensuel ou annuel)');
    // (24 déc., retractation) Plus de paiement sans la case de Stripe : le repli est retiré (scripts/audit-retractation.cjs).
    dit(!/delete\s+\w+\.consent_collection/.test(s) && /erreur: 'case-cgv-stripe'/.test(s), 'P5c sans la case CGV de Stripe, aucun paiement ne s’ouvre (refus, jamais un repli sans case)');
    const reg = sansCommentaires(lire('src/ecrans/Reglages.jsx'));
    const boutons = [...reg.matchAll(/data-sabonner=""/g)].map((m) => m.index);
    const proches = boutons.filter((i) => { const avant = reg.slice(Math.max(0, i - 700), i); const r = avant.lastIndexOf('<RecapPaiement '); const entre = avant.slice(r); return r >= 0 && (entre.match(/<Bouton\b/g) || []).length === 1 && !/<\/Bouton>|<button\b/.test(entre); });
    dit(boutons.length >= 2 && proches.length === boutons.length, `P5d prix, durée et renouvellement JUSTE AVANT chaque bouton qui ouvre le paiement (${proches.length}/${boutons.length})`);
    const rp = lire('src/abonnement/recapPaiement.js');
    dit(/PRIX_ANNUEL_CENTIMES\[cle\]/.test(rp) && /annuel \? \{ cle: 'paiement\.recap\.an', centimes: an \}/.test(rp) && /PRIX_OFFRES_CENTIMES\[cle\]/.test(rp) && /'paiement\.recap\.an'/.test(rp) && /'paiement\.recap\.mois'/.test(rp), 'P5e le récapitulatif : le prix de la carte, à l’année le TOTAL de l’année');
    const manqueR = LANGUES.filter((l) => { const t = lire(`src/i18n/langues/${l}.js`); return !['paiement.recap.mois', 'paiement.recap.an', 'paiement.recap.suite'].every((k) => new RegExp(`"${k.replace(/\./g, '\\.')}": "[^"]*${k === 'paiement.recap.suite' ? '' : '\\{prix\\}'}`).test(t)); });
    dit(!manqueR.length, 'P5f les mots du récapitulatif en 5 langues', manqueR.join(', '));
    const app = sansCommentaires(lire('src/App.jsx'));
    dit(/const casesCgvCochees = \(c\) => !!\(c && c\.cgv && c\.acces\);/.test(app) && /href="\/legal\/retractation\.html"/.test(app), 'P5g deux cases avant de payer : CGV, et accès immédiat avec la rétractation de 14 jours (L221-25, L221-28)');
    dit(/data-rangee-resilier=""/.test(reg) && /mode=\$\{reprendre \? 'reprendre' : 'resilier'\}/.test(reg) && /ok: tr\('ab29\.resil\.ok'\), cancel: tr\('ab29\.resil\.garder'\)/.test(lire('src/ecrans/Reglages.jsx')) && /\"ab29\.resil\.ok\": \"Résilier\"/.test(lire('src/i18n/langues/fr/abonnementRevue29.js')) && /\"ab29\.resil\.garder\": \"Garder mon abonnement\"/.test(lire('src/i18n/langues/fr/abonnementRevue29.js')), 'P5h « Résilier » : une rangée, une confirmation, la route résilie (L215-1-1)');
    // P5j « Résilier » en TROIS touchers au plus depuis n'importe quel écran (L215-1-1) : compté sur le code.
    //   1 Menu (téléphone) / carte du compte (ordinateur) · 1 « Résilier mon abonnement » · [1 rangée « Résilier » si la
    //   confirmation ne s'ouvre pas seule] · 1 la confirmation.
    {
      const rd = sansCommentaires(lire('src/abonnement/resilierDirect.js'));
      const tel = /resiliationDirecteVisible\(aboMenu\) \? <Natif\.Rangee [^\n]*onClick=\{\(\) => \{ revenirSurOnglet\(\); ouvrirResiliation\(setTab\); \}\} attrs=\{\{ 'data-resilier-direct': 'telephone' \}\}/.test(app);
      const ordi = /resiliationDirecteVisible\(abo\) \? <LigneMenuLat [^\n]*onClick=\{\(\) => \{ revenirSurOnglet\(\); ouvrirResiliation\(setTab\); \}\}\s*attrs=\{\{ 'data-resilier-direct': 'ordi' \}\}/.test(app);
      const ouvre = /\nfunction ouvrirResiliation\(setTab\) \{ demanderResiliation\(\); voirAbonnement\(setTab\); \}/.test(lire('src/App.jsx'));
      const seule = /if \(prendreDemandeResiliation\(\)\) resilierOuReprendre\(false, \{ direct: true \}\);/.test(reg) && /export function prendreDemandeResiliation\(/.test(rd);
      // (30 déc., v18-pret) « Plutôt une pause ? » était un toucher de plus, jamais compté : sur le chemin direct, il est sauté.
      const sansDetour = /if \(!reprendre && !enEssai && !direct\) \{\s*const p = await proposerPause\(\);/.test(reg);
      const touchers = (tel && ordi && ouvre) ? 1 + 1 + (seule ? 0 : 1) + (sansDetour ? 0 : 1) + 1 : Infinity;
      dit(touchers <= 3, `P5j « Résilier » depuis n’importe quel écran en ${touchers} touchers (3 au plus, L215-1-1)`, JSON.stringify({ tel, ordi, ouvre, seule, sansDetour }));
      dit(/et\.etat === 'actif' \|\| et\.etat === 'essai'/.test(rd) && LANGUES.every((l) => /"abo\.resilierDirect": "[^"]+"/.test(lire(`src/i18n/langues/${l}.js`))), 'P5k l’entrée directe : à un abonnement vivant seul, en 5 langues');
    }
    dit(/14 jours/.test(lire('public/legal/cgv.html')) && existe('public/legal/retractation.html'), 'P5i CGV : la rétractation de 14 jours et son formulaire');
  }

  // ── P6 · images et mentions ─────────────────────────────────────────────
  {
    const imgs = lister('public', (f) => /\.(png|jpe?g|webp|svg|gif|ico|avif)$/i.test(f));
    const credits = lire('public/exemple/CREDITS.md');
    const caps = (() => { try { return JSON.parse(lire('public/accueil/captures.json') || '{}'); } catch (_) { return {}; } })();
    const og = (() => { try { return JSON.parse(lire('public/og-vrm.json') || '{}'); } catch (_) { return {}; } })();
    const origine = (f) => {
      const n = path.basename(f), d = path.dirname(f).split(path.sep).slice(1).join('/');
      if (d === '' && /^(vrm-|icon-|logo-vrm|apple-touch-icon)/.test(n)) return 'marque VRM';
      if (d === '' && n === 'og-vrm.jpg') return og.modeExemple === true ? 'capture du mode exemple' : '';
      if (d === 'accueil' && /^film-45s/.test(n)) return /scripts\/films\/_monde\.cjs \(inventé\)/.test(lire('public/accueil/film-45s.json')) ? 'film de VRM, monde inventé' : '';
      if (d === 'accueil') return caps[n] && caps[n].modeExemple === true ? 'capture du mode exemple' : '';
      if (d === 'exemple') { const base = n.replace(/-(?:120|400)\.webp$/, ''); return new RegExp(`^\\| ${base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\|[^\\n]*\\| (?:CC0 1\\.0|Domaine public|Unsplash License|Pexels License) \\|`, 'm').test(credits) ? 'photo libre (CREDITS.md)' : ''; }
      if (d === 'marques' && n === 'vinted-mot.svg') return 'mot de Vinted, usage nominatif (Wikimedia Commons, « Vinted Logo 2022.svg »)';   // (1er janv. 2027) la page d’accueil dit les sites où VRM marche
      if (d === 'brands' || d === 'marques') return ['vinted.svg', 'ebay.svg', 'leboncoin.svg', 'vestiaire.svg', 'kops.svg'].includes(n) ? 'tracé Simple Icons CC0 ou dessiné pour VRM' : '';
      if (d === 'mails' || d === 'mails/neuf') return 'scène dessinée ou capture de VRM (scripts/mails-neuf)';
      if (d === 'aide/captures' || d === 'aide/videos') return 'capture de VRM (scripts/films)';
      if (d === 'demarrage') return /^vrm2-/.test(n) ? 'écran de démarrage VRM' : '';
      if (d === 'textures') return n === 'vrm-grain.svg' ? 'texture VRM' : '';
      return '';
    };
    const inconnues = imgs.filter((f) => !origine(f));
    dit(imgs.length > 150 && !inconnues.length, `P6a chaque image de public/ (${imgs.length}) a une origine connue`, inconnues.slice(0, 6).join(', '));
    const rd = lire('public/brands/README.md');
    dit(/Simple Icons[^\n]*CC0-1\.0/.test(rd) && /Ce n'est PAS le logo officiel de Leboncoin/.test(rd) && /Ce n'est PAS le logo officiel de Vestiaire Collective/.test(rd), 'P6b logos des sites : Simple Icons (CC0) ou dessinés pour VRM, jamais un logo officiel copié');
    dit(/"accueil\.pied\.affiliation": "[^"]*VRM n’y est pas affilié/.test(lire('src/i18n/langues/fr-accueil.js')) && /ni affilié, ni approuvé/.test(lire('public/legal/cookies.html')), 'P6c la phrase « marques de leurs propriétaires, VRM n’y est pas affilié »');
    const ed = lire('public/legal/editeur.js');
    dit(/VRM_EDITEUR_OBLIGATOIRES = \[[^\]]*'telephone'/.test(ed) && /siret: '\d{14}'/.test(ed), 'P6d mentions : SIRET posé, le téléphone reste exigé avant d’ouvrir le paiement');
    dit(/signalement de contenu illicite/.test(lire('public/legal/mentions-legales.html')), 'P6e mentions : le point de contact pour un contenu illicite (DSA art. 11-12)');
  }
  return res;
}

// Les mutations : chacune réaffaiblit une règle ; le contrôle doit tomber.
const MUTATIONS = {
  'case-age-retiree': ['src/ecrans/Connexion.jsx', "{mode==='up' && <CaseMajeur coche={majeur}", "{false && <CaseMajeur coche={majeur}"],
  'garde-age-retiree': ['src/ecrans/Connexion.jsx', "    if (mode === 'up' && !majeur) { setErr(tr('auth.majeur.requis')); return; }\n", ''],
  'porte-oauth-sans-age': ['src/ecrans/Connexion.jsx', 'data-nouveau-oauth="continuer" disabled={!majeur}', 'data-nouveau-oauth="continuer" disabled={false}'],
  'cgu-sans-declaration': ['public/legal/cgu.html', 'tu déclares avoir 18 ans ou plus', 'tu es majeur'],
  'google-fonts': ['index.html', '<link rel="manifest" href="/manifest.webmanifest" />', '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter" />'],
  'pixel-tiers': ['src/main.jsx', "import './memoireLocale.js';", "import './memoireLocale.js';\nwindow.gtag && gtag('config');"],
  'relance-sans-desinscription': ['api/_lib/cycle-mails.js', "pied: 'inscrit', desinscription: true , visuel: 'extension'", "pied: 'inscrit', visuel: 'extension'"],
  'semaine-sans-list-unsubscribe': ['api/_lib/bilan-semaine-mail.js', "'List-Unsubscribe': `<${lien}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click'", "'X-Liste': `<${lien}>`"],
  'expediteur-sans-nom': ['api/_lib/mail-essai.js', "de: env.RELANCES_EXPEDITEUR, nomDe: 'VRM',", 'de: env.RELANCES_EXPEDITEUR,'],
  'lien-semaine-casse': ['api/_lib/bilan-semaine-mail.js', 'return t ? `${SITE}/api/compte?mode=bilan-semaine-mail&d=${t}`', 'return t ? `${SITE}/api/compte?mode=bilan-semaine&d=${t}`'],
  'stripe-sans-phrase': ['api/compte.js', "\n      submit: { message: (MESSAGE_PAIEMENT_STRIPE[langueStripe] || MESSAGE_PAIEMENT_STRIPE.fr)(!!annuel) } },", ' },'],
  'stripe-phrase-ambigue': ['api/compte.js', 'tu passes une commande avec obligation de paiement', 'tu valides'],
  'recap-retire': ['src/ecrans/Reglages.jsx', "      <RecapPaiement offre={cle} annuel={formule === 'annuel' && !!annuelDe(e, cle)}/>\n", ''],
  'une-case-cgv': ['src/App.jsx', 'const casesCgvCochees = (c) => !!(c && c.cgv && c.acces);', 'const casesCgvCochees = (c) => !!(c && c.cgv);'],
  'carte-sans-toucher': ['src/CarteVentes.jsx', 'if (!visible || !demande) return undefined;', 'if (!visible) return undefined;'],
  'resilier-4-touchers': ['src/ecrans/Reglages.jsx', 'if (prendreDemandeResiliation()) resilierOuReprendre(false);', 'prendreDemandeResiliation();'],
  'resilier-direct-absent': ['src/App.jsx', "attrs={{ 'data-resilier-direct': 'telephone' }}", "attrs={{ 'data-resilier-menu': 'telephone' }}"],
  'image-sans-origine': ['public/accueil/captures.json', '"modeExemple": true', '"modeExemple": false'],
};

function rapporter(res) {
  let ko = 0;
  for (const r of res) { if (!r.ok) ko++; console.log(`${r.ok ? '✅' : '❌'} ${r.m}${!r.ok && r.d ? ' — ' + r.d : ''}`); }
  console.log(`\n${ko ? '❌' : '✅'} audit-six-pieges : ${res.length - ko} vert(s), ${ko} rouge(s)`);
  return ko;
}

if (process.argv.includes('--mutations')) {
  let tombees = 0;
  const noms = Object.keys(MUTATIONS);
  for (const nom of noms) {
    const [f, de, vers] = MUTATIONS[nom];
    MUT = { [f]: [de, vers] };
    let res;
    try { res = controles(); } catch (e) { console.log(`❌ mutation « ${nom} » : ${e.message}`); continue; }
    const rouges = res.filter((r) => !r.ok);
    if (rouges.length) tombees++;
    console.log(`${rouges.length ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouges.length ? rouges.length + ' rouge(s) — ' + rouges[0].m.slice(0, 90) : 'VERTE (le contrôle ne la voit pas)'}`);
  }
  MUT = {};
  console.log(`\n${tombees === noms.length ? '✅' : '❌'} mutations : ${tombees}/${noms.length} tombent`);
  process.exit(tombees === noms.length ? 0 : 1);
} else {
  process.exit(rapporter(controles()) ? 1 : 0);
}
