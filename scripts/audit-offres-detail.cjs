#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
// AUDIT : LE DÉTAIL DES OFFRES (23 déc. 2026)
//   node scripts/audit-offres-detail.cjs            (les contrôles)
//   node scripts/audit-offres-detail.cjs --prouve   (chaque règle réaffaiblie dans une COPIE ⇒ ROUGE)
// ════════════════════════════════════════════════════════════════════════════
// Julien (23 déc.) : « tu peux pas mettre Kops dans les propositions. "Extension", ça veut rien dire. Tu peux mettre
// automatisation, mais absolument tout… un détail énorme. Après, tu fais un comparatif… Mais tu mets pas Kops en option. »
//   A1 chaque ligne du comparatif (src/abonnement/catalogueOffres.js) a un droit et une décision SERVEUR, et la case
//      affichée = ce que le serveur décide, offre par offre (decisionGeste de la route `permis`, offreOuvre, droitsDuPlan,
//      decisionCompte, plateformeDansOffre) : aucune ligne promise sans droit, aucune case « compris » où le serveur refuse ;
//   A2 chaque automatisme Vinted RÉELLEMENT livré (src/automatisations/cles.js) est nommé par une ligne ; aucune ligne ne
//      cite un automatisme qui n'existe pas ;
//   A3 aucune ligne, aucune carte, aucun groupe ne s'appelle « Kops » ni « Extension » (5 langues) ; Kops n'apparaît
//      qu'en EXEMPLE sous la ligne des bots d'achat, avec au moins un autre bot ;
//   A4 chaque ligne des cartes (offresInclus.js `inclusDe`) a son droit (`DROIT_DES_LIGNES`) et ce droit est vrai à
//      l'offre qui la montre (« sans … » : faux) ;
//   A5 une ligne = une phrase courte (≤ 8 mots, français) ; les textes existent dans les 5 langues, mêmes {variables} ;
//   A6 /tarifs et Paramètres → Abonnement montrent le comparatif commun ; plus de tableau à ligne « Kops ».
// Aucune donnée réelle (dépôt PUBLIC).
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
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d !== undefined && !c ? ' — ' + String(d).slice(0, 400) : '')); };
const lire = (rel) => { try { return fs.readFileSync(path.join(RACINE, rel), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];

const MUTATIONS = [
  ['une ligne d’automatisme promise au Gratuit (baisse lue comme une republication sous quota)', 'src/abonnement/catalogueOffres.js', "L('baisse', 'annonces', 'automatismes',", "L('baisse', 'annonces', 'republier',"],
  ['Starter : une coche pleine sur un automatisme fermé sur eBay', 'src/abonnement/catalogueOffres.js', "=== true ? true : Object.freeze({ siteSeul: 'vinted' })", "=== true ? true : true"],
  ['Gratuit : la durée des ventes gardées fausse', 'src/abonnement/catalogueOffres.js', '{ recentes: JOURS_VENTE_RECENTE }', '{ recentes: 90 }'],
  ['les e-mails promis au Gratuit', 'src/abonnement/catalogueOffres.js', "emails: (p) => droitsEmails(p).emails === true,", "emails: (p) => true,"],
  ['les automatismes eBay promis dès 9,99 €', 'src/abonnement/catalogueOffres.js', "droitsDuPlan(p).automatismes === true && droitsDuPlan(p, 'ebay').automatismes === true", "droitsDuPlan(p).automatismes === true"],
  ['« À distance » : une coche pleine à Starter', 'src/abonnement/catalogueOffres.js', "'adistance') ? true : Object.freeze({ siteSeul: 'vinted' })", "'adistance') ? true : true"],
  ['une fonction de la règle retirée du comparatif (e-mails)', 'src/abonnement/catalogueOffres.js', "  L('emails', 'suivi', 'emails', { emails: true }),", ''],
  ['les bots d’achat affichés dès 9,99 €', 'src/abonnement/catalogueOffres.js', "bots: (p) => droitsDuPlan(p).kops === true,", "bots: (p) => droitsDuPlan(p).automatismes === true,"],
  ['une case « compris » sans décision serveur (ligne sans `serveur`)', 'src/abonnement/catalogueOffres.js', "L('fiche', 'crm', 'crm', { offre: 'crm' }),", "L('fiche', 'crm', 'crm', {}),"],
  ['un automatisme livré absent du détail (évaluation 5 étoiles)', 'src/abonnement/catalogueOffres.js', "autos: ['av_msg_evaluation', 'av_eval5']", "autos: ['av_msg_evaluation']"],
  ['une ligne cite un automatisme inexistant', 'src/abonnement/catalogueOffres.js', "autos: ['stock_auto']", "autos: ['stock_magique']"],
  ['« Kops » redevient le nom d’une ligne (fr)', 'src/i18n/langues/fr/offresDetail.js', '"od.l.botsLecture": "Lire tes achats depuis tes bots d’achat",', '"od.l.botsLecture": "Kops",'],
  ['« L’extension » redevient le nom d’une ligne de carte (it)', 'src/i18n/langues/it-accueil.js', '"offres.inclus.automatisations": "Automazioni Vinted, senza quota",', '"offres.inclus.automatisations": "L’estensione, senza quota",'],
  ['Kops seul en exemple sous les bots', 'src/abonnement/catalogueOffres.js', "export const NOMS_BOTS_ACHAT = Object.freeze(['Kops', 'Souk']);", "export const NOMS_BOTS_ACHAT = Object.freeze(['Kops']);"],
  ['la carte 9,99 € promet les bots d’achat', 'src/abonnement/offresInclus.js', "    ['offres.inclus.tonNumero', {}],", "    ['offres.inclus.tonNumero', {}],\n    ['offres.inclus.bots', {}],"],
  ['la compta ouverte à 9,99 € côté serveur alors que la carte dit « dès 19,99 € »', 'api/_lib/plan-regle.js', "  compta: PLAN_PRO,", "  compta: PLAN_EXTENSION,"],
  ['une ligne de carte sans droit', 'src/abonnement/offresInclus.js', "'offres.inclus.crm': 'crm',", ''],
  ['une ligne trop longue (> 8 mots)', 'src/i18n/langues/fr/offresDetail.js', '"od.l.stock": "Remettre en ligne un article en plusieurs exemplaires",', '"od.l.stock": "Remettre en ligne un article en plusieurs exemplaires après chaque vente",'],
  ['un texte manquant en allemand', 'src/i18n/langues/de/offresDetail.js', '  "od.l.fiche": "Ein Profil pro eBay-Käufer",\n', ''],
  ['/tarifs revient à son tableau sans le comparatif', 'src/tarifs/Tarifs.jsx', '<ComparatifOffres titre={false}/>', '<div data-comparaison=""/>'],
];

if (process.argv.includes('--prouve')) {
  let attrapees = 0;
  for (const [nom, fichier, avant, apres] of MUTATIONS) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'offres-detail-'));
    for (const d of ['api/_lib', 'src/abonnement', 'src/automatisations', 'src/i18n/langues', 'src/tarifs']) fs.cpSync(path.join(RACINE_DEPOT, d), path.join(t, d), { recursive: true });
    fs.copyFileSync(path.join(RACINE_DEPOT, 'package.json'), path.join(t, 'package.json'));
    const f = path.join(t, fichier);
    const src = fs.readFileSync(f, 'utf8');
    if (!src.includes(avant)) { console.log(`❌ mutation « ${nom} » : le texte visé n'existe plus dans ${fichier}`); ko++; fs.rmSync(t, { recursive: true, force: true }); continue; }
    fs.writeFileSync(f, src.replace(avant, apres));
    let rouge = false;
    try { execFileSync(process.execPath, [path.join(RACINE_DEPOT, 'scripts', 'audit-offres-detail.cjs')], { env: { ...process.env, AUDIT_RACINE: t }, stdio: 'pipe' }); } catch (_) { rouge = true; }
    console.log((rouge ? '✅ ' : '❌ ') + `mutation « ${nom} » ⇒ ${rouge ? 'ROUGE (attrapée)' : 'vert (PAS attrapée)'}`);
    if (rouge) attrapees++;
    fs.rmSync(t, { recursive: true, force: true });
  }
  console.log(`${attrapees === MUTATIONS.length ? '✅' : '❌'} audit-offres-detail --prouve : ${attrapees}/${MUTATIONS.length} mutations attrapées`);
  process.exit(attrapees === MUTATIONS.length && ko === 0 ? 0 : 1);
}

