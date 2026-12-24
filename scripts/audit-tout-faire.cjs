#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT — « TOUT FAIRE », OFFRE PAR OFFRE, SURFACE PAR SURFACE (24 déc. 2026)
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  Julien (24 déc.) : « Tout doit être contrôlable depuis le téléphone et l'ordinateur, sur l'extension notamment. On doit pouvoir
//  tout faire de l'extension. Tout faire depuis l'application. Pour chaque abonnement, tout doit être parfait. »
//  La MATRICE (gestes × surfaces × offres) est écrite ICI à la main, case par case (docs/passation/2026-12-24-tout-faire.md la dit en
//  clair) ; chaque case APP est JUGÉE sur la règle (`ecranAppOuvert`, `reglageRangeeOuverte` d'api/_lib/plan-regle.js) : une règle
//  qui dérive de la matrice est rouge. Les cases du PANNEAU sont jugées sur la présence de leur fonction dans l'extension du dépôt
//  (une fonction attendue du train extension 19 est DITE, jamais comptée verte).
//   M1 la matrice de l'app : chaque geste × portée (Gratuit = aperçu · 9,99 € Vinted · 9,99 € eBay · 19,99/24,99 €) ;
//   M2 ce qui a été corrigé le 24 déc. : parrainage (9,99 € Vinted et eBay), support (9,99 € Vinted, aide RÉDUITE : rien qui lise
//      ses comptes), « Tout arrêter » depuis le téléphone (page Extension), automatismes eBay à 9,99 € eBay ⇒ l'île ;
//   M3 le SERVEUR (exécuté) : une offre ne bloque jamais un geste qu'elle paie — route `automatismes` (panneau à 9,99 € Vinted),
//      commandes à distance (`commandeRefus`), route eBay (`decisionEbayPlan`), droits (`droitsDuPlan`), IA offerte à 9,99 € ;
//      les routes du parrainage et des places ne regardent pas la portée de l'app ;
//   M4 le panneau de l'extension : les fonctions des gestes payés par 9,99 € Vinted.
//  `--prouve` : chaque mutation (règle affaiblie) doit rendre l'audit ROUGE. Aucune donnée réelle (dépôt PUBLIC).
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');

