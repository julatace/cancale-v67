#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  audit-ia-offre-unique — UNE SEULE RÈGLE D'OFFRE POUR L'IA (23 déc. 2026, intégration des branches IA)
//  La porte est `iaPermise` (api/_lib/plan-regle.js, lue dans `OFFRE_MINIMALE.ia`) ; tout le reste en DÉRIVE :
//    · l'app : `iaPermiseParOffre` (src/iaNavigateur.js) = la porte que pose `iaOuverte` (src/abonnement/porteIa.js) :
//      le plan COURANT (planVentes ← réponse du serveur), et l'abonné d'avant sans plan par `planIaDe` ;
//    · le serveur : `droitsDuPlan(plan).ia`, `droitsIa` (IA en ligne, api/_lib/ia-en-ligne.js) ;
//    · « Publier tout seul » : `publierSeulDansOffre` (src/publier/publierSeul.js).
//  Grille du 22 déc. : FERMÉE au Gratuit, à 9,99 € (`extension`) et à « pas su » ; OUVERTE à 19,99 € (`pro`), 24,99 €
//  (`illimite`), à l'ancien `solo` (abonnés d'avant jamais bridés) et au propriétaire.
//  Et l'IA EN LIGNE reste fermée aux clients tant que le banc n'a pas dit « PRÊT » (`iaOuverteDe`, ia-banc-prod).
//  Ce banc EXÉCUTE les vrais modules (import ESM), puis vérifie qu'aucune autre liste d'offres IA n'existe dans src/ et api/.
//  `--racine <dossier>` : jouer sur un autre arbre. `--mutations` : chaque garde affaiblie doit rendre le banc rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const { pathToFileURL } = require('url');

const args = process.argv.slice(2);
const iR = args.indexOf('--racine');
const RACINE = iR >= 0 ? path.resolve(args[iR + 1]) : path.resolve(__dirname, '..');
const MUTER = args.includes('--mutations');

