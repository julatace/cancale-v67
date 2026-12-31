#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
// AUDIT : LES OFFRES FINALES DU 21 DÉCEMBRE 2026 — Gratuit · Extension 10 € · Tout VRM 20 €, rien d'autre
//   node scripts/audit-offres-finales.cjs            (les contrôles)
//   node scripts/audit-offres-finales.cjs --prouve   (chaque règle réaffaiblie dans une COPIE ⇒ ROUGE)
// ════════════════════════════════════════════════════════════════════════════
// Julien (21 déc.) : « on a l'offre gratuite, donc avec 5 republications, 10 messages aux favoris par mois. On a ensuite
// la version à 10 € où c'est l'extension avec absolument tout, avec une petite partie de l'application, mais du coup
// aucune fonctionnalité CRM. Et après l'option à 20 € où il y a absolument tout. On n'a pas d'option à 15 €. »
// Plus tôt le même jour : gratuit = 1 compte Vinted, 10 € = 5 comptes, le haut = illimité + Kops (Kops : le haut seul).
//   S  la SOURCE (api/_lib/plan-offres.js) : trois offres vendues, 10/20 €, quotas 5 et 10 par MOIS, comptes 1 · 5 · illimité,
//      Kops et CRM au seul Tout VRM ; la règle (plan-regle.js) n'en vend, n'en essaie, n'en fait payer aucune autre ;
//   D  la DÉCISION DU SERVEUR exécutée (decisionServeur, fausse base PostgREST) : accès pas lu ⇒ pas su (503), jamais
//      « libre » ; compte Vinted non dit ⇒ refusé ; au-delà des places ⇒ refusé ; registre muet ⇒ 503 ; Kops hors
//      Tout VRM ⇒ refusé ;
//   P  les PORTES : l'extension dit le compte au serveur ; Kops demande la porte ; le CRM eBay est fermé hors Tout VRM ;
//      l'offre « solo » (15 €) ne se paie plus ; migration 064 (places des comptes) écrite, atomique ;
//   E  les ÉCRANS et les papiers : /tarifs, l'accueil et Abonnement lisent la source ; tr() en 5 langues ; CGV 10/20 €,
//      plus de 15 € ; « Quoi de neuf ».
// Aucune donnée réelle (dépôt PUBLIC) : propriétaire et comptes inventés, fausse base en mémoire.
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
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d !== undefined && !c ? ' — ' + String(d).slice(0, 300) : '')); };
const lire = (rel) => { try { return fs.readFileSync(path.join(RACINE, rel), 'utf8'); } catch (_) { return ''; } };
// (23 déc., train ext 15) Les commentaires retirés par une LECTURE du code (scripts/_sans-commentaires.cjs) : l'ancien
// remplacement par motif prenait « /* » d'une chaîne (`https://*.vinted.${p}/*`) pour un début de commentaire.
const { sansCommentaires } = require('./_sans-commentaires.cjs');

