#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT « GRATUITS LÉGERS » ET GRILLE 10 / 20 / 25 € (22 déc.)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (22 déc.) : le Gratuit n'a que ses annonces ACTUELLES (aucun historique, aucune capture de fond, lues à
// l'ouverture), aucune IA, et ses données s'effacent après 3 mois sans utilisation (écrit, ÉTEINT) ; 10 € = une
// plateforme, l'essentiel, AUCUNE IA ; 20 € = une plateforme, tout VRM ; 25 € = Vinted et eBay. Des plafonds par offre.
// Ce banc EXÉCUTE les règles (api/_lib/gratuits-legers.js, api/_lib/plan-regle.js, src/abonnement/offresApp.js,
// src/iaNavigateur.js) et lit la migration 068 :
//   G1 un Gratuit n'écrit jamais d'historique (liste des ventes, bordereaux, achats ; une vente seulement récente)
//   G2 pas de capture de fond au Gratuit : une lecture hors de la fenêtre d'ouverture est refusée (les payants : jamais)
//   G3 les droits : Gratuit sans historique, sans capture de fond, sans IA ; effacement réservé au Gratuit
//   G4 l'effacement est ÉTEINT par défaut (réglage absent ⇒ éteint, la 068 pose '0', la fonction SQL relit '1')
//   G5 un compte qui a payé (ou dont on ne sait pas) n'est jamais effacé
//   G6 9,99 € (22 déc. soir) : aucune IA (règle + porte de l'app) ; N° et achats reliés, aucun écran flouté ; (23 déc.) la compta à 19,99 € ; ni CRM ni Kops
//   G7 les plafonds par offre (écritures/heure, taille d'une ligne) ; au-delà : refus dit, jamais tronqué
//   G8 la plateforme : 20 € Vinted refusé sur eBay, 25 € accepté partout, 10 € eBay : ses gestes seulement
// `--prouve` : rouge sur origin/main (git archive) et sur chaque mutation.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execSync, spawnSync } = require('child_process');
const { pathToFileURL } = require('url');

const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); } };
const imp = (rel) => import(pathToFileURL(path.join(R, rel)).href);
const lire = (rel) => { try { return fs.readFileSync(path.join(R, rel), 'utf8'); } catch (_) { return ''; } };
const JOUR = 86400000;