const MUTATIONS = [
  ['9,99 € ouvert à l’IA', 'api/_lib/plan-regle.js', '  ia: PLAN_PRO,', '  ia: PLAN_EXTENSION,'],
  ['« pas su » ouvert', 'api/_lib/plan-regle.js', "(typeof plan === 'string' && RANG_OFFRE[plan] != null && offreOuvre(plan, 'ia'))", "offreOuvre(plan, 'ia')"],
  ['propriétaire fermé', 'api/_lib/plan-regle.js', 'export const iaPermise = (plan) => plan === PLAN_PROPRIETAIRE || ', 'export const iaPermise = (plan) => '],
  ['abonné d’avant (ancien solo) fermé', 'api/_lib/plan-regle.js', "  if (x.planRaison === 'cgv-anterieures') return PLAN_SOLO;\n", ''],
  ['planIaDe lit le plan avant le propriétaire', 'api/_lib/plan-regle.js', '  if (x.proprietaire === true) return PLAN_PROPRIETAIRE;\n', ''],
  // (« droitsIa sans iaPermise » serait une mutation ÉQUIVALENTE : IA_EN_LIGNE n'a de quantités que pour 19,99 et 24,99 €.)
  ['ancien solo avec crédits d’IA en ligne', 'api/_lib/plan-regle.js', "Object.prototype.hasOwnProperty.call(IA_EN_LIGNE, plan) ? IA_EN_LIGNE[plan] : null);", "(IA_EN_LIGNE[plan] || IA_EN_LIGNE[PLAN_PRO])) : null;"],
  ['propriétaire sans crédits', 'api/_lib/plan-regle.js', '  const D = plan === PLAN_PROPRIETAIRE ? IA_EN_LIGNE[PLAN_PRO] : (', '  const D = plan === PLAN_PROPRIETAIRE ? null : ('],
  ['droitsIa sans paiement', 'api/_lib/plan-regle.js', 'abonnementPaye(abonnement.statut, abonnement.fin_periode, maintenant) ? lu : null', 'lu'],
  ['droitsDuPlan hors de la porte', 'api/_lib/plan-regle.js', 'ia: iaPermise(plan),', "ia: offreOuvre(plan, 'ia'),"],
  ['Publier tout seul sur sa propre liste', 'src/publier/publierSeul.js', '  return iaPermise(plan) ? Object.freeze({ ok: true, raison: null })', "  return plan !== 'gratuit' ? Object.freeze({ ok: true, raison: null })"],
  ['porte du palier payant retirée', 'api/_lib/ia-en-ligne.js', '      if (!palierPayantConfirme(deps.palier)) return repondre(res, 503, PAS_PRETE);', ''],
  ['porte du banc PRÊT retirée', 'api/_lib/ia-en-ligne.js', '      if (!iaOuverteDe(v, deps.modele || MODELE_DEFAUT)) return repondre(res, 503, PAS_PRETE);\n', ''],
  ['route : propriétaire oublié', 'api/_lib/ia-en-ligne.js', 'droitsIa({ abonnement: ab, maintenant, proprietaire: await proprietaireDe(deps, u.id) })', 'droitsIa({ abonnement: ab, maintenant })'],
  ['app : « pas su » ouvert', 'src/abonnement/porteIa.js', "    if (iaPermise(r && r.plan)) return true;", "    if (!r || r.plan == null || iaPermise(r.plan)) return true;"],
  ['app : abonné d’avant fermé', 'src/abonnement/porteIa.js', "    return !!x && typeof x === 'object' && x.ok !== false && x.plan == null && x.proprietaire !== true && iaPermise(planIaDe(x));", '    return false;'],
  ['app : porte pas posée ⇒ ouverte', 'src/iaNavigateur.js', 'let _porteIA = () => false;', 'let _porteIA = () => true;'],
  ['app : porte ignorée', 'src/iaNavigateur.js', 'export const iaPermiseParOffre = () => { try { return _porteIA() === true; } catch (_) { return false; } };', 'export const iaPermiseParOffre = () => true;'],
  ['app : porte non posée par porteIa', 'src/abonnement/porteIa.js', 'poserPorteIA(iaOuverte);', ''],
];

const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/(^|[^:'"`\\])\/\/.*$/, '$1')).join('\n');
function lister(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const n of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, n.name);
    if (n.isDirectory()) { if (n.name !== 'i18n' && n.name !== 'node_modules') lister(p, acc); }
    else if (/\.(js|jsx|mjs|cjs)$/.test(n.name)) acc.push(p);
  }
  return acc;
}
// Les fichiers que le banc exécute ou lit (src/ entier : les modules s'importent entre eux), copiés pour chaque mutation.
const COPIES = ['api', 'src', 'package.json'];
function copierArbre(src) {
  const dst = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-ia-offre-unique-'));
  for (const r of COPIES) {
    const a = path.join(src, r), b = path.join(dst, r);
    if (!fs.existsSync(a)) continue;
    fs.mkdirSync(path.dirname(b), { recursive: true });
    fs.cpSync(a, b, { recursive: true });
  }
  return dst;
}