const imp = (rel) => import(pathToFileURL(path.join(RACINE, rel)).href);
// Un dictionnaire de langue (export default { … }) lu sans l'exécuter dans l'app.
async function dico(rel) { try { return (await imp(rel)).default || {}; } catch (_) { return null; } }

(async () => {
  let C, R, I, A, G;
  try { C = await imp('src/abonnement/catalogueOffres.js'); R = await imp('api/_lib/plan-regle.js'); I = await imp('src/abonnement/offresInclus.js'); A = await imp('src/automatisations/cles.js'); G = await imp('api/_lib/gratuits-legers.js'); }
  catch (e) { dit(false, 'A0 les modules se chargent', e.message); console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(1); }
  const OFFRES = C.OFFRES_VENDUES;
  const forme = (v) => C.formeValeur(v);

  // ── A1 : chaque case = la décision du serveur ─────────────────────────────
  // (1er janv.) La durée des ventes que le serveur GARDE à ce plan, lue en la jouant (famillePermise de gratuits-legers.js), jamais recopiée.
  const recentesDe = (plan) => {
    const T = Date.parse('2026-12-31T12:00:00Z'), ok = (j) => G.famillePermise(plan, 'vente', { payload: { transaction: { status_updated_at: new Date(T - j * 864e5 + 6e4).toISOString() } } }, T);
    let n = 0; while (n < 400 && ok(n + 1)) n++; return n > 0 && n < 400 ? `recentes:${n}` : null;
  };
  const verdict = (l, plan) => {
    const s = l.serveur || {};
    if (s.sorte) {
      const d = R.decisionGeste(R.regleVentes({ plan }), 'vinted', s.sorte, { cle: s.cle || null });
      if (!d.ok) return 'non';
      // (1er janv.) 9,99 € : automatismes ouverts sur Vinted, fermés sur eBay — la case doit le DIRE (« Vinted »), comme la carte.
      if (l.droit === 'automatismes' && R.droitsDuPlan(plan, 'ebay').automatismes !== true) return 'site:vinted';
      if (d.quota) { const q = R.QUOTAS_GRATUIT[d.quota]; return `quota:${q.plafond}/${q.periode}`; }
      return 'oui';
    }
    if (s.iaEnLigne) return R.iaEnLigneDuPlan(plan) ? 'oui' : 'non';   // (23 déc.) la porte de la route (droitsIa : iaPermise ou iaOfferte)
    // (1er janv. 2027) Les lignes ajoutées : e-mails (`droitsEmails`, la route email-rattacher), automatismes eBay (`decisionEbayPlan`, la route
    // eBay), « À distance » (la portée de l'app par site ET la famille 'commande' que la route lignes-geste accepte).
    if (s.emails) return R.droitsEmails(plan).emails === true ? 'oui' : 'non';
    if (s.autosEbay) return R.ACTIONS_EBAY_AUTOMATISMES.every((a) => R.decisionEbayPlan(R.regleVentes({ plan, plateformeSolo: 'ebay' }), a).ok) ? 'oui' : 'non';
    if (s.distance) { const ou = (x) => R.ecranAppOuvert(R.porteeApp(plan, x), 'adistance'); return !ou('vinted') || (G.FAMILLES_PLAN[plan] && !G.famillePermise(plan, 'commande')) ? 'non' : ou('ebay') ? 'oui' : 'site:vinted'; }
    if (s.offre) return (s.offre === 'ia' ? R.iaPermise(plan) : R.offreOuvre(plan, s.offre)) ? 'oui' : 'non';
    // (26 déc.) 9,99 € Vinted : le détail se lit dans l'extension (portée `porteeApp`) ; rédiger : les annonces de test du mois.
    if (s.detail) return R.droitsDuPlan(plan).detailApp === true ? 'oui' : R.droitsDuPlan(plan).historique === true && R.porteeApp(plan, 'vinted') === 'extension' ? 'extension' : s.recentes && recentesDe(plan) || 'non';
    if (s.iaAnnonce) return R.iaPermise(plan) ? 'oui' : R.iaOfferte(plan) ? `test:${R.iaEnLigneDuPlan(plan).annonces}` : 'non';
    if (s.droit) return R.droitsDuPlan(plan)[s.droit] === true ? 'oui' : 'non';
    if (s.comptes) { const max = R.droitsDuPlan(plan).comptesVinted; return max == null ? (R.decisionCompte(plan, 999) === 'ok' ? 'comptes:illimite' : '?') : (R.decisionCompte(plan, max) === 'ok' && R.decisionCompte(plan, max + 1) === 'comptes' ? `comptes:${max}` : '?'); }
    if (s.plateformes) { const v = R.plateformeDansOffre(plan, 'vinted'), e = R.plateformeDansOffre({ plan, plateforme: 'ebay' }, 'ebay'); return !v ? '?' : R.LIMITES_OFFRES[plan].plateformes === 'toutes' ? (R.plateformeDansOffre(plan, 'ebay') ? 'plateformes:toutes' : '?') : e && R.PLANS_UNE_PLATEFORME.includes(plan) ? 'plateformes:une' : !R.plateformeDansOffre(plan, 'ebay') ? 'plateformes:vinted' : '?'; }
    return null;
  };
  const sansServeur = [], ecarts = [];
  for (const l of C.LIGNES_OFFRES) {
    if (!C.DROITS[l.droit]) { sansServeur.push(l.id + ' (droit inconnu ' + l.droit + ')'); continue; }
    for (const p of OFFRES) {
      const v = verdict(l, p);
      if (v == null) { sansServeur.push(l.id); break; }
      let aff = forme(C.valeurOffre(l, p));
      if (aff.startsWith('ia:')) aff = 'oui';   // l'IA en ligne : la porte est l'IA ; les quantités viennent d'IA_EN_LIGNE (vérifiées dessous)
      if (aff !== v) ecarts.push(`${l.id}/${p} : affiché ${aff}, serveur ${v}`);
    }
  }
  dit(C.LIGNES_OFFRES.length >= 40 && sansServeur.length === 0, `A1a ${C.LIGNES_OFFRES.length} lignes, chacune avec un droit et une décision serveur`, sansServeur.join(', '));
  dit(ecarts.length === 0, `A1b chaque case du comparatif = la décision du serveur (${C.LIGNES_OFFRES.length * OFFRES.length} cases)`, ecarts.slice(0, 8).join(' | '));
  const iaL = C.LIGNES_OFFRES.find((l) => l.id === 'iaEnLigne');
  dit(iaL && OFFRES.every((p) => { const v = C.valeurOffre(iaL, p); const q = R.IA_EN_LIGNE[p]; return R.iaEnLigneDuPlan(p) ? (v && q && v.annonces === q.annonces && v.reponses === q.reponses) : v === false; }) && C.valeurOffre(iaL, 'extension') && C.valeurOffre(iaL, 'extension').annonces === 10 && C.valeurOffre(iaL, 'extension').reponses === 0 && C.valeurOffre(iaL, 'gratuit') === false, 'A1c l’IA en ligne : les quantités affichées = IA_EN_LIGNE, rien sans sa porte (9,99 € : 10 annonces offertes, 0 réponse)');
  const ids = C.LIGNES_OFFRES.map((l) => l.id);
  dit(new Set(ids).size === ids.length && C.LIGNES_OFFRES.every((l) => C.GROUPES_OFFRES.includes(l.groupe)) && C.GROUPES_OFFRES.every((g) => C.lignesDuGroupe(g).length > 0), 'A1d identifiants uniques, chaque ligne dans un groupe, aucun groupe vide');

  // ── A2 : les automatismes livrés ───────────────────────────────────────────
  const citees = new Set(C.LIGNES_OFFRES.flatMap((l) => l.autos));
  const vinted = A.CLES_AUTO.filter((a) => a.sites.includes('vinted')).map((a) => a.cle);
  const manquent = vinted.filter((k) => !citees.has(k));
  // (1er janv. 2027) ceux d'eBay aussi : ils se paient dès 19,99 € et n'étaient dits nulle part.
  const ebayNonDits = A.CLES_AUTO.filter((a) => a.sites.includes('ebay')).map((a) => a.cle).filter((k) => !citees.has(k));
  dit(ebayNonDits.length === 0, 'A2c chacun des automatismes eBay livrés est dans le détail', ebayNonDits.join(', '));
  // Chaque fonction de la règle (`OFFRE_MINIMALE`) est dite par une ligne, ou nommée ici avec sa raison : jamais un oubli muet.
  const PAS_DITES = { calculs: 'dit par la ligne « totaux »', messagerieIaEbay: 'dit par « iaReponse »', plusieursPlateformes: 'dit par le groupe « sites »', leboncoin: 'pas ouvert', vestiaire: 'pas ouvert' };
  const ditesPar = (f) => C.LIGNES_OFFRES.some((l) => l.droit === f || l.id === f || (l.serveur && (l.serveur.offre === f || l.serveur.droit === f)));
  const muettes = Object.keys(R.OFFRE_MINIMALE).filter((f) => !ditesPar(f) && !PAS_DITES[f]);
  dit(muettes.length === 0, `A2d chacune des ${Object.keys(R.OFFRE_MINIMALE).length} fonctions de la règle est dite au comparatif (ou sa raison est écrite)`, muettes.join(', '));
  const inconnues = [...citees].filter((k) => !A.cleAutoValide(k));
  dit(manquent.length === 0, `A2a chacun des ${vinted.length} automatismes Vinted livrés est dans le détail`, manquent.join(', '));
  dit(inconnues.length === 0, 'A2b aucune ligne ne cite un automatisme inexistant', inconnues.join(', '));

  // ── A3 / A5 : les textes ───────────────────────────────────────────────────
  const D = {}; for (const L of LANGUES) D[L] = await dico(`src/i18n/langues/${L}/offresDetail.js`);
  const ACC = {}; for (const L of LANGUES) ACC[L] = (await dico(`src/i18n/langues/${L}-accueil.js`)) || {};
  const valAcc = (L, k) => (k in ACC[L] ? ACC[L][k] : null);
  const nomInterdit = (t) => /\bkops\b/i.test(t) || /^\s*(l[’']\s*)?(extension|extensión|estensione|erweiterung)\b/i.test(t) || /^\s*(the|la|die)\s+(extension|extensión|erweiterung)\b/i.test(t);
  const fautes3 = [];
  for (const L of LANGUES) {
    const d = D[L] || {};
    for (const l of C.LIGNES_OFFRES) { const t = d['od.l.' + l.id]; if (typeof t === 'string' && nomInterdit(t)) fautes3.push(`${L} od.l.${l.id} « ${t} »`); }
    for (const g of C.GROUPES_OFFRES) { const t = d['od.g.' + g]; if (typeof t === 'string' && nomInterdit(t)) fautes3.push(`${L} od.g.${g}`); }
    for (const p of OFFRES) for (const [k] of I.inclusDe(p)) { const v = valAcc(L, k); const t = typeof v === 'string' ? v : v && (v.other || v.one) || ''; if (nomInterdit(t)) fautes3.push(`${L} ${k} « ${t} »`); }
    for (const p of OFFRES) { const v = valAcc(L, 'offres.nom.' + p); if (typeof v === 'string' && nomInterdit(v)) fautes3.push(`${L} offres.nom.${p} « ${v} »`); }
  }
  dit(fautes3.length === 0, 'A3a aucune ligne, carte, groupe ni nom d’offre « Kops » / « Extension » (5 langues)', fautes3.join(' | '));
  const avecNoms = C.LIGNES_OFFRES.filter((l) => l.noms);
  dit(avecNoms.length >= 1 && avecNoms.every((l) => l.droit === 'bots' && l.noms.length >= 2 && l.noms.some((n) => !/kops/i.test(n))) && C.NOMS_BOTS_ACHAT.includes('Kops'), 'A3b Kops seulement en exemple sous la ligne des bots d’achat, avec d’autres bots', JSON.stringify(avecNoms.map((l) => [l.id, l.noms])));
  const longues = C.LIGNES_OFFRES.map((l) => [l.id, (D.fr || {})['od.l.' + l.id] || '']).filter(([, t]) => !t || t.trim().split(/\s+/).length > 8);
  dit(longues.length === 0, 'A5a chaque ligne : une phrase de 8 mots au plus (fr)', longues.map(([i, t]) => `${i} « ${t} »`).join(' | '));
  const vars = (v) => JSON.stringify(String(typeof v === 'string' ? v : JSON.stringify(v)).match(/\{\w+\}/g) || []);
  const fr = D.fr || {}; const trous = [];
  for (const L of LANGUES.slice(1)) for (const k of Object.keys(fr)) { const v = (D[L] || {})[k]; if (v == null || v === '') trous.push(`${L}:${k}`); else if (vars(v) !== vars(fr[k])) trous.push(`${L}:${k} {variables}`); }
  const attendues = C.LIGNES_OFFRES.flatMap((l) => ['od.l.' + l.id, 'od.d.' + l.id]).concat(C.GROUPES_OFFRES.map((g) => 'od.g.' + g)).filter((k) => !(k in fr));
  dit(trous.length === 0 && attendues.length === 0 && D.fr, `A5b les textes du détail existent en 5 langues (${Object.keys(fr).length} clés), mêmes {variables}`, trous.concat(attendues).slice(0, 10).join(', '));

  // ── A4 : les lignes des cartes ─────────────────────────────────────────────
  const fautes4 = [];
  for (const p of OFFRES) for (const [k] of I.inclusDe(p)) {
    const dr = I.DROIT_DES_LIGNES && I.DROIT_DES_LIGNES[k];
    if (!dr) { fautes4.push(`${p} ${k} : aucun droit`); continue; }
    const neg = dr.startsWith('!'); const f = C.DROITS[neg ? dr.slice(1) : dr];
    if (!f) { fautes4.push(`${p} ${k} : droit inconnu ${dr}`); continue; }
    const v = f(p); const vrai = !!v && !(typeof v === 'object' && 'comptes' in v && v.comptes === 0);
    if (neg ? vrai : !vrai) fautes4.push(`${p} ${k} : ${dr} est ${vrai ? 'vrai' : 'faux'} au serveur`);
    const acc = valAcc('fr', k); if (acc == null) fautes4.push(`${p} ${k} : texte absent (fr-accueil)`);
  }
  dit(fautes4.length === 0, 'A4 chaque ligne des cartes a son droit, vrai à l’offre qui la montre (« sans … » : faux)', fautes4.join(' | '));

  // ── A6 : les écrans ────────────────────────────────────────────────────────
  const tf = sansCommentaires(lire('src/tarifs/Tarifs.jsx')), cf = sansCommentaires(lire('src/abonnement/ChoixForfait.jsx'));
  dit(/<ComparatifOffres\b/.test(tf) && /<ComparatifOffres\b/.test(cf) && !/offres\.cmp\.kops|\['kops',/.test(tf + cf) && !/lignesComparaison\(/.test(tf + cf), 'A6 /tarifs et Paramètres → Abonnement montrent le comparatif commun ; aucun tableau à ligne « Kops »');
  const cmp = sansCommentaires(lire('src/abonnement/ComparatifOffres.jsx'));
  dit(/valeurOffre\(/.test(cmp) && /data-valeur=\{forme\}/.test(cmp) && /illimiteOuvertAuxClients/.test(cmp), 'A6b le comparatif rend la valeur du catalogue (data-valeur) et « Bientôt » d’après la règle publique');

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