const RACINE_DEPOT = path.resolve(__dirname, '..');
const RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : RACINE_DEPOT;
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d !== undefined && !c ? ' — ' + String(d).slice(0, 600) : '')); };
const lire = (rel) => { try { return fs.readFileSync(path.join(RACINE, rel), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];

const MUTATIONS = [
  ['9,99 € Vinted : parrainage refermé', 'api/_lib/plan-regle.js', "'settings', 'menu', 'extension', 'connexions', 'parrainage']", "'settings', 'menu', 'extension', 'connexions']"],
  ['9,99 € eBay : parrainage refermé', 'api/_lib/plan-regle.js', "'messites', 'vintedaccounts', 'parrainage']", "'messites', 'vintedaccounts']"],
  ['9,99 € Vinted : support retiré de l’aide', 'api/_lib/plan-regle.js', "'centre-aide', 'support', 'signaler'", "'centre-aide', 'signaler'"],
  ['9,99 € Vinted : toute l’aide ouverte (« Tout va bien ? » lit ses comptes)', 'api/_lib/plan-regle.js', "  if (portee === PORTEE_EXTENSION && String(categorie || '') === 'aide') return AIDE_APP_EXTENSION.includes(String(id == null ? '' : id));\n", ''],
  ['Réglages ne filtre plus les rangées', 'src/ecrans/Reglages.jsx', " && rangeeOuverteIci(porteeReg, categorieDe(it.id, g.id) || CATEGORIE_PAR_DEFAUT, it.id)", ''],
  ['« Tout arrêter » caché au téléphone', 'src/extension/EcranExtension.jsx', "comptesVinted.length > 0 && !(faits.ext && faits.ext.present)", "comptesVinted.length > 0 && (faits.ext && faits.ext.present)"],
  ['« Tout arrêter » reprend au lieu d’arrêter', 'src/extension/EcranExtension.jsx', "const arreterTout = () => { ecrire(avecToutArrete(brut && typeof brut === 'object' ? brut : {}, true, Date.now()));", "const arreterTout = () => { ecrire(avecToutArrete(brut && typeof brut === 'object' ? brut : {}, false, Date.now()));"],
  ['9,99 € eBay : la page des automatismes s’ouvre (refusée par le serveur)', 'src/App.jsx', "if (automatismesEbayFermes(porteeRef.current)) { montrerIleOffreApp(porteeRef.current, 'ebay-automatismes'); return; } ", ''],
  ['la route automatismes refuse le panneau à 9,99 € Vinted', 'api/_lib/automatismes.js', "if (corps.par !== 'extension' && !acc.proprietaire && !routeAppOuverte(", "if (!acc.proprietaire && !routeAppOuverte("],
  ['les commandes à distance refusées à 9,99 € Vinted', 'api/_lib/lignes-geste.js', "  if (!plateformeDansOffre(offre == null ? null : offre, data.site)) return 'plateforme';\n", "  if (offre && offre.plan === 'extension') return 'plateforme';\n  if (!plateformeDansOffre(offre == null ? null : offre, data.site)) return 'plateforme';\n"],
  ['9,99 € eBay : publier une annonce eBay refusé', 'api/_lib/plan-regle.js', "  if (r.plan === PLAN_EXTENSION && ACTIONS_EBAY_AUTOMATISMES.includes(String(action || ''))) return Object.freeze({ ok: false, raison: 'plan' });", "  if (r.plan === PLAN_EXTENSION && [...ACTIONS_EBAY_AUTOMATISMES, 'publish'].includes(String(action || ''))) return Object.freeze({ ok: false, raison: 'plan' });"],
];

if (process.argv.includes('--prouve')) {
  let attrapees = 0;
  for (const [nom, fichier, avant, apres] of MUTATIONS) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'tout-faire-'));
    for (const d of ['api', 'src/abonnement', 'src/aDistance.js', 'src/compatSafari.js', 'src/extension', 'src/i18n', 'src/parametres', 'src/App.jsx', 'src/ecrans/Reglages.jsx', 'vinted-sync-extension']) {
      try { fs.cpSync(path.join(RACINE_DEPOT, d), path.join(t, d), { recursive: true }); } catch (_) {}
    }
    fs.copyFileSync(path.join(RACINE_DEPOT, 'package.json'), path.join(t, 'package.json'));
    const f = path.join(t, fichier);
    const src = fs.readFileSync(f, 'utf8');
    if (!src.includes(avant)) { console.log(`❌ mutation « ${nom} » : le texte visé n'existe plus dans ${fichier}`); ko++; fs.rmSync(t, { recursive: true, force: true }); continue; }
    fs.writeFileSync(f, src.replace(avant, apres));
    let rouge = false;
    try { execFileSync(process.execPath, [path.join(RACINE_DEPOT, 'scripts', 'audit-tout-faire.cjs')], { env: { ...process.env, AUDIT_RACINE: t }, stdio: 'pipe' }); } catch (_) { rouge = true; }
    console.log((rouge ? '✅ ' : '❌ ') + `mutation « ${nom} » ⇒ ${rouge ? 'ROUGE (attrapée)' : 'vert (PAS attrapée)'}`);
    if (rouge) attrapees++;
    fs.rmSync(t, { recursive: true, force: true });
  }
  console.log(`${attrapees === MUTATIONS.length && ko === 0 ? '✅' : '❌'} audit-tout-faire --prouve : ${attrapees}/${MUTATIONS.length} mutations attrapées`);
  process.exit(attrapees === MUTATIONS.length && ko === 0 ? 0 : 1);
}

const imp = (rel) => import(pathToFileURL(path.join(RACINE, rel)).href);