// ── --prouve : chaque mutation dans une COPIE de l'arbre doit rougir ─────────
const MUTATIONS = [
  // (23 déc., train app 6) 11 mutations ré-ancrées sur le code actuel (9,99 / 19,99 / 24,99 €, plateformeDansOffre à 3 offres) : leur texte
  // visé n'existait plus, elles ne tournaient pas.
  // (23 déc.) les comptes de l'offre à 9,99 €
  ['9,99 € dit « comptes illimités » (résumé fr)', 'src/i18n/langues/fr-accueil.js', '"offres.court.extension": " · automatisations sans limite, {n} comptes",', '"offres.court.extension": " · automatisations sans limite, comptes illimités",'],
  ['9,99 € dit « unlimited accounts » (accueil en)', 'src/i18n/langues/en-accueil.js', '"offres.inclus.comptesJusqua": "Up to {n} Vinted accounts",', '"offres.inclus.comptesJusqua": "Unlimited Vinted accounts",'],
  ['9,99 € : ligne « comptes illimités »', 'src/abonnement/offresInclus.js', "    ['offres.inclus.comptesJusqua', { n: L.comptesVinted }],", "    ['offres.inclus.comptesIllimites', {}],"],
  ['CGV : 9,99 € comptes illimités', 'public/legal/cgv.html', 'pour <b>jusqu’à 5 comptes</b> sur cette plateforme', 'pour <b>des comptes illimités</b> sur cette plateforme'],
  ['19,99 € dit illimité mais le serveur limite à 10', 'api/_lib/plan-offres.js', "  pro: Object.freeze({ comptesVinted: null,", "  pro: Object.freeze({ comptesVinted: 10,"],
  ['Extension à 15 €', 'api/_lib/plan-offres.js', 'export const PRIX_EXTENSION_CENTIMES = 999;', 'export const PRIX_EXTENSION_CENTIMES = 1500;'],
  ['Tout VRM revenu à 20 €', 'api/_lib/plan-offres.js', 'export const PRIX_PRO_CENTIMES = 1999;', 'export const PRIX_PRO_CENTIMES = 2000;'],
  ['une 4e offre vendue', 'api/_lib/plan-offres.js', "export const OFFRES_VENDUES = Object.freeze(['gratuit', 'extension', 'pro', 'illimite']);", "export const OFFRES_VENDUES = Object.freeze(['gratuit', 'extension', 'solo', 'pro', 'illimite']);"],
  ['Gratuit : 2 comptes', 'api/_lib/plan-offres.js', 'gratuit: Object.freeze({ comptesVinted: 1,', 'gratuit: Object.freeze({ comptesVinted: 2,'],
  ['Extension : CRM compris', 'api/_lib/plan-offres.js', "extension: Object.freeze({ comptesVinted: 5, republications: null, favoris: null, offresJour: null, kops: false, crm: false,", "extension: Object.freeze({ comptesVinted: 5, republications: null, favoris: null, offresJour: null, kops: false, crm: true,"],
  ['Extension : Kops compris', 'api/_lib/plan-offres.js', "extension: Object.freeze({ comptesVinted: 5, republications: null, favoris: null, offresJour: null, kops: false,", "extension: Object.freeze({ comptesVinted: 5, republications: null, favoris: null, offresJour: null, kops: true,"],
  ['Gratuit : favoris par semaine', 'api/_lib/plan-regle.js', "  favori: Object.freeze({ plafond: LG.favoris, periode: 'mois' }),", "  favori: Object.freeze({ plafond: LG.favoris, periode: 'semaine' }),"],
  ['accès pas lu = libre', 'api/_lib/offres-serveur.js', "  if (!acc || typeof acc !== 'object') return { ok: false, status: 503, plan: null, raison: 'pas-su', message: PHRASES.pasSu };", "  if (!acc || typeof acc !== 'object') return { ok: true, status: 200, plan: null, quota: null };"],
  ['compte non dit = permis', 'api/_lib/offres-serveur.js', "    if (!uidValide(compte)) return { ok: false, status: 403, plan: p.plan, raison: 'compte-inconnu', message: PHRASES.compteInconnu };", "    if (!uidValide(compte)) return { ok: true, status: 200, plan: p.plan, quota: null };"],
  ['registre des comptes muet = permis', 'api/_lib/offres-serveur.js', "    if (dc === 'pas-su') return { ok: false, status: 503, plan: p.plan, raison: 'pas-su', message: PHRASES.pasSu };", "    if (dc === 'pas-su') return { ok: true, status: 200, plan: p.plan, quota: null };"],
  ['l’extension ne dit plus le compte', 'vinted-sync-extension/background.js', "{ verifier: !!opts.sansPrendre, cle: opts.cle, compte: uid }", "{ verifier: !!opts.sansPrendre, cle: opts.cle }"],
  ['CRM eBay ouvert à tous', 'api/ebay.js', "droitsDuPlan(pCrm.plan).crm !== true", "false"],
  ['compta rouverte à 9,99 €', 'api/_lib/plan-regle.js', '  compta: PLAN_PRO,', '  compta: PLAN_EXTENSION,'],
  ['totaux montrés à 9,99 € dans le tableau des offres', 'src/abonnement/offresInclus.js', "    ['compta', ...OFFRES_VENDUES.map((c) => (L[c].compta ? oui : non))],", "    ['compta', ...OFFRES_VENDUES.map((c) => (c !== 'gratuit' ? oui : non))],"],
  ['9,99 promet la compta sans dire 19,99 (accueil fr)', 'src/i18n/langues/fr-accueil.js', 'totaux, analyses et comptabilité à partir de 19,99 €. Sans IA, CRM ni bots d’achat."', 'totaux, analyses et comptabilité compris. Sans IA, CRM ni bots d’achat."'],
  ['CGV : la compta rendue à 9,99 €', 'public/legal/cgv.html', 'Elle ne comprend <b>ni les totaux, ni les analyses, ni la comptabilité</b>', 'Elle comprend <b>les totaux, les analyses et la comptabilité</b>'],
  ['porte des écrans d’argent toujours ouverte', 'src/abonnement/comptaOffre.js', "  return fonctionFermeeIci('compta', abo) ? 'ferme' : 'ouvert';", "  return 'ouvert';"],
  ['Statistiques montées sans porte', 'src/App.jsx', "{tab==='dashboard'&&platSub!=='prix'&&!etatStats&&<PorteArgent tab={tab}><GardeEcran nom=\"dashboard\">", "{tab==='dashboard'&&platSub!=='prix'&&!etatStats&&<GardeEcran nom=\"dashboard\">"],
  ['solo encore payable', 'api/_lib/plan-regle.js', 'export const PLANS_PAYANTS = Object.freeze(OFFRES_VENDUES.filter((p) => p !== PLAN_GRATUIT));', "export const PLANS_PAYANTS = Object.freeze(['extension', 'solo', 'pro']);"],
  ['essai retiré de l’offre à 9,99 €', 'api/_lib/plan-regle.js', 'export const PLANS_ESSAI = Object.freeze([PLAN_EXTENSION, PLAN_PRO, PLAN_ILLIMITE]);', 'export const PLANS_ESSAI = Object.freeze([PLAN_PRO, PLAN_ILLIMITE]);'],
  // (24 déc., Julien : « Toutes les offres ») l'essai de 3 jours vaut aussi pour 24,99 €.
  ['essai retiré de 24,99 €', 'api/_lib/plan-regle.js', 'export const PLANS_ESSAI = Object.freeze([PLAN_EXTENSION, PLAN_PRO, PLAN_ILLIMITE]);', 'export const PLANS_ESSAI = Object.freeze([PLAN_EXTENSION, PLAN_PRO]);'],
  ['CGV à 15 €', 'public/legal/cgv.html', '9,99 €', '15,00 €'],
  // (21 déc. soir) numéros VRM, écrans de l'Extension, tableau, essai dit une fois
  ['9,99 € : numéros VRM rouverts (23 déc. 22 h 30 : dès 19,99)', 'api/_lib/plan-offres.js', "crm: false, compta: false, app: 'complete', numerosVrm: false,", "crm: false, compta: false, app: 'complete', numerosVrm: true,"],
  ['9,99 € : filigrane rouvert (23 déc. 22 h 30 : dès 19,99)', 'api/_lib/plan-offres.js', "numerosVrm: false, achatsRelies: true, filigrane: false, plateformes: 'une', ia: false", "numerosVrm: false, achatsRelies: true, filigrane: true, plateformes: 'une', ia: false"],
  ['9,99 € : Ventes floutée', 'src/abonnement/offresApp.js', "  if (plan === 'extension' && !e.lectureSeule) return { actif: false, raison: null };", "  if (plan === 'extension' && !e.lectureSeule) return { actif: tab !== 'annonces', raison: 'extension' };"],
  ['tampon : N° VRM pour tous', 'src/abonnement/numerosOffre.js', "  if (numerosVrmPermis(plan)) return { numero: n, sansNumVrm: false };", "  return { numero: n, sansNumVrm: false };"],
  ['attribution des N° sans garde de l’offre', 'src/App.jsx', "  if (!attributionPermise((reglePlanCourante() || {}).plan, { moi: numeroEcritActif() })) return false;", ''],
  ['impression : N° VRM toujours tamponné', 'src/ecrans/Impression.js', '  const numero = nt.numero;', '  const numero = numeroVrm;'],
  ['prod : porte des comptes sans abonnement obligatoire', 'api/_lib/offres-serveur.js', "  if (acc.obligatoire === true && p.plan && max != null", "  if (p.plan && max != null"],
  ['prod : place pas lue ⇒ libre', 'api/_lib/offres-serveur.js', "  if (acc.obligatoire === true && p.plan && max != null", "  if (acc.obligatoire === 'jamais' && p.plan && max != null"],
  ['vérifier prend une place', 'api/_lib/offres-serveur.js', '    const dc = verifier ? decisionPlaceLue(', '    const dc = false ? decisionPlaceLue('],
  ['bordereau soumis aux places', 'api/_lib/offres-serveur.js', "plateformeDe(site) === 'vinted' && sorte !== 'bordereau') {", "plateformeDe(site) === 'vinted') {"],
  ['9,99 € : Stock flouté', 'src/abonnement/offresApp.js', "  if (plan === 'extension' && !e.lectureSeule) return { actif: false, raison: null };", "  if (plan === 'extension' && !e.lectureSeule) return { actif: tab === 'stock', raison: 'extension' };"],
  ['app : zones de l’Extension jamais gardées', 'src/App.jsx', "      if (zoneNette) racine.querySelectorAll(zoneNette).forEach(", "      if (false) racine.querySelectorAll(zoneNette).forEach("],
  ['tarifs : plus de ligne « offres acceptées »', 'src/abonnement/catalogueOffres.js', "L('offresAccepter', 'favoris', 'offre',", "L('offresAccepterX', 'favoris', 'offre',"],   // (23 déc.) le tableau de /tarifs est le comparatif commun
  ['tarifs : l’essai redit dans le haut', 'src/tarifs/Tarifs.jsx', '          <p className="vt-surtitre">', '          <p data-offre-essai="">{phraseEssaiPrix(tr, prix)}</p><p className="vt-surtitre">'],
  // (21 déc. soir) Leboncoin, Vestiaire, eBay : Tout VRM seul ; le filigrane ; l'essai d'une source ; le dégradé à sa place.
  ['Leboncoin pour toutes les offres', 'api/_lib/plan-regle.js', "  return !!L && (L.plateformes === 'toutes' || p === 'vinted');", '  return !!L;'],
  ['offre pas lue = Leboncoin permis', 'api/_lib/plan-regle.js', "  if (plan === undefined) return p === 'vinted';", '  if (plan === undefined) return true;'],
  ['eBay ouvert à l’Extension', 'api/ebay.js', "    if (!plateformeDansOffre(pPf.plan == null ? null : pPf.regle, 'ebay')) {", '    if (false) {'],
  ['eBay : publier hors offre', 'api/ebay.js', "const EBAY_HORS_OFFRE = new Set(['status',", "const EBAY_HORS_OFFRE = new Set(['publish', 'status',"],
  ['extension : page Leboncoin captée hors offre', 'vinted-sync-extension/background.js', '    if (!site) return brut(msg, sender, sendResponse);\n', '    return brut(msg, sender, sendResponse);\n'],
  ['extension : plus de ligne calme sur Vestiaire', 'vinted-sync-extension/background.js', '"vc-infos.js", "vrm-offre-site.js"], "run_at"', '"vc-infos.js"], "run_at"'],   // (23 déc., 5.793) les scripts Vestiaire : `SCRIPTS_SITES`
  ['filigrane pour toutes les offres', 'src/abonnement/filigraneOffre.js', 'droitsDuPlan(plan).filigrane === true ?', 'true ?'],
  ['essai : 7 jours en dur', 'src/abonnement/OffresVitrine.jsx', ': Number(ESSAI_JOURS_PUBLIC); };', ': 7; };'],
  ['dégradé des offres sur un autre écran', 'src/tarifs/tarifs.css', '.vt *, .vt *::before, .vt *::after { box-sizing: border-box; }', '.vt *, .vt *::before, .vt *::after { box-sizing: border-box; }\n.vt-h1 { color: #22D3EE; }'],
  ['dégradé hors portée dans son fichier', 'src/abonnement/choixForfait.css', '[data-offres-vitrine] .vf-mot {', '.vf-mot {'],
  ['tarifs : plus de ligne Leboncoin, Vestiaire, eBay', 'src/abonnement/catalogueOffres.js', "L('plateformes', 'comptes', 'plateformes', { plateformes: true }),", "L('plateformesX', 'comptes', 'plateformes', { plateformes: true }),"],
  ['filigrane : revient au lien nu', 'src/abonnement/LigneFiligraneOffre.jsx', "<ProposerOffre raison=\"filigrane\"", "<a className=\"sb-lien\" href=\"?tab=settings\">{tr('offres.passer')}</a><X raison=\"filigrane\""],
  ['deux cartes par écran', 'src/abonnement/ProposerOffre.jsx', "return !inscrite || montees.length === 0 || montees[0] === id.current;", "return true;"],
  // (22 déc., train ext 11) le texte visé suit le code actuel (la carte a pris `compact`, lot apercu-tout-flou) ; elle doit rougir encore.
  ['aperçu flouté : l’ancienne carte', 'src/App.jsx', "<ProposerOffre key={signe} raison=\"apercu\" cible=\"pro\" className=\"po-flottante\" devant compact={!!ap.zoneNette} titre={tr('offres20.apercu.extension.titre')}", "<ProposerOffreX key={signe} raison=\"apercu\" cible=\"pro\" className=\"po-flottante\" devant compact={!!ap.zoneNette} titre={tr('offres20.apercu.extension.titre')}"],
  ['publier : Leboncoin ouvert à toutes les offres', 'src/abonnement/plateformeOffre.js', "return plateformeDansOffre({ plan, plateforme: pf }, site) === false;", "return false;"],
  ['pas su ferme les sites', 'src/abonnement/plateformeOffre.js', "  if (plan == null) return false;\n  // (22 déc., grille 10 / 20 / 25 €)", "  if (plan == null) return true;\n  // (22 déc., grille 10 / 20 / 25 €)"],
  ['bascule 3D malgré le mouvement réduit', 'src/abonnement/ChoixForfait.jsx', "    if (mouvementReduit()) return;\n    const c = piste.current", "    const c = piste.current"],
  ['carte de proposition avec une couleur en dur', 'src/abonnement/ProposerOffre.jsx', '<section ref={seule ? undefined : setEl} className={', '<section ref={seule ? undefined : setEl} style={{ color: \'#22D3EE\' }} className={'],
  ['keyframe teal hors portée déguisé', 'src/abonnement/choixForfait.css', '[data-offres-vitrine] .vf-rassure svg { color: #5EEAD4; }', '.vf-rassure svg { color: #5EEAD4; }'],
  // (23 déc., coordinateur) « tout VRM » est le NOM de l'offre à 19,99 € : un texte de l'offre 9,99 qui le dit est faux (§C4).
  ['9,99 dit « tout VRM » (accueil fr)', 'src/i18n/langues/fr-accueil.js', '"accueil.offre.extension.court": "Une plateforme au choix, illimitée.', '"accueil.offre.extension.court": "Une plateforme au choix, tout VRM.'],
  ['9,99 dit « all of VRM » (vitrine en)', 'src/i18n/langues/en/offres2025.js', '"vitrine.extension.ligne": "One platform, unlimited', '"vitrine.extension.ligne": "One platform, all of VRM'],
  ['9,99 dit « Tout VRM » (CGV)', 'public/legal/cgv.html', '</b> Une plateforme, illimitée, sans l’intelligence artificielle', '</b> Tout VRM, sauf l’intelligence artificielle'],
  ['9,99 dit « tout VRM » (libellé serveur)', 'api/_lib/plan-offres.js', "phrase: 'Une plateforme au choix (Vinted ; eBay bientôt), jusqu’à 5 comptes, toutes les automatisations", "phrase: 'Une plateforme au choix (Vinted ; eBay bientôt), jusqu’à 5 comptes, tout VRM"],
];
if (process.argv.includes('--prouve')) {
  let attrapees = 0;
  const copier = (dest) => {
    for (const d of ['api', 'scripts', 'src', path.join('public', 'legal'), path.join('supabase', 'migrations')]) fs.cpSync(path.join(RACINE_DEPOT, d), path.join(dest, d), { recursive: true });
    fs.mkdirSync(path.join(dest, 'vinted-sync-extension'), { recursive: true });
    for (const f of ['background.js', 'manifest.json', 'vrm-offre-site.js']) fs.copyFileSync(path.join(RACINE_DEPOT, 'vinted-sync-extension', f), path.join(dest, 'vinted-sync-extension', f));
    fs.copyFileSync(path.join(RACINE_DEPOT, 'package.json'), path.join(dest, 'package.json'));
  };
  for (const [nom, fichier, avant, apres] of MUTATIONS) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'offres-finales-'));
    copier(t);
    const f = path.join(t, fichier);
    const src = fs.readFileSync(f, 'utf8');
    if (!src.includes(avant)) { console.log(`❌ mutation « ${nom} » : le texte visé n'existe plus dans ${fichier}`); ko++; fs.rmSync(t, { recursive: true, force: true }); continue; }
    fs.writeFileSync(f, fichier.endsWith('.html') ? src.split(avant).join(apres) : src.replace(avant, apres));
    let rouge = false;
    try { execFileSync(process.execPath, [path.join(RACINE_DEPOT, 'scripts', 'audit-offres-finales.cjs')], { env: { ...process.env, AUDIT_RACINE: t }, stdio: 'pipe' }); } catch (_) { rouge = true; }
    console.log((rouge ? '✅ ' : '❌ ') + `mutation « ${nom} » ⇒ ${rouge ? 'ROUGE (attrapée)' : 'vert (PAS attrapée)'}`);
    if (rouge) attrapees++;
    fs.rmSync(t, { recursive: true, force: true });
  }
  console.log(`${attrapees === MUTATIONS.length ? '✅' : '❌'} audit-offres-finales --prouve : ${attrapees}/${MUTATIONS.length} mutations attrapées`);
  process.exit(attrapees === MUTATIONS.length && ko === 0 ? 0 : 1);
}

