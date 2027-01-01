#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
// AUDIT : MONTER, DESCENDRE, RESTER — propositions 60, 61, 62, 65, 81, 84 (24 déc. 2026, validées par Julien)
//   node scripts/audit-abonnement-montee.cjs                 (les contrôles, sur ce dépôt)
//   node scripts/audit-abonnement-montee.cjs --racine <dir>  (sur un autre arbre : l'arbre d'avant doit être ROUGE)
//   node scripts/audit-abonnement-montee.cjs --prouve        (chaque règle réaffaiblie dans une COPIE ⇒ ROUGE)
// ════════════════════════════════════════════════════════════════════════════
// EXÉCUTE les règles (api/_lib/montee-regle.js, api/_lib/mention-tva.js, src/abonnement/montee.js) et les deux routes
// (api/_lib/montee-offre.js : `essai-dessus`, `prolonger-essai`) sur une fausse base PostgREST (aucune vraie clé, aucune
// donnée réelle) ; vérifie le câblage des écrans par leur source, commentaires retirés.
//   60  la résiliation propose l'offre du DESSOUS (ouverte, par le rang), la descente passe par `changer-plan` ;
//   61  les faits de l'offre du dessus sont LUS (comptes au-delà du plafond, articles en ligne sans N° par identité) ;
//       rien lu ⇒ rien dit ;
//   62  l'essai de l'offre du dessus : abonné qui paie, une fois (clé `dessus:<owner>` posée AVANT, la base décide),
//       3 jours, vers le haut seulement, `planServeur` l'applique ;
//   65  « TTC » / « TVA non applicable, art. 293 B du CGI » lue dans public/legal/editeur.js ; pas su ⇒ TTC ; à côté de
//       chaque prix d'offre (écrans, pages publiques, extension) ;
//   81  l'annuel après DEUX factures payées, une fois ;
//   84  la prolongation : une fois, extension qui n'a rien lu, dernières 24 h, migration 080 (sinon jamais proposée).
'use strict';
process.env.VRM_PAIEMENTS_OUVERTS = '1';   // (1er janv. 2027) ce contrôle juge la caisse OUVERTE ; fermée : audit-interrupteur-paiements.cjs
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ICI = path.join(__dirname, '..');
const argv = process.argv.slice(2);
const iR = argv.indexOf('--racine');
const R = iR >= 0 ? path.resolve(argv[iR + 1]) : ICI;
let rouges = 0;
const dit = (ok, quoi, detail) => { if (!ok) rouges++; console.log(`${ok ? '✅' : '❌'} ${quoi}${!ok && detail ? ' — ' + detail : ''}`); };
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
const sansCom = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1').replace(/\{\s*\/\*[\s\S]*?\*\/\s*\}/g, '');
const imp = async (f) => { try { return await import(path.join(R, f) + '?t=' + Date.now()); } catch (e) { return { __erreur: String(e && e.message || e) }; } };

