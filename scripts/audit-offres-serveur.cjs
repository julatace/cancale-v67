#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
// AUDIT : LES OFFRES CÔTÉ SERVEUR, EXÉCUTÉES (21 déc., décision finale : Gratuit, Extension 10 €, Tout VRM 20 €)
//   node scripts/audit-offres-serveur.cjs            (les contrôles)
//   node scripts/audit-offres-serveur.cjs --prouve   (chaque règle réaffaiblie dans une COPIE ⇒ ROUGE)
// ════════════════════════════════════════════════════════════════════════════
// Julien (20 déc.) : « le gratuit c'est bien » (l'extension sur Vinted, 5 republications par mois — 21 déc. : plus d'achats reliés, 2 offres acceptées par jour —,
// 10 messages aux favoris par mois depuis le 21 déc.) ; Extension 10 € (Vinted, tous les gestes, 5 comptes) ; (21 déc. : plus
// d'offre à 15 €) ; 20 € Tout VRM (comptes illimités, Kops) ; 3 jours gratuits sur Tout VRM, « sans engagement et sans carte bancaire », « une fois par
// compte » ; « les 100 premiers utilisateurs auront −10 % à vie, les autres −10 % sur le premier mois ».
// Exécute le VRAI api/compte.js (`mode=permis`, `mode=essai-sans-carte`) et api/_lib/offres-serveur.js
// (`remiseLancement`) sur une fausse base à la forme PostgREST (clé de service ≠ jeton du vendeur) et un faux
// Stripe. Aucune donnée réelle (dépôt PUBLIC).
//   P1 Gratuit : 5 republications passent, la 6e est REFUSÉE par le serveur (429) avec la raison ; la même annonce
//      en plusieurs requêtes ne compte qu'une fois ; un compteur muet ⇒ refusé (« réessaie »), jamais un quota offert ;
//   P2 un champ inventé (« plan: pro ») dans la demande ne change rien : le plan vient de la base ;
//   P3 l'abonnement expire EN COURS de session : le geste payant suivant est refusé (automatisme 403), la
//      republication retombe sous quota ; renouvelé ⇒ tout revient ;
//   P4 Extension : tous les gestes sur Vinted sans quota ; Leboncoin et Vestiaire refusés ;
//      15 € Leboncoin : Leboncoin oui, Vinted non (sauf un bordereau) ; 20 € et propriétaire : tout ;
//      abonné d'avant (plan illisible) : jamais bridé ; abonnement pas encore obligatoire : rien ne change ;
//   P5 (21 déc.) comptes Vinted : Gratuit 1, Extension 5, Tout VRM sans limite ; compte non dit ⇒ refusé ; registre muet ⇒ 503 ;
//      Kops refusé hors Tout VRM ;
//   E1 essai sans carte (Tout VRM seul) : commence (3 jours, plan et plateforme rangés), une seule fois par compte, par e-mail
//      vérifié et par compte Vinted ; e-mail pas confirmé / registre muet / Extension ⇒ refusé ; pendant l'essai,
//      la plateforme choisie passe, les autres non ; à sa fin ⇒ Gratuit ;
//   L1 lancement : 100 places prises au premier paiement réussi, coupon « à vie » posé ; la 101e : rien (le coupon
//      « premier mois » de la page de paiement suffit) ; rejoué ⇒ la même place ; facture à 0 € ou coupon absent /
//      différent ⇒ rien.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.VRM_PAIEMENTS_OUVERTS = '1';   // (1er janv. 2027) ce contrôle juge la caisse OUVERTE ; fermée : audit-interrupteur-paiements.cjs
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const RACINE_DEPOT = path.resolve(__dirname, '..');
const RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : RACINE_DEPOT;
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d && !c ? ' — ' + String(d).slice(0, 300) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.stack || e).split('\n').slice(0, 2).join(' ')); } };