async function jouer(racine) {
  const ko = [];
  const ok = (cond, quoi) => { if (!cond) ko.push(quoi); };
  const f = (r) => path.join(racine, r);
  const url = (r) => pathToFileURL(f(r)).href + '?t=' + Date.now() + Math.random();
  globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
  let R, PS, ia, abo;
  try {
    R = await import(url('api/_lib/plan-regle.js'));
    PS = await import(url('src/publier/publierSeul.js'));
  } catch (e) { return ['import impossible : ' + e.message]; }
  if (typeof R.iaPermise !== 'function' || typeof R.planIaDe !== 'function' || typeof R.droitsIa !== 'function') return ['règle absente (iaPermise / planIaDe / droitsIa)'];

  // 1. LA GRILLE, exécutée.
  const grille = [['gratuit', false], ['extension', false], ['pro', true], ['illimite', true], ['solo', true], [R.PLAN_PROPRIETAIRE, true],
    [null, false], [undefined, false], ['', false], ['inconnu', false], ['__proto__', false], ['constructor', false]];
  for (const [p, attendu] of grille) {
    ok(R.iaPermise(p) === attendu, `iaPermise(${JSON.stringify(p)}) doit valoir ${attendu}`);
    if (p !== undefined) ok(R.droitsDuPlan(p).ia === attendu, `droitsDuPlan(${JSON.stringify(p)}).ia doit valoir ${attendu} (dérivé de iaPermise)`);
  }
  ok(JSON.stringify([...R.PLANS_SANS_IA].sort()) === JSON.stringify(['extension', 'gratuit']), 'PLANS_SANS_IA = gratuit, extension');

  // 2. LE PLAN de l'IA d'après la réponse du serveur.
  const pi = (x) => R.iaPermise(R.planIaDe(x));
  ok(pi({ proprietaire: true, plan: 'extension' }) === true, 'propriétaire : ouverte même si un plan sans IA est lu');
  ok(pi({ plan: null, planRaison: 'cgv-anterieures' }) === true, 'abonné d’avant (plan laissé vide pour n’être jamais bridé) : ouverte');
  for (const r of ['sans-abonnement', 'stripe-muet', 'illisible', 'prix-inconnu', 'articles', null]) ok(pi({ plan: null, planRaison: r }) === false, `plan vide, raison ${r} : fermée (pas su)`);
  ok(pi(null) === false && pi(undefined) === false && pi('pro') === false, 'réponse illisible : fermée');
  ok(pi({ plan: 'pro' }) === true && pi({ plan: 'illimite' }) === true && pi({ plan: 'extension' }) === false && pi({ plan: 'gratuit' }) === false, 'plans lus : 19,99/24,99 ouverts, 9,99/gratuit fermés');
  ok(pi({ plan: 'extension', proprietaire: 'oui' }) === false, 'propriétaire : seulement `true` (jamais une chaîne)');

  // 3. L'IA EN LIGNE (droitsIa) : la même porte, et seulement un abonnement PAYÉ en cours.
  const T = Date.parse('2026-12-23T12:00:00Z'), fin = '2027-01-23T00:00:00Z', passe = '2026-12-01T00:00:00Z';
  const d = (plan, statut = 'active', fp = fin, proprietaire = false) => R.droitsIa({ abonnement: plan === undefined ? null : { plan, statut, fin_periode: fp }, maintenant: T, proprietaire });
  ok(d('pro').annonces > 0 && d('pro').reponses > 0, 'IA en ligne : 19,99 € payé ⇒ crédits');
  ok(d('illimite').annonces > 0, 'IA en ligne : 24,99 € payé ⇒ crédits');
  ok(d('solo').annonces === 0 && d('solo').reponses === 0, 'IA en ligne : ancien solo payé ⇒ 0 (il garde l’IA du navigateur, pas un service qui coûte)');
  // (23 déc., Julien) 9,99 € PAYÉ : 10 annonces offertes, 0 réponse ; jamais pendant l'essai (aucun abonnement payé) ni résilié.
  ok(d('extension').annonces === 20 && d('extension').reponses === 0 && d('extension').offertes === true && d('extension', 'trialing').annonces === 0 && d('extension', 'active', passe).annonces === 0, 'IA en ligne : 9,99 € payé ⇒ 20 annonces offertes, 0 réponse ; essai ou fini ⇒ 0');
  ok(d('gratuit').annonces === 0, 'IA en ligne : gratuit ⇒ 0');
  ok(d('pro', 'trialing').annonces === 0, 'IA en ligne : essai (trialing) ⇒ 0 (rien payé)');
  ok(d('pro', 'past_due').annonces === 0, 'IA en ligne : impayé ⇒ 0');
  ok(d('pro', 'active', passe).annonces === 0, 'IA en ligne : période finie ⇒ 0');
  ok(d(undefined).annonces === 0 && d(null).annonces === 0, 'IA en ligne : pas de ligne / plan vide ⇒ 0 (pas su)');
  ok(d('__proto__').annonces === 0 && d('constructor').annonces === 0, 'IA en ligne : un plan au nom d’une propriété d’objet ⇒ 0');
  ok(d(undefined, 'active', fin, true).annonces > 0, 'IA en ligne : propriétaire ⇒ ouverte');
  ok(d('pro', 'active', fin, 'oui').plan !== R.PLAN_PROPRIETAIRE, 'IA en ligne : propriétaire seulement si `true`');

  // 4. Publier tout seul : la même porte.
  const o = (x) => PS.publierSeulDansOffre({ ok: true, ...x }).ok;
  ok(o({ plan: 'pro' }) && o({ plan: 'illimite' }) && o({ plan: 'solo' }) && o({ plan: null, proprietaire: true }) && o({ plan: null, planRaison: 'cgv-anterieures' }), 'Publier tout seul : ouvert là où l’IA l’est');
  ok(!o({ plan: 'extension' }) && !o({ plan: 'gratuit' }) && !o({ plan: null }) && !PS.publierSeulDansOffre(null).ok, 'Publier tout seul : fermé à 9,99 €, au gratuit, à « pas su »');

  // 5. L'app : la porte posée par src/abonnement/porteIa.js (plan COURANT de planVentes ← réponse du serveur), fermée sans elle.
  try {
    ia = await import(pathToFileURL(f('src/iaNavigateur.js')).href);
    const faux = { LanguageModel: { create: async () => ({ prompt: async () => '{}', destroy() {} }), availability: async () => 'available' } };
    ok(ia.apiModele(faux) === null && ia.iaPermiseParOffre() === false, 'app : porte pas encore posée ⇒ fermée');
    await import(pathToFileURL(f('src/abonnement/porteIa.js')).href);
    abo = await import(pathToFileURL(f('src/abonnement/etatAbonnement.js')).href);
    ok(ia.iaPermiseParOffre() === false, 'app : porte posée, aucune réponse du serveur ⇒ fermée (pas su)');
    // (une réponse illisible ne change pas la dernière règle sûre de planVentes : elle n'est donc pas rejouée après un plan lu)
    const cas = [[{ plan: null, planRaison: 'sans-abonnement', acces: true }, false], [{ plan: 'pro', acces: true, statut: 'active' }, true],
      [{ plan: 'extension', acces: true, statut: 'active' }, false], [{ plan: 'illimite', acces: true, statut: 'active' }, true],
      [{ plan: 'gratuit', acces: true }, false], [{ plan: 'solo', acces: true, statut: 'active' }, true],
      [{ plan: 'extension', proprietaire: true, acces: true }, true], [{ plan: null, planRaison: 'cgv-anterieures', acces: true, statut: 'active' }, true],
      [{ plan: null, planRaison: 'stripe-muet', acces: true }, false]];
    for (const [x, attendu] of cas) {
      abo.publierAbonnement(x);
      ok((ia.apiModele(faux) === faux.LanguageModel) === attendu, `app, réponse ${JSON.stringify(x)} : IA ${attendu ? 'ouverte' : 'fermée'}`);
      ok(ia.iaPermiseParOffre() === attendu, `app, iaPermiseParOffre après ${JSON.stringify(x)} = ${attendu}`);
    }
  } catch (e) { ko.push('app : import impossible : ' + e.message); }

  // 6. Aucune AUTRE liste ou vérification d'offre IA dans src/ et api/ (hors la règle elle-même et ses quantités).
  const permis = new Set(['api/_lib/plan-regle.js', 'api/_lib/plan-offres.js']);
  for (const fic of [...lister(f('src')), ...lister(f('api'))]) {
    const rel = path.relative(racine, fic).split(path.sep).join('/');
    if (permis.has(rel)) continue;
    const t = sansCommentaires(fs.readFileSync(fic, 'utf8'));
    ok(!/\bplanToutVrm\b/.test(t), `${rel} : planToutVrm (une autre liste d'offres) — utiliser iaPermise`);
    ok(!/\bIA_EN_LIGNE\s*\[/.test(t), `${rel} : lit IA_EN_LIGNE[plan] (une autre porte) — utiliser droitsIa`);
    ok(!/offreOuvre\([^)]*['"]ia['"]\)/.test(t), `${rel} : offreOuvre(…, 'ia') hors de la règle — utiliser iaPermise`);
    ok(!/PLANS_SANS_IA\s*\.\s*(includes|indexOf)\(/.test(t), `${rel} : PLANS_SANS_IA.includes (une autre porte) — utiliser iaPermise`);
  }
  // 7. La route de l'IA en ligne : la porte du banc « PRÊT » d'abord, puis les droits (avec le propriétaire du serveur).
  const route = sansCommentaires(fs.readFileSync(f('api/_lib/ia-en-ligne.js'), 'utf8'));
  // (23 déc., ia-verif) DEUX portes avant toute demande : le palier payant ET le verdict PRÊT. Chercher « le premier PAS_PRETE »
  // ne voyait plus le verdict depuis l'ajout du palier (la mutation « porte du banc PRÊT retirée » survivait) : chacune est cherchée.
  const iD = route.indexOf('const d = lireDemande(corps)');
  const iV = route.search(/if \(!iaOuverteDe\(v, deps\.modele \|\| MODELE_DEFAUT\)\) return repondre\(res, 503, PAS_PRETE\)/);
  const iPal = route.search(/if \(!palierPayantConfirme\(deps\.palier\)\) return repondre\(res, 503, PAS_PRETE\)/);
  const iA = route.indexOf("if (action !== 'demande')");
  ok(iV > iA && iA > 0 && iD > iV, 'route : la porte du banc PRÊT (verdict) passe avant toute demande');
  ok(iPal > iA && iD > iPal, 'route : la porte du palier payant passe avant toute demande');
  ok((route.match(/droitsIa\(\{ abonnement: ab, maintenant, proprietaire:/g) || []).length === 2, 'route : droitsIa reçoit le propriétaire lu par le serveur (état et demande)');
  return ko;
}

(async () => {
  const ko = await jouer(RACINE);
  if (ko.length) console.log('ROUGE audit-ia-offre-unique :\n  - ' + ko.join('\n  - '));
  else console.log('VERT audit-ia-offre-unique : une seule porte (iaPermise) ; 9,99 €, gratuit et « pas su » fermés ; 19,99 €, 24,99 €, ancien solo, propriétaire ouverts ; IA en ligne derrière « PRÊT », sans crédit pour l’ancien solo.');
  if (!MUTER) process.exit(ko.length ? 1 : 0);
  if (ko.length) process.exit(1);
  let vivantes = 0;
  for (const [nom, rel, avant, apres] of MUTATIONS) {
    const arbre = copierArbre(RACINE);
    try {
      const fic = path.join(arbre, rel);
      const t = fs.readFileSync(fic, 'utf8');
      if (!t.includes(avant)) { console.log(`  mutation « ${nom} » : texte introuvable (banc à mettre à jour)`); vivantes++; continue; }
      fs.writeFileSync(fic, t.replace(avant, apres));
      const r = await jouer(arbre);
      console.log(`  mutation « ${nom} » : ${r.length ? 'tuée (' + r[0] + ')' : 'VIVANTE'}`);
      if (!r.length) vivantes++;
    } finally { fs.rmSync(arbre, { recursive: true, force: true }); }
  }
  console.log(vivantes ? `ROUGE : ${vivantes} mutation(s) vivante(s)` : `VERT : ${MUTATIONS.length}/${MUTATIONS.length} mutations tuées`);
  process.exit(vivantes ? 1 : 0);
})();