// ── LA MATRICE DE L'APP (écrite à la main) ─────────────────────────────────────────────────────────────────────
// Portées : G = Gratuit (aperçu : extrait net, le reste flouté, aucune action — CLAUDE.md §3 « Sans abonnement ») · V = 9,99 € Vinted ·
// E = 9,99 € eBay · T = 19,99 € / 24,99 € (complète). Valeurs : 'oui' (l'écran ou la rangée s'ouvre) · 'non' (impossible-VOULU : la
// décision est citée dans `pourquoi`). Le téléphone et l'ordinateur ont les MÊMES portes (une règle, `porteeApp`).
// `ou` : les écrans (`tab`) ou les rangées de Réglages ({ cat, id }) qui portent le geste ; UN ouvert suffit.
const D24 = 'Julien, 24 déc. : « 9,99 € Vinted = l’extension seule », « on met rien »';
const D24E = 'Julien, 24 déc. : « eBay garde l’app », sans automatisations';
const D21 = 'CLAUDE.md §3 « Sans abonnement » : aperçu, aucune action';
const MATRICE = [
  // geste, ou, G, V, E, T, pourquoi des « non »
  ['lire ses ventes', ['ventes'], 'oui', 'non', 'oui', 'oui', D24],
  ['lire ses achats', ['achats'], 'oui', 'non', 'non', 'oui', D24 + ' ; ' + D24E + ' (Achats fermé)'],
  ['lire ses annonces', ['annonces'], 'oui', 'non', 'oui', 'oui', D24],
  ['imprimer les bordereaux', ['ventes', 'cat_bord'], 'oui', 'non', 'oui', 'oui', D24 + ' (le panneau imprime)'],
  ['répondre, accepter, contre-offre', ['messages'], 'oui', 'non', 'oui', 'oui', D24 + ' (le panneau le fait)'],
  ['messages aux favoris', ['messages'], 'oui', 'non', 'oui', 'oui', D24 + ' (le panneau le fait) ; eBay : pas de favoris nommés'],
  ['republier, modifier, baisser un prix', ['annonces'], 'oui', 'non', 'oui', 'oui', D24 + ' (le panneau le fait)'],
  ['automatismes (offres auto, baisse par règle, relances)', ['automatisations'], 'oui', 'non', 'non', 'oui', D24 + ' (le panneau les règle, la route le permet) ; ' + D24E],
  ['pause, vacances, cadence', [{ cat: 'extension', id: 'vacances' }, { cat: 'site-vinted', id: 'discretion' }], 'oui', 'non', 'non', 'oui', D24 + ' (le panneau : Paramètres → Pause, Vacances, Cadence) ; eBay sans extension'],
  ['tout arrêter / reprendre l’extension', ['extension'], 'oui', 'oui', 'non', 'oui', D24E + ' : pas d’extension Vinted'],
  ['relier l’extension, ses comptes', ['extension', 'connexions'], 'oui', 'oui', 'non', 'oui', D24E + ' : pas d’extension Vinted (comptes eBay : Mes sites)'],
  ['libérer la place d’un compte', [{ cat: 'compte', id: 'abonnement' }], 'oui', 'oui', 'oui', 'oui', ''],
  ['abonnement (payer, changer, résilier, reprendre, factures, carte)', [{ cat: 'compte', id: 'abonnement' }], 'oui', 'oui', 'oui', 'oui', ''],
  ['parrainage (son lien, ses filleuls)', ['parrainage'], 'oui', 'oui', 'oui', 'oui', ''],
  ['langue, apparence', [{ cat: 'apparence', id: 'langue' }], 'oui', 'oui', 'oui', 'oui', ''],
  ['notifications', [{ cat: 'notifications', id: 'push' }], 'oui', 'oui', 'oui', 'oui', ''],
  ['support (écrire, signaler, centre d’aide)', [{ cat: 'aide', id: 'support' }, { cat: 'aide', id: 'signaler' }, { cat: 'aide', id: 'centre-aide' }], 'oui', 'oui', 'oui', 'oui', ''],
];
const PORTEES = [['G', 'apercu'], ['V', 'extension'], ['E', 'ebay'], ['T', 'complete']];