// ── --prouve : chaque mutation dans une COPIE de l'arbre doit rougir ─────────
const MUTATIONS = [
  ['quota ignoré au plafond', 'api/_lib/offres-serveur.js', '  if (n < 0) return { ok: false, status: 429,', '  if (false) return { ok: false, status: 429,'],
  ['compteur muet ⇒ permis', 'api/_lib/offres-serveur.js', "  if (n === null) return { ok: false, status: 503, plan: p.plan, raison: 'pas-su', message: PHRASES.pasSu };", "  if (n === null) return { ok: true, status: 200, plan: p.plan, quota: null };"],
  ['clé du geste oubliée', 'api/_lib/offres-serveur.js', '  const cleOk = cle && CLE_GESTE.test(String(cle)) ? String(cle) : null;', '  const cleOk = null;'],
  ['plan lu de la demande', 'api/_lib/offres-serveur.js', "  const d = await decisionServeur(u.id, acc, sorte, site, {", "  const d = corps && corps.plan === 'pro' ? { ok: true, status: 200 } : await decisionServeur(u.id, acc, sorte, site, {"],
  // (« deux essais sur le même compte » est tenu deux fois : la lecture ET la clé primaire de `essais_sans_carte` ;
  //  retirer l'une laisse l'autre refuser — c'est voulu. On réaffaiblit ici le marquage des AUTRES identités.)
  ['e-mail et Vinted jamais marqués', 'api/_lib/offres-serveur.js', "  await deps.enregistrerEssai(u.id, u.email, Array.isArray(ids) ? ids : [], 'sans-carte').catch(() => false);", ''],
  ['essai sans e-mail vérifié', 'api/_lib/offres-serveur.js', "  if (!u.emailConfirme) return repondre(res, 403,", '  if (false) return repondre(res, 403,'],
  ['essai malgré un e-mail déjà utilisé', 'api/_lib/offres-serveur.js', "  if (utilise === true) return repondre(res, 409,", '  if (false) return repondre(res, 409,'],
  ['lancement sans limite', 'api/_lib/offres-serveur.js', '      body: JSON.stringify({ p_owner: owner, p_places: PLACES_LANCEMENT }),', '      body: JSON.stringify({ p_owner: owner, p_places: 100000 }),'],
  ['coupon jamais vérifié', 'api/_lib/offres-serveur.js', '    return !!(c && c.id === id && c.valid !== false && Number(c.percent_off) === pourcent && c.duration === duree);', '    return true;'],
  // (22 déc., 17 h 55) −30 % aux 20 premiers, −10 % du 21e au 100e, jamais additionnés, jamais avant un paiement réussi.
  ['−30 % donné au 21e', 'api/_lib/offres-serveur.js', '  if (rang <= PLACES_PREMIERS) return', '  if (rang <= PLACES_PREMIERS + 1) return'],
  ['deux remises additionnées', 'api/_lib/offres-serveur.js', '{ discounts: [{ coupon: coupon.id }],', "{ discounts: [{ coupon: coupon.id }, ...(coupon.id === COUPON_PREMIERS_VIE ? [{ coupon: COUPON_LANCEMENT_VIE }] : [])],"],
  ['remise avant un paiement réussi', 'api/_lib/offres-serveur.js', "!(montant > 0) || !subId) return { ok: true, rang: null };", "!subId) return { ok: true, rang: null };"],
  ['facture lue à l’ancienne seulement', 'api/_lib/offres-serveur.js', '  const brutSub = (facture && facture.parent && facture.parent.subscription_details && facture.parent.subscription_details.subscription) || (facture && facture.subscription);', '  const brutSub = facture && facture.subscription;'],
  // (22 déc., 17 h 53) L'essai sur TOUTES les offres payantes, UN par compte.
  ['10 € sans essai', 'api/_lib/plan-regle.js', 'export const PLANS_ESSAI = Object.freeze([PLAN_EXTENSION, PLAN_PRO, PLAN_ILLIMITE]);', 'export const PLANS_ESSAI = Object.freeze([PLAN_PRO, PLAN_ILLIMITE]);'],
  // (24 déc., Julien : « Toutes les offres ») 24,99 € a son essai : retiré de la liste ⇒ rouge.
  ['25 € sans essai', 'api/_lib/plan-regle.js', 'export const PLANS_ESSAI = Object.freeze([PLAN_EXTENSION, PLAN_PRO, PLAN_ILLIMITE]);', 'export const PLANS_ESSAI = Object.freeze([PLAN_EXTENSION, PLAN_PRO]);'],
  // (17 h 53) UN essai par compte, toutes offres confondues : trois barrières (ligne du compte, e-mail / compte Vinted marqués,
  // clé primaire `owner`). La mutation les rend TOUTES « par offre » : un second essai d'une autre offre doit être refusé.
  ['second essai possible (autre offre, même compte)', 'api/_lib/offres-serveur.js',
    "  if (deja) return repondre(res, 409, { ok: false, raison: 'essai-utilise', message: 'Tu as déjà eu ton essai gratuit.' });", "  if (deja && deja.plan === plan) return repondre(res, 409, { ok: false, raison: 'essai-utilise', message: 'Tu as déjà eu ton essai gratuit.' });",
    "  if (utilise === true) return repondre(", "  if (utilise === true && !deja) return repondre(",
    "    if (r.status === 409) return repondre(res, 409, { ok: false, raison: 'essai-utilise', message: 'Tu as déjà eu ton essai gratuit.' });\n    if (!r.ok) return", "    if (!r.ok && r.status !== 409) return"],
  ['abonnement fini gardé', 'api/_lib/plan-regle.js', "  if (STATUTS_VIVANTS.includes(String(statut || ''))) return", "  if (statut) return"],
  ['offresAutoVinted fermé à l’Extension', 'api/_lib/plan-regle.js', "statistiques: tout, automatismes: true, offresAutoVinted: true,", "statistiques: tout, automatismes: true, offresAutoVinted: plan !== PLAN_EXTENSION,"],
  ['Gratuit : 3 offres acceptées par jour', 'api/_lib/plan-offres.js', "republications: 5, favoris: 10, offresJour: 2,", "republications: 5, favoris: 10, offresJour: 3,"],
  ['Gratuit : favoris par semaine', 'api/_lib/plan-regle.js', "  favori: Object.freeze({ plafond: LG.favoris, periode: 'mois' }),", "  favori: Object.freeze({ plafond: LG.favoris, periode: 'semaine' }),"],
  ['Extension : comptes illimités', 'api/_lib/plan-offres.js', "extension: Object.freeze({ comptesVinted: 5,", "extension: Object.freeze({ comptesVinted: null,"],
  ['compte non dit = permis', 'api/_lib/offres-serveur.js', "    if (!uidValide(compte)) return { ok: false, status: 403, plan: p.plan, raison: 'compte-inconnu', message: PHRASES.compteInconnu };", "    if (!uidValide(compte)) return { ok: true, status: 200, plan: p.plan, quota: null };"],
  ['Kops ouvert à tous', 'api/_lib/plan-regle.js', "  if (sorte === 'kops') return r.plan && droitsDuPlan(r.plan).kops !== true ?", "  if (sorte === 'kops') return false ?"],
  ['Gratuit : offres au mois', 'api/_lib/plan-regle.js', "  if (q.periode === 'jour') return", "  if (false) return"],
  ['Gratuit : toute offre sous quota (contre-offre comprise)', 'api/_lib/plan-regle.js', "      if (CLE_ACCEPTE.test(k) || (!k && verifier === true))", "      if (true)"],
  ['Gratuit : acceptation sans quota', 'api/_lib/plan-regle.js', "if (CLE_ACCEPTE.test(k) || (!k && verifier === true)) return Object.freeze({ ok: true, quota: 'offre', raison: null });", "if (CLE_ACCEPTE.test(k) || (!k && verifier === true)) return Object.freeze({ ok: true, quota: null, raison: null });"],
  ['Gratuit : achats reliés encore sous quota', 'api/_lib/plan-regle.js', "const SORTE_QUOTA = Object.freeze({ republier: 'republication', favori: 'favori', offre: 'offre' });", "const SORTE_QUOTA = Object.freeze({ republier: 'republication', favori: 'favori', offre: 'offre', achat: 'favori' });"],
  ['app : Automatismes flouté', 'src/abonnement/offresApp.js', "export const ECRANS_AUTOMATISMES = Object.freeze(['automatisations']);", "export const ECRANS_AUTOMATISMES = Object.freeze([]);"],
  ['app : 9,99 € ⇒ Ventes floutée', 'src/abonnement/offresApp.js', "  if (plan === 'extension' && !e.lectureSeule) return { actif: false, raison: null };", "  if (plan === 'extension' && !e.lectureSeule) return { actif: tab !== 'automatisations', raison: 'extension' };"],
  ['app : Gratuit voit tout', 'src/abonnement/offresApp.js', "  if (e.lectureSeule || plan === 'gratuit') return", "  if (e.lectureSeule && plan !== 'gratuit') return"],
  ['app : un écran de données sans aperçu', 'src/abonnement/offresApp.js', "export const ECRANS_SANS_DONNEES = Object.freeze(['settings',", "export const ECRANS_SANS_DONNEES = Object.freeze(['journee', 'annonces', 'settings',"],
  ['ligne sans date nette (règle de la coupure)', 'api/_lib/plan-regle.js', '  if (!Number.isFinite(t) || t <= 0) return true;', '  if (!Number.isFinite(t) || t <= 0) return false;'],
  // (23 déc., piège légal n° 5) le prix payé dit avant « S'abonner ».
  ['remise posée à l’année', 'api/_lib/offres-serveur.js', '  if (clientStripe || annuel) return null;', '  if (clientStripe) return null;'],
  ['bienvenue promise sans coupon', 'api/_lib/offres-serveur.js', '  if (bienvenue) candidats.push(', "  if (true) candidats.push("],
  ['deux remises : la première, pas la meilleure', 'api/_lib/offres-serveur.js', '  const choisi = meilleure(candidats);', '  const choisi = candidats.length ? candidats[candidats.length - 1].coupon : null;'],
  ['écran : 1er mois au prix plein', 'src/abonnement/recapPaiement.js', '  const p = remises.premier;', '  const p = null;'],
  ['écran : l’année à 10 × le mois (199,90 € au lieu de 199,99 €)', 'src/abonnement/recapPaiement.js', "annuel ? { cle: 'paiement.recap.an', centimes: an }", "annuel ? { cle: 'paiement.recap.an', centimes: c * 10 }"],
  ['écran : à vie oublié', 'src/abonnement/recapPaiement.js', '  const v = remises.vie;', '  const v = null;'],
  ['écran : la remise du serveur pas lue', 'src/abonnement/RecapPaiement.jsx', 'recapPaiement(offre, annuel, remisesDe(x, annuel))', 'recapPaiement(offre, annuel)'],
  ['paiement : autre règle que l’écran', 'api/compte.js', '  if (remise1) {\n    params.discounts = [{ coupon: remise1.coupon }];', '  if (remise1 && false) {\n    params.discounts = [{ coupon: remise1.coupon }];'],
  ['app : quota pas su = 0', 'src/abonnement/offresApp.js', '    const utilise = Number.isInteger(l.utilise) ? Math.min(l.utilise, plafond) : null;', '    const utilise = Number.isInteger(l.utilise) ? Math.min(l.utilise, plafond) : 0;'],
];
if (process.argv.includes('--prouve')) {
  let attrapees = 0;
  const temoin = fs.mkdtempSync(path.join(os.tmpdir(), 'offres-serveur-'));
  const copier = (dest) => {
    for (const d of ['api', 'scripts', 'src', path.join('public', 'legal')]) fs.cpSync(path.join(RACINE_DEPOT, d), path.join(dest, d), { recursive: true });
    fs.copyFileSync(path.join(RACINE_DEPOT, 'package.json'), path.join(dest, 'package.json'));
    try { fs.symlinkSync(fs.realpathSync(path.join(RACINE_DEPOT, 'node_modules')), path.join(dest, 'node_modules')); } catch (_) { /* pas de node_modules : les imports d'api/ s'en passent */ }
  };
  const lancer = (dest) => { try { execFileSync(process.execPath, [path.join(RACINE_DEPOT, 'scripts', 'audit-offres-serveur.cjs')], { env: { ...process.env, AUDIT_RACINE: dest }, stdio: 'pipe', timeout: 120000 }); return 0; } catch (e) { return String(e.stdout || '').split('\n').filter((l) => l.startsWith('❌')); } };
  copier(temoin);
  const t = lancer(temoin);
  console.log((t === 0 ? '✅' : '❌') + ' témoin : la copie non mutée est verte');
  for (const [nom, fichier, ...paires] of MUTATIONS) {   // (22 déc.) une mutation peut viser plusieurs textes du même fichier
    const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'offres-mut-'));
    copier(dest);
    const f = path.join(dest, fichier);
    let src = fs.readFileSync(f, 'utf8'), manque = false;
    for (let i = 0; i < paires.length; i += 2) { if (!src.includes(paires[i])) { manque = true; break; } src = src.replace(paires[i], paires[i + 1]); }
    if (manque) { console.log(`❌ mutation « ${nom} » : texte visé introuvable`); fs.rmSync(dest, { recursive: true, force: true }); continue; }
    fs.writeFileSync(f, src);
    const r = lancer(dest);
    if (r !== 0) { attrapees++; console.log(`✅ mutation « ${nom} » → ${r.length} rouge(s)\n      ${r[0] || ''}`); }
    else console.log(`❌ mutation « ${nom} » : l'audit reste VERT`);
    fs.rmSync(dest, { recursive: true, force: true });   // une copie par mutation, rendue aussitôt (le disque n'est pas infini)
  }
  fs.rmSync(temoin, { recursive: true, force: true });
  console.log(`\n${attrapees}/${MUTATIONS.length} mutations attrapées.`);
  process.exit(t === 0 && attrapees === MUTATIONS.length ? 0 : 1);
}

