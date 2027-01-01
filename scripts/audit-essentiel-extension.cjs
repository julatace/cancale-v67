#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — 9,99 € VINTED = L'EXTENSION SEULE · 9,99 € eBAY = L'APP RESTREINTE (24 déc. 2026)
// ════════════════════════════════════════════════════════════════════════════
//  Julien (24 déc., écrit) : « est-ce qu'on priverait pas d'accès les personnes à l'application VRM pour 9,99 ? » — « Ouais, je
//  pense qu'on va partir là-dessus » ; « eBay garde l'app » ; « on met rien » ; « si jamais il clique sur le moindre onglet autre que
//  son profil, ça lui met : passer à l'offre à 19,99 € » ; « juste en petit pop-up, petit pop-up Dynamic Island ».
//  La grille ATTENDUE est écrite ICI, à la main (jamais relue dans la règle) : une règle qui dérive est rouge.
//   S1 la règle, offre par offre et site par site : la portée de l'app (`porteeApp`) ;
//   S2 la règle, ONGLET PAR ONGLET (tous les `tab==='…'` d'App.jsx) : ouvert ou fermé, pour chaque offre × site ;
//   S3 les catégories de Réglages ouvertes ;
//   S4 le SERVEUR : droits (`droitsDuPlan(plan, site)`), la route eBay (automatismes fermés à 9,99 € eBay, gestes de base ouverts),
//      le widget (porte AVANT toute lecture ; la route est EXÉCUTÉE par audit-abonnement.cjs « widget 9,99 € »), la réponse
//      d'abonnement qui porte le site ;
//   S5 l'APP : la portée lue dans la réponse (`porteeDeLaReponse`, `porteeAppLue`, mémoire de l'appareil), la porte de chaque onglet,
//      `setTab` qui refuse l'onglet fermé AVANT `setTabBrut`, le rendu qui ne monte PAS l'écran fermé, Réglages filtré ;
//   S6 l'ÎLE (module exécuté) : une seule île même touchée trois fois, son toucher ouvre la montée d'offre
//      sur 19,99 € ; la carte : 3 avantages lus dans la règle, UN bouton plein ;
//   S7 les offres (cartes, comparatif) lisent la portée ; les textes existent dans les 5 langues, sans « paire » ;
//   S8 (24 déc., « on fait ça ») « À distance » à 9,99 € Vinted : la règle, la VRAIE route des lignes de geste EXÉCUTÉE (gestes
//      acceptés à 9,99 €, 403 au Gratuit et à l'abonnement fini), l'écran réduit, l'entrée sur l'accueil, la carte des offres.
//  `--prouve` : chaque mutation (règle affaiblie) doit rendre l'audit ROUGE.
//  Aucune donnée réelle (dépôt PUBLIC).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');