async function audit() {
  let G, P, OA, IA;
  try { G = await imp('api/_lib/gratuits-legers.js'); P = await imp('api/_lib/plan-regle.js'); OA = await imp('src/abonnement/offresApp.js'); IA = await imp('src/iaNavigateur.js'); }
  catch (e) { dit(false, 'les règles se chargent', e.message); return; }
  const now = Date.parse('2026-12-22T12:00:00Z');
  const vente = (jours) => ({ payload: { transaction: { debit_processed_at: new Date(now - jours * JOUR).toISOString() } } });

  // G1
  const famG = (G.FAMILLES_PLAN && G.FAMILLES_PLAN.gratuit) || [];
  dit(Array.isArray(G.FAMILLES_HISTORIQUE) && G.FAMILLES_HISTORIQUE.length >= 3 && famG.length > 0 && !famG.some((f) => G.FAMILLES_HISTORIQUE.includes(f)),
    'G1 un Gratuit n’écrit aucune famille d’historique (liste des ventes, achats)', famG);
  dit(G.famillePermise('gratuit', 'vente', vente(3), now) === true && G.famillePermise('gratuit', 'vente', vente(45), now) === false && G.famillePermise('gratuit', 'vente', { payload: { transaction: {} } }, now) === false,
    'G1 au Gratuit, le détail d’une vente seulement si elle a moins de 30 jours (date absente ⇒ refusée)');
  // (22 déc., QA D2/D4 de main) Le BORDEREAU est une obligation d'envoi : permis à toutes les offres, Gratuit compris.
  dit(G.famillePermise('gratuit', 'ventes', {}, now) === false && G.famillePermise('gratuit', 'achats', {}, now) === false && G.famillePermise('gratuit', 'bordereau', {}, now) === true && G.famillePermise('extension', 'bordereau', {}, now) === true && G.famillePermise('extension', 'ventes', {}, now) === true,
    'G1 liste des ventes et achats : refusés au Gratuit, permis à 10 € ; le bordereau (obligation d’envoi) permis partout');

  // G2
  const f = (o) => G.decisionFenetre({ maintenant: now, ...o });
  dit(f({ plan: 'gratuit', famille: 'favoris', fenetreJusqua: now - 1 }).ok === false && f({ plan: 'gratuit', famille: 'favoris', fenetreJusqua: null }).ok === false && f({ plan: 'gratuit', famille: 'favoris', fenetreJusqua: now + 60000 }).ok === true,
    'G2 Gratuit : une lecture rangée seulement pendant la fenêtre ouverte par l’ouverture de l’app (sinon « hors-fenêtre »)');
  dit(['extension', 'pro', 'illimite'].every((p) => f({ plan: p, famille: 'favoris', fenetreJusqua: null }).ok === true) && f({ plan: 'gratuit', famille: 'coffre', fenetreJusqua: null }).ok === true,
    'G2 payants : capture de fond permise ; un geste en cours du Gratuit (coffre) n’est jamais coupé');
  dit(Number(G.FENETRE_LECTURE_MS) <= 15 * 60000 && /vrm_ouverture_noter/.test(lire('supabase/migrations/068-gratuits-legers.sql')), 'G2 la fenêtre est courte (≤ 15 min) et rangée par le serveur (068)');

  // G3
  const dG = P.droitsDuPlan('gratuit');
  dit(dG.historique === false && dG.captureFond === false && dG.ia === false && dG.effacementInactif === true, 'G3 Gratuit : ni historique, ni capture de fond, ni IA ; effacement après inactivité', dG);
  dit(['extension', 'pro', 'illimite'].every((p) => P.droitsDuPlan(p).effacementInactif === false && P.droitsDuPlan(p).historique === true), 'G3 un payant n’est jamais concerné par l’effacement');

  // G4
  dit(G.modeEffacement(undefined) === 'eteint' && G.modeEffacement('') === 'eteint' && G.modeEffacement('0') === 'eteint' && G.modeEffacement('oui') === 'eteint' && G.modeEffacement('1') === 'reel' && G.modeEffacement('simulation') === 'simulation',
    'G4 réglage absent, vide, « 0 » ou illisible ⇒ éteint ; « 1 » seul ⇒ réel');
  const sql = lire('supabase/migrations/068-gratuits-legers.sql').replace(/--.*$/gm, '');
  const corpsEff = (/function\s+(?:public\.)?vrm_effacer_gratuit[\s\S]*?\$\$([\s\S]*?)\$\$/i.exec(sql) || [])[1] || '';
  dit(/effacement_gratuits['"]?\s*,\s*'0'/.test(sql) && /effacement_gratuits/.test(corpsEff) && /<>\s*'1'|!=\s*'1'|is distinct from '1'/i.test(corpsEff),
    'G4 la 068 pose « 0 » et la fonction SQL relit elle-même le réglage (≠ « 1 » ⇒ rien n’est effacé)');

  // G5
  const base = { ligneAbonnement: null, essai: null, lancement: null, equipe: false, proprietaire: false };
  dit(G.jamaisPaye(base) === true && G.jamaisPaye({ ...base, ligneAbonnement: { statut: 'canceled' } }) === false && G.jamaisPaye({ ...base, ligneAbonnement: undefined }) === false && G.jamaisPaye({ ...base, proprietaire: true }) === false,
    'G5 « jamais payé » : une ligne d’abonnement (même résiliée) ou une lecture ratée ⇒ non');
  const vieux = now - 200 * JOUR;
  dit(G.etapeEffacement({ jamaisPaye: false, derniere: vieux, prevenuLe: now - 30 * JOUR, maintenant: now }) === null
    && G.etapeEffacement({ jamaisPaye: true, derniere: vieux, prevenuLe: null, maintenant: now }) === 'prevenir'
    && G.etapeEffacement({ jamaisPaye: true, derniere: vieux, prevenuLe: now - 15 * JOUR, maintenant: now }) === 'effacer'
    && G.etapeEffacement({ jamaisPaye: true, derniere: vieux, prevenuLe: now - 3 * JOUR, maintenant: now }) === null,
    'G5 un payant jamais effacé ; un gratuit : l’e-mail d’abord, l’effacement 14 jours après');
  dit(/jamais|abonnements/.test(corpsEff) && /numeros_gardes/.test(corpsEff), 'G5 la fonction SQL revérifie « jamais payé » et garde les numéros de rangement à part');

  // G6
  dit(P.iaPermise('gratuit') === false && P.iaPermise('extension') === false && P.iaPermise('pro') === true && P.iaPermise('illimite') === true && P.iaPermise(null) === false && P.iaPermise('proprietaire') === true,
    'G6 l’IA : ni au Gratuit ni à 9,99 € ; dès 19,99 € ; propriétaire oui ; « pas su » fermé (grille du 22 déc.)');
  const w = { LanguageModel: { create: () => ({}) } };
  dit(IA.apiModele(w, () => false) === null && IA.apiModele(w, () => true) === w.LanguageModel, 'G6 l’IA de Chrome : la porte du plan fermée ⇒ aucune session (même si le navigateur en a une)');
  const dE = P.droitsDuPlan('extension');
  // (23 déc., train 6, option B validée) La compta, les totaux et les statistiques passent à 19,99 € : 9,99 € garde N° VRM et achats reliés.
  dit(dE.compta === false && dE.totaux === false && dE.statistiques === false && dE.numerosVrm === false && dE.filigrane === false && dE.achatsRelies === true && dE.app === 'complete' && dE.ia === false && dE.crm === false && dE.kops === false
    && P.droitsDuPlan('pro').compta === true, 'G6 9,99 € : achats reliés ; ni N° VRM ni filigrane (dès 19,99 €, 23 déc. 22 h 30) ; ni compta ni totaux (dès 19,99 €), ni IA ni CRM ni Kops', dE);
  const ext = { ok: true, obligatoire: true, proprietaire: false, acces: true, lecture: true, plan: 'extension', statut: 'active' };
  const sql68 = lire('supabase/migrations/068-gratuits-legers.sql') || '';
  const acc68 = (sql68.split('create or replace function public.vrm_acces_pour(u uuid)')[1] || '').split('$$;')[0];
  dit(acc68.length > 100 && !/'extension'/.test(acc68), 'G6 la base (068 `vrm_acces_pour`) ouvre l’offre à 9,99 € et son essai comme les autres offres payantes');
  const ECR = ['journee', 'ventes', 'annonces', 'achats', 'compta', 'stats', 'stock', 'messages', 'favoris', 'ebay', 'automatisations'];
  dit(ECR.every((t) => !OA.apercuDeLEcran(ext, t).actif), 'G6 9,99 € : TOUS les écrans nets (Aujourd’hui, Ventes, Annonces, Achats, Argent, Stock…), aucun aperçu flouté', ECR.filter((t) => OA.apercuDeLEcran(ext, t).actif));

  // G7
  dit(G.decisionEcritures(-1).ok === false && G.decisionEcritures(-1).raison === 'plafond-heure' && G.decisionEcritures(12).ok === true && G.decisionEcritures(undefined).ok === true,
    'G7 au plafond d’écritures : refus dit (« plafond-heure ») ; compteur pas lu ⇒ rien de perdu');
  const gros = { s: 'x'.repeat(3 * 1024 * 1024) };
  dit(G.ligneTropGrosse('gratuit', gros) === true && G.ligneTropGrosse('pro', gros) === false && G.plafondsDuPlan('gratuit').ecrituresHeure < G.plafondsDuPlan('extension').ecrituresHeure && G.plafondsDuPlan('extension').ecrituresHeure < G.plafondsDuPlan('pro').ecrituresHeure,
    'G7 plafonds croissants : Gratuit < 10 € < payants ; une ligne de 3 Mo refusée au Gratuit, permise à 20 €');
  const lg = lire('api/_lib/lignes-geste.js');
  dit(/trop-gros/.test(lg) && /429/.test(lg) && !/\.slice\(0,\s*plafond|tronqu[ée]e?\s*=/.test(lg), 'G7 la route dit le refus (« trop-gros », 429) et ne tronque jamais une liste');

  // G8
  const rv = (plan, plateforme) => ({ plan, plateforme, bride: true });
  dit(P.decisionEbayPlan(rv('pro', 'vinted'), 'chercher').ok === false && P.decisionEbayPlan(rv('pro', 'ebay'), 'chercher').ok === true,
    'G8 20 € Vinted : eBay refusé ; 20 € eBay : accepté');
  dit(P.decisionEbayPlan({ plan: 'illimite' }, 'chercher').ok === true && P.decisionEbayPlan({ plan: 'illimite' }, 'offre').ok === true, 'G8 25 € : eBay accepté');
  dit(P.decisionEbayPlan(rv('extension', 'ebay'), 'offre').ok === true && P.decisionEbayPlan(rv('extension', 'ebay'), 'facturemessage').ok === true && P.decisionEbayPlan(rv('extension', 'ebay'), 'commandes').ok === true && P.decisionEbayPlan(rv('extension', 'vinted'), 'offre').ok === false && P.decisionEbayPlan({ plan: 'gratuit' }, 'offre').ok === false,
    'G8 9,99 € eBay : tous ses gestes eBay ; 9,99 € Vinted et Gratuit : rien sur eBay');
  // (22 déc. soir, coordinateur) Les statistiques eBay (`stats`) : toute offre payante qui comprend eBay (9,99 et 19,99 € eBay
  //    choisi, 24,99 €) ; refusées au Gratuit et à une offre sans eBay. La porte de la route (`decisionEbayPlan`) et celle des
  //    gestes (`mode=permis`, `decisionGeste` … 'ebay').
  const stOk = (r) => P.decisionEbayPlan(r, 'stats').ok === true && P.decisionGeste(r, 'ebay', 'clic', { verifier: true }).ok === true;
  const stNon = (r) => P.decisionEbayPlan(r, 'stats').ok === false && P.decisionGeste(r, 'ebay', 'clic', { verifier: true }).ok === false;
  dit(stOk(rv('extension', 'ebay')) && stOk(rv('pro', 'ebay')) && stOk({ plan: 'illimite' }) && stNon(rv('extension', 'vinted')) && stNon(rv('pro', 'vinted')) && stNon({ plan: 'gratuit' }),
    'G8 statistiques eBay : 9,99 € et 19,99 € avec eBay choisi, 24,99 € ; refusées au Gratuit et sans eBay');
  dit(P.offreOuvre('pro', 'crm') && P.offreOuvre('extension', 'stock') && !P.offreOuvre('extension', 'compta') && P.offreOuvre('pro', 'compta') && !P.offreOuvre('extension', 'numerosVrm') && !P.offreOuvre('extension', 'filigrane') && P.offreOuvre('pro', 'numerosVrm') && !P.offreOuvre('extension', 'crm') && !P.offreOuvre('extension', 'ia') && !P.offreOuvre('pro', 'plusieursPlateformes') && P.offreOuvre('illimite', 'plusieursPlateformes'),
    'G8 la table fonction → offre : stock, N° dès 9,99 € ; compta, IA et CRM dès 19,99 € ; plusieurs plateformes à 24,99 €');
}

// ── --prouve : rouge sur origin/main et sur chaque mutation ──
const MUTATIONS = [
  ['Gratuit écrit la liste des ventes', 'api/_lib/gratuits-legers.js', "'presence', 'vente', 'bordereau']),", "'presence', 'vente', 'bordereau', 'ventes']),"],
  ['vente ancienne permise', 'api/_lib/gratuits-legers.js', 'maintenant - d <= JOURS_VENTE_RECENTE * JOUR_MS', 'maintenant - d <= 9999 * JOUR_MS'],
  ['capture de fond au Gratuit', 'api/_lib/gratuits-legers.js', "return Number.isFinite(f) && f > maintenant ? { ok: true, raison: null } : { ok: false, raison: 'hors-fenetre' };", "return { ok: true, raison: null };"],
  ['effacement allumé par défaut', 'api/_lib/gratuits-legers.js', "return v === '1' ? 'reel'", "return v !== 'simulation' ? 'reel'"],
  ['un payant effacé', 'api/_lib/gratuits-legers.js', 'if (jp !== true || !Number.isFinite(derniere)) return null;', 'if (!Number.isFinite(derniere)) return null;'],
  ['IA à 10 €', 'api/_lib/plan-regle.js', '  ia: PLAN_PRO, ', '  ia: PLAN_EXTENSION, '],
  ['porte IA de Chrome ignorée', 'src/iaNavigateur.js', '    if (!porte()) return null;\n', ''],
  ['9,99 € : Ventes floutée', 'src/abonnement/offresApp.js', "  if (plan === 'extension' && !e.lectureSeule) return { actif: false, raison: null };", "  if (plan === 'extension' && !e.lectureSeule) return { actif: true, raison: 'extension' };"],
  ['9,99 € : la base fermée', 'supabase/migrations/068-gratuits-legers.sql', "        where e.owner = u and e.debut <= now()", "        where e.owner = u and e.plan <> 'extension' and e.debut <= now()"],
  ['9,99 € : statistiques eBay sous 19,99 €', 'api/_lib/plan-regle.js', "(gardée pour mémoire).\n  return Object.freeze({ ok: true, raison: null });", "(gardée pour mémoire).\n  if (r.plan === PLAN_EXTENSION && action === 'stats') return Object.freeze({ ok: false, raison: 'plan' });\n  return Object.freeze({ ok: true, raison: null });"],
  ['statistiques eBay au Gratuit', 'api/_lib/plan-regle.js', "  if (r.plan === PLAN_GRATUIT) return Object.freeze({ ok: false, raison: 'plateforme' });", "  if (r.plan === PLAN_GRATUIT && action !== 'stats') return Object.freeze({ ok: false, raison: 'plateforme' });"],
  ['9,99 € : compta fermée', 'api/_lib/plan-regle.js', "  compta: PLAN_EXTENSION,", "  compta: PLAN_PRO,"],
  ['9,99 € : CRM ouvert', 'api/_lib/plan-offres.js', "kops: false, crm: false, app: 'complete', numerosVrm: false", "kops: false, crm: true, app: 'complete', numerosVrm: false"],
  ['9,99 € eBay bridé', 'api/_lib/plan-regle.js', "(gardée pour mémoire).\n  return Object.freeze({ ok: true, raison: null });", "(gardée pour mémoire).\n  return r.plan === PLAN_EXTENSION ? Object.freeze({ ok: false, raison: 'plan' }) : Object.freeze({ ok: true, raison: null });"],
  ['plafond d’écritures ignoré', 'api/_lib/gratuits-legers.js', "return Number(n) < 0 ? { ok: false, raison: 'plafond-heure' } : { ok: true, raison: null };", "return { ok: true, raison: null };"],
  ['20 € : toutes les plateformes', 'api/_lib/plan-regle.js', "plusieursPlateformes: PLAN_ILLIMITE", "plusieursPlateformes: PLAN_PRO"],
];
function prouve() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gratuits-legers-'));
  const copier = (dest) => { for (const d of ['api/_lib', 'src/abonnement', 'src/i18n', 'supabase/migrations']) fs.cpSync(path.join(R, d), path.join(dest, d), { recursive: true }); for (const f of ['src/iaNavigateur.js', 'package.json']) fs.cpSync(path.join(R, f), path.join(dest, f)); };
  const lancer = (racine) => spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: racine }, encoding: 'utf8' }).status;
  let bons = 0, mauvais = 0;
  try {
    const avant = path.join(tmp, 'avant'); fs.mkdirSync(avant);
    execSync(`git -C "${R}" archive origin/main | tar -x -C "${avant}"`, { stdio: 'ignore' });
    const rA = lancer(avant);
    if (rA !== 0) { bons++; console.log('✅ prouve : rouge sur origin/main'); } else { mauvais++; console.log('❌ prouve : VERT sur origin/main'); }
    fs.rmSync(avant, { recursive: true, force: true });
    for (const [nom, fic, a, b] of MUTATIONS) {
      const d = path.join(tmp, 'm'); fs.rmSync(d, { recursive: true, force: true }); copier(d);
      const p = path.join(d, fic); const s = fs.readFileSync(p, 'utf8');
      if (!s.includes(a)) { mauvais++; console.log('❌ mutation introuvable : ' + nom); continue; }
      fs.writeFileSync(p, s.replace(a, b));
      if (lancer(d) !== 0) { bons++; console.log('✅ mutation rougit : ' + nom); } else { mauvais++; console.log('❌ mutation reste verte : ' + nom); }
    }
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  console.log(`\nprouve : ${bons} rouge(s) attendu(s), ${mauvais} manqué(s)`);
  process.exit(mauvais ? 1 : 0);
}

if (process.argv.includes('--prouve')) prouve();
else audit().then(() => { console.log(`\n${ko ? '❌' : '✅'} audit-gratuits-legers : ${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0); }).catch((e) => { console.log('❌ ' + e.stack); process.exit(1); });