// ── LES MUTATIONS (--prouve) : [fichier, de, vers] — chacune doit rendre au moins un contrôle rouge ──────────────────
const MUTATIONS = {
  'dessous-ignore-ouvertes': ['api/_lib/montee-regle.js', "const candidates = OFFRES_ECHELLE.filter((k) => ouvertes.includes(k) && ", "const candidates = OFFRES_ECHELLE.filter((k) => true && "],
  'essai-dessus-pas-une-fois': ['api/_lib/montee-regle.js', "  if (ed) return { ok: false, raison: 'essai-utilise' };\n", ''],
  'essai-dessus-sans-paiement': ['api/_lib/montee-regle.js', "  if (String(statut || '') !== 'active') return { ok: false, raison: 'pas-abonne' };\n", ''],
  'essai-dessus-vers-le-bas': ['api/_lib/montee-regle.js', "return ra != null && re != null && re > ra ? ed.plan : plan;", "return ra != null && re != null ? ed.plan : plan;"],
  'essai-dessus-sans-fin': ['api/_lib/montee-regle.js', "&& maintenant < f && f - d <= ESSAI_JOURS * JOUR", ""],
  'route-ouvre-sans-base': ['api/_lib/montee-offre.js', "  if (!j.length) return repondre(res, 409, { ok: false, raison: 'essai-utilise' });\n", ''],
  'prolonge-sans-077': ['api/_lib/montee-regle.js', "  if (prolonge === undefined) return { ok: false, raison: 'pas-ouvert' };\n", ''],
  'prolonge-malgre-lecture': ['api/_lib/montee-regle.js', "  if (aLu === true) return { ok: false, raison: 'deja-lu' };\n", ''],
  'prolonge-pas-su-oui': ['api/_lib/montee-regle.js', "  if (aLu === undefined) return { ok: false, raison: 'pas-su' };\n", ''],
  'preuve-harvest-seule': ['api/_lib/montee-offre.js', "  if ((vue && vue.l && vue.l.length) || (h && h.l && h.l.length)) return true;", "  if (h && h.l && h.l.length) return true;"],
  'prolonge-deux-fois': ['api/_lib/montee-regle.js', "  if (prolonge === true) return { ok: false, raison: 'deja-prolonge' };\n", ''],
  'annuel-une-facture': ['api/_lib/montee-regle.js', "Number(f.montant) > 0).length >= 2", "Number(f.montant) > 0).length >= 1"],
  'annuel-chaque-fois': ['api/_lib/montee-regle.js', "if (dejaPropose || String(statut", "if (String(statut"],
  'tva-franchise-devinee': ['api/_lib/mention-tva.js', "return /293\\s*B/i.test(t) && /non\\s+applicable/i.test(t) ? 'franchise' : 'ttc';", "return /293\\s*B/i.test(t) || !t ? 'franchise' : 'ttc';"],
  'faits-inventes': ['src/abonnement/montee.js', "&& enLigne && Number.isInteger(enLigne.sansNum) && enLigne.sansNum > 0) {\n    faits.push({ cle: 'sansNum', n: enLigne.sansNum });", ") {\n    faits.push({ cle: 'sansNum', n: (enLigne && enLigne.sansNum) || 37 });"],
  'faits-sans-plafond': ['src/abonnement/montee.js', "comptes > lim && c &&", "c &&"],
  'mention-retiree-carte': ['src/abonnement/ChoixForfait.jsx', "<MentionTva x={x}/>", ""],
  'mention-retiree-recap': ['src/abonnement/RecapPaiement.jsx', "<MentionTva x={x}/>", ""],
  'resiliation-sans-dessous': ['src/ecrans/Reglages.jsx', "const optDessous = dessous && prixDessous ?", "const optDessous = false ?"],
  'plan-serveur-sans-essai': ['api/_lib/offres-serveur.js', "const planBase = planAvecEssaiDessus(planBase0, statut, essaiDessus, maintenant);", "const planBase = planBase0;"],
};