const RACINE_DEPOT = path.resolve(__dirname, '..');
const RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : RACINE_DEPOT;
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d !== undefined && !c ? ' — ' + String(d).slice(0, 500) : '')); };
const lire = (rel) => { try { return fs.readFileSync(path.join(RACINE, rel), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];

const MUTATIONS = [
  ['9,99 € Vinted : Ventes rouvert', 'api/_lib/plan-regle.js', "export const ECRANS_APP_EXTENSION = Object.freeze(['settings', 'menu', 'extension', 'connexions', 'parrainage', 'adistance', 'emails']);", "export const ECRANS_APP_EXTENSION = Object.freeze(['settings', 'menu', 'extension', 'connexions', 'parrainage', 'adistance', 'ventes']);"],
  ['9,99 € Vinted : la page de l’extension fermée (impossible de l’installer)', 'api/_lib/plan-regle.js', "export const ECRANS_APP_EXTENSION = Object.freeze(['settings', 'menu', 'extension', 'connexions', 'parrainage', 'adistance', 'emails']);", "export const ECRANS_APP_EXTENSION = Object.freeze(['settings', 'menu', 'parrainage', 'adistance', 'emails']);"],
  // (24 déc., Julien : « Ah oui, bien sûr, ouais, on fait ça, hein. ») « À distance » à 9,99 € Vinted — S8.
  ['9,99 € Vinted : À distance fermé', 'api/_lib/plan-regle.js', "export const ECRANS_APP_EXTENSION = Object.freeze(['settings', 'menu', 'extension', 'connexions', 'parrainage', 'adistance', 'emails']);", "export const ECRANS_APP_EXTENSION = Object.freeze(['settings', 'menu', 'extension', 'connexions', 'parrainage']);"],
  ['9,99 € Vinted : « Mes comptes » rouvert avec À distance', 'api/_lib/plan-regle.js', "export const ECRANS_APP_EXTENSION = Object.freeze(['settings', 'menu', 'extension', 'connexions', 'parrainage', 'adistance', 'emails']);", "export const ECRANS_APP_EXTENSION = Object.freeze(['settings', 'menu', 'extension', 'connexions', 'parrainage', 'adistance', 'vintedaccounts']);"],
  ['le serveur refuse les commandes à 9,99 €', 'api/_lib/gratuits-legers.js', "'bordereau', 'achats', 'achat', 'commande']),", "'bordereau', 'achats', 'achat']),"],
  ['le serveur accepte les commandes au Gratuit', 'api/_lib/gratuits-legers.js', "'presence', 'vente', 'bordereau']),", "'presence', 'vente', 'bordereau', 'commande']),"],
  ['l’écran À distance ne reçoit pas la portée (tout montré à 9,99 €)', 'src/App.jsx', " portee={porteeCoque}/></Suspense></GardeEcran>}", "/></Suspense></GardeEcran>}"],
  ['la portée lue mais l’écran jamais réduit', 'src/aDistance/EcranADistance.jsx', "const restreint = portee === 'extension' && vue !== 'comptes';", "const restreint = false;"],
  ['la carte d’accueil sans l’entrée À distance', 'src/abonnement/OffreExtensionSeule.jsx', "data-offre-app-distance=\"\"", "data-offre-app-autre=\"\""],
  ['la route automatismes sert l’app à 9,99 € Vinted', 'api/_lib/automatismes.js', "if (corps.par !== 'extension' && !acc.proprietaire && !routeAppOuverte(", "if (false && !routeAppOuverte("],
  ['la route automatismes refuse aussi le panneau de l’extension', 'api/_lib/automatismes.js', "if (corps.par !== 'extension' && !acc.proprietaire && !routeAppOuverte(", "if (!acc.proprietaire && !routeAppOuverte("],
  ['9,99 € eBay : les achats ouverts', 'api/_lib/plan-regle.js', "'messites', 'vintedaccounts', 'parrainage', 'emails']);", "'messites', 'vintedaccounts', 'parrainage', 'achats']);"],
  ['site pas su ⇒ eBay (ouvert) au lieu de Vinted (fermé)', 'api/_lib/plan-regle.js', "return site === 'ebay' ? PORTEE_EBAY : PORTEE_EXTENSION;", "return site === 'vinted' ? PORTEE_EXTENSION : PORTEE_EBAY;"],
  ['plan inconnu ⇒ app complète', 'api/_lib/plan-regle.js', "return RANG_OFFRE[plan] != null ? PORTEE_COMPLETE : PORTEE_EXTENSION;", "return PORTEE_COMPLETE;"],
  ['portée inconnue ⇒ écran ouvert', 'api/_lib/plan-regle.js', "  return false;   // portée inconnue ⇒ fermé", "  return true;"],
  ['9,99 € eBay : automatismes rouverts (droits)', 'api/_lib/plan-regle.js', "automatismes: portee === PORTEE_EBAY ? false : d.automatismes", "automatismes: d.automatismes"],
  ['9,99 € eBay : la route eBay laisse passer les automatismes', 'api/_lib/plan-regle.js', "if (r.plan === PLAN_EXTENSION && ACTIONS_EBAY_AUTOMATISMES.includes(String(action || ''))) return Object.freeze({ ok: false, raison: 'plan' });", ''],
  ['le widget sert 9,99 € Vinted', 'api/_lib/plan-regle.js', "  return portee !== PORTEE_EXTENSION;\n}", "  return true;\n}"],
  ['le widget lit avant la porte', 'api/widget.js', "if (rp && !routeAppOuverte(porteeApp(rp.plan, rp.plateforme), 'widget'))", "if (false && rp)"],
  ['la réponse d’abonnement oublie le site', 'api/compte.js', "droits: droitsDuPlan(plan, acc.proprietaire ? undefined : ((ps.regle && ps.regle.plateforme) || (lu && lu.plateforme) || undefined)),", "droits: droitsDuPlan(plan),"],
  ['Réglages : toutes les catégories à 9,99 €', 'api/_lib/plan-regle.js', "export const REGLAGES_APP_EXTENSION = Object.freeze(['compte', 'apparence', 'notifications']);", "export const REGLAGES_APP_EXTENSION = Object.freeze(['compte', 'apparence', 'notifications', 'argent', 'extension']);"],
  ['le propriétaire bridé', 'src/abonnement/porteApp.js', "if (x.proprietaire === true) return PORTEE_COMPLETE;", ''],
  ['setTab ouvre l’onglet fermé', 'src/App.jsx', "if(porteEcranApp(porteeRef.current, r.tab)==='ferme'){ montrerIleOffreApp(porteeRef.current, r.tab); return; }", "if(porteEcranApp(porteeRef.current, r.tab)==='ferme'){ montrerIleOffreApp(porteeRef.current, r.tab); }"],
  ['l’écran fermé est monté', 'src/App.jsx', "porteEcranApp(porteeCoque, tab)==='ferme' ? <GardeEcran nom=\"offre-app-ferme\">", "false ? <GardeEcran nom=\"offre-app-ferme\">"],
  ['l’île s’empile (une clé par toucher)', 'src/abonnement/ileOffre.js', "    cle: CLE_ILE_OFFRE,\n", "    cle: CLE_ILE_OFFRE + ':' + String(ecran) + ':' + Math.random(),\n"],
  ['l’île ouvre l’offre 9,99 €', 'src/abonnement/ileOffre.js', "ouvrir: () => { ouvrirOffres(OFFRE_CIBLE_APP); },", "ouvrir: () => { ouvrirOffres('extension'); },"],
  ['les cartes promettent encore le détail dans l’app', 'src/abonnement/offresInclus.js', "    ['offres.inclus.appVinted', {}],\n", "    ['offres.inclus.essentiel', {}],\n"],
];

if (process.argv.includes('--prouve')) {
  let attrapees = 0;
  // `MUTATIONS_DE=a-b` (indices, depuis 0) : une partie seulement (machine chargée) ; le bilan compte les mutations jouées.
  const [de, a] = String(process.env.MUTATIONS_DE || '').split('-').map((x) => (x === '' || x == null ? NaN : Number(x)));
  const jouees = MUTATIONS.filter((_, i) => !(Number.isFinite(de) && (i < de || i > (Number.isFinite(a) ? a : de))));
  for (const [nom, fichier, avant, apres] of jouees) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'essentiel-ext-'));
    for (const d of ['api', 'src/abonnement', 'src/i18n', 'src/automatisations', 'src/natif/ile.js', 'src/App.jsx', 'src/ecrans/Reglages.jsx', 'src/aDistance.js', 'src/compatSafari.js', 'src/aDistance']) fs.cpSync(path.join(RACINE_DEPOT, d), path.join(t, d), { recursive: true });
    fs.copyFileSync(path.join(RACINE_DEPOT, 'package.json'), path.join(t, 'package.json'));
    const f = path.join(t, fichier);
    const src = fs.readFileSync(f, 'utf8');
    if (!src.includes(avant)) { console.log(`❌ mutation « ${nom} » : le texte visé n'existe plus dans ${fichier}`); ko++; fs.rmSync(t, { recursive: true, force: true }); continue; }
    fs.writeFileSync(f, src.replace(avant, apres));
    let rouge = false;
    try { execFileSync(process.execPath, [path.join(RACINE_DEPOT, 'scripts', 'audit-essentiel-extension.cjs')], { env: { ...process.env, AUDIT_RACINE: t }, stdio: 'pipe' }); } catch (_) { rouge = true; }
    console.log((rouge ? '✅ ' : '❌ ') + `mutation « ${nom} » ⇒ ${rouge ? 'ROUGE (attrapée)' : 'vert (PAS attrapée)'}`);
    if (rouge) attrapees++;
    fs.rmSync(t, { recursive: true, force: true });
  }
  console.log(`${attrapees === jouees.length ? '✅' : '❌'} audit-essentiel-extension --prouve : ${attrapees}/${jouees.length} mutations attrapées`);
  process.exit(attrapees === jouees.length && ko === 0 ? 0 : 1);
}