const imp = (rel) => import(pathToFileURL(path.join(RACINE, rel)).href);

(async () => {
  // ── S : la source ─────────────────────────────────────────────────────────
  let O = {}, R = {};
  try { O = await imp('api/_lib/plan-offres.js'); } catch (e) { dit(false, 'S0 api/_lib/plan-offres.js se charge', e.message); }
  try { R = await imp('api/_lib/plan-regle.js'); } catch (e) { dit(false, 'S0 api/_lib/plan-regle.js se charge', e.message); }
  const L0 = O.LIMITES_OFFRES || {};
  const L = { gratuit: L0.gratuit || {}, extension: L0.extension || {}, pro: L0.pro || {}, illimite: L0.illimite || {} };
  dit(JSON.stringify(O.OFFRES_VENDUES) === JSON.stringify(['gratuit', 'extension', 'pro', 'illimite']), 'S1 (22 déc.) quatre offres vendues, dans l’ordre : Gratuit, 10 €, 20 €, 25 € (plus d’offre à 15 €)', JSON.stringify(O.OFFRES_VENDUES));
  dit(O.PRIX_EXTENSION_CENTIMES === 999 && O.PRIX_PRO_CENTIMES === 1999 && O.PRIX_ILLIMITE_CENTIMES === 2499, 'S2 prix (22 déc., 19 h 45) : 9,99 €, 19,99 €, 24,99 €', `${O.PRIX_EXTENSION_CENTIMES} · ${O.PRIX_PRO_CENTIMES} · ${O.PRIX_ILLIMITE_CENTIMES}`);
  dit(L.gratuit && L.gratuit.comptesVinted === 1 && L.extension && L.extension.comptesVinted === 5 && L.pro && L.pro.comptesVinted === null,
    'S3 comptes Vinted : Gratuit 1, Extension 5, Tout VRM sans limite', JSON.stringify([L.gratuit, L.extension, L.pro].map((x) => x && x.comptesVinted)));
  dit(L.gratuit && L.gratuit.republications === 5 && L.gratuit.favoris === 10 && L.extension.republications === null && L.extension.favoris === null,
    'S4 Gratuit : 5 republications et 10 messages aux favoris ; Extension sans quota', JSON.stringify(L.gratuit));
  const Q = R.QUOTAS_GRATUIT || {};
  dit(Q.republication && Q.republication.plafond === 5 && Q.republication.periode === 'mois' && Q.favori && Q.favori.plafond === 10 && Q.favori.periode === 'mois',
    'S5 la règle compte republications et favoris PAR MOIS', JSON.stringify(Q));
  dit(L.gratuit.kops === false && L.extension.kops === false && L.pro.kops === true && L.gratuit.crm === false && L.extension.crm === false && L.pro.crm === true,
    'S6 Kops et CRM : Tout VRM seul', JSON.stringify(['gratuit', 'extension', 'pro'].map((p) => [L[p].kops, L[p].crm])));
  const dr = (p) => (R.droitsDuPlan ? R.droitsDuPlan(p) : {});
  dit(dr('gratuit').app === 'apercu' && dr('extension').app === 'extension' /* (24 déc.) 9,99 € Vinted = l’extension seule */ && dr('extension').compta === false && dr('extension').totaux === false && dr('extension').statistiques === false && dr('extension').export === false && dr('extension').automatismes === true && dr('pro').compta === true && dr('pro').totaux === true && dr('pro').statistiques === true && dr('solo').compta === true && dr(null).compta === true && dr('extension').ia === false && dr('extension').crm === false && dr('extension').kops === false && dr('pro').app === 'complete' && dr('pro').kops === true,
    'S7 droits (23 déc., Julien : « à partir de 19,99 la compta ») : Gratuit aperçu ; 9,99 € toutes les automatisations, sans totaux, analyses ni compta, sans IA, CRM ni Kops ; 19,99 € tout ; abonnés d’avant et « pas su » jamais bridés');
  dit(JSON.stringify(R.PLANS_PAYANTS) === JSON.stringify(['extension', 'pro', 'illimite']) && JSON.stringify(R.PLANS_ESSAI) === JSON.stringify(['extension', 'pro', 'illimite']),
    'S8 trois offres se paient (10, 20, 25 €) ; l’essai de 3 jours sur TOUTES (9,99, 19,99 et 24,99 € — 24 déc., Julien : « Toutes les offres »)', `${JSON.stringify(R.PLANS_PAYANTS)} · ${JSON.stringify(R.PLANS_ESSAI)}`);
  const g = (p, s) => (R.decisionGeste ? R.decisionGeste(R.regleVentes({ plan: p }), 'vinted', s, { verifier: true }) : {});
  dit(g('pro', 'kops').ok === true && g('extension', 'kops').ok === false && g('gratuit', 'kops').ok === false && g('extension', 'kops').raison === 'kops',
    'S9 la porte « kops » : ouverte au seul Tout VRM');

  // ── D : la décision du serveur, exécutée sur une fausse base ─────────────
  const OWNER = '00000000-0000-4000-8000-0000000000a1';
  const base = { plan: 'gratuit', places: [], muet: false };
  const vraiFetch = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    const rep = (code, j) => ({ ok: code >= 200 && code < 300, status: code, json: async () => j, text: async () => JSON.stringify(j) });
    if (u.includes('/rest/v1/abonnements')) return rep(200, base.plan === 'gratuit' ? [] : [{ statut: 'active', fin_periode: '2027-01-21T00:00:00Z', plan: base.plan, comptes_vendeurs: null }]);
    if (u.includes('/rest/v1/essais_sans_carte')) return rep(200, []);
    if (u.includes('/rpc/vrm_compte_offre_prendre')) {
      if (base.muet) return rep(500, { message: 'muet' });
      const b = JSON.parse(init.body || '{}');
      const i = base.places.indexOf(b.p_compte);
      if (i >= 0) return rep(200, i + 1);
      if (base.places.length >= b.p_plafond) return rep(200, -1);
      base.places.push(b.p_compte);
      return rep(200, base.places.length);
    }
    // (22 déc., QA D3) la place LUE sans rien prendre (`placeLue`) : la forme PostgREST de `comptes_offre` ; la 065 absente ⇒ 404.
    if (u.includes('/rest/v1/comptes_offre?')) return base.muet ? rep(500, { message: 'muet' }) : rep(200, base.places.map((c, i) => ({ compte: c, rang: i + 1 })));
    if (u.includes('/rpc/vrm_quota_prendre')) return rep(200, 1);
    if (u.includes('/rest/v1/quotas_gratuits')) return rep(200, []);
    // (23 déc., audit-compte-vinted-unique) le registre des comptes Vinted : aucun n'est relié à un autre compte VRM.
    if (u.includes('/rest/v1/vinted_accounts?vinted_user_id=')) return rep(200, []);
    return rep(404, {});
  };
  process.env.SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || 'cle-de-service-du-banc';
  let S = {};
  try { S = await imp('api/_lib/offres-serveur.js'); } catch (e) { dit(false, 'D0 api/_lib/offres-serveur.js se charge', e.message); }
  const dec = (acc, sorte, compte, extra = {}) => (S.decisionServeur ? S.decisionServeur(OWNER, acc, sorte, 'vinted', { compte, ...extra }) : Promise.resolve({}));
  const ACC = { proprietaire: false, obligatoire: true };
  try {
    let d = await dec(undefined, 'clic', '101');
    dit(d.ok === false && d.status === 503 && d.raison === 'pas-su', 'D1 accès pas lu ⇒ « pas su » (503), jamais libre', JSON.stringify(d));
    base.plan = 'gratuit'; base.places = [];
    d = await dec(ACC, 'republier', null, { verifier: true });
    dit(d.ok === false && d.raison === 'compte-inconnu', 'D2 Gratuit : un geste sans compte Vinted dit ⇒ refusé', JSON.stringify(d));
    // (22 déc., QA D3) Une VÉRIFICATION ne prend jamais de place : le 2e compte vérifié d'abord ne vole pas celle du principal.
    const v2 = await dec(ACC, 'republier', '202', { verifier: true });
    dit(v2.ok === true && base.places.length === 0, 'D3a Gratuit : vérifier un 2e compte AVANT tout geste ne prend aucune place', JSON.stringify([v2.ok, v2.raison, base.places]));
    const a = await dec(ACC, 'republier', '101');
    const b = await dec(ACC, 'republier', '202');
    const bv = await dec(ACC, 'republier', '202', { verifier: true });
    const a2 = await dec(ACC, 'republier', '101', { verifier: true });
    dit(a.ok === true && b.ok === false && b.raison === 'comptes' && b.comptes && b.comptes.plafond === 1 && bv.ok === false && bv.raison === 'comptes' && a2.ok === true && base.places.join() === '101',
      'D3 Gratuit : le 1er compte qui AGIT prend la place, un 2e est refusé (geste et vérification), le 1er la garde', JSON.stringify([a, b, bv, a2].map((x) => [x.ok, x.raison]).concat([base.places])));
    // (22 déc., QA D4) Le bordereau d'une vente d'un 2e compte part toujours (obligation d'envoi), sans prendre de place.
    const bo = await dec(ACC, 'bordereau', '202');
    dit(bo.ok === true && base.places.join() === '101', 'D3b Gratuit : le bordereau d’un 2e compte part, sans place', JSON.stringify([bo.ok, bo.raison, base.places]));
    base.plan = 'extension'; base.places = [];
    const r5 = [];
    for (const c of ['301', '302', '303', '304', '305', '306']) r5.push(await dec(ACC, 'clic', c));
    const v6 = await dec(ACC, 'republier', '307', { verifier: true });
    dit(r5.slice(0, 5).every((x) => x.ok === true) && r5[5].ok === false && r5[5].raison === 'comptes' && r5[5].comptes.plafond === 5 && v6.ok === false && v6.raison === 'comptes',
      'D4 Extension : 5 comptes Vinted agissent sans quota, le 6e est refusé (geste et vérification)', JSON.stringify(r5.map((x) => [x.ok, x.raison]).concat([[v6.ok, v6.raison]])));
    const k = await dec(ACC, 'kops', '301', { verifier: true });
    dit(k.ok === false && k.raison === 'kops', 'D5 Extension : Kops refusé (Tout VRM seul)', JSON.stringify(k));
    base.places = []; base.muet = true;
    d = await dec(ACC, 'clic', '301');
    dit(d.ok === false && d.status === 503, 'D6 registre des comptes muet ⇒ 503, rien ne part', JSON.stringify(d));
    base.muet = false; base.plan = 'pro'; base.places = [];
    const p = [];
    for (let i = 0; i < 12; i++) p.push(await dec(ACC, 'clic', String(400 + i)));
    const kp = await dec(ACC, 'kops', null, { verifier: true });
    dit(p.every((x) => x.ok === true) && kp.ok === true, 'D7 Tout VRM : 12 comptes Vinted et Kops passent', JSON.stringify(p.map((x) => x.ok).concat([kp.ok])));
  } catch (e) { dit(false, 'D la décision du serveur s’exécute', String(e && e.stack || e).split('\n').slice(0, 2).join(' ')); }
  globalThis.fetch = vraiFetch;

  // ── M0 (22 déc.) : la PRODUCTION d'aujourd'hui — abonnement PAS obligatoire, 063/064 PAS appliquées (toute table ou fonction
  //    neuve rend 404 / 42883). Chaque geste passe exactement comme sur main ; Leboncoin, Vestiaire, eBay « dans l'offre ».
  //    Puis, l'abonnement obligatoire et la 064 absente : une place pas lue ⇒ « pas su », refusé (jamais « libre »).
  {
    const fetch0 = globalThis.fetch;
    const appels = [];
    let ligneM0 = null;
    globalThis.fetch = async (url, init = {}) => {
      const u = String(url); appels.push(u);
      const rep = (code, j) => ({ ok: code >= 200 && code < 300, status: code, json: async () => j, text: async () => JSON.stringify(j) });
      if (u.includes('/rest/v1/abonnements')) return rep(200, ligneM0 ? [ligneM0] : []);
      // 063/064 absentes : la fonction n'existe pas (PostgREST : 404, code 42883 / PGRST202), la table non plus (404).
      return rep(404, { code: 'PGRST202', message: 'Could not find the function' });
    };
    try {
      const LIBRE = { proprietaire: false, obligatoire: false };
      const gestes = [['clic', 'vinted', '70001'], ['republier', 'vinted', '70002'], ['favori', 'vinted', '70003'], ['bordereau', 'vinted', '70004'], ['kops', 'vinted', '70005'], ['filigrane', 'vinted', '70006'],
        ['plateforme', 'leboncoin', null], ['plateforme', 'vestiaire', null], ['plateforme', 'ebay', null], ['clic', 'leboncoin', null], ['clic', 'ebay', null]];
      const r = [];
      for (const [sorte, site, compte] of gestes) for (const verifier of [false, true]) r.push([sorte, site, verifier, await S.decisionServeur(OWNER, LIBRE, sorte, site, { compte, verifier })]);
      // (22 déc. soir, train eBay) Décision de Julien « VRM se lance avec Vinted seul » (api/_lib/plateformes-ouvertes.js) :
      // pour un CLIENT, Leboncoin, Vestiaire et eBay répondent « bientot » ; le PROPRIÉTAIRE de l'installation les garde tous.
      // (24 déc.) Décision de Julien « Oui, ouvre eBay » : eBay passe comme Vinted ; Leboncoin et Vestiaire restent « bientot ».
      const OUVERTS = ['vinted', 'ebay'];
      const attendu = (site, d) => (OUVERTS.includes(site) ? d && d.ok === true : d && d.ok === false && d.raison === 'bientot');
      const ko = r.filter((x) => !attendu(x[1], x[3])).map((x) => `${x[0]}/${x[1]}${x[2] ? '/verifier' : ''}:${x[3] && x[3].raison}`);
      dit(ko.length === 0, 'M0 prod sans abonnement obligatoire, 063/064 absentes : chaque geste Vinted et eBay passe ; Leboncoin, Vestiaire « bientot » pour un client', ko.join(' ; '));
      const rP = [];
      for (const [sorte, site, compte] of gestes) if (site !== 'vinted') rP.push([sorte, site, await S.decisionServeur(OWNER, { proprietaire: true, obligatoire: false }, sorte, site, { compte })]);
      const koP = rP.filter((x) => !(x[2] && x[2].ok === true)).map((x) => `${x[0]}/${x[1]}:${x[2] && x[2].raison}`);
      dit(koP.length === 0, 'M0 le propriétaire de l’installation garde Leboncoin, Vestiaire et eBay', koP.join(' ; '));
      dit(!appels.some((u) => /vrm_compte_offre_prendre|comptes_offre/.test(u)), 'M0 sans abonnement obligatoire : la 064 n’est même pas interrogée', appels.filter((u) => /comptes_offre/.test(u)).join(' '));
      // La 063 appliquée, un abonné Extension (mode test) AVANT l'obligation, la 064 absente : rien n'est refusé pour la place.
      ligneM0 = { statut: 'active', fin_periode: '2027-01-21T00:00:00Z', plan: 'extension', comptes_vendeurs: null };
      const e1 = await S.decisionServeur(OWNER, LIBRE, 'republier', 'vinted', { compte: '70009' });
      const e2 = await S.decisionServeur(OWNER, LIBRE, 'republier', 'vinted', { compte: '70009', verifier: true });
      dit(e1.ok === true && e2.ok === true, 'M0c abonnement pas obligatoire, abonné Extension, 064 absente : la place n’est pas demandée, le geste passe', JSON.stringify([e1, e2].map((x) => [x.ok, x.raison])));
      ligneM0 = null;
      const OBLIG = { proprietaire: false, obligatoire: true };
      const g1 = await S.decisionServeur(OWNER, OBLIG, 'republier', 'vinted', { compte: '70002' });
      const g2 = await S.decisionServeur(OWNER, OBLIG, 'republier', 'vinted', { compte: '70002', verifier: true });
      const g3 = await S.decisionServeur(OWNER, OBLIG, 'bordereau', 'vinted', { compte: '70002' });
      dit(g1.ok === false && g1.raison === 'pas-su' && g2.ok === false && g2.raison === 'pas-su' && g3.ok === true,
        'M0b abonnement obligatoire, 064 absente : la place pas lue ⇒ « pas su », refusé (geste et vérification) ; le bordereau part', JSON.stringify([g1, g2, g3].map((x) => [x.ok, x.raison])));
    } catch (e) { dit(false, 'M0 s’exécute', String(e && e.stack || e).split('\n').slice(0, 2).join(' ')); }
    globalThis.fetch = fetch0;
  }

  // ── P : les portes ───────────────────────────────────────────────────────
  const bg = sansCommentaires(lire('vinted-sync-extension/background.js'));
  dit(/permisGeste\(sorte, siteDiscretion\(uid\), \{[^}]*compte: uid/.test(bg) && /permisGeste\('clic', 'vinted', \{ compte: uid \}\)/.test(bg),
    'P1 l’extension dit au serveur QUEL compte Vinted agit (les places de l’offre se comptent côté serveur)');
  const nKops = (bg.match(/await tiersKopsPermis\(outil\)/g) || []).length;
  dit(/async function tiersKopsPermis\(/.test(bg) && /permisGeste\('kops'/.test(bg) && nKops >= 3, 'P2 chaque lecture de Kops demande la porte « kops » au serveur', `appels : ${nKops}`);
  const eb = sansCommentaires(lire('api/ebay.js'));
  // (23 déc., essentiel-leger) les AUTOMATISMES du CRM eBay (crmreglages, crmregler, crmpasser : messages et évaluation auto) suivent
  // `automatismes` (9,99 € compris) ; les fiches acheteurs (le reste des crm*) restent à Tout VRM.
  dit(/if \(\/\^crm\/\.test\(action\)\)/.test(eb) && /const crmAutomatisme = \['crmreglages', 'crmregler', 'crmpasser'\]\.includes\(action\) && pCrm\.plan && droitsDuPlan\(pCrm\.plan\)\.automatismes === true;/.test(eb) && /droitsDuPlan\(pCrm\.plan\)\.crm !== true && !crmAutomatisme\) \{ res\.status\(403\)/.test(eb),
    'P3 le CRM eBay (fiches acheteurs) est refusé (403) hors Tout VRM ; ses automatismes suivent les automatisations (9,99 €)');
  const cpt = sansCommentaires(lire('api/compte.js'));
  const iPlan = cpt.indexOf("!PLANS_PAYANTS.includes(corps.plan)) return repondre(res, 400");
  const iMentions = cpt.indexOf('mentionsManquantes(await lireMentions())');
  dit(iPlan > 0 && iMentions > 0 && iPlan < iMentions, 'P4 une offre qui ne se vend plus (solo, 15 €) est refusée (400) au paiement, avant tout le reste');
  const m064 = lire('supabase/migrations/064-comptes-offre.sql');
  dit(/create table if not exists public\.comptes_offre/i.test(m064) && /vrm_compte_offre_prendre/.test(m064) && /pg_advisory_xact_lock/.test(m064) && /enable row level security/i.test(m064),
    'P5 migration 064 : les places des comptes Vinted, prises sous verrou (deux appareils au même instant ne font pas 2/1), RLS');

  // ── E : écrans et papiers ────────────────────────────────────────────────
  for (const f of ['src/tarifs/Tarifs.jsx', 'src/Accueil.jsx', 'src/abonnement/OffresVitrine.jsx']) {
    const s = sansCommentaires(lire(f));
    dit(/from '[./]*(abonnement\/)?offresInclus\.js'/.test(s) && /OFFRES_VENDUES/.test(s) && !/\bsolo\b/i.test(s) && !/15[,.]00|15 €/.test(s),
      `E1 ${f} lit les offres de la source (OFFRES_VENDUES), sans « solo » ni 15 €`);
  }
  const inc = sansCommentaires(lire('src/abonnement/offresInclus.js'));
  dit(/from '\.\.\/\.\.\/api\/_lib\/plan-offres\.js'/.test(inc) && !/\b\d+\s*(comptes|republications)/.test(inc), 'E2 ce que chaque offre comprend : nombres de la source, mots de tr()');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const s = lire(`src/i18n/langues/${l}-accueil.js`);
    const cles = ['offres.nom.gratuit', 'offres.nom.extension', 'offres.nom.pro', 'offres.inclus.comptes', 'offres.inclus.comptesJusqua', 'offres.inclus.sansCrmKops', 'offres.inclus.kopsCrm']   // (24 déc.) offres.limite.* : lues nulle part, retirées par le nettoyage;
    const manque = cles.filter((k) => !s.includes(`"${k}"`) && !s.includes(`'${k}'`));
    dit(manque.length === 0, `E3 ${l} : les textes des trois offres sont traduits`, manque.join(', '));
  }
  const cgv = lire('public/legal/cgv.html');
  dit(/Offre Starter à 9,99 € par mois/.test(cgv) && /Offre Pro à 19,99 € par mois/.test(cgv) && /Offre Elite à 24,99 € par mois/.test(cgv) && !/Offre à (10|20|25),00 €/.test(cgv) && !/15,00\s*€ par mois/.test(cgv.replace(/Un abonnement « Une plateforme » à 15,00 €/g, '')) && /22 décembre 2026/.test(cgv),
    'E4 CGV du 22 décembre 2026 : 9,99 €, 19,99 €, 24,99 € ; 15,00 € seulement pour les abonnés d’avant');
  const nv = lire('src/nouveautes.js');
  dit(/id:\s*'offres-finales'/.test(nv), 'E5 « Quoi de neuf » dit les trois offres');

  // ── N : (21 déc. soir) numéros VRM, écrans de l'Extension, tableau des tarifs ──
  // (23 déc., essentiel-leger, Julien) numéros VRM et achats reliés : Tout VRM (19,99 €) seul.
  dit(L.gratuit.numerosVrm === false && L.extension.numerosVrm === false && L.pro.numerosVrm === true && L.extension.filigrane === false && L.pro.filigrane === true && L.extension.achatsRelies === false && L.pro.achatsRelies === true && L.gratuit.offresJour === 2,
    'N1 numéros VRM et achats reliés dès 19,99 € ; Gratuit : 2 offres acceptées par jour', JSON.stringify(['gratuit', 'extension', 'pro'].map((p) => [L[p].numerosVrm, L[p].achatsRelies, L[p].offresJour])));
  dit(dr('extension').numerosVrm === false && dr('pro').numerosVrm === true && dr('extension').filigrane === false && dr('pro').filigrane === true && dr('extension').achatsRelies === false && dr('pro').achatsRelies === true && dr('gratuit').numerosVrm === false, 'N2 droitsDuPlan rend numerosVrm et achatsRelies');
  let NO = {};
  try { NO = await imp('src/abonnement/numerosOffre.js'); } catch (e) { dit(false, 'N3 src/abonnement/numerosOffre.js se charge', e.message); }
  if (NO.numeroDuTampon) {
    const t = NO.numeroDuTampon;
    // (22 déc. soir) 9,99 € = tout VRM sans IA : les N° de VRM dès 9,99 € ; le Gratuit reste sans N° (son numéro écrit, sinon rien).
    const a = t({ plan: 'pro', numero: '124' }), b = t({ plan: 'gratuit', numero: '124' }), c = t({ plan: 'gratuit', numero: '124', numeroEcrit: '57' }),
      d = t({ plan: 'gratuit', numero: '124', moi: true }), e = t({ plan: null, numero: '124' }), x = t({ plan: 'extension', numero: '124' });
    const xe = t({ plan: 'extension', numero: '124', numeroEcrit: '57' });
    dit(a.numero === '124' && !a.sansNumVrm && x.numero === '' && x.sansNumVrm && xe.numero === '57' && b.numero === '' && b.sansNumVrm && c.numero === '57' && d.numero === '124' && e.numero === '124',
      'N3 tampon : 19,99 € et plus ⇒ N° de VRM ; Gratuit et 9,99 € ⇒ SON numéro écrit (ou « je numérote moi-même »), sinon rien ; pas su ⇒ comme avant', JSON.stringify([a, x, b, c, d, e]));
    dit(NO.attributionPermise('extension') === false && NO.attributionPermise('extension', { moi: true }) === true && NO.attributionPermise('gratuit') === false && NO.attributionPermise('gratuit', { moi: true }) === true && NO.attributionPermise('pro') === true && NO.attributionPermise(null) === true,
      'N3 VRM donne les N° dès 19,99 € ; jamais tout seul au Gratuit ni à 9,99 € (sauf « je numérote moi-même »)');
  }
  const app = sansCommentaires(lire('src/App.jsx'));
  const iNP = app.indexOf('const numerotationPermise = () => {');
  dit(iNP > 0 && /attributionPermise\(\(reglePlanCourante\(\) \|\| \{\}\)\.plan, \{ moi: numeroEcritActif\(\) \}\)\) return false;/.test(app.slice(iNP, iNP + 600)),
    'N4 l’attribution automatique des N° (numerotationPermise) passe par l’offre');
  const im = sansCommentaires(lire('src/ecrans/Impression.js'));
  const iPB = im.indexOf('const poserBordereau = async');
  dit(iPB > 0 && /const nt = numeroDuTampon\(/.test(im.slice(iPB, iPB + 900)) && /const numero = nt\.numero;/.test(im.slice(iPB, iPB + 900)), 'N4 l’impression tamponne le numéro choisi par l’offre (poserBordereau)');
  let OA = {};
  try { OA = await imp('src/abonnement/offresApp.js'); } catch (e) { dit(false, 'N5 offresApp se charge', e.message); }
  const EE = OA.ECRANS_EXTENSION || [];
  const ZE = OA.ZONES_EXTENSION || {};
  // (22 déc., QA D1) colis / cat_bord / retraits ne sont jamais montés (ONGLETS_DEPLACES) : les colis sont des ZONES de Ventes et Achats.
  const zv = typeof OA.apercuDeLEcran === 'function' ? OA.apercuDeLEcran({ ok: true, obligatoire: true, plan: 'extension', statut: 'active', acces: false, lecture: true, lectureSeule: true }, 'ventes') : {};
  // (22 déc., Julien : « à 10 € tu vois tes ventes mais t'as pas la somme, tu vois tes annonces ») Ventes et Annonces NETTES ;
  //    Achats garde sa zone « À retirer » nette ; Argent, Aujourd'hui, Stock floutés.
  const za = typeof OA.apercuDeLEcran === 'function' ? OA.apercuDeLEcran({ ok: true, obligatoire: true, plan: 'extension', statut: 'active', acces: false, lecture: true, lectureSeule: true }, 'achats') : {};
  // (22 déc. soir) 9,99 € = tout VRM sans IA : abonnement vivant ⇒ aucun écran en aperçu (Ventes, Achats, Argent, Aujourd'hui, Stock).
  const viv = (t) => (typeof OA.apercuDeLEcran === 'function' ? OA.apercuDeLEcran({ ok: true, obligatoire: true, plan: 'extension', statut: 'active', acces: true, lecture: true }, t) : { actif: true });
  dit(['ventes', 'annonces', 'achats', 'compta', 'journee', 'stock'].every((t) => viv(t).actif === false) && zv.actif !== undefined && za.actif !== undefined,
    'N5 9,99 € : Ventes, Annonces, Achats, Argent, Aujourd’hui, Stock nets', JSON.stringify({ EE, ZE, zv }));
  const appZ = lire('src/App.jsx');
  dit(/if \(zoneNette\) racine\.querySelectorAll\(zoneNette\)\.forEach\(\(z\) => \{ if \(!z\.hasAttribute\('data-apercu-garde'\)\) z\.setAttribute\('data-apercu-garde', 'zone'\)/.test(appZ), 'N5b l’aperçu garde la zone colis de l’Extension (nette et touchable)');
  const tf = sansCommentaires(lire('src/tarifs/Tarifs.jsx'));
  // (23 déc., offres détaillées) Le tableau de /tarifs est le comparatif commun (ComparatifOffres.jsx) : ses lignes vivent dans
  // src/abonnement/catalogueOffres.js, chaque case rejouée contre le serveur par audit-offres-detail.
  const catN6 = lire('src/abonnement/catalogueOffres.js');
  dit(/<ComparatifOffres\b/.test(tf) && ['offresAccepter', 'bordereau', 'numeros', 'relier', 'totaux'].every((id) => new RegExp("L\\('" + id + "'").test(catN6)),
    'N6 /tarifs « Côte à côte » : offres acceptées, bordereaux (ton numéro ou titre / N° VRM), numéros VRM + compta + achats reliés');
  dit((tf.match(/data-offre-essai=/g) || []).length === 1 && (tf.match(/phraseEssaiPrix\(/g) || []).length === 1 && /<h2 id="vt-essai"[^>]*data-offre-essai=/.test(tf) && !/tr\('tarifs\.essai\.titre'/.test(tf), 'N7 /tarifs dit l’essai UNE fois (dans sa section)');
  const inc2 = sansCommentaires(lire('src/abonnement/offresInclus.js'));
  dit(/\['offres\.inclus\.offresJour', \{ n: L\.offresJour \}\]/.test(inc2), 'N8 la carte Gratuit dit « 2 offres acceptées par jour » (nombre de la source)');

  // ── PF : (21 déc. soir, Julien) Leboncoin, Vestiaire, eBay : Tout VRM seul — UNE règle, `plateformeDansOffre` ─────
  const pdo = R.plateformeDansOffre;
  if (typeof pdo !== 'function') dit(false, 'PF1 plateformeDansOffre existe (api/_lib/plan-regle.js)');
  else {
    const t = (pl) => ['vinted', 'leboncoin', 'vestiaire', 'ebay'].map((s) => (pdo(pl, s) ? 1 : 0)).join('');
    dit(t('gratuit') === '1000' && t('extension') === '1000' && t('pro') === '1000' && t('illimite') === '1111' && t(undefined) === '1000' && t(null) === '1111' && pdo({ plan: 'extension', plateforme: 'vinted', bride: true }, 'vestiaire') === false && pdo({ plan: 'pro', plateforme: 'vinted', bride: true }, 'ebay') === false,
      'PF1 (22 déc.) plateformeDansOffre : 10 € et 20 € SA plateforme (Vinted sans choix) ; 25 € toutes ; offre pas lue ⇒ Vinted seul ; pas encore exigée ⇒ tout', JSON.stringify(['gratuit', 'extension', 'pro', 'illimite', undefined, null].map(t)));
    const dg = R.decisionGeste;
    const g = (plan, site, sorte) => (dg ? dg({ plan, plateforme: plan === 'illimite' ? null : 'vinted', bride: plan !== 'illimite' }, site, sorte, { verifier: true }) : {}).ok;
    dit(R.SORTES_GESTE && R.SORTES_GESTE.includes('plateforme') && g('extension', 'leboncoin', 'plateforme') === false && g('extension', 'vinted', 'plateforme') === true && g('pro', 'ebay', 'plateforme') === false && g('illimite', 'vestiaire', 'plateforme') === true && g('gratuit', 'ebay', 'republier') === false,
      'PF2 la route permis tranche « plateforme » (sans quota) et refuse tout geste hors de SA plateforme (10 €, 20 €) ; 25 € toutes');
  }
  const eb2 = sansCommentaires(lire('api/ebay.js'));
  const hors = (/const EBAY_HORS_OFFRE = new Set\(\[([^\]]*)\]\)/.exec(eb2) || [])[1] || '';
  dit(/if \(!EBAY_HORS_OFFRE\.has\(action\)(?: && !eteintGerer\(action, b\))?\)/.test(eb2) && /if \(!plateformeDansOffre\(pPf\.plan == null \? null : pPf\.regle, 'ebay'\)\)/.test(eb2) && /pPf\.pasSu\) \{ res\.status\(503\)/.test(eb2) && hors && !/'(publish|authurl|revise|programmer|apptoken|pubverify)'/.test(hors) && /'expedier'/.test(hors),
    'PF3 api/ebay.js : hors de SON offre rien de neuf ne part (connexion, publication, prix) ; ses ventes déjà faites et leur envoi restent ; offre pas lue ⇒ 503', hors);
  const bg2 = sansCommentaires(lire('vinted-sync-extension/background.js'));
  const iAR = bg2.indexOf('function avecRetours(ecouteur) {');
  // (31 déc.) Et, depuis 6e4fc2f98e, la porte des plateformes CACHÉES (<plateformes-bientot-regle>, jugée par audit-plateformes-bientot) :
  // plus stricte encore — elle répond calme AVANT l'offre ; l'offre reste exigée derrière elle.
  // (22 déc., train ext 11) Seule exception admise entre les deux : l'état du PANNEAU (`vrm-badge` / `etat`, lecture de
  // l'extension, rien de la page — 5.746 `offresplan`), que le train ext 9 a posée avant ce contrôle ; et (23 déc.) SES
  // offres et SON paiement (`offresCompte`) : c'est hors offre qu'on paie.
  dit(/async function plateformeDansOffre\(site\) \{[\s\S]{0,400}permisGeste\('plateforme', s, \{ verifier: true \}\)/.test(bg2) && iAR > 0 && /if \(!site\) return brut\(msg, sender, sendResponse\);\s*(?:if \(msg && msg\.from === 'vrm-badge' && msg\.action === 'etat'\) return brut\(msg, sender, sendResponse\);\s*)?(?:if \(msg && msg\.from === 'vrm-badge' && msg\.action === 'offresCompte'\) return brut\(msg, sender, sendResponse\);\s*)?(?:const sp = SITE_DE_PAGE_CACHEE\([^\n]*\);\s*\(sp && plateformeCachee\(sp\) \? eteinteIci\(sp\) : Promise\.resolve\(false\)\)\.then\(\(eteinte\) => \{\s*if \(eteinte !== false\) \{ try \{ sendResponse\(\{ ok: false, code: 'offre-plateforme', raison: 'bientot'[^\n]*\} return; \}\s*)?plateformeDansOffre\(site\)\.then\(\(d\) => \{\s*if \(d && d\.ok\)/.test(bg2.slice(iAR, iAR + 1400)) && /code: 'offre-plateforme'/.test(bg2.slice(iAR, iAR + 1400)),
    'PF4 extension : tout message d’un onglet Leboncoin, Vestiaire ou eBay passe par plateformeDansOffre (hors offre ou pas lue ⇒ réponse calme, rien capté ni fait)');
  let man = {}; try { man = require(path.join(__dirname, '_sites-facultatifs.cjs')).manifesteComplet(path.join(RACINE, 'vinted-sync-extension')); } catch (_) {}   // 5.793 : déclaré + `SCRIPTS_SITES`
  const avecLigne = (motif, script) => (man.content_scripts || []).some((c) => (c.matches || []).some((m) => m.includes(motif)) && (c.js || []).includes(script) && (c.js || []).includes('vrm-offre-site.js'));
  const vos = lire('vinted-sync-extension/vrm-offre-site.js');
  dit(avecLigne('leboncoin', 'lbc.js') && avecLigne('vestiairecollective', 'vc-infos.js') && !avecLigne('ebay', 'ebay.js') && /if \(\/\(\^\|\\\.\)ebay\\\.\/\.test\(location\.hostname\)\) return;/.test(vos) && /action: 'plateformeDansOffre'/.test(vos) && /data-passer-offre/.test(vos) && /CLE_DIT/.test(vos),
    'PF5 extension : sur Leboncoin, Vestiaire hors offre, UNE ligne calme et le bouton vers les offres ; « pas su » dit une fois ; sur eBay rien (23 déc. : l’app seule va sur eBay)');
  const tf2 = sansCommentaires(lire('src/tarifs/Tarifs.jsx'));
  const inc3 = sansCommentaires(lire('src/abonnement/offresInclus.js'));
  const catPF6 = lire('src/abonnement/catalogueOffres.js');
  dit(/<ComparatifOffres\b/.test(tf2) && /L\('plateformes', 'comptes', 'plateformes', \{ plateformes: true \}\)/.test(catPF6) && /L\('iaAnnonce', 'ia', 'iaAnnonce', \{ iaAnnonce: true \}\)/.test(catPF6) && /L\('filigrane', 'annonces', 'filigrane'/.test(catPF6) && /offres\.inclus\.unePlateforme/.test(inc3) && /offres\.inclus\.deuxPlateformes/.test(inc3) && /offres\.inclus\.sansIa/.test(inc3)
    && L.gratuit.plateformes === 'vinted' && L.extension.plateformes === 'une' && L.pro.plateformes === 'une' && L.illimite.plateformes === 'toutes' && L.extension.ia === false && L.pro.ia === true,
    'PF6 (22 déc.) /tarifs et les cartes : plateformes Vinted / une au choix / une au choix / Vinted et eBay ; IA dès 20 € ; « sans IA » à 10 €');

  // ── F : le filigrane de VRM, Tout VRM seul (Republier à la main reste partout) ─────────────────────────────────
  let FO = {};
  try { FO = await imp('src/abonnement/filigraneOffre.js'); } catch (e) { dit(false, 'F1 filigraneOffre se charge', e.message); }
  if (FO.filigraneDansOffre) {
    const f = FO.filigraneDansOffre;
    dit(f(null).ok === false && f({ ok: true, plan: 'extension', obligatoire: true }).ok === false && f({ ok: true, plan: 'gratuit', obligatoire: true }).ok === false && f({ ok: true, plan: 'pro' }).ok === true && f({ ok: true, plan: null, obligatoire: false }).ok === true && f({ ok: true, plan: null, obligatoire: true }).raison === 'pas-su',
      'F1 filigraneDansOffre : 19,99 € et plus oui ; Gratuit et 9,99 € non ; offre pas lue ⇒ non (dit) ; pas encore exigée ⇒ oui');
  }
  const ou = (f, re) => re.test(sansCommentaires(lire(f)));
  dit(ou('src/enAttente/photos.js', /filigranePermis\(\)/) && ou('src/studioMarque.js', /filigranePermis\(\)/) && ou('src/sortieMarquee.js', /filigranePermis\(\)/) && ou('src/enAttente/EnAttente.jsx', /filigranePermis\(\)/) && ou('src/atelier/Atelier.jsx', /filigranePermis\(\)/)
    && ou('src/ecrans/Republier.jsx', /filigraneIci\(\)/) && ou('src/ecrans/Comptabilite.jsx', /filigraneIci\(\)/) && ou('src/scanner/ScannerFiligrane.jsx', /filigraneIci\(\)|filigranePermis\(\)/)
    && /async function filigraneDansOffre\(\)/.test(bg2) && /permisGeste\('filigrane'/.test(bg2),
    'F2 chaque chemin qui marque passe par filigraneDansOffre : studio, dossiers, En attente, atelier, Republier à la main et son kit, compta, scanner, extension');

  // ── V : l'essai d'une source ; le dégradé de l'écran des offres reste À SA PLACE (décision de Julien, 21 déc. soir) ──
  const ov = sansCommentaires(lire('src/abonnement/OffresVitrine.jsx'));
  const rg = sansCommentaires(lire('src/ecrans/Reglages.jsx'));
  dit(/export const joursEssai = \(e\) => \{[^}]*\? n : Number\(ESSAI_JOURS_PUBLIC\); \};/.test(ov) && !/essaiJours \|\| ESSAI_JOURS/.test(rg) && /tr\('vitrine\.essai\.bouton', \{ n: jours \}\)/.test(rg),
    'V1 l’essai : sa durée d’UNE source (le serveur, sinon la valeur publique) — jamais un 7 en dur');
  const VT = /#(22d3ee|34d399|2dd4bf|5eead4|67e8f9|04231c)\b|rgba?\(\s*(45\s*,\s*212\s*,\s*191|34\s*,\s*211\s*,\s*238|52\s*,\s*211\s*,\s*153)\b/i;
  const tous = [];
  const marcher = (d) => { for (const f of fs.readdirSync(path.join(RACINE, d))) { const r = path.join(d, f); const st = fs.statSync(path.join(RACINE, r)); if (st.isDirectory()) { if (f !== 'node_modules') marcher(r); } else if (/\.(css|jsx?|tsx?)$/.test(f)) tous.push(r); } };
  marcher('src');
  const ailleurs = tous.filter((f) => f !== path.join('src', 'abonnement', 'choixForfait.css') && VT.test(lire(f).replace(/\/\*[\s\S]*?\*\//g, '')));
  const cf = lire('src/abonnement/choixForfait.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const horsPortee = [...cf.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => VT.test(m[2]) || /var\(--vf-|--vf-[a-z-]+\s*:/.test(m[2])).map((m) => m[1].trim()).filter((sel) => !/^(from|to|[\d.]+%)(\s*,\s*(from|to|[\d.]+%))*$/.test(sel)).filter((sel) => { const parts = []; let p = 0, cur = ''; for (const ch of sel) { if (ch === '(') p++; if (ch === ')') p--; if (ch === ',' && p === 0) { parts.push(cur); cur = ''; } else cur += ch; } parts.push(cur); return parts.some((x) => !x.includes('[data-offres-vitrine]')); });
  dit(ailleurs.length === 0 && horsPortee.length === 0, 'V2 le dégradé cyan→vert vit dans src/abonnement/choixForfait.css SEUL, chaque règle sous [data-offres-vitrine]', JSON.stringify({ ailleurs, horsPortee }).slice(0, 300));
  dit(/data-offres-vitrine=""/.test(sansCommentaires(lire('src/abonnement/ChoixForfait.jsx'))) && /className="vt-offres" data-offres-vitrine=""/.test(tf2) && /className="av-offres"[^>]*data-offres-vitrine=""/.test(sansCommentaires(lire('src/Accueil.jsx'))),
    'V3 la portée : l’écran des offres (Paramètres → Abonnement), les cartes de /tarifs et de la page d’accueil — rien d’autre');

  // ── P : LA proposition d'offre de l'app (21 déc. nuit, Julien : « c'est moche ») — un composant, une par écran ──────
  const po = sansCommentaires(lire('src/abonnement/ProposerOffre.jsx'));
  dit(/data-offres-vitrine=""/.test(po) && /data-proposer-offre=\{raison\}/.test(po) && /ouvrirOffres\(cible, \{ tuto:/.test(po) && !/#[0-9a-f]{6}/i.test(po),
    'P1 ProposerOffre : la carte sous [data-offres-vitrine], son bouton ouvre l’écran des offres sur SON offre, aucune couleur en dur');
  dit(/return !inscrite \|\| montees\.length === 0 \|\| montees\[0\] === id\.current;/.test(po) && /if \(!seule && !principale\)[\s\S]{0,80}<RangeeVerrou/.test(po),
    'P2 jamais deux cartes par écran : la première montée est la carte, les suivantes une rangée au cadenas (feuille)');
  const lfo = sansCommentaires(lire('src/abonnement/LigneFiligraneOffre.jsx'));
  const appP = lire('src/App.jsx');   // (le retrait des commentaires avale des pans d'App.jsx : texte brut, motifs exacts)
  dit(/<ProposerOffre raison="filigrane"/.test(lfo) && !/offres\.passer/.test(lfo)
    && /<ProposerOffre raison=\{plein\}/.test(rg) && !/className="vrm-plan-limite"/.test(rg) && /fonctionFermeeIci\('numerosVrm'\) \? <ProposerOffre raison="numeros"/.test(rg)
    && (appP.match(/<ProposerOffre key=\{signe\} raison="apercu"/g) || []).length === 3 /* (23 déc.) + la carte de la PAUSE d'abonnement */ && !/className="vrm-apercu-carte"/.test(appP)
    && /siteFermeIci\(s\)/.test(sansCommentaires(lire('src/enAttente/PublierAussi.jsx'))) && /<RangeeVerrou key=\{s\} raison="sites"/.test(sansCommentaires(lire('src/enAttente/PublierAussi.jsx')))
    && /fonctionFermeeIci\('kops'\)\) \? <RangeeVerrou/.test(sansCommentaires(lire('src/comptesMails/ComptesMails.jsx'))),
    'P3 chaque proposition passe par ProposerOffre : filigrane, limites, numéros, aperçu flouté, sites fermés à la publication, Kops');
  let PO = {};
  try { PO = await imp('src/abonnement/plateformeOffre.js'); } catch (e) { dit(false, 'P4 plateformeOffre se charge', e.message); }
  if (PO.siteFermeIci) dit(PO.siteFermeIci('leboncoin', { ok: true, plan: 'extension' }) === true && PO.siteFermeIci('vinted', { ok: true, plan: 'gratuit' }) === false && PO.siteFermeIci('ebay', { ok: true, plan: 'illimite' }) === false && PO.siteFermeIci('ebay', { ok: true, plan: 'pro' }) === true && PO.siteFermeIci('ebay', { ok: true, plan: 'pro', plateformeSolo: { id: 'ebay' } }) === false
    && PO.siteFermeIci('vestiaire', null) === false && PO.siteFermeIci('vestiaire', { ok: true, plan: null, obligatoire: true }) === false && PO.siteFermeIci('vestiaire', { ok: true, plan: 'gratuit', proprietaire: true }) === false && PO.fonctionFermeeIci('kops', { ok: true, plan: 'extension' }) === true && PO.fonctionFermeeIci('kops', { ok: true, plan: 'pro' }) === false,
    'P4 à l’écran : un site ou Kops fermé seulement quand l’offre LUE l’exclut (« pas su » ne ferme rien, le propriétaire jamais)');
  // ── M : l'écran des offres « encore mieux » (21 déc. nuit) ──────────────────────────────────────────────────────────
  const cfx = sansCommentaires(lire('src/abonnement/ChoixForfait.jsx'));
  // (26 déc., Julien : « c'est ça que je veux… en noir avec le bleu ») les cartes communes : CartesOffres.jsx ; ici, le paiement, comparer, la FAQ.
  const cox = sansCommentaires(lire('src/abonnement/CartesOffres.jsx')), cocss = lire('src/abonnement/cartesOffres.css').replace(/\/\*[\s\S]*?\*\//g, '');
  dit(/<CartesOffres /.test(cfx) && /<Dessous\b/.test(cfx) && /<ComparatifOffres /.test(cfx) && /forfait\.faq\./.test(cfx) && /<Lignes plan=\{cle\} etat=\{etat\}\/>/.test(cox) && /data-rassure=/.test(cox) && /role="radio"/.test(cox)
    && /Math\.round\(PRIX_ANNUEL_CENTIMES\[cle\] \/ 12\)/.test(cox),
    'M1 les cartes : mêmes lignes partout, choix annoncé (radio), l’annuel en prix par mois, comparer, rassurer, FAQ');
  dit(/prefers-reduced-motion: reduce\) \{ \.co \*/.test(cocss) && !/@keyframes|transform:\s*(scale|rotate3d|perspective)/.test(cocss) && /prefers-reduced-motion: reduce\) \{ \[data-offres-vitrine\] \* \{ transition: none !important; animation: none !important/.test(cf),
    'M2 mouvement réduit : rien ne bouge dans la zone des offres');
  // ── C : LES COMPTES (23 déc., décision de Julien : « oui pour la limite de 5 comptes ») ──────────────────────────
  // L'offre à 9,99 € (`extension`) ne dit NULLE PART « comptes illimités » : « jusqu'à 5 comptes Vinted », dans l'app, /tarifs,
  // les CGV et les 5 langues. « Illimité » (comptes) n'est permis qu'aux offres dont le serveur ne pose AUCUNE limite
  // (`droitsDuPlan(plan).comptesVinted === null`).
  {
    const MOTS_ILL = '(?:illimit|unlimit|ilimitad|unbegrenzt|sans limite|sin l[ií]mite|senza limit|ohne limit)';
    const MOTS_CPT = '(?:comptes?|accounts?|cuentas?|Konten|Konto)';
    const compteIllimite = new RegExp(`${MOTS_ILL}[^.,;:()]{0,25}${MOTS_CPT}|${MOTS_CPT}[^.,;:()]{0,20}${MOTS_ILL}`, 'i');
    const valeurs = (txt, cle) => { const out = []; const re = new RegExp(`"${cle.replace(/\./g, '\\.')}"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)"`, 'g'); let m; while ((m = re.exec(txt))) out.push(m[1]); return out; };
    let IN = {};
    try { IN = await imp('src/abonnement/offresInclus.js'); } catch (e) { dit(false, 'C0 offresInclus se charge', e.message); }
    const clesExt = (IN.inclusDe ? IN.inclusDe('extension').map(([k]) => k) : []).concat(['offres.court.extension', 'accueil.offre.extension.phrase', 'offres.nom.extension']);
    const fautes = [];
    for (const lg of ['fr', 'en', 'es', 'it', 'de']) for (const f of [`src/i18n/langues/${lg}-accueil.js`, `src/i18n/langues/${lg}.js`]) {
      const t = lire(f);
      for (const k of clesExt) for (const v of valeurs(t, k)) if (compteIllimite.test(v)) fautes.push(`${f} ${k} : ${v}`);
    }
    dit(IN.inclusDe && !IN.inclusDe('extension').some(([k]) => k === 'offres.inclus.comptesIllimites') && IN.inclusDe('extension').some(([k, pa]) => k === 'offres.inclus.comptesJusqua' && pa && pa.n === 5) && fautes.length === 0,
      'C1 9,99 € : « jusqu’à 5 comptes Vinted », jamais « comptes illimités » (lignes de l’offre, résumé, phrase de l’accueil, 5 langues)', JSON.stringify(fautes.slice(0, 4)));
    const libExt = (O.LIBELLES_OFFRES && O.LIBELLES_OFFRES.extension && O.LIBELLES_OFFRES.extension.phrase) || (/extension: Object\.freeze\(\{ nom: (?:'[^']*'|NOMS_OFFRES\.extension), phrase: '([^']*)'/.exec(lire('api/_lib/plan-offres.js')) || [])[1] || '';
    const cgv = lire('public/legal/cgv.html');
    const parExt = (/<p[^>]*><b>Offre Starter à 9,99 € par mois[^]*?<\/p>/.exec(cgv) || [''])[0];
    dit(!!libExt && !compteIllimite.test(libExt) && /5 comptes/.test(libExt) && !!parExt && !compteIllimite.test(parExt) && /jusqu’à 5 comptes/.test(parExt),
      'C2 9,99 € : le libellé du serveur et le paragraphe des CGV disent « jusqu’à 5 comptes », jamais illimités', JSON.stringify([libExt.slice(0, 120), parExt.slice(0, 160)]));
    const dr2 = (pl) => (R.droitsDuPlan ? R.droitsDuPlan(pl) : {});
    const ditIll = (pl) => IN.inclusDe && IN.inclusDe(pl).some(([k]) => k === 'offres.inclus.comptesIllimites');
    dit(['pro', 'illimite'].every((pl) => !ditIll(pl) || dr2(pl).comptesVinted === null) && dr2('extension').comptesVinted === 5,
      'C3 « comptes illimités » à 19,99 € et 24,99 € seulement parce que le serveur n’y pose aucune limite (droitsDuPlan … comptesVinted === null) ; 5 à 9,99 €',
      JSON.stringify(['extension', 'pro', 'illimite'].map((pl) => [pl, dr2(pl).comptesVinted, ditIll(pl)])));
    // C4 (23 déc., coordinateur) « Tout VRM » est le NOM de l'offre à 19,99 € (IA, CRM, Kops, comptes sans limite) : aucun texte de
    // l'offre à 9,99 € ne le dit (résumé, phrase, vitrine, lignes de l'offre, libellé du serveur, paragraphe des CGV), dans les 5 langues.
    const TOUT_VRM = /\b(?:tout VRM|all of VRM|todo VRM|tutto VRM|ganz VRM)\b/i;
    const cles4 = clesExt.concat(['accueil.offre.extension.court', 'vitrine.extension.ligne']);
    const fautes4 = [];
    for (const lg of ['fr', 'en', 'es', 'it', 'de']) for (const f of [`src/i18n/langues/${lg}-accueil.js`, `src/i18n/langues/${lg}.js`, `src/i18n/langues/${lg}/offres2025.js`]) {
      const t = lire(f);
      for (const k of cles4) for (const v of valeurs(t, k)) if (TOUT_VRM.test(v)) fautes4.push(`${f} ${k} : ${v}`);
    }
    if (TOUT_VRM.test(libExt)) fautes4.push('api/_lib/plan-offres.js LIBELLES_OFFRES.extension');
    if (TOUT_VRM.test(parExt)) fautes4.push('public/legal/cgv.html : paragraphe 9,99 €');
    dit(fautes4.length === 0 && cles4.length >= 4, 'C4 9,99 € ne dit nulle part « tout VRM » (le nom de l’offre à 19,99 €) : accueil, vitrine, lignes, serveur, CGV, 5 langues', JSON.stringify(fautes4.slice(0, 4)));
    // C5 (23 déc., 14 h 27, Julien : « c'est à partir de 19,99 la compta » ; « le détail, mais pas la somme » ; « ni les analyses ») :
    // un texte de l'offre à 9,99 € qui nomme la compta dit aussi « 19,99 » (là où elle commence) ; le tableau des offres dit
    // « non » au Gratuit et à 9,99 €, « oui » dès 19,99 €, et cette valeur vient de la règle (LIMITES_OFFRES.compta).
    const MOT_COMPTA = /compta|comptabilit|accounting|contabilid|contabilit|buchhaltung/i;
    const fautes5 = [];
    for (const lg of ['fr', 'en', 'es', 'it', 'de']) for (const f of [`src/i18n/langues/${lg}-accueil.js`, `src/i18n/langues/${lg}.js`, `src/i18n/langues/${lg}/offres2025.js`]) {
      const t = lire(f);
      for (const k of cles4) for (const v of valeurs(t, k)) if (MOT_COMPTA.test(v) && !/19[,.]99/.test(v)) fautes5.push(`${f} ${k} : ${v}`);
    }
    if (MOT_COMPTA.test(libExt) && !/19,99/.test(libExt)) fautes5.push('api/_lib/plan-offres.js LIBELLES_OFFRES.extension');
    if (!/ni (?:les totaux, les analyses et )?la comptabilité/.test(parExt) || !/19,99 €/.test(parExt)) fautes5.push('public/legal/cgv.html : paragraphe 9,99 € sans « ni la comptabilité … 19,99 € »');
    const cmp = IN.lignesComparaison ? (IN.lignesComparaison((k) => k).find(([k]) => k === 'compta') || []) : [];
    const attendu = (O.OFFRES_VENDUES || []).map((c) => (['pro', 'illimite'].includes(c) ? 'offres.cmp.oui' : 'offres.cmp.non'));
    dit(fautes5.length === 0 && cmp.length > 1 && JSON.stringify(cmp.slice(1)) === JSON.stringify(attendu) && IN.inclusDe && IN.inclusDe('extension').some(([k]) => k === 'offres.inclus.sansCompta'),
      'C5 totaux, analyses et compta dès 19,99 € : textes de 9,99 € (5 langues, serveur, CGV), tableau des offres (non · non · oui · oui)', JSON.stringify({ fautes5: fautes5.slice(0, 3), cmp }));
    // C6 (23 déc., coordinateur, option B) Au Gratuit et à 9,99 €, les écrans d'argent ne sont PAS MONTÉS : chaque rendu de
    // `ECRANS_COMPTA` dans App.jsx passe par `<PorteArgent tab={tab}>` ; `porteCompta` ferme gratuit/extension, ouvre pro, solo,
    // le propriétaire, « pas su » et l'ancien abonné (`finAncien`), et attend la réponse (`undefined`).
    let PC = {};
    try { PC = await imp('src/abonnement/comptaOffre.js'); } catch (e) { dit(false, 'C6 comptaOffre se charge', e.message); }
    const app = lire('src/App.jsx');
    const sansPorte = (PC.ECRANS_COMPTA || []).filter((t) => { const re = new RegExp(`\\{tab==='${t}'[^\\n]*?&&<GardeEcran`, 'g'); const tous = app.match(new RegExp(`\\{tab==='${t}'[^\\n]*?&&<`, 'g')) || []; return tous.length === 0 || re.test(app); });
    const P = PC.porteCompta || (() => 'ouvert');
    const cas = { gratuit: P({ plan: 'gratuit' }, 'compta'), extension: P({ plan: 'extension' }, 'dashboard'), pro: P({ plan: 'pro' }, 'compta'), solo: P({ plan: 'solo' }, 'semaine'),
      proprio: P({ proprietaire: true, plan: 'extension' }, 'compta'), pasSu: P(null, 'compta'), ancien: P({ plan: 'gratuit', finAncien: '2026-12-01T00:00:00Z' }, 'compta'), attente: P(undefined, 'compta'), ventes: P({ plan: 'gratuit' }, 'ventes') };
    dit(sansPorte.length === 0 && (PC.ECRANS_COMPTA || []).length >= 3 && cas.gratuit === 'ferme' && cas.extension === 'ferme' && cas.pro === 'ouvert' && cas.solo === 'ouvert' && cas.proprio === 'ouvert' && cas.pasSu === 'ouvert' && cas.ancien === 'ouvert' && cas.attente === 'attente' && cas.ventes === 'ouvert',
      'C6 écrans d’argent non montés au Gratuit et à 9,99 € (PorteArgent sur chaque rendu) ; ouverts à 19,99 €, ancien solo, propriétaire, « pas su »', JSON.stringify({ sansPorte, cas }));
  }
  console.log(`${ko === 0 ? '✅' : '❌'} audit-offres-finales : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko === 0 ? 0 : 1);
})();