// ── Le monde INVENTÉ ─────────────────────────────────────────────────────────
const SERVICE = 'sb_secret_banc_offres';
const PROP = '99999999-9999-4999-8999-999999999999';
const uid = (n) => `${String(n).padStart(8, '0')}-0000-4000-8000-000000000000`;
const G = uid(1), H = uid(2), X = uid(3), S = uid(4), T = uid(5), O = uid(6), E = uid(7), E2 = uid(8), E3 = uid(9), E4 = uid(10);
const COMPTES = {
  'aa.bb.G': { id: G, email: 'g@exemple.test', email_confirmed_at: '2026-12-01T00:00:00Z' },
  'aa.bb.H': { id: H, email: 'h@exemple.test', email_confirmed_at: '2026-12-01T00:00:00Z' },
  'aa.bb.X': { id: X, email: 'x@exemple.test', email_confirmed_at: '2026-12-01T00:00:00Z' },
  'aa.bb.S': { id: S, email: 's@exemple.test', email_confirmed_at: '2026-12-01T00:00:00Z' },
  'aa.bb.T': { id: T, email: 't@exemple.test', email_confirmed_at: '2026-12-01T00:00:00Z' },
  'aa.bb.O': { id: O, email: 'o@exemple.test', email_confirmed_at: '2026-12-01T00:00:00Z' },
  'aa.bb.P': { id: PROP, email: 'p@exemple.test', email_confirmed_at: '2026-12-01T00:00:00Z' },
  'aa.bb.E': { id: E, email: 'e@exemple.test', email_confirmed_at: '2026-12-01T00:00:00Z' },
  'aa.bb.E2': { id: E2, email: 'e2@exemple.test', email_confirmed_at: null },
  'aa.bb.E3': { id: E3, email: 'deja@exemple.test', email_confirmed_at: '2026-12-01T00:00:00Z' },
  'aa.bb.E4': { id: E4, email: 'e4@exemple.test', email_confirmed_at: '2026-12-01T00:00:00Z' },
};
let base;
const remise = () => {
  base = {
    obligatoire: true,
    abonnements: {},          // owner -> { statut, fin_periode, plan, comptes_vendeurs }
    essais: {},               // owner -> { plan, plateforme, debut, fin }
    quotas: {},               // owner|action|periode -> n
    cles: new Set(),          // owner|action|periode|cle
    vinted: { [E]: ['7001'], [E3]: ['7002'], [E4]: ['7003'] },
    consommes: new Set(),     // clés `email:…` / `vinted:…` déjà utilisées
    marques: [],
    lancement: [],            // owners, dans l'ordre
    pannes: {},
    places: {},              // owner|plateforme -> [comptes Vinted, dans l'ordre] (064)
  };
};
const rep = (o, s = 200, h = {}) => new Response(typeof o === 'string' ? o : JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', ...h } });
const lireCorps = (o) => { try { return JSON.parse(String(o.body || '')); } catch (_) { return null; } };
global.fetch = async (url, o = {}) => {
  const u = decodeURIComponent(String(url)), m = o.method || 'GET', h = o.headers || {};
  const bearer = String(h.Authorization || h.authorization || '').replace(/^Bearer /, '');
  const service = h.apikey === SERVICE && !bearer;
  const moi = COMPTES[bearer];
  const owner = (/owner=eq\.([0-9a-f-]{36})/.exec(u) || [])[1];
  if (u.includes('/auth/v1/user')) return moi ? rep(moi) : rep({ msg: 'invalid' }, 401);
  if (u.includes('/rest/v1/rpc/vrm_acces')) return moi ? rep({ obligatoire: base.obligatoire, proprietaire: moi.id === PROP, acces: true, lecture: true }) : rep({}, 401);
  if (u.includes('/rest/v1/rpc/vrm_quota_prendre')) {
    if (!service) return rep({ message: 'permission denied' }, 403);
    if (base.pannes.quota) return rep('<html>522</html>', 522);
    const c = lireCorps(o) || {};
    const k = `${c.p_owner}|${c.p_action}|${c.p_periode}`;
    const n = base.quotas[k] || 0;
    if (c.p_cle && base.cles.has(`${k}|${c.p_cle}`)) return rep(n);
    if (n >= c.p_plafond) return rep(-1);
    base.quotas[k] = n + 1;
    if (c.p_cle) base.cles.add(`${k}|${c.p_cle}`);
    return rep(n + 1);
  }
  // (21 déc., offres finales) les places de comptes Vinted d'une offre (migration 064) : les premiers comptes vus, dans l'ordre.
  if (u.includes('/rest/v1/rpc/vrm_compte_offre_prendre')) {
    if (!service) return rep({ message: 'permission denied' }, 403);
    if (base.pannes.comptes) return rep('<html>522</html>', 522);
    const c = lireCorps(o) || {};
    const l = (base.places[`${c.p_owner}|${c.p_plateforme}`] = base.places[`${c.p_owner}|${c.p_plateforme}`] || []);
    const i = l.indexOf(String(c.p_compte));
    if (i >= 0) return rep(i + 1 <= c.p_plafond ? i + 1 : -1);
    if (l.length >= c.p_plafond) return rep(-1);
    l.push(String(c.p_compte));
    return rep(l.length);
  }
  if (u.includes('/rest/v1/rpc/vrm_lancement_place')) {
    if (!service) return rep({ message: 'permission denied' }, 403);
    const c = lireCorps(o) || {};
    const i = base.lancement.indexOf(c.p_owner);
    if (i >= 0) return rep(i + 1);
    if (base.lancement.length >= c.p_places) return rep(null);
    base.lancement.push(c.p_owner);
    return rep(base.lancement.length);
  }
  if (u.includes('/rest/v1/offre_lancement')) return service ? rep([], 200, { 'content-range': `0-0/${base.lancement.length}` }) : rep({}, 403);
  if (u.includes('/rest/v1/abonnements')) {
    if (service) return rep(owner && base.abonnements[owner] ? [{ ...base.abonnements[owner] }] : []);
    return rep(moi && base.abonnements[moi.id] ? [{ ...base.abonnements[moi.id] }] : []);
  }
  if (u.includes('/rest/v1/essais_sans_carte')) {
    if (!service) return rep({ message: 'permission denied' }, 403);
    if (base.pannes.essais) return rep('<html>522</html>', 522);
    if (m === 'POST') {
      const l = (lireCorps(o) || [])[0];
      if (!l || base.essais[l.owner]) return rep({ code: '23505' }, 409);
      base.essais[l.owner] = { plan: l.plan, plateforme: l.plateforme, debut: l.debut, fin: l.fin };
      return rep('', 201);
    }
    return rep(owner && base.essais[owner] ? [{ ...base.essais[owner] }] : []);
  }
  if (u.includes('/rest/v1/quotas_gratuits')) {
    if (!service) return rep({ message: 'permission denied' }, 403);
    if (base.pannes.quota) return rep('<html>522</html>', 522);
    return rep(Object.entries(base.quotas).filter(([k]) => k.startsWith(owner + '|')).map(([k, n]) => { const [, action, periode] = k.split('|'); return { action, periode, n }; }));
  }
  if (u.includes('/rest/v1/vinted_accounts')) return rep((base.vinted[owner] || []).map((v) => ({ vinted_user_id: v })));
  if (u.includes('/rest/v1/essais_gratuits')) {
    if (m === 'POST') { for (const l of (lireCorps(o) || [])) base.marques.push(l.cle); return rep('', 201); }
    if (base.pannes.registre) return rep('<html>522</html>', 522);
    return rep([...base.consommes].some((c) => u.includes('"' + c + '"')) ? [{ cle: 'x' }] : []);
  }
  if (u.includes('/rest/v1/')) return rep([]);
  return rep({ error: { message: 'hors du banc ' + u.slice(0, 60) } }, 404);
};
const faireRes = () => { const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (x) => { r.corps = x; return r; }; r.setHeader = () => {}; r.end = () => r; return r; };
const req = ({ mode, jwt, corps }) => {
  const buf = Buffer.from(JSON.stringify(corps || {}), 'utf8');
  return { method: 'POST', query: { mode }, headers: { authorization: 'Bearer ' + jwt, 'content-type': 'application/json' }, body: corps, async *[Symbol.asyncIterator]() { yield buf; } };
};

(async () => {
  Object.assign(process.env, { SUPABASE_SERVICE_KEY: SERVICE, VRM_OWNER_UID: PROP, STRIPE_SECRET_KEY: '', STRIPE_WEBHOOK_SECRET: '' });
  let compte, OS;
  // (22 déc. soir, train eBay) « VRM se lance avec Vinted seul » (api/_lib/plateformes-ouvertes.js) ferme Leboncoin,
  // Vestiaire et eBay aux clients AVANT toute règle d'offre. Les règles d'offre ci-dessous jugent le jour où Julien les
  // ouvre : elles tournent sur une COPIE de l'arbre où l'interrupteur vaut les quatre plateformes (rien d'autre ne change).
  // La porte elle-même est jugée à part (« Vinted seul ») sur l'arbre réel, et par scripts/audit-vinted-seul.cjs.
  // (24 déc., OUVERTURE d'eBay) l'arbre réel vaut ['vinted', 'ebay'] : la copie ouvre aussi Leboncoin et Vestiaire, pour juger les offres.
  const VS_AVANT = "const PLATEFORMES_POUR_TOUS = Object.freeze(['vinted', 'ebay']);";
  let RACINE_PLANS = RACINE;
  {
    const f = path.join(RACINE, 'api', '_lib', 'plateformes-ouvertes.js');
    const t = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
    if (t.includes(VS_AVANT)) {
      RACINE_PLANS = fs.mkdtempSync(path.join(require('os').tmpdir(), 'offres-ouvertes-'));
      for (const d of ['api', 'src']) fs.cpSync(path.join(RACINE, d), path.join(RACINE_PLANS, d), { recursive: true });
      fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(RACINE_PLANS, 'package.json'));
      try { fs.symlinkSync(fs.realpathSync(path.join(RACINE_DEPOT, 'node_modules')), path.join(RACINE_PLANS, 'node_modules')); } catch (_) { /* facultatif */ }
      fs.writeFileSync(path.join(RACINE_PLANS, 'api', '_lib', 'plateformes-ouvertes.js'), t.replace(VS_AVANT, "const PLATEFORMES_POUR_TOUS = Object.freeze(['vinted', 'leboncoin', 'vestiaire', 'ebay']);"));
      process.on('exit', () => { try { fs.rmSync(RACINE_PLANS, { recursive: true, force: true }); } catch (_) { /* rien */ } });
    }
  }
  try {
    compte = (await import('file://' + path.join(RACINE_PLANS, 'api', 'compte.js'))).default;
    OS = await import('file://' + path.join(RACINE_PLANS, 'api', '_lib', 'offres-serveur.js'));
  } catch (e) { dit(false, 'api/compte.js et api/_lib/offres-serveur.js se chargent', e.message); console.log(`\n${ko} rouge(s)`); process.exit(1); }
  const appel = async (mode, jwt, corps) => { const r = faireRes(); await compte(req({ mode, jwt, corps }), r); return r; };
  // (21 déc.) L'extension dit QUEL compte Vinted agit (`compte`) ; 7001 par défaut, `compte: null` pour ne rien dire.
  const permis = (jwt, sorte, site, extra = {}) => { const e = { ...extra }; if (site === 'vinted' && !('compte' in e)) e.compte = '7001'; if (e.compte === null) delete e.compte; return appel('permis', jwt, { sorte, site, ...e }); };

  console.log('── P1 · Gratuit : 5 republications par mois, la 6e refusée par le serveur');
  await essaie('P1', async () => {
    remise();
    const rs = [];
    for (let i = 1; i <= 5; i++) rs.push(await permis('aa.bb.G', 'republier', 'vinted', { cle: 'repub:' + (1000 + i) }));
    dit(rs.every((r) => r.code === 200 && r.corps.ok === true && r.corps.plan === 'gratuit') && rs[4].corps.quota.utilise === 5 && rs[4].corps.quota.plafond === 5,
      '5 republications passent (plan Gratuit, « 5/5 ce mois-ci »)', JSON.stringify(rs.map((r) => [r.code, r.corps.quota && r.corps.quota.utilise])));
    const r6 = await permis('aa.bb.G', 'republier', 'vinted', { cle: 'repub:1006' });
    dit(r6.code === 429 && r6.corps.ok === false && r6.corps.raison === 'quota' && r6.corps.action === 'republication' && /5 republications/.test(r6.corps.message) && /rien n’est parti/.test(r6.corps.message),
      'la 6e est REFUSÉE (429) et dit pourquoi : « Tu as utilisé tes 5 republications gratuits ce mois-ci : rien n’est parti »', JSON.stringify([r6.code, r6.corps]));
    const rBis = await permis('aa.bb.G', 'republier', 'vinted', { cle: 'repub:1003' });
    dit(rBis.code === 200 && rBis.corps.quota.utilise === 5, 'la même annonce (brouillon, suppression, mise en ligne) ne se recompte pas : passe, toujours 5/5', JSON.stringify([rBis.code, rBis.corps]));
    const rv = await permis('aa.bb.G', 'republier', 'vinted', { verifier: true });
    dit(rv.code === 429 && base.quotas[Object.keys(base.quotas)[0]] === 5, '« vérifier » dit le refus sans rien décompter', JSON.stringify([rv.code, base.quotas]));
    const fav = [];
    const favR = [];
    for (let i = 1; i <= 11; i++) { const rf = await permis('aa.bb.G', 'favori', 'vinted', { cle: 'fav:' + i }); favR.push(rf); fav.push(rf.code); }
    dit(fav.slice(0, 10).every((c) => c === 200) && fav[10] === 429 && favR[9].corps.quota && favR[9].corps.quota.periode === 'mois' && favR[9].corps.quota.plafond === 10,
      '10 messages aux favoris par MOIS (21 déc.), le 11e refusé', fav.join(',') + ' · ' + JSON.stringify(favR[9].corps.quota));
    // (21 déc., Julien : « 2 offres acceptées par jour ») l'acceptation automatique du Gratuit, comptée par le serveur.
    const of1 = await permis('aa.bb.G', 'offre', 'vinted', { cle: 'accepte:9001' }), of2 = await permis('aa.bb.G', 'offre', 'vinted', { cle: 'accepte:9002' });
    dit(of1.code === 200 && of2.code === 200 && of2.corps.action === 'offre' && of2.corps.quota.utilise === 2 && of2.corps.quota.plafond === 2 && of2.corps.quota.periode === 'jour',
      'Gratuit : 2 offres acceptées seules passent (« 2/2 aujourd’hui »)', JSON.stringify([of1.code, of2.code, of2.corps.quota]));
    const of3 = await permis('aa.bb.G', 'offre', 'vinted', { cle: 'accepte:9003' });
    dit(of3.code === 429 && of3.corps.ok === false && of3.corps.raison === 'quota' && of3.corps.action === 'offre' && /2 offres acceptées/.test(of3.corps.message) && /rien n’est parti/.test(of3.corps.message),
      'la 3e offre acceptée du jour est REFUSÉE (429) et dit pourquoi', JSON.stringify([of3.code, of3.corps]));
    const ofBis = await permis('aa.bb.G', 'offre', 'vinted', { cle: 'accepte:9001' });
    dit(ofBis.code === 200 && ofBis.corps.quota.utilise === 2, 'la même offre (requête rejouée) ne se recompte pas', JSON.stringify([ofBis.code, ofBis.corps]));
    const ofRef = await permis('aa.bb.G', 'offre', 'vinted', { cle: 'refuse:9004' }), ofVer = await permis('aa.bb.G', 'offre', 'vinted', { verifier: true });
    const ofContre = await permis('aa.bb.G', 'offre', 'vinted'), ofContre2 = await permis('aa.bb.G', 'offre', 'vinted', { cle: 'contre:9005' });
    dit(ofRef.code === 200 && ofVer.code === 429 && ofVer.corps.raison === 'quota' && ofContre.code === 403 && ofContre.corps.raison === 'plan' && ofContre2.code === 403,
      'refus sous SON seuil : permis sans décompte ; « vérifier » dit le quota plein ; une contre-offre automatique : refusée (« plan »)', JSON.stringify([ofRef.code, ofVer.code, ofContre.code, ofContre2.code]));
    const ach = await permis('aa.bb.G', 'achat', 'vinted', { cle: 'achat:1' });
    dit(ach.code === 403 && ach.corps.raison === 'plan', 'Gratuit : plus de quota d’achats reliés (403 « plan »)', JSON.stringify([ach.code, ach.corps]));
    // (29 déc., revue api-sécurité) Relier un achat est dans Pro : la phrase ne l'envoie pas vers Starter (qui le refuse aussi).
    dit(/Pro \(19,99/.test(ach.corps.message || '') && !/Starter/.test(ach.corps.message || ''), 'Gratuit + relier un achat : la phrase nomme l’offre qui l’ouvre vraiment (Pro), jamais Starter', ach.corps.message);
    const auto = await permis('aa.bb.G', 'auto', 'vinted'), baisse = await permis('aa.bb.G', 'baisse_prix', 'vinted'), lbc = await permis('aa.bb.G', 'republier', 'leboncoin');
    dit(auto.code === 403 && auto.corps.raison === 'plan' && baisse.code === 403 && baisse.corps.raison === 'plan' && lbc.code === 403 && lbc.corps.raison === 'plateforme', 'Gratuit : republication automatique et baisse par règle refusées (403 « plan ») ; Leboncoin refusé (« plateforme »)', JSON.stringify([auto.corps, baisse.corps, lbc.corps]));
    const bord = await permis('aa.bb.G', 'bordereau', 'vinted');
    dit(bord.code === 200, 'un bordereau n’est jamais refusé (un colis ne reste pas en plan)');
    remise(); base.pannes.quota = true;
    const rp = await permis('aa.bb.G', 'republier', 'vinted', { cle: 'repub:1' });
    dit(rp.code === 503 && rp.corps.ok === false && rp.corps.raison === 'pas-su', 'compteur muet ⇒ refusé, « réessaie dans un moment » (jamais un quota offert)', JSON.stringify([rp.code, rp.corps]));
  });

  console.log('── P2 · une demande forgée ne change rien');
  await essaie('P2', async () => {
    remise();
    const r = await permis('aa.bb.G', 'auto', 'vinted', { plan: 'pro', abonne: true, proprietaire: true });
    dit(r.code === 403 && r.corps.plan === 'gratuit', '« plan: pro » écrit dans la demande : refusé, le plan vient de la base', JSON.stringify([r.code, r.corps]));
    const r2 = await appel('permis', 'aa.bb.inconnu', { sorte: 'auto', site: 'vinted' });
    dit(r2.code === 401, 'sans session : 401, rien décidé');
    const r3 = await permis('aa.bb.G', 'voler', 'vinted');
    dit(r3.code === 400, 'une sorte de geste inconnue : 400');
  });

  console.log('── P3 · l’abonnement expire pendant la session');
  await essaie('P3', async () => {
    remise();
    // (22 déc., grille) 25 € (`illimite`) : Vinted ET eBay ; 20 € (`pro`) : SA plateforme seule.
    base.abonnements[H] = { statut: 'active', fin_periode: '2027-01-20T00:00:00Z', plan: 'illimite', comptes_vendeurs: null };
    const a1 = await permis('aa.bb.H', 'auto', 'vinted');   // (23 déc., train 6) eBay « Bientôt » pour un client : l'offre se juge sur Vinted
    const a2 = await permis('aa.bb.H', 'republier', 'vinted', { cle: 'repub:1' });
    dit(a1.code === 200 && a2.code === 200 && a2.corps.quota === null, 'abonné 25 € : automatisme et republication sans quota', JSON.stringify([a1.corps, a2.corps]));
    base.abonnements[H] = { ...base.abonnements[H], statut: 'canceled', fin_periode: '2026-12-19T00:00:00Z' };
    const b1 = await permis('aa.bb.H', 'auto', 'vinted');
    const b2 = await permis('aa.bb.H', 'republier', 'vinted', { cle: 'repub:2' });
    const b3 = await permis('aa.bb.H', 'republier', 'ebay', { cle: 'repub:3' });
    dit(b1.code === 403 && b1.corps.raison === 'plan' && b1.corps.plan === 'gratuit', 'le paiement s’arrête : le geste payant suivant est REFUSÉ par le serveur (automatisme 403)', JSON.stringify([b1.code, b1.corps]));
    dit(b2.code === 200 && b2.corps.quota && b2.corps.quota.utilise === 1 && b3.code === 403, '… la republication retombe sous le quota du Gratuit (1/5), eBay n’est plus dans l’offre', JSON.stringify([b2.corps, b3.code]));
    base.abonnements[H] = { ...base.abonnements[H], statut: 'active', fin_periode: '2027-02-20T00:00:00Z' };
    const c1 = await permis('aa.bb.H', 'auto', 'vinted');
    dit(c1.code === 200 && c1.corps.plan === 'illimite', 'renouvelé : tout revient à l’instant', JSON.stringify(c1.corps));
    base.abonnements[H] = { ...base.abonnements[H], statut: 'past_due' };
    dit((await permis('aa.bb.H', 'auto', 'ebay')).code === 200, 'paiement en retard (Stripe réessaie) : rien n’est coupé avant la fin');
  });

  console.log('── P4 · chaque offre, le propriétaire, les abonnés d’avant');
  await essaie('P4', async () => {
    remise();
    base.abonnements[X] = { statut: 'active', fin_periode: null, plan: 'extension', comptes_vendeurs: null };
    const ex = await Promise.all([permis('aa.bb.X', 'auto', 'vinted'), permis('aa.bb.X', 'offre', 'vinted'), permis('aa.bb.X', 'republier', 'vinted', { cle: 'r' }), permis('aa.bb.X', 'favori', 'vestiaire'), permis('aa.bb.X', 'republier', 'leboncoin')]);
    dit(ex[0].code === 200 && ex[1].code === 200 && ex[2].code === 200 && ex[2].corps.quota === null && ex[3].code === 403 && ex[4].code === 403,
      'Extension : automatismes, offres, republications sur Vinted sans quota ; Vestiaire et Leboncoin refusés', ex.map((r) => r.code).join(','));
    base.abonnements[S] = { statut: 'active', fin_periode: null, plan: 'solo', comptes_vendeurs: { plateforme: 'leboncoin' } };
    const so = await Promise.all([permis('aa.bb.S', 'auto', 'leboncoin'), permis('aa.bb.S', 'republier', 'vinted', { cle: 'r' }), permis('aa.bb.S', 'bordereau', 'vinted')]);
    dit(so[0].code === 200 && so[1].code === 403 && so[1].corps.raison === 'plateforme' && so[2].code === 200, '15 € Leboncoin : Leboncoin oui ; Vinted refusé (sauf un bordereau)', so.map((r) => r.code).join(','));
    const pr = await Promise.all([permis('aa.bb.P', 'auto', 'ebay'), permis('aa.bb.P', 'republier', 'vinted', { cle: 'r' })]);
    dit(pr.every((r) => r.code === 200 && r.corps.plan === 'illimite' && !r.corps.quota), 'le propriétaire de l’installation : tout, toujours, sans abonnement', JSON.stringify(pr.map((r) => r.corps)));
    base.abonnements[O] = { statut: 'active', fin_periode: null, plan: null, comptes_vendeurs: null };
    const vi = await Promise.all([permis('aa.bb.O', 'auto', 'ebay'), permis('aa.bb.O', 'republier', 'leboncoin', { cle: 'r' })]);
    dit(vi.every((r) => r.code === 200 && r.corps.plan === null), 'abonné d’avant les CGV du 19 déc. (plan illisible) : jamais bridé', JSON.stringify(vi.map((r) => r.corps)));
    base.obligatoire = false;
    const lib = await Promise.all([permis('aa.bb.G', 'auto', 'ebay'), permis('aa.bb.G', 'republier', 'vinted', { cle: 'r' })]);
    dit(lib.every((r) => r.code === 200 && r.corps.plan === null && !r.corps.quota), 'abonnement pas encore obligatoire (paiements fermés) : un compte sans abonnement garde tout, comme avant', JSON.stringify(lib.map((r) => r.corps)));
  });

  console.log('── P5 · (21 déc.) les comptes Vinted de chaque offre, Kops à 20 € seulement');
  await essaie('P5', async () => {
    remise();
    const g1 = await permis('aa.bb.G', 'republier', 'vinted', { cle: 'c1', compte: '8001' });
    const g2 = await permis('aa.bb.G', 'republier', 'vinted', { cle: 'c2', compte: '8002' });
    const g1b = await permis('aa.bb.G', 'republier', 'vinted', { cle: 'c3', compte: '8001' });
    dit(g1.code === 200 && g2.code === 403 && g2.corps.raison === 'comptes' && g2.corps.comptes && g2.corps.comptes.plafond === 1 && g1b.code === 200,
      'Gratuit : 1 compte Vinted — le premier vu garde sa place, un 2e compte est REFUSÉ (raison « comptes », plafond 1)', JSON.stringify([g1.code, g2.code, g2.corps, g1b.code]));
    const sans = await permis('aa.bb.G', 'republier', 'vinted', { cle: 'c5', compte: null });
    const faux = await permis('aa.bb.G', 'republier', 'vinted', { cle: 'c4', compte: 'abc' });
    dit(sans.code === 403 && sans.corps.raison === 'compte-inconnu' && faux.code === 403 && faux.corps.raison === 'compte-inconnu', 'Gratuit : l’extension ne dit pas quel compte (ou un compte illisible) ⇒ refusé, jamais une place offerte', JSON.stringify([sans.corps, faux.corps]));
    base.abonnements[X] = { statut: 'active', fin_periode: null, plan: 'extension', comptes_vendeurs: null };
    const ext = [];
    for (let i = 1; i <= 6; i++) ext.push(await permis('aa.bb.X', 'auto', 'vinted', { compte: String(9000 + i) }));
    dit(ext.slice(0, 5).every((r) => r.code === 200) && ext[5].code === 403 && ext[5].corps.raison === 'comptes' && ext[5].corps.comptes.plafond === 5, 'Extension : 5 comptes Vinted passent, le 6e est REFUSÉ', ext.map((r) => r.code).join(','));
    const kx = await permis('aa.bb.X', 'kops', 'vinted', { compte: '9001', verifier: true });
    dit(kx.code === 403 && kx.corps.raison === 'kops', 'Extension : Kops refusé (Tout VRM seulement)', JSON.stringify([kx.code, kx.corps]));
    const kg = await permis('aa.bb.G', 'kops', 'vinted', { compte: '8001', verifier: true });
    dit(kg.code === 403, 'Gratuit : Kops refusé', JSON.stringify([kg.code, kg.corps]));
    base.abonnements[H] = { statut: 'active', fin_periode: null, plan: 'pro', comptes_vendeurs: null };
    const pro = [];
    for (let i = 1; i <= 12; i++) pro.push(await permis('aa.bb.H', 'auto', 'vinted', { compte: String(7100 + i) }));
    const kp = await permis('aa.bb.H', 'kops', 'vinted', { verifier: true });
    dit(pro.every((r) => r.code === 200) && kp.code === 200 && !(base.places[`${H}|vinted`]), 'Tout VRM : 12 comptes Vinted et Kops passent, aucune place comptée', JSON.stringify([pro.map((r) => r.code).join(','), kp.code]));
    base.pannes.comptes = true;
    const pan = await permis('aa.bb.X', 'auto', 'vinted', { compte: '9001' });
    dit(pan.code === 503 && pan.corps.raison === 'pas-su', 'Extension, registre des places muet ⇒ 503 « pas su », jamais permis', JSON.stringify([pan.code, pan.corps]));
    base.pannes.comptes = false; base.obligatoire = false;
    const libre = await permis('aa.bb.G', 'auto', 'vinted', { compte: '8009' });
    dit(libre.code === 200 && libre.corps.plan === null, 'paiements pas encore exigés : aucun plafond de comptes', JSON.stringify(libre.corps));
  });

  console.log('── E1 · l’essai sans carte (10, 20 ou 25 €), une fois par compte');
  await essaie('E1', async () => {
    remise();
    const t0 = Date.now();
    // (24 déc., offres par site) Ici Vinted ET eBay sont ouverts : sans site choisi, l'essai est refusé (jamais deviné) — le client envoie le sien.
    const r0 = await appel('essai-sans-carte', 'aa.bb.E', { plan: 'pro' });
    dit(r0.code === 400 && r0.corps && r0.corps.raison === 'plateforme', '(24 déc.) deux versions ouvertes, aucun site choisi : essai refusé (le site n’est jamais deviné)', JSON.stringify([r0.code, r0.corps]));
    const r = await appel('essai-sans-carte', 'aa.bb.E', { plan: 'pro', plateforme: 'vinted' });
    const e = base.essais[E];
    const duree = e ? Date.parse(e.fin) - Date.parse(e.debut) : 0;
    dit(r.code === 200 && r.corps.ok && e && e.plan === 'pro' && Math.abs(duree - 3 * 86400000) < 5000 && Date.parse(e.debut) >= t0 - 5000,
      'essai Tout VRM (21 déc. : le seul essai) : commence, 3 jours, début et fin rangés par le serveur', JSON.stringify([r.code, r.corps, e]));
    dit(base.marques.includes('email:e@exemple.test') && base.marques.includes('vinted:7001'), '… son e-mail vérifié et son compte Vinted sont marqués « essai utilisé »', base.marques.join(','));
    const p1 = await permis('aa.bb.E', 'auto', 'vinted'), p2 = await permis('aa.bb.E', 'kops', 'vinted', { verifier: true }), p1b = await permis('aa.bb.E', 'auto', 'ebay');
    dit(p1.code === 200 && p1.corps.plan === 'pro' && p2.code === 200 && p1b.code === 403, 'pendant l’essai à 20 € : tout VRM sur SA plateforme (Vinted), Kops compris ; eBay non', JSON.stringify([p1.corps, p2.corps, p1b.code]));
    const r2 = await appel('essai-sans-carte', 'aa.bb.E', { plan: 'pro', plateforme: 'vinted' });
    dit(r2.code === 409 && r2.corps.raison === 'essai-utilise', 'un 2e essai sur le même compte : refusé', JSON.stringify([r2.code, r2.corps]));
    base.essais[E] = { ...base.essais[E], debut: '2026-12-01T00:00:00Z', fin: '2026-12-04T00:00:00Z' };
    const p3 = await permis('aa.bb.E', 'auto', 'vinted'), p4 = await permis('aa.bb.E', 'republier', 'vinted', { cle: 'r' });
    dit(p3.code === 403 && p4.code === 200 && p4.corps.plan === 'gratuit', 'essai fini : retour seul au Gratuit, rien prélevé (aucun appel à Stripe)', JSON.stringify([p3.corps, p4.corps]));
    const r3 = await appel('essai-sans-carte', 'aa.bb.E2', { plan: 'pro', plateforme: 'vinted' });
    dit(r3.code === 403 && r3.corps.raison === 'email' && !base.essais[E2], 'e-mail pas confirmé : refusé', JSON.stringify([r3.code, r3.corps]));
    base.consommes.add('email:deja@exemple.test');
    const r4 = await appel('essai-sans-carte', 'aa.bb.E3', { plan: 'pro', plateforme: 'vinted' });
    dit(r4.code === 409 && r4.corps.raison === 'essai-utilise' && !base.essais[E3], 'un autre compte VRM avec un e-mail déjà utilisé : refusé', JSON.stringify([r4.code, r4.corps]));
    base.consommes.add('vinted:7003');
    const r5 = await appel('essai-sans-carte', 'aa.bb.E4', { plan: 'pro', plateforme: 'vinted' });
    dit(r5.code === 409 && !base.essais[E4], 'un compte Vinted déjà utilisé pour un essai (autre e-mail) : refusé', JSON.stringify([r5.code, r5.corps]));
    base.consommes.clear(); base.pannes.registre = true;
    const r6 = await appel('essai-sans-carte', 'aa.bb.E4', { plan: 'pro', plateforme: 'vinted' });
    dit(r6.code === 503 && !base.essais[E4], 'registre muet : pas d’essai (jamais un faux cadeau)', JSON.stringify([r6.code, r6.corps]));
    base.pannes.registre = false;
    // (24 déc., Julien : « Toutes les offres ») l'essai de 3 jours vaut aussi pour 24,99 € (eBay ouvert sur cette copie ;
    // tant qu'eBay est « Bientôt », la route le dit en 409 `bientot`, jamais par `PLANS_ESSAI`).
    const r6i = await appel('essai-sans-carte', 'aa.bb.E4', { plan: 'illimite' });
    const ei = base.essais[E4];
    dit(r6i.code === 200 && r6i.corps.ok === true && ei && ei.plan === 'illimite' && Math.abs(Date.parse(ei.fin) - Date.parse(ei.debut) - 3 * 86400000) < 5000,
      'essai à 24,99 € : commence, 3 jours, rangé par le serveur (24 déc. : toutes les offres)', JSON.stringify([r6i.code, r6i.corps, ei]));
    // (22 déc., 17 h 53, décision de Julien) L'essai couvre TOUTES les offres payantes : l'offre à 10 € a SON essai.
    const r8 = await appel('essai-sans-carte', 'aa.bb.T', { plan: 'solo', plateforme: 'leboncoin' });
    const r8b = await appel('essai-sans-carte', 'aa.bb.T', { plan: 'gratuit' });
    dit(r8.code === 400 && r8b.code === 400 && !base.essais[T], 'pas d’essai sur l’ancienne offre « Une plateforme » (plus vendue) ni sur le Gratuit', `${r8.code} · ${r8b.code}`);
    // (23 déc., merge du train eBay) Ces règles tournent sur la COPIE où les quatre plateformes sont ouvertes : un choix hors
    // liste est refusé ici ; eBay FERMÉ à l'essai est jugé sur l'ARBRE RÉEL juste après (PLATEFORMES_EXTENSION = ['vinted']).
    const r7e = await appel('essai-sans-carte', 'aa.bb.T', { plan: 'extension', plateforme: 'depop' });
    const PR = await import('file://' + path.join(RACINE, 'api', '_lib', 'plan-regle.js'));
    dit(JSON.stringify(PR.PLATEFORMES_EXTENSION) === JSON.stringify(['vinted', 'ebay']), 'arbre réel : l’essai à 9,99 / 19,99 € propose Vinted et eBay (ouverture du 24 déc.), jamais Leboncoin ni Vestiaire', JSON.stringify(PR.PLATEFORMES_EXTENSION));
    const r7 = await appel('essai-sans-carte', 'aa.bb.T', { plan: 'extension', plateforme: 'vinted' });
    const pT = await permis('aa.bb.T', 'auto', 'vinted'), pTe = await permis('aa.bb.T', 'auto', 'ebay'), pTia = await permis('aa.bb.T', 'ia', 'vinted');
    dit(r7e.code === 400 && r7.code === 200 && base.essais[T] && base.essais[T].plan === 'extension' && base.essais[T].plateforme === 'vinted' && pT.code === 200 && pT.corps.plan === 'extension' && pTe.code === 403,
      '(17 h 53) l’offre à 9,99 € A son essai de 3 jours sans carte, sur SA plateforme (Vinted ; plateforme hors liste refusée)', JSON.stringify([r7e.code, r7.code, base.essais[T], pT.code, pTe.code, pTia.code]));
    // UN essai par compte, TOUTES offres confondues : après 10 €, ni 20 € ni 25 € ; e-mail ou compte Vinted déjà marqués : refusé.
    const r7b = await appel('essai-sans-carte', 'aa.bb.T', { plan: 'pro', plateforme: 'vinted' }), r7c = await appel('essai-sans-carte', 'aa.bb.T', { plan: 'illimite' });
    // (24 déc., Julien : « Toutes les offres ») 24,99 € A son essai : après celui à 9,99 €, refusé comme second essai (409), plus d'office (400).
    dit(r7b.code === 409 && r7c.code === 409 && r7b.corps.raison === 'essai-utilise' && r7c.corps.raison === 'essai-utilise' && base.essais[T].plan === 'extension', 'un second essai (19,99 € ou 24,99 €, même compte) : refusé, le premier reste', `${r7b.code} · ${r7c.code}`);
    base.consommes.add('email:deja@exemple.test');
    const r7d = await appel('essai-sans-carte', 'aa.bb.E3', { plan: 'pro', plateforme: 'vinted' });
    dit(r7d.code === 409 && !base.essais[E3], 'un second essai à 19,99 € par un autre compte VRM au même e-mail : refusé', `${r7d.code}`);
    delete base.essais[T];
    base.abonnements[T] = { statut: 'active', fin_periode: null, plan: 'pro' };
    const r9 = await appel('essai-sans-carte', 'aa.bb.T', { plan: 'pro', plateforme: 'vinted' });
    dit(r9.code === 409 && !base.essais[T], 'déjà abonné : pas d’essai', `${r9.code}`);
    const r10 = await appel('essai-sans-carte', 'aa.bb.P', { plan: 'pro', plateforme: 'vinted' });
    dit(r10.code === 409 && !base.essais[PROP], 'le propriétaire : rien à essayer', `${r10.code}`);
  });

  console.log('── L1 · l’offre de lancement : −30 % à vie aux 20 premiers, −10 % à vie du 21e au 100e');
  await essaie('L1', async () => {
    remise();
    const C30 = { id: 'vrm_premiers_vie', valid: true, percent_off: 30, duration: 'forever' };
    const C10 = { id: 'vrm_lancement_vie', valid: true, percent_off: 10, duration: 'forever' };
    const coupons = { vrm_premiers_vie: { ...C30 }, vrm_lancement_vie: { ...C10 } };
    const poses = [];
    const stripeApi = async (m, chemin, corps) => {
      if (m === 'GET' && chemin.startsWith('coupons/')) { const c = coupons[decodeURIComponent(chemin.split('/')[1])]; return c ? { ok: true, data: c } : { ok: false, status: 404 }; }
      if (m === 'POST' && chemin.startsWith('subscriptions/')) { poses.push({ sub: chemin.split('/')[1], corps }); return { ok: true, data: {} }; }
      return { ok: false, status: 404 };
    };
    // La VRAIE forme de Stripe (API 2025+) : l'abonnement d'une facture est sous `parent.subscription_details.subscription`,
    // `facture.subscription` n'existe plus. (Les anciennes versions : `subscription` à la racine, lu aussi.)
    const facture = (i, montant = 1400) => ({ object: 'invoice', amount_paid: montant, status: 'paid', billing_reason: 'subscription_create',
      parent: { type: 'subscription_details', subscription_details: { subscription: 'sub_' + i, metadata: {} } } });
    const coupon = (p) => p && p.corps && Array.isArray(p.corps.discounts) ? p.corps.discounts.map((d) => d.coupon) : [];
    const rangs = [];
    for (let i = 1; i <= 100; i++) rangs.push((await OS.remiseLancement(uid(1000 + i), facture(i), stripeApi)).rang);
    const vingt = poses.slice(0, 20), suivants = poses.slice(20);
    dit(rangs.every((r, i) => r === i + 1) && poses.length === 100 && poses.every((p, i) => p.sub === 'sub_' + (i + 1)),
      'facture à la forme récente (`parent.subscription_details.subscription`) : les 100 premiers ont chacun une place, posée sur LEUR abonnement', `${rangs.slice(0, 3)}… ${poses.length} posés · ${poses[0] && poses[0].sub}`);
    dit(vingt.every((p) => coupon(p).join() === 'vrm_premiers_vie') && suivants.every((p) => coupon(p).join() === 'vrm_lancement_vie'),
      '(17 h 55) rangs 1 à 20 : −30 % à vie ; rangs 21 à 100 : −10 % à vie — un 21e ne reçoit JAMAIS −30 %', `${coupon(poses[19])} · ${coupon(poses[20])}`);
    dit(poses.every((p) => coupon(p).length === 1),
      'jamais deux remises additionnées : UN seul coupon par abonnement (il remplace le premier mois, le filleul, le partenaire)', JSON.stringify(poses.filter((p) => coupon(p).length !== 1).slice(0, 2)));
    dit(OS.couponDuRang && OS.couponDuRang(20).id === 'vrm_premiers_vie' && OS.couponDuRang(21).id === 'vrm_lancement_vie' && OS.couponDuRang(100).id === 'vrm_lancement_vie' && OS.couponDuRang(101) === null && OS.couponDuRang(0) === null && OS.couponDuRang(null) === null,
      'la règle du rang : 20 ⇒ −30 %, 21 ⇒ −10 %, 100 ⇒ −10 %, 101 ou illisible ⇒ rien');
    const p101 = await OS.remiseLancement(uid(1101), facture(101), stripeApi);
    dit(p101.ok === true && p101.rang === null && poses.length === 100, 'le 101e : aucune place, aucun coupon à vie (il garde le −10 % du premier mois de la page de paiement)', JSON.stringify(p101));
    const rejoue = await OS.remiseLancement(uid(1007), facture(7), stripeApi);
    dit(rejoue.rang === 7 && base.lancement.length === 100 && coupon(poses[poses.length - 1]).join() === 'vrm_premiers_vie', 'webhook rejoué, ou ABONNÉ QUI REVIENT après une résiliation : le même rang (7), toujours −30 %, aucune place de plus', JSON.stringify(rejoue));
    const places = await OS.placesLancement(stripeApi);
    dit(places && places.restantes === 0 && places.restantesPremiers === 0, '« il en reste N » lu de la base : 0 et 0', JSON.stringify(places));
    remise(); poses.length = 0;
    const pl0 = await OS.placesLancement(stripeApi);
    dit(pl0 && pl0.restantes === 100 && pl0.restantesPremiers === 20, '… 100 et 20 quand personne n’a encore payé', JSON.stringify(pl0));
    for (let i = 1; i <= 5; i++) await OS.remiseLancement(uid(3000 + i), facture(i), stripeApi);
    const pl5 = await OS.placesLancement(stripeApi);
    dit(pl5 && pl5.restantesPremiers === 15 && pl5.restantes === 95, '5 payants : « il en reste 15 » (sur 20), 95 (sur 100)', JSON.stringify(pl5));
    remise(); poses.length = 0;
    // Jamais avant un paiement RÉUSSI : facture à 0 € (essai Stripe, coupon à 100 %), facture sans abonnement.
    const zero = await OS.remiseLancement(uid(2001), facture(1, 0), stripeApi);
    const sansSub = await OS.remiseLancement(uid(2004), { amount_paid: 1400 }, stripeApi);
    dit(zero.rang === null && sansSub.rang === null && base.lancement.length === 0 && poses.length === 0, 'aucune remise ni place avant un paiement réussi (facture à 0 €, facture sans abonnement)', JSON.stringify([zero, sansSub]));
    const ancienne = await OS.remiseLancement(uid(2005), { amount_paid: 1400, subscription: 'sub_ancienne' }, stripeApi);
    dit(ancienne.rang === 1 && poses.length === 1 && poses[0].sub === 'sub_ancienne', 'l’ancienne forme (`subscription` à la racine) est lue aussi', JSON.stringify(ancienne));
    remise(); poses.length = 0;
    coupons.vrm_premiers_vie = { ...C30, percent_off: 25 };
    const faux = await OS.remiseLancement(uid(2002), facture(2), stripeApi);
    const plFaux = await OS.placesLancement(stripeApi);
    dit(faux.rang === null && base.lancement.length === 0 && poses.length === 0 && plFaux === null, 'coupon des 20 premiers différent chez Stripe (25 %) : rien n’est posé ni promis (places « pas su »)', JSON.stringify([faux, plFaux]));
    coupons.vrm_premiers_vie = { ...C30 }; coupons.vrm_lancement_vie = { ...C10, duration: 'once' };
    const faux2 = await OS.remiseLancement(uid(2006), facture(6), stripeApi);
    dit(faux2.rang === null && poses.length === 0, 'coupon −10 % « une fois » au lieu de « pour toujours » : rien', JSON.stringify(faux2));
    delete coupons.vrm_lancement_vie; delete coupons.vrm_premiers_vie;
    const absent = await OS.remiseLancement(uid(2003), facture(3), stripeApi);
    dit(absent.rang === null && poses.length === 0 && (await OS.placesLancement(stripeApi)) === null, 'coupons absents : rien, et la page ne dit rien');
  });

  console.log('\n── `offresAutoVinted` : l’acceptation automatique au-dessus du prix mini (offre à 10 €)');
  await essaie('offresAutoVinted', async () => {
    const P = await import('file://' + path.join(RACINE, 'api', '_lib', 'plan-regle.js'));
    const d = (plan) => P.droitsDuPlan(plan).offresAutoVinted;
    dit(['gratuit', 'extension', 'solo', 'pro'].every((p) => d(p) === true), 'le droit : Gratuit (sous quota), Extension, Une plateforme, Toutes', JSON.stringify(['gratuit', 'extension', 'solo', 'pro'].map(d)));
    const regle = (plan, extra = {}) => ({ plan, bride: false, plateforme: null, ...extra });
    const g = P.decisionGeste(regle('gratuit'), 'vinted', 'offre', { cle: 'accepte:1' }), g0 = P.decisionGeste(regle('gratuit'), 'vinted', 'offre');
    const e = P.decisionGeste(regle('extension'), 'vinted', 'offre'), ev = P.decisionGeste(regle('extension'), 'vestiaire', 'offre');
    dit(g.ok === true && g.quota === 'offre' && g0.ok === false && g0.raison === 'plan' && e.ok === true && e.quota === null && ev.ok === false && ev.raison === 'plateforme',
      'le geste (sorte `offre`) : au Gratuit, une acceptation sous le quota `offre`, rien d’autre ; à l’Extension sans quota sur Vinted, pas ailleurs', JSON.stringify([g, g0, e, ev]));
    dit(P.QUOTAS_GRATUIT.offre && P.QUOTAS_GRATUIT.offre.plafond === 2 && P.QUOTAS_GRATUIT.offre.periode === 'jour' && !P.QUOTAS_GRATUIT.achat
        && P.periodeQuota('offre', Date.parse('2026-12-21T22:30:00Z')) === 'D2026-12-21' && P.periodeQuota('offre', Date.parse('2026-12-21T23:30:00Z')) === 'D2026-12-22',
      'quota `offre` : 2 par JOUR de Paris (23 h 30 à Paris = le jour même, minuit passé = le lendemain) ; plus de quota d’achats', JSON.stringify([P.QUOTAS_GRATUIT, P.periodeQuota('offre', Date.parse('2026-12-21T23:30:00Z'))]));
  });

  // (23 déc., piège légal n° 5) « Avant de payer, le client voit le prix qu'il paiera vraiment » : UNE règle pour la remise du
  // premier paiement (`remisePremierPaiement`), lue par le paiement ET par l'écran ; l'écran dit le prix réduit en euros.
  console.log('\n── R1 · le prix payé, dit avant « S’abonner » : −10 % le 1er mois (code), −30 % / −10 % à vie');
  await essaie('R1', async () => {
    const OSr = await import('file://' + path.join(RACINE, 'api', '_lib', 'offres-serveur.js'));
    const coupons = { vrm_bienvenue_mois: { id: 'vrm_bienvenue_mois', valid: true, percent_off: 10, duration: 'once' }, VRM_PARRAINAGE_10: { id: 'VRM_PARRAINAGE_10', percent_off: 10, duration: 'repeating', duration_in_months: 1 }, PART_15: { id: 'PART_15', percent_off: 15, duration: 'forever' } };
    const stripeApi = async (m, chemin) => { const c = coupons[decodeURIComponent(chemin.split('/')[1] || '')]; return m === 'GET' && c ? { ok: true, data: c } : { ok: false, status: 404 }; };
    const R = (o) => OSr.remisePremierPaiement({ stripeApi, partenaire: async () => '', filleul: async () => '', codePartenaire: async () => '', ...o });
    const fil = await R({ filleul: async () => 'VRM_PARRAINAGE_10' });
    const bien = await R({});
    const part = await R({ partenaire: async () => 'PART_15', filleul: async () => 'VRM_PARRAINAGE_10' });
    const code = await R({ codePartenaire: async () => 'VRM_PARRAINAGE_10' });
    const an = await R({ annuel: true, filleul: async () => 'VRM_PARRAINAGE_10' });
    const client = await R({ clientStripe: true });
    const muet = await R({ filleul: async () => undefined });
    const muetCode = await R({ codePartenaire: async () => undefined });
    dit(fil && fil.source === 'parrainage' && fil.coupon === 'VRM_PARRAINAGE_10' && fil.pourcent === 10 && fil.premierMoisSeul === true
        && bien && bien.source === 'lancement' && bien.coupon === 'vrm_bienvenue_mois' && bien.pourcent === 10 && bien.premierMoisSeul === true
        && part && part.source === 'partenaire' && part.pourcent === 15 && part.premierMoisSeul === false
        && code && code.premierMoisSeul === true && code.pourcent === 10
        && an === null && client === null && muet && muet.pasSu === 'filleul' && muetCode && muetCode.pasSu === 'code',
      'la remise du 1er paiement : UNE, la meilleure (partenaire 15 % à vie > filleul −10 % 1 mois) ; filleul / code / bienvenue −10 % le 1er mois ; jamais à l’année ni pour un client qui revient ; pas su ⇒ dit', JSON.stringify({ fil, bien, part, code, an, client, muet, muetCode }));
    delete coupons.vrm_bienvenue_mois;
    dit((await R({})) === null, 'coupon de bienvenue absent chez Stripe : aucune remise (jamais promise sans être posée)');
    const compte = fs.readFileSync(path.join(RACINE, 'api', 'compte.js'), 'utf8');
    const nAppels = (compte.match(/await remisePremierPaiement\(\{/g) || []).length;
    dit(nAppels === 2 && /remisePremierMois: remise1 && !remise1\.pasSu \? \{ source: remise1\.source, pourcent: remise1\.pourcent, premierMoisSeul: remise1\.premierMoisSeul \}/.test(compte) && /\n  if \(remise1\) \{\n    params\.discounts = \[\{ coupon: remise1\.coupon \}\];/.test(compte) && /codePartenaire: \(\) => remiseCodePartenaire\(u\.id\), stripeApi(?:, places: \(\) => placesLancement\(stripeApi\))? \}\);\n  if \(remise1 && remise1\.pasSu\) return repondre\(res, 503/.test(compte),
      'api/compte.js : le paiement pose le coupon de CETTE règle, et mode=abonnement la rend à l’écran (une règle, deux lecteurs)', `appels=${nAppels}`);
    const A = await import('file://' + path.join(RACINE, 'src', 'abonnement', 'recapPaiement.js'));
    const LANC = (premiers, restantes) => ({ places: 100, restantes, pourcent: 10, premiers: { places: 20, restantes: premiers, pourcent: 30 } });
    const x1 = { remisePremierMois: { source: 'filleul', pourcent: 10, premierMoisSeul: true } };
    const r1 = A.recapPaiement('pro', false, A.remisesDe(x1, false));
    const r30 = A.recapPaiement('pro', false, A.remisesDe({ ...x1, lancement: LANC(5, 85) }, false));
    const r10 = A.recapPaiement('pro', false, A.remisesDe({ lancement: LANC(0, 30) }, false));
    const rFin = A.recapPaiement('pro', false, A.remisesDe({ lancement: LANC(0, 0) }, false));
    const rAn = A.recapPaiement('pro', true, A.remisesDe(x1, true));
    const rPart = A.recapPaiement('pro', false, A.remisesDe({ remisePremierMois: { source: 'partenaire', pourcent: 15, premierMoisSeul: false } }, false));
    const rExt = A.recapPaiement('extension', false, A.remisesDe({ ...x1, lancement: LANC(5, 85) }, false));
    dit(r1.centimes === 1999 && r1.premier && r1.premier.centimes === 1799 && r1.premier.cle === 'paiement.recap.premier' && r1.vie === null,
      'Tout VRM avec un code : 17,99 € le 1er mois, puis 19,99 €', JSON.stringify(r1));
    dit(r30.vie && r30.vie.pourcent === 30 && r30.vie.centimes === 1399 && r30.vie.places === 20 && r10.vie && r10.vie.pourcent === 10 && r10.vie.centimes === 1799 && r10.vie.places === 100 && r10.premier === null && rFin.vie === null,
      'à vie : −30 % = 13,99 € (20 premiers) tant qu’il reste une place, puis −10 % = 17,99 € (jusqu’au 100e), plus rien après', JSON.stringify([r30.vie, r10.vie, rFin.vie]));
    dit(rAn.premier === null && rAn.centimes === 19999 && rPart.premier && rPart.premier.centimes === null && rPart.premier.cle === 'paiement.recap.remiseAutre' && rExt.premier.centimes === 899 && rExt.vie.centimes === 699,
      'à l’année : aucune remise du 1er mois ; une remise de plus d’un mois : dite sans chiffre inventé ; 9,99 € : 8,99 € puis 6,99 € à vie', JSON.stringify([rAn.premier, rPart.premier, rExt.premier, rExt.vie]));
    const regl = fs.readFileSync(path.join(RACINE, 'src', 'ecrans', 'Reglages.jsx'), 'utf8');
    const rcomp = fs.readFileSync(path.join(RACINE, 'src', 'abonnement', 'RecapPaiement.jsx'), 'utf8');
    dit(/recapPaiement\(offre, annuel, remisesDe\(x, annuel\)\)/.test(rcomp) && (regl.match(/<RecapPaiement x=\{e\} offre=/g) || []).length === 2,
      'l’écran : chaque récapitulatif avant « S’abonner » lit la remise du serveur');
  });

  console.log('\n── L\'écran : ce que la réponse du serveur ouvre (src/abonnement/offresApp.js)');
  await essaie('offresApp', async () => {
    const A = await import('file://' + path.join(RACINE, 'src', 'abonnement', 'offresApp.js'));
    const gratuit = { ok: true, obligatoire: true, proprietaire: false, acces: false, lecture: true, plan: 'gratuit' };
    const ext = { ok: true, obligatoire: true, proprietaire: false, acces: true, lecture: true, plan: 'extension', statut: 'active' };
    const toutes = { ok: true, obligatoire: true, proprietaire: false, acces: true, lecture: true, plan: 'pro', statut: 'active' };
    const proprio = { ...gratuit, proprietaire: true };
    const ap = (x, t) => A.apercuDeLEcran(x, t);
    // (21 déc., Julien) Gratuit ET Extension : VRM en aperçu, Aujourd'hui compris ; seuls les écrans sans donnée restent nets.
    const DONNEES = ['journee', 'ventes', 'achats', 'compta', 'stats', 'annonces', 'messages', 'stock', 'colis'];
    const SANS = ['settings', 'menu', 'premierspas', 'parrainage', 'extension', 'connexions', 'adistance'];
    // (23 déc., option B, Julien : « c'est à partir de 19,99 la compta ») l'Argent (compta, Statistiques, Ma semaine) n'est plus
    //    un aperçu flouté au Gratuit : la carte « dès 19,99 € » le REMPLACE (porteCompta, aucun montant dans la page).
    const PORTE = ['compta', 'dashboard', 'semaine', 'comptabilite'];
    // (23 déc. soir, lot achats-sans-kops — Julien : « tu peux voir le détail, mais pas la somme et les calculs qui vont avec »)
    //    le DÉTAIL du Gratuit est NET (`ECRANS_DETAIL_GRATUIT` : Aujourd'hui, Ventes, Achats, litiges, Annonces, comptes) ; les
    //    autres écrans à données (messages, stock, colis) restent en aperçu ; ancien abonné : tout en aperçu « ancien ».
    const DETAIL = A.ECRANS_DETAIL_GRATUIT.filter((t) => !PORTE.includes(t));
    // (23 déc., arbitrage n° 2) + Messages (lus nets, réponses à la main) et l'impression des bordereaux (`cat_bord`).
    dit(['journee', 'ventes', 'achats', 'annonces', 'messages', 'cat_bord'].every((t) => DETAIL.includes(t))
      && DETAIL.every((t) => { const r = ap(gratuit, t); return !r.actif && r.raison == null; })
      && DONNEES.filter((t) => !PORTE.includes(t) && !DETAIL.includes(t)).every((t) => ap(gratuit, t).actif) && SANS.every((t) => !ap(gratuit, t).actif)
      && PORTE.every((t) => { const r = ap(gratuit, t); return !r.actif && r.raison === 'compta'; })
      && ['journee', 'ventes', 'achats', 'annonces'].every((t) => ap({ ...gratuit, finAncien: '2026-12-01T00:00:00.000Z' }, t).raison === 'ancien'),
      'Gratuit : le détail net (Aujourd’hui, Ventes, Achats, Annonces, Messages, bordereaux), l’Argent remplacé par la carte « dès 19,99 € », stock et colis en aperçu, écrans sans donnée ouverts');
    // (21 déc. soir, Julien) Extension : ses colis et l'impression de ses bordereaux nets (Colis, bordereaux, expédition,
    //    retraits) ; ventes, achats, annonces, Aujourd'hui, compta, stats, messages, stock en aperçu avec SA carte.
    // (22 déc., QA D1) Ces colis vivent dans Ventes (« À envoyer ») et Achats (« À retirer ») : deux écrans RÉELS en aperçu avec
    //    une ZONE nette (`zoneNette`), jamais un onglet déplacé (colis, cat_bord, retraits ne sont jamais montés).
    // (22 déc., Julien : « à 10 € tu vois tes ventes mais t'as pas la somme, tu vois tes annonces ») Ventes et Annonces NETTES ;
    //    Achats en aperçu avec sa zone « À retirer » nette ; Aujourd'hui, compta, stats, messages, stock floutés.
    // (22 déc. soir, grille du 22 déc.) 9,99 € = tout VRM sans IA : AUCUN écran en aperçu, aucune carte d'offre ; la base dit
    //    « pas d'accès » (068 pas appliquée) ⇒ la règle du 8 nov. (lecture seule), jamais SA carte « Dans l'offre Tout VRM ».
    const ZONES = ['achats'];
    dit(DONNEES.every((t) => !ap(ext, t).actif) && SANS.every((t) => !ap(ext, t).actif) && ['stock'].every((t) => ap(gratuit, t).actif) && !ap(gratuit, 'messages').actif,
      '9,99 € : TOUS les écrans nets (Aujourd’hui, Ventes, Achats, Argent, Annonces…), stock en aperçu au Gratuit, messages nets', JSON.stringify(DONNEES.filter((t) => ap(ext, t).actif)));
    dit(ZONES.every((t) => !ap(gratuit, t).zoneNette), 'Gratuit : aucune zone nette');
    dit(DONNEES.every((t) => ap({ ...ext, acces: false }, t).raison !== 'extension'), '9,99 €, la base dit « pas d’accès VRM » : jamais la carte « Dans l’offre Tout VRM »');
    dit(!ap(gratuit, 'automatisations').actif && !ap(ext, 'automatisations').actif,
      '(21 déc.) l’écran Automatismes reste NET au Gratuit et à 9,99 €');
    dit(['journee', 'ventes', 'compta', 'stats', 'annonces'].every((t) => !ap(toutes, t).actif && !ap(proprio, t).actif), 'Toutes les plateformes et le propriétaire : aucun aperçu');
    dit(!ap(null, 'compta').actif && !ap(undefined, 'compta').actif && !ap({ autre: 1 }, 'compta').actif, '« pas su » (réponse absente ou illisible) : aucun aperçu de plus');
    dit(ap({ ...gratuit, finAncien: '2026-12-01T00:00:00.000Z' }, 'ventes').raison === 'ancien', 'ancien abonné : raison « ancien » (le « Pourquoi ? » s’affiche)');
    const el = (ts) => ({ getAttribute: (k) => (k === A.ATTR_DATE_LIGNE && ts !== undefined ? String(ts) : null), hasAttribute: (k) => k === A.ATTR_DATE_LIGNE && ts !== undefined, querySelector: () => null });
    const net = A.netParDate('2026-12-01T00:00:00.000Z');
    dit(net(el(Date.parse('2026-11-30T10:00:00Z'))) === true && net(el(Date.parse('2026-12-02T10:00:00Z'))) === false && net(el(undefined)) === false && net(el('abc')) === false,
      'résiliation : une ligne d’AVANT la fin reste nette ; d’après, sans date ou date illisible : floutée');
    dit(A.netParDate('') === null && A.netParDate('pas une date') === null, 'fin illisible : aucune ligne rendue nette par la date');
    dit(A.tsLigne('2026-11-30T10:00:00Z') === String(Date.parse('2026-11-30T10:00:00Z')) && A.tsLigne('') === undefined && A.tsLigne(null) === undefined, 'la date posée sur une ligne : lue, ou rien (jamais 0)');
    const q = A.lignesQuotas({ quotas: { republication: { utilise: 3, plafond: 5, periode: 'mois' }, offre: { utilise: 7, plafond: 2, periode: 'jour' }, favori: { utilise: null, plafond: 10, periode: 'semaine' } } });
    const qd = Object.fromEntries(q.map((l) => [l.action, l]));
    dit(qd.republication.utilise === 3 && !qd.republication.plein && qd.offre.utilise === 2 && qd.offre.plein && qd.offre.periode === 'jour' && qd.favori.utilise === null && !qd.favori.plein && qd.favori.periode === 'semaine',
      'quotas à l’écran : « 3/5 », plein au plafond, « — » quand le serveur n’a pas pu compter (jamais 0)', JSON.stringify(q));
    dit(A.lignesQuotas(toutes).length === 0 && A.lignesQuotas(null).length === 0, 'hors Gratuit : aucune ligne de quota');
  });

  console.log(`\n${ko ? '❌' : '✅'} audit-offres-serveur : ${ok} vert(s), ${ko} rouge(s)`);
  // « Vinted seul », sur l'arbre RÉEL : un client n'a aucun geste Leboncoin / Vestiaire / eBay ; le propriétaire garde tout.
  if (RACINE_PLANS !== RACINE) {
    const OSr = await import('file://' + path.join(RACINE, 'api', '_lib', 'offres-serveur.js'));
    const cli = [];
    for (const site of ['leboncoin', 'vestiaire']) cli.push(await OSr.decisionServeur('aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee', { proprietaire: false, obligatoire: false }, 'clic', site, {}));
    dit(cli.every((d) => d && d.ok === false && d.raison === 'bientot'), 'arbre réel : un client ⇒ « bientot » sur Leboncoin et Vestiaire (eBay ouvert le 24 déc.)', JSON.stringify(cli.map((d) => d && d.raison)));
  }
  process.exit(ko ? 1 : 0);
})();