const imp = (rel) => import(pathToFileURL(path.join(RACINE, rel)).href);

// ── LA GRILLE ATTENDUE (décision du 24 déc.), écrite à la main ─────────────────
const ATTENDU_PORTEE = [
  // [plan, site, portée]
  ['gratuit', 'vinted', 'apercu'], ['gratuit', 'ebay', 'apercu'], ['gratuit', undefined, 'apercu'],
  ['extension', 'vinted', 'extension'], ['extension', 'ebay', 'ebay'], ['extension', undefined, 'extension'], ['extension', 'leboncoin', 'extension'],
  ['pro', 'vinted', 'complete'], ['pro', 'ebay', 'complete'], ['illimite', undefined, 'complete'], ['solo', 'vinted', 'complete'],
  [null, undefined, 'complete'], ['proprietaire', undefined, 'complete'], ['inconnu', 'vinted', 'extension'],
];
// (24 déc., soir, Julien) + la page de l'extension et Connexions (installer, relier l'extension).
// (24 déc., train app 7) + Parrainage (son argent : IBAN, filleuls — la clause Parrainage des CGV v10).
// (24 déc., Julien : « on fait ça ») + « À distance » (piloter depuis le téléphone l'extension de l'ordinateur).
const OUVERTS_VINTED = ['settings', 'menu', 'extension', 'connexions', 'parrainage', 'adistance', 'emails'];
const OUVERTS_EBAY = ['settings', 'menu', 'annonces', 'ventes', 'messages', 'espace_ebay', 'ebay', 'ebay_annonces', 'cat_bord', 'messites', 'vintedaccounts', 'parrainage', 'emails'];
const REGLAGES_VINTED = ['compte', 'apparence', 'notifications'];
const REGLAGES_EBAY = ['compte', 'plateformes', 'ventes', 'apparence', 'notifications', 'aide', 'site-ebay'];
const TOUTES_CATEGORIES = ['compte', 'plateformes', 'extension', 'prix', 'ventes', 'rangement', 'argent', 'notifications', 'apparence', 'securite-donnees', 'aide', 'site-vinted', 'site-ebay', 'site-leboncoin', 'site-vestiaire'];