(async () => {
  let R;
  try { R = await imp('api/_lib/plan-regle.js'); } catch (e) { dit(false, 'api/_lib/plan-regle.js se charge', e.message); return fin(); }
  // Avant le 24 déc. (« tout faire »), la règle des rangées n'existait pas : la catégorie décidait seule (le même jugement).
  const rangee = typeof R.reglageRangeeOuverte === 'function' ? R.reglageRangeeOuverte : (p, c) => R.reglageAppOuvert(p, c);

  // ── M1 ───────────────────────────────────────────────────────────────────────────────────────────────────────
  console.log('\n── M1 La matrice de l’app (téléphone = ordinateur), jugée sur la règle');
  const fautes = [];
  for (const [geste, ou, ...reste] of MATRICE) {
    const attendus = reste.slice(0, 4);
    const ligne = PORTEES.map(([nom, portee], i) => {
      const ouvert = ou.some((o) => (typeof o === 'string' ? R.ecranAppOuvert(portee, o) : rangee(portee, o.cat, o.id)));
      const lu = ouvert ? 'oui' : 'non';
      if (lu !== attendus[i]) fautes.push(`${geste} · ${nom} : ${lu} (attendu ${attendus[i]})`);
      return `${nom} ${lu.padEnd(3)}`;
    });
    console.log(`   ${geste.slice(0, 58).padEnd(58)} ${ligne.join('  ')}`);
  }
  dit(fautes.length === 0, `M1 ${MATRICE.length} gestes × 4 portées : chaque case de l’app est celle de la matrice`, fautes.join(' | '));

  // ── M2 ───────────────────────────────────────────────────────────────────────────────────────────────────────
  console.log('\n── M2 Les manques corrigés le 24 déc.');
  dit(R.ecranAppOuvert('extension', 'parrainage') && R.ecranAppOuvert('ebay', 'parrainage'), 'M2a le parrainage s’ouvre à 9,99 € Vinted et à 9,99 € eBay (la rangée « Parrainage » de Mon compte menait à l’île : aucun lien de parrain joignable)');
  const reg = sansCommentaires(lire('src/ecrans/Reglages.jsx'));
  dit(/id: 'parrainage-v4'[^\n]*onClick: \(\) => setTab\('parrainage'\)/.test(reg), 'M2b la rangée « Parrainage » de Mon compte ouvre bien l’écran `parrainage`');
  const aideV = ['support', 'signaler', 'mes-signalements', 'centre-aide'].every((id) => rangee('extension', 'aide', id));
  const aideFermee = ['toutvabien', 'verifier', 'sante', 'statut', 'depannage', 'pilotage', 'nouveaux-comptes'].every((id) => !rangee('extension', 'aide', id));
  dit(aideV, 'M2c 9,99 € Vinted : écrire au support, signaler, suivre ses signalements, le centre d’aide');
  dit(aideFermee && !rangee('extension', 'aide', 'rangee-d-aide-inconnue'), 'M2d 9,99 € Vinted : l’aide reste RÉDUITE — « Tout va bien ? », vérifications, santé, dépannage, administration fermés ; une rangée inconnue fermée (liste fermée)');
  dit(['support', 'toutvabien', 'depannage'].every((id) => rangee('complete', 'aide', id) && rangee('ebay', 'aide', id) && rangee('apercu', 'aide', id)), 'M2e les autres offres gardent toute l’aide');
  dit(/groupesTous\.map\(\(g\) => \(\{ \.\.\.g, items: g\.items\.filter\(\(it\) => !estReglageDeSite\(it\.id\) && rangeeOuverteIci\(porteeReg, categorieDe\(it\.id, g\.id\) \|\| CATEGORIE_PAR_DEFAUT, it\.id\)\)/.test(reg), 'M2f Réglages filtre chaque rangée par la règle (`rangeeOuverteIci` ⇒ `reglageRangeeOuverte`)');
  const ext = lire('src/extension/EcranExtension.jsx');   // brut : son en-tête écrit « langues/*/extension.js » (un faux début de commentaire)
  const blocArret = /comptesVinted\.length > 0 && !\(faits\.ext && faits\.ext\.present\) && !\(faits\.toutArrete && faits\.toutArrete\.on\) \? \([\s\S]{0,400}data-ext-groupe': 'arret-distance'[\s\S]{0,500}onClick=\{arretDemande \? null : arreterTout\}/.test(ext);
  const arretEcrit = /const arreterTout = \(\) => \{ ecrire\(avecToutArrete\(brut && typeof brut === 'object' \? brut : \{\}, true, Date\.now\(\)\)\);/.test(ext);
  dit(blocArret && arretEcrit, 'M2g page Extension : « Tout arrêter » quand l’extension n’est PAS dans ce navigateur (le téléphone), et rien d’arrêté ; il pose `vinted_discretion.tout` = arrêté, à son heure');
  dit(R.ecranAppOuvert('extension', 'extension'), 'M2h la page Extension est ouverte à 9,99 € Vinted (le téléphone peut donc arrêter l’ordinateur)');
  const fond = lire('vinted-sync-extension/background.js');
  dit(/async function toutArreteDepuis\(autres\)[\s\S]{0,700}reglagesDiscretion\(\); if \(reg\.tout\) cands\.push\(reg\.tout\)/.test(fond), 'M2i l’extension lit l’arrêt posé par l’app (`vinted_discretion.tout`, la plus récente des sources gagne)');
  const cles = ['ext.arret.titre', 'ext.arret.sous', 'ext.arret.bouton', 'ext.arret.fait', 'ext.arret.pourquoi'];
  const manq = []; for (const l of LANGUES) { const s = lire(`src/i18n/langues/${l}/fileActions.js`); for (const k of cles) if (!s.includes(JSON.stringify(k) + ':')) manq.push(l + ':' + k); }
  dit(manq.length === 0, 'M2j les textes de « Tout arrêter » existent dans les 5 langues', manq.join(','));
  const app = sansCommentaires(lire('src/App.jsx'));
  let pa = null; try { pa = await imp('src/abonnement/porteApp.js'); } catch (_) { pa = null; }
  const fermeE = pa && typeof pa.automatismesEbayFermes === 'function' && pa.automatismesEbayFermes('ebay') === true && pa.automatismesEbayFermes('complete') === false && pa.automatismesEbayFermes('extension') === false;
  dit(fermeE && /const f = \(\) => \{ if \(automatismesEbayFermes\(porteeRef\.current\)\) \{ montrerIleOffreApp\(porteeRef\.current, 'ebay-automatismes'\); return; \} setEbayAuto\(true\); \}; window\.addEventListener\('vrm:ebay-automatismes', f\)/.test(app),
    'M2k 9,99 € eBay : « eBay › Automatismes » ouvre l’île « Passer à 19,99 € » (le serveur refuse ces réglages) ; 19,99 € : la page');

  // ── M3 ───────────────────────────────────────────────────────────────────────────────────────────────────────
  console.log('\n── M3 Le serveur : une offre ne bloque jamais un geste qu’elle paie');
  const dV = R.droitsDuPlan('extension', 'vinted'), dG = R.droitsDuPlan('gratuit'), dE = R.droitsDuPlan('extension', 'ebay');
  dit(dV.automatismes === true && dV.offresAutoVinted === true && dV.reglagesAutomatismes === true && dV.quotas === null, 'M3a droits 9,99 € Vinted : automatismes, offres auto, réglages, SANS quota');
  dit(dG.offresAutoVinted === true && dG.quotas && dG.quotas.republication && dG.quotas.favori, 'M3b droits Gratuit : les gestes de l’extension sous quota (republications, favoris, offres)');
  dit(dE.automatismes === false && dE.app === 'ebay', 'M3c droits 9,99 € eBay : sans automatismes, app eBay');
  try {
    const A = await imp('api/_lib/automatismes.js');
    const appel = async (plan, site, par) => { const r = { code: 0, corps: null }; const res = { status: (c) => { r.code = c; return { json: (o) => { r.corps = o; return r; } }; }, setHeader() {} };
      await A.routeAutomatismes({ headers: {} }, res, { cle: 'vinted_offres_auto', valeur: { on: false }, ...(par ? { par } : {}) }, { utilisateurDe: async () => ({ id: 'u-banc-tf-' + plan + site + par }), accesDe: async () => ({ proprietaire: false }), planDe: async () => ({ plan, regle: R.regleVentes({ plan, plateformeSolo: site }) }) });
      return r; };
    const panneau = await appel('extension', 'vinted', 'extension'), appV = await appel('extension', 'vinted', '');
    dit(!(panneau.corps && panneau.corps.raison === 'offre-extension') && appV.corps && appV.corps.raison === 'offre-extension', 'M3d route `automatismes` (EXÉCUTÉE) : 9,99 € Vinted, le panneau règle ses automatismes ; l’app (fermée) est refusée', JSON.stringify([[panneau.code, panneau.corps && panneau.corps.raison], [appV.code, appV.corps && appV.corps.raison]]));
  } catch (e) { dit(false, 'M3d route automatismes exécutée', e && e.message); }
  try {
    const L = await imp('api/_lib/lignes-geste.js');
    const owner = '11111111-1111-4111-8111-111111111111';
    const AD = await imp('src/aDistance.js');
    const n = AD.nouvelleCommandeDistance({ geste: 'masquer', site: 'vinted', compte: '123456', args: { id: '4242' }, owner, maintenant: Date.now(), alea: 'banc' });
    const cmd = () => (n ? n.data : null);
    const offre = (plan, site) => R.regleVentes({ plan, plateformeSolo: site });
    const V = L.commandeRefus(cmd('vinted'), owner, offre('extension', 'vinted'));
    const G = L.commandeRefus(cmd('vinted'), owner, offre('gratuit', 'vinted'));
    const T = L.commandeRefus(cmd('vinted'), owner, offre('pro', 'vinted'));
    const E = L.commandeRefus(cmd('vinted'), owner, offre('extension', 'ebay'));
    const formeOk = !!n && [V, G, T].every((x) => x === null);
    dit(formeOk && V !== 'plateforme' && G !== 'plateforme' && T !== 'plateforme' && E === 'plateforme', 'M3e commandes à distance (EXÉCUTÉES, `commandeRefus`) : une commande Vinted passe à 9,99 € Vinted, au Gratuit et à 19,99 € ; refusée à 9,99 € eBay (autre site)', JSON.stringify({ V, G, T, E }));
  } catch (e) { dit(false, 'M3e commandes à distance exécutées', e && e.message); }
  const reE = { plan: 'extension', plateforme: 'ebay', bride: true }, reV = { plan: 'extension', plateforme: 'vinted', bride: true }, reG = { plan: 'gratuit', plateforme: 'vinted', bride: true }, reI = { plan: 'illimite', plateforme: null, bride: false };
  const payes = ['sync', 'relire', 'publish', 'revise', 'modifierannonce', 'commande', 'expedier', 'offresrecues', 'repondreoffre', 'offre'];
  dit(payes.every((a) => R.decisionEbayPlan(reE, a).ok === true), 'M3f route eBay à 9,99 € eBay : annonces (publier, modifier), ventes, bordereaux, offres — permis', payes.filter((a) => !R.decisionEbayPlan(reE, a).ok).join(','));
  dit(R.decisionEbayPlan(reV, 'sync').ok === false && R.decisionEbayPlan(reG, 'sync').ok === false && R.decisionEbayPlan(reI, 'autoregler').ok === true, 'M3g route eBay : refusée à 9,99 € Vinted et au Gratuit (eBay hors offre) ; 24,99 € : tout');
  dit(typeof R.iaOfferte === 'function' && R.iaOfferte('extension') === true && R.iaPermise('extension') === false && R.iaPermise('pro') === true, 'M3h IA : 9,99 € = les annonces offertes (compteur du serveur), jamais l’IA complète ; 19,99 € : l’IA');
  const compte = sansCommentaires(lire('api/compte.js'));
  const corpsDe = (nom) => { const i = compte.indexOf('async function ' + nom + '('); if (i < 0) return ''; const j = compte.indexOf('\nasync function ', i + 10); return compte.slice(i, j < 0 ? undefined : j); };
  const parr = corpsDe('parrainage'), lib = corpsDe('routeLibererPlace');
  dit(parr.length > 100 && lib.length > 100 && !/porteeApp|routeAppOuverte|ecranAppOuvert/.test(parr + lib), 'M3i routes du parrainage et de « Libérer la place » : aucune porte de portée (ouvertes à toute offre)');

  // ── M4 ───────────────────────────────────────────────────────────────────────────────────────────────────────
  console.log('\n── M4 Le panneau de l’extension (Chrome d’ordinateur) : les gestes payés par 9,99 € Vinted');
  const badge = lire('vinted-sync-extension/vrm-badge.js');
  const tout = fond + '\n' + badge;
  const PANNEAU = [
    ['payer, changer d’offre, gérer l’abonnement', /action: 'offresCompte'/],
    ['automatismes (page Automatisations)', /'automatisations'/],
    ['pause de tout, vacances, cadence', /pauseToutParamHtml\(\)[\s\S]{0,200}vacancesVrmHtml\(e\)[\s\S]{0,200}cadenceHtml\(\)/],
    ['aide du panneau', /function aideHtml6\(/],
    ['rapport au support', /data-rapport/],
    ['messages aux favoris', /favorisFileHtml\(e\)/],
    ['tout arrêter (lu dans l’app aussi)', /async function toutArreteDepuis\(/],
    ['modifier une annonce (requêtes de la page)', /async function modifierAnnonceVinted\(/],
    ['offres acceptées seules', /autoAccepterOffres/],
  ];
  const absents = PANNEAU.filter(([, re]) => !re.test(tout)).map(([n]) => n);
  dit(absents.length === 0, `M4a ${PANNEAU.length} familles de gestes présentes dans l’extension du dépôt`, absents.join(' | '));
  // Attendu du train extension 19 (spécification : docs/passation/2026-12-24-tout-faire.md §3) — DIT, jamais compté vert.
  const ATTENDUS = [['« Mon lien de parrain » dans le panneau', /data-of8-mon-lien/], ['libérer une place depuis le panneau', /async function libererPlaceExt\(/]];
  for (const [n, re] of ATTENDUS) console.log(`   ${re.test(tout) ? '✔ présent' : '… attendu du train extension 19'} : ${n}`);
  fin();
})();

function fin() {
  console.log(`\n${ko === 0 ? '✅' : '❌'} audit-tout-faire : ${ok} contrôles verts${ko ? `, ${ko} rouges` : '.'}`);
  process.exit(ko === 0 ? 0 : 1);
}