async function controles() {
  const regle = await imp('api/_lib/montee-regle.js');
  const route = await imp('api/_lib/montee-offre.js');
  const tva = await imp('api/_lib/mention-tva.js');
  const app = await imp('src/abonnement/montee.js');
  dit(!regle.__erreur && !route.__erreur && !tva.__erreur && !app.__erreur, 'les règles se chargent (montee-regle, montee-offre, mention-tva, src/abonnement/montee.js)', regle.__erreur || route.__erreur || tva.__erreur || app.__erreur);
  const reg = sansCom(lire('src/ecrans/Reglages.jsx'));
  const cpt = sansCom(lire('src/ecrans/Comptabilite.jsx'));
  const mo = sansCom(lire('src/abonnement/MonteeOffre.jsx'));
  const os_ = sansCom(lire('api/_lib/offres-serveur.js'));
  const ia = sansCom(lire('api/_lib/ia-en-ligne.js'));
  const T = ['extension', 'pro', 'illimite'];
  const J = 86400e3, N = Date.parse('2026-12-24T12:00:00Z');

  // ── 60 ──
  try {
  dit(regle.offreDessous('illimite', T) === 'pro' && regle.offreDessous('pro', T) === 'extension' && regle.offreDessous('extension', T) === null, '60 l’offre du dessous suit le rang (24,99 → 19,99 → 9,99 → rien)');
  dit(regle.offreDessous('illimite', ['extension', 'illimite']) === 'extension' && regle.offreDessous('pro', ['pro']) === null, '60 une offre fermée n’est jamais proposée (on saute à l’offre ouverte suivante, sinon rien)');
  dit(/offreDessous\(e\.plan, ouvertesDe\(e\)\)/.test(reg) && /const optDessous = dessous && prixDessous \? \[\['offre:' \+ dessous/.test(reg) && /options: \[\.\.\.optDessous, /.test(reg) && /changerOffre\(String\(choix\)\.slice\(6\), \{ depuisResiliation: true \}\)/.test(reg), '60 « Résilier » propose l’offre du dessous à côté de la pause, la descente passe par changerOffre');
  dit(/appliquerAvecApercu\(\{ occupe: plan, plan, corps: \{ plan/.test(reg) && /poster\('changer-plan', \{ \.\.\.corps, cgv: true, accesImmediat: true/.test(sansCom(lire('src/abonnement/apercuProrata.js'))) && /depuisResiliation \? ' ' \+ tr\('montee\.dessous\.cgv'\)/.test(reg), '60 depuis la résiliation : CGV dites dans la confirmation, la route existante `changer-plan` (fin de période)');
  } catch (e) { dit(false, 'section « 60 » exécutée', String(e && e.message || e)); }

  // ── 61 ──
  try {
  const f1 = app.faitsOffreDessus({ plan: 'extension', cible: 'pro', comptes: 7, plafond: 5, enLigne: { presentes: 80, sansNum: 37 } });
  dit(f1.length === 2 && f1.some((f) => f.cle === 'comptes' && f.n === 2) && f1.some((f) => f.cle === 'sansNum' && f.n === 37), '61 9,99 → 19,99 : « 2 comptes pas suivis », « 37 articles en ligne sans N° » (nombres lus)', JSON.stringify(f1));
  dit(app.faitsOffreDessus({ plan: 'extension', cible: 'pro' }).length === 0 && app.faitsOffreDessus({ plan: 'extension', cible: 'pro', comptes: 3, plafond: 5, enLigne: { presentes: 4, sansNum: 0 } }).length === 0, '61 rien lu, ou rien au-delà ⇒ aucun fait (jamais un exemple)');
  dit(app.faitsOffreDessus({ plan: 'pro', cible: 'illimite', comptes: 9, enLigne: { presentes: 9, sansNum: 9 } }).length === 0, '61 19,99 → 24,99 : ni comptes (déjà illimités) ni N° (déjà ouverts) — rien de faux');
  dit(/sansNum: presentes\.filter\(\(it\) => !String\(\(numeros\[it\.id\] \|\| \{\}\)\.numero \|\| ''\)\.trim\(\)\)\.length/.test(cpt) && /enLigne, at: Date\.now\(\)/.test(cpt), '61 « sans N° » publié par Annonces PAR IDENTITÉ d’annonce (numeros[it.id]), jamais estimé');
  dit(/faitsOffreDessus\(/.test(mo) && /data-fait=\{f\.cle\}/.test(mo) && /<OffreDessus /.test(reg), '61 l’écran Abonnement rend les faits (OffreDessus)');
  } catch (e) { dit(false, 'section « 61 » exécutée', String(e && e.message || e)); }

  // ── 62 : la règle ──
  try {
  const ok = regle.essaiDessusPossible({ statut: 'active', plan: 'extension', ed: null, ouvertes: T });
  dit(ok.ok && ok.plan === 'pro', '62 un abonné à 9,99 € qui paie peut essayer 19,99 €', JSON.stringify(ok));
  dit(regle.essaiDessusPossible({ statut: 'active', plan: 'pro', ed: null, ouvertes: ['extension', 'pro'] }).raison === 'aucune', '62 24,99 fermé ⇒ aucun essai du dessus pour 19,99');
  dit(regle.essaiDessusPossible({ statut: 'active', plan: 'extension', ed: { plan: 'pro', debut: '2026-01-01', fin: '2026-01-04' }, ouvertes: T }).raison === 'essai-utilise', '62 une seule fois par abonné (essai passé ⇒ refusé)');
  dit(['trialing', 'past_due', 'en_pause', ''].every((s) => regle.essaiDessusPossible({ statut: s, plan: 'extension', ed: null, ouvertes: T }).raison === 'pas-abonne'), '62 réservé à un abonnement PAYÉ (ni essai, ni impayé, ni pause, ni rien)');
  dit(regle.essaiDessusPossible({ statut: undefined, plan: 'extension', ed: null, ouvertes: T }).raison === 'pas-su' && regle.essaiDessusPossible({ statut: 'active', plan: 'extension', ed: undefined, ouvertes: T }).raison === 'pas-su', '62 pas su ⇒ pas d’essai');
  const ed = { plan: 'illimite', debut: new Date(N - J).toISOString(), fin: new Date(N + 2 * J).toISOString() };
  dit(regle.planAvecEssaiDessus('pro', 'active', ed, N) === 'illimite', '62 pendant l’essai : l’offre essayée');
  dit(regle.planAvecEssaiDessus('pro', 'active', ed, N + 3 * J) === 'pro', '62 après 3 jours : retour SEUL à l’offre payée');
  dit(regle.planAvecEssaiDessus('illimite', 'active', { ...ed, plan: 'pro' }, N) === 'illimite', '62 jamais vers le bas');
  dit(regle.planAvecEssaiDessus('pro', 'trialing', ed, N) === 'pro' && regle.planAvecEssaiDessus('pro', 'active', { ...ed, fin: new Date(N + 30 * J).toISOString() }, N) === 'pro', '62 rien pour un abonnement pas payé ; une fin au-delà de 3 jours n’ouvre rien');
  dit(/const planBase = planAvecEssaiDessus\(planBase0, statut, essaiDessus, maintenant\);/.test(os_) && /lireEssaiDessus\(owner\)/.test(os_), '62 `planServeur` applique l’essai du dessus (porte unique du serveur)');
  dit(!/essaiDessus|planServeur/.test(ia), '62 l’IA en ligne reste celle de l’offre PAYÉE (jamais pendant un essai)');
  } catch (e) { dit(false, 'section « 62 : la règle » exécutée', String(e && e.message || e)); }

  // ── 62 / 84 : les routes, sur une fausse base ──
  try {
  process.env.SUPABASE_SERVICE_KEY = 'service-banc';
  const OWNER = '11111111-2222-4333-8444-555555555555';
  const base = { essais: new Map(), prolonges: new Set(), harvest: false, vue: false, table077: true, panne: false };
  const ecrits = [];
  const fetcher = async (url, opt = {}) => {
    const u = decodeURIComponent(String(url)); const m = (opt.method || 'GET').toUpperCase();
    const rep = (status, corps) => ({ ok: status >= 200 && status < 300, status, json: async () => corps });
    if (base.panne) return rep(500, { message: 'panne' });
    if (/essais_gratuits/.test(u) && m === 'GET') { const k = /cle=eq\.([^&]+)/.exec(u)[1]; const l = base.essais.get(k); return rep(200, l ? [l] : []); }
    if (/essais_gratuits/.test(u) && m === 'POST') { const l = JSON.parse(opt.body)[0]; ecrits.push(['essais_gratuits', l]); if (base.essais.has(l.cle)) return rep(201, []); base.essais.set(l.cle, l); return rep(201, [l]); }
    if (/essais_prolonges/.test(u)) { if (!base.table077) return rep(404, { code: '42P01' }); if (m === 'GET') return rep(200, base.prolonges.has(OWNER) ? [{ owner: OWNER }] : []); const l = JSON.parse(opt.body)[0]; ecrits.push(['essais_prolonges', l]); if (base.prolonges.has(l.owner)) return rep(409, {}); base.prolonges.add(l.owner); return rep(201, null); }
    if (/extension_vue/.test(u)) { if (!base.table077) return rep(404, { code: '42P01' }); return rep(200, base.vue ? [{ owner: OWNER }] : []); }
    if (/app_data/.test(u)) return rep(200, base.harvest ? [{ id: 'harvest_1_billing' }] : []);
    return rep(404, {});
  };
  const appel = async (fn, ...a) => { let code = 0, corps = null; const res = { status(c) { code = c; return this; }, json(j) { corps = j; } }; await fn({}, res, ...a); return { code, corps }; };
  const deps = (ligne) => ({ utilisateurDe: async () => ({ id: OWNER }), accesDe: async () => ({ proprietaire: false }), ligneDe: async () => ligne, ouvertes: () => ['extension', 'pro'], fetcher, maintenant: () => N });
  let r = await appel((q, s, c, d) => route.routeEssaiDessus(q, s, c, d), { plan: 'pro' }, deps({ statut: 'active', plan: 'extension' }));
  const cle = 'dessus:' + OWNER;
  dit(r.code === 200 && r.corps.essaiDessus && r.corps.essaiDessus.plan === 'pro' && Date.parse(r.corps.essaiDessus.fin) - Date.parse(r.corps.essaiDessus.debut) === 3 * J && base.essais.has(cle), '62 route : l’essai s’ouvre 3 jours, la clé `dessus:<owner>` est posée dans essais_gratuits', JSON.stringify(r));
  r = await appel((q, s, c, d) => route.routeEssaiDessus(q, s, c, d), { plan: 'pro' }, deps({ statut: 'active', plan: 'extension' }));
  dit(r.code === 409 && r.corps.raison === 'essai-utilise', '62 route : une 2e fois ⇒ refusé', JSON.stringify(r));
  base.essais.clear();
  const avantCourse = ecrits.length;
  base.essais.set(cle, { cle, owner: OWNER, abonnement_stripe: 'dessus:pro', cree: '2026-01-01T00:00:00Z' });
  const lectureCachee = base.essais; base.essais = new Map(); base.essais.set = lectureCachee.set.bind(lectureCachee); base.essais.has = lectureCachee.has.bind(lectureCachee);
  r = await appel((q, s, c, d) => route.routeEssaiDessus(q, s, c, d), { plan: 'pro' }, deps({ statut: 'active', plan: 'extension' }));
  dit(r.code === 409 && ecrits.length === avantCourse + 1, '62 route : deux touchers en même temps — la base (clé primaire) décide, rien d’ouvert sans sa ligne', JSON.stringify(r));
  base.essais = new Map();
  r = await appel((q, s, c, d) => route.routeEssaiDessus(q, s, c, d), { plan: 'pro' }, deps({ statut: 'trialing', plan: 'extension' }));
  dit(r.code === 409 && r.corps.raison === 'pas-abonne' && !base.essais.size, '62 route : un essai en cours n’essaie pas l’offre du dessus');
  r = await appel((q, s, c, d) => route.routeEssaiDessus(q, s, c, d), { plan: 'illimite' }, deps({ statut: 'active', plan: 'extension' }));
  dit(r.code === 400 && !base.essais.size, '62 route : le plan demandé doit être l’offre JUSTE au-dessus');
  base.panne = true;
  r = await appel((q, s, c, d) => route.routeEssaiDessus(q, s, c, d), { plan: 'pro' }, deps({ statut: 'active', plan: 'extension' }));
  base.panne = false;
  dit(r.code === 503, '62 route : base en panne ⇒ 503, rien d’ouvert');
  // ── 84 ──
  const essai = { debut: new Date(N - 2.5 * J).toISOString(), fin: new Date(N + 0.5 * J).toISOString() };
  const p0 = regle.prolongationPossible({ essai, prolonge: false, aLu: false, maintenant: N });
  dit(p0.ok && Date.parse(p0.fin) === Date.parse(essai.fin) + 3 * J, '84 dernières 24 h, rien lu, jamais prolongé ⇒ +3 jours', JSON.stringify(p0));
  dit(regle.prolongationPossible({ essai, prolonge: false, aLu: true, maintenant: N }).raison === 'deja-lu', '84 l’extension a lu quelque chose ⇒ pas de prolongation');
  dit(regle.prolongationPossible({ essai, prolonge: false, aLu: undefined, maintenant: N }).raison === 'pas-su', '84 lecture ratée ⇒ pas su ⇒ rien');
  dit(regle.prolongationPossible({ essai, prolonge: true, aLu: false, maintenant: N }).raison === 'deja-prolonge', '84 une seule fois');
  dit(regle.prolongationPossible({ essai, prolonge: undefined, aLu: false, maintenant: N }).raison === 'pas-ouvert', '84 sans la migration 080 (table absente) ⇒ jamais proposée');
  dit(regle.prolongationPossible({ essai, prolonge: false, aLu: false, maintenant: N - 2 * J }).raison === 'trop-tot' && regle.prolongationPossible({ essai, prolonge: false, aLu: false, maintenant: N + J }).raison === 'fini', '84 seulement dans les dernières 24 h de l’essai');
  dit(regle.prolongationPossible({ essai, prolonge: false, aLu: false, abonne: true, maintenant: N }).raison === 'abonne', '84 un abonné n’a pas d’essai à prolonger');
  const depsP = { utilisateurDe: async () => ({ id: OWNER }), ligneDe: async () => null, lireEssai: async () => essai, fetcher, maintenant: () => N };
  base.table077 = false;
  r = await appel((q, s, d) => route.routeProlongerEssai(q, s, d), depsP);
  dit(r.code === 503 && r.corps.raison === 'pas-ouvert', '84 route : table 080 absente ⇒ 503 « pas ouvert », rien écrit', JSON.stringify(r));
  base.table077 = true; base.harvest = true;
  r = await appel((q, s, d) => route.routeProlongerEssai(q, s, d), depsP);
  dit(r.code === 409 && r.corps.raison === 'deja-lu' && !base.prolonges.size, '84 route : une ligne `harvest_*` ⇒ refusé');
  // (24 déc., revue sécurité) Le client peut effacer SES lignes `harvest_*` (RLS) : la preuve est la table SERVEUR
  // `extension_vue` (080, posée par un déclencheur à la 1re ligne de l'extension, jamais effaçable par le client).
  base.harvest = false; base.vue = true;
  r = await appel((q, s, d) => route.routeProlongerEssai(q, s, d), depsP);
  dit(r.code === 409 && r.corps.raison === 'deja-lu' && !base.prolonges.size, '84 route : harvest_* effacées par le client mais `extension_vue` (serveur) ⇒ refusé', JSON.stringify(r));
  base.vue = false;
  r = await appel((q, s, d) => route.routeProlongerEssai(q, s, d), depsP);
  dit(r.code === 200 && base.prolonges.has(OWNER) && Date.parse(r.corps.fin) === Date.parse(essai.fin) + 3 * J, '84 route : prolongé, la ligne `essais_prolonges` écrite, la fin dite', JSON.stringify(r));
  r = await appel((q, s, d) => route.routeProlongerEssai(q, s, d), depsP);
  dit(r.code === 409 && r.corps.raison === 'deja-prolonge', '84 route : une 2e fois ⇒ refusé');
  dit(regle.finEssaiProlonge({ debut: essai.debut, fin: new Date(Date.parse(essai.debut) + 10 * J).toISOString() }, true) === new Date(Date.parse(essai.debut) + 6 * J).toISOString(), '84 la fin prolongée suit la borne de la base (début + 3 j, + 3 j)');
  const m77 = lire('supabase/migrations/080-essai-prolonge.sql');
  dit(/create table if not exists public\.essais_prolonges/.test(m77) && /check \(jours = 3\)/.test(m77) && (m77.match(/exists \(select 1 from public\.essais_prolonges p where p\.owner = u\)/g) || []).length >= 2 && /grant select, insert on table public\.essais_prolonges to service_role/.test(m77) && /PAS APPLIQUÉE/.test(m77), '84 migration 080 : table (une par compte, 3 jours), borne prolongée dans vrm_acces_pour (et vrm_flux_legers si elle existe), écrite et pas appliquée');
  dit(/lireProlongation\(owner\)/.test(os_) && /finEssaiProlonge\(essai, true\)/.test(os_), '84 `planServeur` lit la prolongation (fin d’origine passée de moins de 3 jours)');
  dit(/<ProlongerEssai /.test(reg) && /prolonger-essai/.test(mo), '84 l’écran propose « Prolonger de 3 jours » quand le serveur le dit');
  } catch (e) { dit(false, 'section « 84 » exécutée', String(e && e.message || e)); }

  // ── 81 ──
  try {
  const F = (n, m = 9.99) => Array.from({ length: n }, () => ({ statut: 'paid', montant: m }));
  dit(regle.annuelAProposer({ statut: 'active', intervalle: 'month', annuelOuvert: true, factures: F(2) }) === true, '81 deux factures payées ⇒ l’annuel proposé');
  dit(regle.annuelAProposer({ statut: 'active', intervalle: 'month', annuelOuvert: true, factures: [...F(1), { statut: 'paid', montant: 0 }, { statut: 'open', montant: 9.99 }] }) === false, '81 une seule vraie facture payée (0 € et impayée ne comptent pas) ⇒ rien');
  dit(regle.annuelAProposer({ statut: 'active', intervalle: 'month', annuelOuvert: true, factures: F(5), dejaPropose: true }) === false, '81 une seule fois');
  dit(regle.annuelAProposer({ statut: 'active', intervalle: 'year', annuelOuvert: true, factures: F(5) }) === false && regle.annuelAProposer({ statut: 'active', intervalle: 'month', annuelOuvert: false, factures: F(5) }) === false && regle.annuelAProposer({ statut: 'active', intervalle: 'month', annuelOuvert: true, factures: null }) === false, '81 déjà à l’année, annuel fermé, factures pas lues ⇒ rien');
  dit(/noterAnnuelPropose\(\)/.test(mo) && /<AnnuelPropose /.test(reg), '81 l’écran note « déjà proposé » dès qu’il l’a vue');
  } catch (e) { dit(false, 'section « 81 » exécutée', String(e && e.message || e)); }

  // ── 65 ──
  try {
  const vm = require('vm'); const ctx = { globalThis: {} }; ctx.globalThis = ctx;
  try { vm.runInNewContext(lire('public/legal/editeur.js'), ctx); } catch (_) {}
  const attendu = ctx.VRM_EDITEUR && /293\s*B/i.test(String(ctx.VRM_EDITEUR.tva || '')) ? 'franchise' : 'ttc';
  dit(tva.mentionTvaDe(ctx.VRM_EDITEUR) === attendu, `65 la mention suit public/legal/editeur.js (aujourd’hui « ${attendu} »)`);
  dit(tva.mentionTvaDe(null) === 'ttc' && tva.mentionTvaDe({ tva: null }) === 'ttc' && tva.mentionTvaDe({ tva: 'FR12345678901' }) === 'ttc', '65 pas su, vide ou un n° de TVA ⇒ « TTC » (jamais une franchise devinée)');
  const cle5 = ['fr', 'en', 'es', 'it', 'de'].every((l) => { const t = lire(`src/i18n/langues/${l}-accueil.js`); return /"tva\.mention\.ttc"/.test(t) && /"tva\.mention\.franchise"/.test(t); });
  dit(cle5, '65 les deux mentions en 5 langues (dictionnaire public : pages sans l’app)');
  // (26 déc.) Accueil, /tarifs, Paramètres et inscription montrent les mêmes cartes (CartesOffres.jsx) : la mention y est, une fois.
  const ecrans = {
    'src/abonnement/CartesOffres.jsx': /<MentionTva x=\{x\}\/>/, 'src/abonnement/OffresVitrine.jsx': /<MentionTva x=\{x\}\/>/, 'src/abonnement/ProposerOffre.jsx': /<MentionTva\/>/,
    'src/abonnement/RecapPaiement.jsx': /<MentionTva x=\{x\}\/>/, 'src/abonnement/OffresDetail.jsx': /<MentionTva\/>/,
    'src/abonnement/ComparatifOffres.jsx': /<MentionTva\/>/, 'src/abonnement/PlansSoloPro.jsx': /<MentionTva x=\{x\}\/>/, 'src/abonnement/IaHorsOffre.jsx': /texteMentionTva\(abonnementPublie\(\)\)/,
    'src/abonnement/ChiffreFerme.jsx': /<MentionTva x=\{abonnementPublie\(\)\}\/>/, 'src/Accueil.jsx': /<MentionTva\/>/, 'src/abonnement/MonteeOffre.jsx': /<MentionTva x=\{x\}\/>/,
    'src/ecrans/Reglages.jsx': /<MentionTva x=\{e\}\/>/,
  };
  const manquent = Object.entries(ecrans).filter(([f, re]) => !re.test(sansCom(lire(f)))).map(([f]) => f);
  dit(!manquent.length, `65 chaque écran de prix d’offre porte la mention (${Object.keys(ecrans).length} écrans)`, manquent.join(', '));
  dit(/mentionTva: mentionTvaDe\(lues && lues\.editeur\)/.test(sansCom(lire('api/compte.js'))), '65 le serveur rend la mention lue (`mode=abonnement`)');
  const aide = lire('public/aide/aide.js'), aboH = lire('public/aide/abonnement.html');
  dit(/data-mention-tva/.test(aboH) && /VRM_EDITEUR/.test(aide) && /non\\s\+applicable/.test(aide), '65 pages d’aide publiques : « TTC » par défaut, la franchise seulement lue dans editeur.js');
  const ext = lire('vinted-sync-extension/background.js');
  // ⏸ (24 déc., train app 7) la partie extension (sans version montée) part au train d'extension : sautée et DITE tant que
  // background.js ne la porte pas (docs/passation/2026-12-24-train-app-7-extension-reportee.md).
  if (!/mentionTvaExt\(/.test(ext)) console.log('⏸  65 extension : mention TVA du panneau reportée au train d’extension');
  else dit(/j\.mentionTva === 'franchise'/.test(ext), '65 l’extension écrit la mention à côté des prix lus du serveur');
  } catch (e) { dit(false, 'section « 65 » exécutée', String(e && e.message || e)); }
}

async function prouver() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'montee-'));
  const copier = (rel) => { const a = path.join(ICI, rel), b = path.join(tmp, rel); fs.mkdirSync(path.dirname(b), { recursive: true }); fs.cpSync(a, b, { recursive: true }); };
  ['api/_lib', 'api/compte.js', 'src/abonnement', 'src/ecrans/Reglages.jsx', 'src/ecrans/Comptabilite.jsx', 'src/tarifs', 'src/Accueil.jsx', 'public/legal/editeur.js', 'public/aide', 'supabase/migrations/080-essai-prolonge.sql', 'vinted-sync-extension/background.js', 'package.json'].forEach(copier);
  for (const l of ['fr', 'en', 'es', 'it', 'de']) copier(`src/i18n/langues/${l}-accueil.js`);
  fs.mkdirSync(path.join(tmp, 'scripts'), { recursive: true });
  fs.copyFileSync(__filename, path.join(tmp, 'scripts', path.basename(__filename)));
  const tous = (base) => { const r = cp.spawnSync(process.execPath, [path.join(tmp, 'scripts', path.basename(__filename)), '--racine', tmp], { encoding: 'utf8' }); return r; };
  const r0 = tous();
  let ok = r0.status === 0;
  console.log(`${ok ? '✅' : '❌'} la copie intacte est verte${ok ? '' : ' — ' + (r0.stdout || '').split('\n').filter((x) => x.startsWith('❌')).join(' | ')}`);
  for (const [nom, [f, de, vers]] of Object.entries(MUTATIONS)) {
    const p = path.join(tmp, f); const avant = fs.readFileSync(p, 'utf8');
    if (!avant.includes(de)) { console.log(`❌ mutation « ${nom} » : texte introuvable dans ${f}`); ok = false; continue; }
    fs.writeFileSync(p, avant.replace(de, vers));
    const r = tous();
    const rouge = r.status !== 0;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'ROUGE' : 'reste vert'}`);
    if (!rouge) ok = false;
    fs.writeFileSync(p, avant);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  if (!ok) { console.log('\n❌ --prouve : au moins une garde ne se voit pas'); process.exit(1); }
  console.log('\n✅ --prouve : chaque garde réaffaiblie rend l’audit rouge');
}

(async () => {
  if (argv.includes('--prouve')) return prouver();
  await controles();
  if (rouges) { console.log(`\n❌ audit-abonnement-montee : ${rouges} contrôle(s) rouge(s)`); process.exit(1); }
  console.log('\n✅ audit-abonnement-montee : tout est vert');
})();