(async () => {
  let R;
  try { R = await imp('api/_lib/plan-regle.js'); } catch (e) { dit(false, 'api/_lib/plan-regle.js se charge', e.message); return fin(); }
  const appSrc = lire('src/App.jsx');
  const ONGLETS = [...new Set([...appSrc.matchAll(/tab===['"]([a-z_]+)['"]/g)].map((m) => m[1]))].sort();
  dit(ONGLETS.length >= 30 && ONGLETS.includes('journee') && ONGLETS.includes('settings'), `S0 ${ONGLETS.length} onglets lus dans App.jsx`, ONGLETS.join(','));

  // ── S1 ─────────────────────────────────────────────────────────────────────
  console.log('\n── S1 La portée de l’app, offre par offre et site par site');
  const plansFaux = [];
  for (const [plan, site, att] of ATTENDU_PORTEE) {
    const p = typeof R.porteeApp === 'function' ? R.porteeApp(plan === 'proprietaire' ? R.PLAN_PROPRIETAIRE : plan, site) : undefined;
    console.log(`   ${String(plan).padEnd(12)} ${String(site).padEnd(10)} → ${p}`);
    if (p !== att) plansFaux.push(`${plan}/${site} : ${p} (attendu ${att})`);
  }
  dit(plansFaux.length === 0, 'S1 la portée de chaque offre × site est celle de la décision (9,99 € Vinted ou site pas su : extension ; 9,99 € eBay : ebay ; Gratuit : aperçu ; 19,99 €, 24,99 €, solo, pas d’abonnement exigé, propriétaire : complète ; plan inconnu : fermé)', plansFaux.join(' | '));

  // ── S2 ─────────────────────────────────────────────────────────────────────
  console.log('\n── S2 Onglet par onglet');
  const fautes2 = [];
  const tableau = [];
  for (const tab of ONGLETS) {
    const v = R.ecranAppOuvert('extension', tab), e = R.ecranAppOuvert('ebay', tab), c = R.ecranAppOuvert('complete', tab), a = R.ecranAppOuvert('apercu', tab);
    tableau.push(`   ${tab.padEnd(16)} 9,99 Vinted ${v ? 'OUVERT' : 'fermé '}   9,99 eBay ${e ? 'OUVERT' : 'fermé '}   19,99/24,99 ${c ? 'OUVERT' : 'fermé'}   Gratuit ${a ? 'ouvert (aperçu)' : 'fermé'}`);
    if (v !== OUVERTS_VINTED.includes(tab)) fautes2.push(`9,99 Vinted ${tab} : ${v}`);
    if (e !== OUVERTS_EBAY.includes(tab)) fautes2.push(`9,99 eBay ${tab} : ${e}`);
    if (c !== true) fautes2.push(`complète ${tab} : ${c}`);
    if (a !== true) fautes2.push(`aperçu ${tab} : ${a}`);
  }
  console.log(tableau.join('\n'));
  dit(fautes2.length === 0, `S2a ${ONGLETS.length} onglets : à 9,99 € Vinted seuls Réglages, Menu, la page de l’extension, Connexions, Parrainage, À distance et E-mails ; à 9,99 € eBay + annonces, ventes, messages (offres), bordereaux, espace eBay, comptes, E-mails ; 19,99 €, 24,99 €, Gratuit : inchangés`, fautes2.join(' | '));
  dit(R.ecranAppOuvert('extension', 'nouvel-ecran-inconnu') === false && R.ecranAppOuvert('ebay', 'nouvel-ecran-inconnu') === false && R.ecranAppOuvert('portee-inconnue', 'settings') === false, 'S2b liste FERMÉE : un écran inconnu, une portée inconnue ⇒ fermé (« pas su » ferme)');
  dit(['achats', 'garage', 'compta', 'dashboard', 'automatisations', 'journee', 'extension', 'connexions'].every((t) => !R.ecranAppOuvert('ebay', t)), 'S2c 9,99 € eBay : achats, stock, compta, statistiques, automatismes, Aujourd’hui, l’extension Vinted fermés');
  dit(['automatisations', 'vintedaccounts', 'ventes', 'achats', 'annonces', 'garage', 'argent', 'serveur', 'premierspas'].every((t) => !R.ecranAppOuvert('extension', t)), 'S2d 9,99 € Vinted : Automatismes, Mes comptes, Ventes, Achats, Annonces, Stock, Argent, Mode ordinateur allumé, premiers pas fermés');
  // (24 déc., train app 7) Parrainage OUVERT à 9,99 € (Vinted et eBay) : c'est son argent (IBAN, filleuls), la clause des CGV v10.
  dit(R.ecranAppOuvert('extension', 'parrainage') === true && R.ecranAppOuvert('ebay', 'parrainage') === true, 'S2e 9,99 € Vinted et eBay : l’écran Parrainage est ouvert (son argent, la clause Parrainage des CGV)');

  // ── S3 ─────────────────────────────────────────────────────────────────────
  console.log('\n── S3 Réglages');
  const fautes3 = [];
  for (const c of TOUTES_CATEGORIES) {
    if (R.reglageAppOuvert('extension', c) !== REGLAGES_VINTED.includes(c)) fautes3.push('vinted ' + c);
    if (R.reglageAppOuvert('ebay', c) !== REGLAGES_EBAY.includes(c)) fautes3.push('ebay ' + c);
    if (R.reglageAppOuvert('complete', c) !== true || R.reglageAppOuvert('apercu', c) !== true) fautes3.push('complète/aperçu ' + c);
  }
  dit(fautes3.length === 0, 'S3 Réglages : 9,99 € Vinted = Mon compte (profil, abonnement, connexion, parrain), Apparence (langue), Notifications ; 9,99 € eBay sans Extension et automatismes, Prix, Stock, Argent, Données ; autres offres : tout', fautes3.join(' | '));

  // ── S4 ─────────────────────────────────────────────────────────────────────
  console.log('\n── S4 Le serveur');
  const dV = R.droitsDuPlan('extension', 'vinted'), dE = R.droitsDuPlan('extension', 'ebay'), dX = R.droitsDuPlan('extension'), dP = R.droitsDuPlan('pro', 'ebay');
  dit(dV.app === 'extension' && dX.app === 'extension' && dE.app === 'ebay' && dP.app === 'complete' && R.droitsDuPlan('gratuit').app === 'apercu', 'S4a droitsDuPlan(plan, site).app : la portée (site pas su ⇒ extension)', JSON.stringify([dV.app, dX.app, dE.app, dP.app]));
  dit(dE.automatismes === false && dV.automatismes === true && dP.automatismes === true, 'S4b automatismes : fermés à 9,99 € eBay, ouverts à 9,99 € Vinted (dans l’extension) et à 19,99 €', JSON.stringify([dE.automatismes, dV.automatismes, dP.automatismes]));
  const reE = { plan: 'extension', plateforme: 'ebay', bride: true }, reP = { plan: 'pro', plateforme: 'ebay', bride: true }, reV = { plan: 'extension', plateforme: 'vinted', bride: true };
  const autos = ['autoregler', 'autolancer', 'crmregler', 'crmpasser'];
  const base = ['sync', 'relire', 'publish', 'revise', 'modifierannonce', 'commande', 'expedier', 'offresrecues', 'repondreoffre', 'offre', 'autolire'];
  dit(autos.every((a) => R.decisionEbayPlan(reE, a).ok === false && R.decisionEbayPlan(reE, a).raison === 'plan'), 'S4c route eBay à 9,99 € eBay : chaque automatisme refusé (raison « plan »)', autos.map((a) => a + ':' + JSON.stringify(R.decisionEbayPlan(reE, a))).join(' '));
  dit(base.every((a) => R.decisionEbayPlan(reE, a).ok === true), 'S4d route eBay à 9,99 € eBay : annonces, ventes, offres, bordereaux permis', base.filter((a) => !R.decisionEbayPlan(reE, a).ok).join(','));
  dit(autos.every((a) => R.decisionEbayPlan(reP, a).ok === true) && R.decisionEbayPlan(reV, 'sync').ok === false, 'S4e 19,99 € eBay : automatismes permis ; 9,99 € Vinted : eBay refusé (autre plateforme)');
  dit(R.routeAppOuverte('extension', 'widget') === false && R.routeAppOuverte('ebay', 'widget') === true && R.routeAppOuverte('complete', 'widget') === true && R.routeAppOuverte('apercu', 'widget') === true, 'S4f widget : refusé à 9,99 € Vinted seulement');
  try {
    const A = await imp('api/_lib/automatismes.js');
    const appel = async (plan, site, par) => { const r = { code: 0, corps: null }; const res = { status: (c) => { r.code = c; return { json: (o) => { r.corps = o; return r; } }; }, setHeader() {} };
      await A.routeAutomatismes({ headers: {} }, res, { cle: 'vinted_offres_auto', valeur: { on: false }, ...(par ? { par } : {}) }, { utilisateurDe: async () => ({ id: 'u-banc-' + plan + site + par }), accesDe: async () => ({ proprietaire: false }), planDe: async () => ({ plan, regle: R.regleVentes({ plan, plateformeSolo: site }) }) });
      return r; };
    const appV = await appel('extension', 'vinted', ''), extV = await appel('extension', 'vinted', 'extension'), appP = await appel('pro', 'vinted', ''), appE = await appel('extension', 'ebay', '');
    dit(appV.code === 403 && appV.corps.raison === 'offre-extension' && !(extV.corps && extV.corps.raison === 'offre-extension') && !(appP.corps && appP.corps.raison === 'offre-extension') && !(appE.corps && appE.corps.raison === 'offre-extension'),
      'S4j route `automatismes` (EXÉCUTÉE) : 9,99 € Vinted depuis l’app ⇒ 403 offre-extension ; depuis le panneau de l’extension, à 19,99 € et à 9,99 € eBay ⇒ jamais ce refus', JSON.stringify([appV, extV, appP, appE].map((x) => [x.code, x.corps && x.corps.raison])));
  } catch (e) { dit(false, 'S4j route automatismes exécutée', e && e.message); }
  const w = sansCommentaires(lire('api/widget.js'));
  const iGarde = w.search(/routeAppOuverte\(porteeApp\(rp\.plan, rp\.plateforme\), 'widget'\)\) \{ res\.status\(403\)/), iLecture = w.indexOf('await contexteVendeur.run({ owner }');
  dit(iGarde > 0 && iLecture > iGarde, 'S4g api/widget.js : la porte (403 offre-extension) passe AVANT toute lecture des données (route exécutée : audit-abonnement « widget 9,99 € »)', `garde ${iGarde} · lecture ${iLecture}`);
  const c = sansCommentaires(lire('api/compte.js'));
  dit(/droits: droitsDuPlan\(plan, acc\.proprietaire \? undefined : \(\(ps\.regle && ps\.regle\.plateforme\) \|\| \(lu && lu\.plateforme\) \|\| undefined\)\)/.test(c), 'S4h /api/compte?mode=abonnement : `droits` calculés AVEC le site de l’offre (rangé par VRM sur l’abonnement, `META_PLATEFORME`)');

  { const sub = (cgv, cle = 'vrm_extension_mensuel') => ({ items: { data: [{ id: 'si_1', quantity: 1, price: { id: 'price_1', lookup_key: cle } }] }, metadata: { cgv_version: cgv, vrm_plateforme_solo: 'vinted' } });
    const avant = R.planDeLAbonnement(sub('2026-12-15')), apres = R.planDeLAbonnement(sub('2026-12-23.9'));
    dit(avant.plan === null && avant.raison === 'cgv-anterieures' && R.porteeApp(avant.plan, avant.plateforme) === 'complete' && apres.plan === 'extension' && R.porteeApp(apres.plan, apres.plateforme) === 'extension',
      'S4i CGV antérieures : un abonnement Extension souscrit avant le 20 déc. n’est jamais bridé (plan `null` ⇒ app complète) ; après, la nouvelle grille', JSON.stringify([avant, apres])); }

  // ── S5 ─────────────────────────────────────────────────────────────────────
  console.log('\n── S5 L’app');
  let P = null; try { P = await imp('src/abonnement/porteApp.js'); } catch (e) { dit(false, 'src/abonnement/porteApp.js se charge', e.message); }
  if (P) {
    const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
    const cas = [
      [{ proprietaire: true, plan: 'extension', droits: R.droitsDuPlan('extension', 'vinted') }, 'complete', 'propriétaire'],
      [{ plan: 'extension', droits: R.droitsDuPlan('extension', 'vinted') }, 'extension', '9,99 € Vinted (droits)'],
      [{ plan: 'extension', droits: R.droitsDuPlan('extension', 'ebay') }, 'ebay', '9,99 € eBay (droits)'],
      [{ plan: 'extension', plateformeSolo: { id: 'ebay' } }, 'ebay', '9,99 € eBay (plan + site, droits d’avant)'],
      [{ plan: 'extension' }, 'extension', '9,99 € site pas su'],
      [{ plan: 'pro', droits: R.droitsDuPlan('pro', 'vinted') }, 'complete', '19,99 €'],
      [{ plan: null, droits: R.droitsDuPlan(null) }, 'complete', 'paiements pas exigés'],
      [{ plan: 'gratuit', droits: R.droitsDuPlan('gratuit') }, 'apercu', 'Gratuit'],
    ];
    const f5 = cas.filter(([x, att]) => P.porteeDeLaReponse(x) !== att).map(([x, att, n]) => `${n} : ${P.porteeDeLaReponse(x)}`);
    dit(f5.length === 0, 'S5a la portée lue dans la réponse du serveur (propriétaire jamais bridé ; site pas su ⇒ fermé)', f5.join(' | '));
    const m1 = mem();
    P.retenirPortee('u1', 'extension', m1);
    dit(P.porteeAppLue(undefined, 'u1', m1) === 'extension' && P.porteeAppLue(null, 'u1', m1) === 'extension' && P.porteeAppLue(undefined, 'u2', m1) === 'complete' && P.porteeAppLue({ plan: 'pro', droits: R.droitsDuPlan('pro') }, 'u1', m1) === 'complete',
      'S5b réponse pas arrivée ou illisible ⇒ la dernière portée lue sur l’appareil pour CE compte (aucun écran fermé ne s’ouvre une seconde) ; rien de retenu ⇒ comme avant');
    const f5c = [];
    for (const tab of ONGLETS) {
      if (P.porteEcranApp('extension', tab) !== (OUVERTS_VINTED.includes(tab) ? 'ouvert' : 'ferme')) f5c.push('vinted ' + tab);
      if (P.porteEcranApp('ebay', tab) !== (OUVERTS_EBAY.includes(tab) ? 'ouvert' : 'ferme')) f5c.push('ebay ' + tab);
      if (P.porteEcranApp('complete', tab) !== 'ouvert') f5c.push('complète ' + tab);
    }
    dit(f5c.length === 0, `S5c la porte de l’app, onglet par onglet (${ONGLETS.length} onglets × 3 portées) = la grille`, f5c.join(' | '));
    dit(P.ongletDeRepli('ebay') === 'annonces' && P.ongletDeRepli('extension') === null && R.ecranAppOuvert('ebay', P.ongletDeRepli('ebay')), 'S5d 9,99 € eBay arrivé sur un écran fermé ⇒ ses annonces ; 9,99 € Vinted reste (la carte d’accueil)');
  }
  const a = sansCommentaires(appSrc);
  const iRefus = a.indexOf("if(porteEcranApp(porteeRef.current, r.tab)==='ferme'){ montrerIleOffreApp(porteeRef.current, r.tab); return; }");
  const corpsSetTab = (() => { const i = a.indexOf('const setTab=React.useCallback((v)=>{'); return i < 0 ? '' : a.slice(i, a.indexOf('},[]);', i)); })();
  dit(iRefus > 0 && corpsSetTab.includes("montrerIleOffreApp(porteeRef.current, r.tab); return; }") && corpsSetTab.indexOf('montrerIleOffreApp') < corpsSetTab.lastIndexOf('setTabBrut(r.tab)'), 'S5e setTab : un onglet fermé NE S’OUVRE PAS (l’île, puis return, avant setTabBrut)');
  dit(/porteEcranApp\(porteeCoque, tab\)==='ferme' \? <GardeEcran nom="offre-app-ferme"><EcranOffreExtension ecran=\{tab\} portee=\{porteeCoque\}\/><\/GardeEcran> :\s*<EcransGardes/.test(a), 'S5f le rendu : écran fermé ⇒ la carte À LA PLACE de <EcransGardes> (aucun écran monté, rien de lu ni calculé)');
  const reg = sansCommentaires(lire('src/ecrans/Reglages.jsx'));
  dit(/\.\.\.catsSite\]\.filter\(\(c\) => reglageOuvertIci\(porteeReg, c\.id\)\)/.test(reg) && /const porteeReg = usePorteeApp\(/.test(reg), 'S5g Réglages : les catégories filtrées par la portée');

  // ── S6 ─────────────────────────────────────────────────────────────────────
  console.log('\n── S6 L’île et la carte (module exécuté)');
  let M = null;
  try {
    const evts = [];
    global.window = { dispatchEvent: (e) => { evts.push(e); return true; }, addEventListener() {}, removeEventListener() {}, location: { search: '' } };
    global.CustomEvent = class { constructor(type, o) { this.type = type; this.detail = o && o.detail; } };
    global.sessionStorage = { setItem() {}, getItem() { return null; }, removeItem() {} };
    M = await imp('src/abonnement/ileOffre.js');
    const F = await imp('src/natif/ile.js');
    const I18 = await imp('src/i18n/index.js');
    I18.ajouterSourceApp((await imp('src/i18n/langues/fr/essentielExtension.js')).default);
    F.viderIle();
    M.montrerIleOffreApp('extension', 'ventes'); M.montrerIleOffreApp('extension', 'achats'); M.montrerIleOffreApp('extension', 'journee');
    const file = F.lireIle();
    dit(file.length === 1 && file[0].attrs && file[0].attrs['data-ile-offre-app'] === 'extension', 'S6a trois onglets touchés à la suite ⇒ UNE île (jamais empilées)', `${file.length} île(s)`);
    dit(file.length === 1 && /19[,.]99/.test(file[0].t1) && typeof file[0].duree === 'number' && file[0].duree >= 5000 && file[0].duree <= 10000, 'S6b son texte dit 19,99 €, elle se referme seule (durée bornée, 5 à 10 s)', file[0] && `${file[0].t0} · ${file[0].t1} · ${file[0].duree}`);
    evts.length = 0; if (file[0] && file[0].ouvrir) file[0].ouvrir();
    const dem = evts.find((e) => e.type === 'vrm:offre-demandee'), aller = evts.find((e) => e.type === 'vrm:aller');
    dit(!!dem && dem.detail === 'pro' && !!aller && /tab=settings&reglage=abonnement/.test(aller.detail), 'S6c son toucher ouvre la montée d’offre : Réglages → Abonnement, l’offre 19,99 € au centre', JSON.stringify(evts.map((e) => [e.type, e.detail])));
  } catch (e) { dit(false, 'S6 le module de l’île se charge et s’exécute', e && e.message); }
  const carte = sansCommentaires(lire('src/abonnement/OffreExtensionSeule.jsx'));
  dit(R.AVANTAGES_APP && R.AVANTAGES_APP.length === 3 && R.AVANTAGES_APP.every((k) => R.OFFRE_MINIMALE[k] === R.OFFRE_CIBLE_APP) && R.OFFRE_CIBLE_APP === 'pro', 'S6d la carte : 3 avantages LUS dans la règle (réservés à l’offre cible, 19,99 €)', JSON.stringify(R.AVANTAGES_APP));
  dit((carte.match(/className="vrm-offre-ext-btn"/g) || []).length === 1 && /AVANTAGES_APP\.map/.test(carte) && /data-offre-app-extension/.test(carte), 'S6e la carte : UN bouton plein, la liste des avantages, un lien discret « Ouvrir l’extension »');

  // ── S7 ─────────────────────────────────────────────────────────────────────
  console.log('\n── S7 Offres et textes');
  try {
    const I = await imp('src/abonnement/offresInclus.js');
    const lignes = I.inclusDe('extension').map((x) => x[0]);
    dit(lignes.includes('offres.inclus.appVinted') && lignes.includes('offres.inclus.appEbay') && !lignes.includes('offres.inclus.essentiel'), 'S7a la carte 9,99 € dit « Vinted : dans l’extension » et « eBay : écrans de base », plus « le détail dans VRM »', lignes.join(','));
    const t = (k) => k;
    const app = I.lignesComparaison(t).find((l) => l[0] === 'app');
    const OV = I.OFFRES_VENDUES;
    dit(!!app && OV.every((c, i) => app[i + 1] === (c === 'extension' ? 'offres.cmp.app.extension' : c === 'gratuit' ? 'offres.cmp.app.apercu' : 'offres.cmp.app.complete')), 'S7b le comparatif : une ligne « L’app VRM » lue dans `porteeApp`', JSON.stringify(app));
    const C = await imp('src/abonnement/catalogueOffres.js');
    const lv = C.LIGNES_OFFRES.find((l) => l.id === 'appVrm');
    dit(!!lv && C.valeurOffre(lv, 'extension') === false && C.valeurOffre(lv, 'pro') === true && C.formeValeur(C.valeurOffre(C.LIGNES_OFFRES.find((l) => l.id === 'detail'), 'extension')) === 'extension', 'S7c le détail des offres : « L’app VRM » non à 9,99 €, oui à 19,99 € ; « voir chaque vente » : dans l’extension à 9,99 € (Vinted)');
  } catch (e) { dit(false, 'S7 offres', e.message); }
  const cles = ['esx.ile.t0', 'esx.ile.t0Ebay', 'esx.ile.t1', 'esx.carte.titre', 'esx.carte.phrase', 'esx.carte.titreEbay', 'esx.carte.phraseEbay', 'esx.carte.bouton', 'esx.carte.lien', 'esx.carte.distance', 'esx.avantage.stock', 'esx.avantage.compta', 'esx.avantage.ia'];
  const fT = [];
  for (const L of LANGUES) {
    let d = null; try { d = (await imp(`src/i18n/langues/${L}/essentielExtension.js`)).default; } catch (_) {}
    let acc = null; try { acc = (await imp(`src/i18n/langues/${L}-accueil.js`)).default; } catch (_) {}
    for (const k of cles) if (!d || typeof d[k] !== 'string' || !d[k]) fT.push(`${L} ${k}`);
    for (const k of ['offres.inclus.appVinted', 'offres.inclus.distance', 'offres.inclus.appEbay', 'offres.cmp.app.extension', 'offres.cmp.court.app.extension']) if (!acc || typeof acc[k] !== 'string') fT.push(`${L} ${k}`);
    if (d && /\bpaires?\b/i.test(Object.values(d).join(' '))) fT.push(`${L} « paire »`);
    const g = lire(`src/i18n/langues/${L}.js`);
    if (!/import ecran_essentiel_extension from '\.\/\w+\/essentielExtension\.js'/.test(g) || !/\.\.\.ecran_essentiel_extension,/.test(g)) fT.push(`${L}.js n'inclut pas le module`);
  }
  dit(fT.length === 0, 'S7d les textes de l’île, de la carte et des offres existent dans les 5 langues, sans « paire »', fT.join(' | '));

  // ── S8 ─────────────────────────────────────────────────────────────────────
  // (24 déc., Julien, après explication : « Ah oui, bien sûr, ouais, on fait ça, hein. ») « À distance » à 9,99 € Vinted : l'écran
  // ouvert par la règle, ses gestes ACCEPTÉS par la VRAIE route du serveur (exécutée), refusés au Gratuit et à l'abonnement fini.
  console.log('\n── S8 À distance à 9,99 € Vinted');
  dit(R.ecranAppOuvert('extension', 'adistance') === true && R.ecranAppOuvert('extension', 'vintedaccounts') === false && R.ecranAppOuvert('ebay', 'adistance') === false,
    'S8a la règle : « À distance » ouvert à 9,99 € Vinted ; « Mes comptes » fermé ; 9,99 € eBay inchangé (fermé, aucune décision)');
  try {
    const Lg = await imp('api/_lib/lignes-geste.js');
    const A = await imp('src/aDistance.js');
    process.env.SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || 'cle-de-banc';
    const MOI = '11111111-2222-4333-8444-555555555555';
    const T = Date.now();
    const GESTES = [
      ['repondre', { conv: '987654321', texte: 'Bonjour, oui elle est disponible.' }, false],
      ['accepter', { tx: '55501', oid: '66601', conv: '987654321', prix: 40 }, true],
      ['contreOffre', { tx: '55501', prix: 45, conv: '987654321' }, false],
      ['republier', { id: '7770001' }, true],
      ['pauseTout', { on: true }, false],
      ['pauseTout', { on: false }, false],
    ];
    const cmds = GESTES.map(([geste, args, confirme], i) => A.nouvelleCommandeDistance({ geste, site: 'vinted', compte: '123', args, owner: MOI, confirme, maintenant: T + i, alea: 'adist00' + i }));
    dit(cmds.every((c) => c && /^cmd_dist_/.test(c.id)), 'S8b0 six commandes réelles de l’app (répondre, accepter, contre-offre, republier, pause, reprendre)', JSON.stringify(cmds.map((c, i) => c ? c.id : GESTES[i][0])));
    const deposer = async (plan, lignes) => {
      const ecrits = []; let code = 0, rendu = null;
      const res = { status(c) { code = c; return this; }, json(j) { rendu = j; return this; }, setHeader() {} };
      await Lg.routeLignesGeste({ headers: {} }, res, { lignes }, {
        utilisateurDe: async () => ({ id: MOI }), accesDe: async () => ({ obligatoire: true, proprietaire: false }),
        planDe: async () => ({ plan, plateforme: 'vinted', regle: { plateforme: 'vinted' } }),
        ecrire: async (l) => { ecrits.push(...l); return true; },
        lireFenetre: async () => undefined, compterEcritures: async () => undefined,
        placeLue: async () => 1,
      });
      return { code, rendu, ecrits };
    };
    const lignes = cmds.filter(Boolean).map((c) => ({ id: c.id, data: c.data }));
    const r999 = await deposer('extension', lignes);
    dit(r999.code === 200 && r999.rendu && r999.rendu.ok === true && lignes.every((l) => r999.rendu.acceptees.includes(l.id)) && r999.ecrits.length === lignes.length,
      'S8b 9,99 € Vinted : la route des lignes de geste (exécutée) accepte chaque geste à distance et l’écrit', JSON.stringify({ code: r999.code, rendu: r999.rendu, n: r999.ecrits.length }));
    const rG = await deposer('gratuit', lignes);
    dit(rG.code === 403 && rG.rendu && rG.rendu.raison === 'offre' && rG.ecrits.length === 0, 'S8c Gratuit : 403 « offre », rien d’écrit', JSON.stringify({ code: rG.code, rendu: rG.rendu, n: rG.ecrits.length }));
    // Abonnement 9,99 € FINI (résilié, période passée) : le plan du serveur redevient Gratuit ⇒ le même refus.
    const fini = R.planEffectif({ obligatoire: true, statut: 'canceled', planAbonnement: 'extension', maintenant: T });
    const rF = await deposer(fini, lignes);
    dit(fini === 'gratuit' && rF.code === 403 && rF.rendu && rF.rendu.raison === 'offre' && rF.ecrits.length === 0, 'S8d 9,99 € expiré ⇒ plan Gratuit au serveur ⇒ 403 « offre », rien d’écrit', JSON.stringify({ fini, code: rF.code }));
    // Annuler un geste en attente (la même file) : permis à 9,99 €, refusé au Gratuit.
    const d999 = Lg.decisionCommandeEtat({ plan: 'extension', owner: MOI, id: cmds[0].id, de: 'attente', actuelle: { ...cmds[0].data }, data: { ...cmds[0].data, etat: 'annulee', finiLe: T + 9 } });
    const dG = Lg.decisionCommandeEtat({ plan: 'gratuit', owner: MOI, id: cmds[0].id, de: 'attente', actuelle: { ...cmds[0].data }, data: { ...cmds[0].data, etat: 'annulee', finiLe: T + 9 } });
    dit(d999 && d999.raison !== 'offre' && dG && dG.status === 403 && dG.raison === 'offre', 'S8e annuler un geste en attente : jamais refusé pour l’offre à 9,99 €, refusé au Gratuit', JSON.stringify({ d999, dG }));
  } catch (e) { dit(false, 'S8 la route du serveur se charge et s’exécute', e && e.stack); }
  // L'app : la portée donnée à l'écran, l'écran réduit, l'entrée sur l'accueil 9,99 €, la ligne de la carte des offres.
  {
    const app = sansCommentaires(appSrc);
    const ecr = sansCommentaires(lire('src/aDistance/EcranADistance.jsx'));
    const carte = sansCommentaires(lire('src/abonnement/OffreExtensionSeule.jsx'));
    const mAd = app.match(/\{tab==='adistance'&&<GardeEcran[^\n]*/);
    dit(!!mAd && /<EcranADistance [^\n]*portee=\{porteeCoque\}/.test(mAd[0]), 'S8f App.jsx donne la portée de l’app à « À distance »', mAd ? mAd[0].slice(0, 200) : 'absent');
    const restr = /const restreint = portee === 'extension' && vue !== 'comptes';/.test(ecr);
    const caches = ['\\{restreint \\? null : [^\\n]*OUTILS\\.map', '\\{restreint (?:\\|\\| [^?]*)?\\? null : <KopsResume', "site === 'vinted' && !restreint \\? \\['messages', 'annonces', 'ventes'\\]", 'reglages && !restreint', 'onNav && !restreint \\? <Rangee', '!comptesV4 && !restreint && setComptesVinted', 'compte && !restreint \\? <FeuilleVente', "a\\.num && !restreint \\? 'N°'"].filter((x) => !new RegExp(x).test(ecr));
    dit(restr && caches.length === 0, 'S8g l’écran réduit à 9,99 € : ni Ventes, ni Kops / VTools, ni réglages des comptes, ni N° VRM, ni lien vers un écran fermé', caches.join(' | '));
    dit(/data-offre-app-distance=""[^>]*detail: '\?tab=adistance'/.test(carte) || /data-offre-app-distance=""[\s\S]{0,200}\?tab=adistance/.test(carte), 'S8h l’accueil 9,99 € Vinted porte l’entrée « Piloter l’extension à distance »');
    try {
      const I = await imp('src/abonnement/offresInclus.js');
      const le = I.inclusDe('extension').map((x) => x[0]), lg = I.inclusDe('gratuit').map((x) => x[0]);
      dit(le.includes('offres.inclus.distance') && !lg.includes('offres.inclus.distance'), 'S8i la carte 9,99 € dit « pilote l’extension depuis ton téléphone » ; le Gratuit, non', le.join(','));
    } catch (e) { dit(false, 'S8i offresInclus se charge', e.message); }
  }
  fin();
})().catch((e) => { dit(false, 'audit sans exception', e && e.stack); fin(); });

function fin() {
  console.log(ko ? `\n❌ audit-essentiel-extension : ${ko} contrôle(s) en échec, ${ok} vert(s).` : `\n✅ audit-essentiel-extension : ${ok} contrôles verts.`);
  process.exit(ko ? 1 : 0);
}
