#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  audit-ia-offertes-chrome — LES 10 ANNONCES IA OFFERTES PAR L'IA DE CHROME (24 déc. 2026)
//  Julien, mot pour mot : « l'IA de Chrome, elle peut [l']utiliser pour les 10 annonces gratuites ».
//  La règle UNIQUE : `porteIaChrome` (api/_lib/plan-regle.js), suivie par l'app (src/abonnement/porteIaOffertes.js,
//  src/publier/moteurIA.js), le serveur (route api/ai.js?mode=en-ligne, action « chrome ») et l'extension (messages seuls,
//  `iaDansOffre` : fermée à 9,99 €, inchangée).
//  Ce banc EXÉCUTE les vrais modules (import ESM) et prouve :
//    A. la règle : Gratuit fermé · 9,99 € ouvert pour une annonce jusqu'à 10, fermé à la 21e, fermé pour un message ·
//       19,99 € (et 24,99 €) ouvert · « pas su » fermé ; `iaPermise` (la porte globale) reste fermée à 9,99 € ;
//    B. le serveur : l'action « chrome » prend la place dans le MÊME compteur que l'IA en ligne (`vrm_ia_prendre`, sorte
//       « annonce », coût 0, total 10), refuse la 11e, refuse un message, le Gratuit, l'essai, « pas su » ; 19,99 € sans compteur ;
//    C. l'app : à 9,99 € le moteur d'une ANNONCE est Chrome (place prise au serveur UNE fois, avant toute session), fermé pour
//       une réponse, fermé à la 21e (« epuise »), fermé si le serveur refuse ; Gratuit et « pas su » fermés ; 19,99 € ouvert
//       sans compteur ; sans l'IA de Chrome, l'IA en ligne reprend les 10 annonces (la promesse reste vraie partout).
//  `--racine <dossier>` : jouer sur un autre arbre (le code d'avant doit être ROUGE). `--mutations` : chaque garde affaiblie
//  doit rendre le banc rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const args = process.argv.slice(2);
const iR = args.indexOf('--racine');
const RACINE = iR >= 0 ? path.resolve(args[iR + 1]) : path.resolve(__dirname, '..');
const MUTER = args.includes('--mutations');

const MUTATIONS = [
  ['la 21e annonce ouverte', 'api/_lib/plan-regle.js', "return utilise < IA_EN_LIGNE[plan].annonces ? 'offerte' : 'epuise';", "return utilise <= IA_EN_LIGNE[plan].annonces ? 'offerte' : 'epuise';"],
  ['un message ouvert à 9,99 €', 'api/_lib/plan-regle.js', "export const USAGES_IA_OFFERTE = Object.freeze(['annonce', 'categorie']);", "export const USAGES_IA_OFFERTE = Object.freeze(['annonce', 'categorie', 'reponse']);"],
  ['compteur « pas su » ouvert', 'api/_lib/plan-regle.js', "if (!Number.isInteger(utilise) || utilise < 0) return 'pas-su';", "if (!Number.isInteger(utilise) || utilise < 0) return 'offerte';"],
  ['plan « pas su » ouvert', 'api/_lib/plan-regle.js', "if (typeof plan !== 'string' || !Object.prototype.hasOwnProperty.call(RANG_OFFRE, plan)) return 'pas-su';", "if (typeof plan !== 'string' || !Object.prototype.hasOwnProperty.call(RANG_OFFRE, plan)) return 'offerte';"],
  ['porte globale ouverte à 9,99 €', 'api/_lib/plan-regle.js', '  ia: PLAN_PRO,', '  ia: PLAN_EXTENSION,'],
  ['serveur : usage non vérifié', 'api/_lib/ia-en-ligne.js', "    if (!iaOfferteUsage(droitsC.plan, sorteC)) return repondre(res, 403, { ok: false, raison: 'usage-hors-offre', message: HORS_OFFRE_CHROME });\n", ''],
  ['serveur : un autre total que celui des offertes', 'api/_lib/ia-en-ligne.js', 'p_total: droitsC.annonces, p_budget_micro', 'p_total: droitsC.annonces + 1, p_budget_micro'],
  ['serveur : Chrome compté comme une dépense', 'api/_lib/ia-en-ligne.js', 'p_cout_micro: 0, p_plafond_global_micro', 'p_cout_micro: 1, p_plafond_global_micro'],
  ['serveur : un autre compteur', 'api/_lib/ia-en-ligne.js', "p_owner: u.id, p_sorte: 'annonce', p_periode: periode, p_article: connuC", "p_owner: u.id, p_sorte: 'chrome', p_periode: periode, p_article: connuC"],
  ['app : essai (pas d’offertes au serveur) ouvert', 'src/abonnement/porteIaOffertes.js', "    if (e.offertes !== true) return 'hors-offre';", ''],
  ['app : compteur pas lu ouvert', 'src/abonnement/porteIaOffertes.js', "    if (!e || typeof e !== 'object' || e.ok !== true) return 'pas-su';", "    if (!e || typeof e !== 'object' || e.ok !== true) return 'offerte';"],
  ['app : session ouverte sans prendre la place', 'src/abonnement/porteIaOffertes.js', '      const r = await tenir();', '      const r = { ok: true };'],
  ['app : la place prise à chaque session', 'src/abonnement/porteIaOffertes.js', '    if (!pris) pris = Promise.resolve()', '    pris = null; if (!pris) pris = Promise.resolve()'],
  ['app : Chrome jamais ouvert pour les offertes', 'src/publier/moteurIA.js', '        const porte = () => true;', '        const porte = () => false;'],
];

const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/(^|[^:'"`\\])\/\/.*$/, '$1')).join('\n');
// (24 déc.) Les mutations se jouent EN PLACE (un arbre copié par mutation = 70 Mo × 14 : le disque partagé ne le tient pas) :
// le fichier muté est TOUJOURS remis tel quel (finally, et à l'interruption).
async function jouer(racine) {
  const ko = [];
  const ok = (cond, quoi) => { if (!cond) ko.push(quoi); };
  const f = (r) => path.join(racine, r);
  const url = (r) => pathToFileURL(f(r)).href;
  globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };

  // ── A. LA RÈGLE ──────────────────────────────────────────────────────────
  let R;
  try { R = await import(url('api/_lib/plan-regle.js')); } catch (e) { return ['import impossible (plan-regle) : ' + e.message]; }
  ok(typeof R.porteIaChrome === 'function', 'A. règle absente : porteIaChrome (api/_lib/plan-regle.js)');
  const P = (plan, usage, utilise) => (typeof R.porteIaChrome === 'function' ? R.porteIaChrome({ plan, usage, utilise }) : 'absente');
  const ouvert = (x) => x === 'ouverte' || x === 'offerte';
  for (const u of ['annonce', 'categorie', 'reponse', 'message', 'negociation']) ok(!ouvert(P('gratuit', u, 0)), `A. Gratuit fermé (${u})`);
  for (let n = 0; n < 10; n++) ok(P('extension', 'annonce', n) === 'offerte', `A. 9,99 € : annonce n° ${n + 1} ouverte (compteur ${n})`);
  ok(P('extension', 'categorie', 3) === 'offerte', 'A. 9,99 € : la catégorie d’une annonce ouverte');
  ok(P('extension', 'annonce', 10) === 'epuise' && P('extension', 'annonce', 11) === 'epuise' && P('extension', 'annonce', 17) === 'epuise', 'A. 9,99 € : 11e annonce fermée (« epuise » : dès 19,99 €) ; un compteur déjà à 17 (l’ancien plafond de 20) ⇒ épuisé, jamais négatif');
  for (const u of ['reponse', 'message', 'negociation', 'ticket', '', undefined]) ok(!ouvert(P('extension', u, 0)), `A. 9,99 € : ${JSON.stringify(u)} fermé (seulement créer une annonce)`);
  for (const p of ['pro', 'illimite']) for (const u of ['annonce', 'reponse', 'negociation']) ok(P(p, u, 999) === 'ouverte' && P(p, u, undefined) === 'ouverte', `A. ${p} : ${u} ouvert, sans compteur`);
  for (const p of [null, undefined, '', 'inconnu', '__proto__', 'constructor']) ok(P(p, 'annonce', 0) === 'pas-su', `A. plan ${JSON.stringify(p)} : « pas su » ⇒ fermé`);
  for (const n of [undefined, null, -1, 2.5, '3', NaN]) ok(P('extension', 'annonce', n) === 'pas-su', `A. 9,99 € compteur ${JSON.stringify(n)} : « pas su » ⇒ fermé`);
  ok(typeof R.iaChromeOuverte === 'function' && R.iaChromeOuverte({ plan: 'extension', usage: 'annonce', utilise: 9 }) === true && R.iaChromeOuverte({ plan: 'extension', usage: 'annonce', utilise: 10 }) === false, 'A. iaChromeOuverte = la même règle');
  ok(R.iaPermise('extension') === false && R.iaPermise('gratuit') === false && R.iaPermise('pro') === true, 'A. la porte GLOBALE de l’IA ne bouge pas (9,99 € fermée, messages compris)');

  // ── B. LE SERVEUR ────────────────────────────────────────────────────────
  let M;
  try { M = await import(url('api/_lib/ia-en-ligne.js')); } catch (e) { ko.push('B. import impossible (ia-en-ligne) : ' + e.message); }
  if (M) {
    const T = Date.parse('2026-12-24T12:00:00Z'), fin = '2027-01-24T00:00:00Z';
    const faireSql = () => {
      const S = { n: 0, gens: new Map(), appels: [] };
      S.rpc = async (nom, p) => {
        S.appels.push([nom, p]);
        if (nom !== 'vrm_ia_prendre') return { ok: true, data: { ok: true } };
        if (!(p.p_total >= 1)) return { ok: true, data: { ok: false, raison: 'non-abonne' } };
        if (p.p_sorte !== 'annonce' && p.p_sorte !== 'reponse') return { ok: true, data: { ok: false, raison: 'demande' } };
        let credit;
        if (S.gens.has(p.p_generation)) credit = false;
        else { const rang = [...S.gens.values()].filter((g) => g.article === p.p_article).length; credit = rang % Math.max(1, p.p_gen_par_credit) === 0; }
        if (credit && S.n >= p.p_total) return { ok: true, data: { ok: false, raison: 'quota', utilise: S.n, total: p.p_total } };
        if (!S.gens.has(p.p_generation)) S.gens.set(p.p_generation, { article: p.p_article });
        if (credit) S.n++;
        return { ok: true, data: { ok: true, credit, utilise: S.n, total: p.p_total } };
      };
      return S;
    };
    let nG = 0;
    const vraieHeure = Date.now.bind(Date); Date.now = () => vraieHeure() + nG * 4000;   // (26 déc.) 20 par minute au plus (`prendreDebit`) : les demandes s'espacent
    const gen = () => 'gench' + String(++nG).padStart(8, '0');
    const appeler = async (owner, ab, sql, corps, fournisseur = async () => { throw new Error('jamais'); }) => {
      const r = { code: 0, corps: null, setHeader() {}, status(c) { r.code = c; return r; }, json(o) { r.corps = o; return r; } };
      let fournisseurAppele = false;
      await M.routeIaEnLigne({ method: 'POST', headers: {} }, r, corps, {
        utilisateurDe: async () => ({ id: owner }), lireAbonnement: async () => ab, lireCompteurs: async () => ({ annonce: sql.n, reponse: 0 }),
        lireGlobal: async () => 0, rpc: sql.rpc, articleConnu: async () => false, proprietaire: async () => null, maintenant: () => T + nG * 4000,   // 20 par minute au plus : les demandes s’espacent
        fournisseur: async (...a) => { fournisseurAppele = true; return fournisseur(...a); }, cle: '', palier: '', verdictsBanc: async () => null,
      });
      r.fournisseurAppele = fournisseurAppele;
      return r;
    };
    const chrome = (owner, ab, sql, sorte = 'annonce') => appeler(owner, ab, sql, { action: 'chrome', sorte, article: '', generation: gen() });
    const paye = (plan) => ({ plan, statut: 'active', fin_periode: fin });

    // 9,99 € payé : 10 annonces passent, la 11e est refusée — le MÊME compteur que l'IA en ligne
    { const sql = faireSql(); const owner = 'b-999';
      const r10 = []; for (let i = 0; i < 10; i++) r10.push(await chrome(owner, paye('extension'), sql));
      ok(r10.every((r) => r.code === 200 && r.corps && r.corps.ok === true), 'B. 9,99 € : les 10 annonces par Chrome acceptées (' + r10.map((r) => r.code).join(',') + ')');
      ok(r10[9].corps && r10[9].corps.utilise === 10 && r10[9].corps.total === 10, 'B. 9,99 € : le compteur dit 10/10 après la 10e');
      const r11 = await chrome(owner, paye('extension'), sql);
      ok(r11.code === 403 && r11.corps && r11.corps.ok === false && r11.corps.raison === 'quota', `B. 9,99 € : la 11e refusée (quota) — reçu ${r11.code} ${r11.corps && r11.corps.raison}`);
      const prises = sql.appels.filter(([n]) => n === 'vrm_ia_prendre').map(([, p]) => p);
      ok(prises.length === 11 && prises.every((p) => p.p_sorte === 'annonce' && p.p_total === 10 && p.p_cout_micro === 0), 'B. la place est prise dans le compteur « annonce » de l’IA en ligne (vrm_ia_prendre, total 10, coût 0)');
      ok(![...r10, r11].some((r) => r.fournisseurAppele), 'B. rien n’est envoyé au fournisseur d’IA en ligne pour Chrome'); }
    // 9,99 € : un message refusé, sans rien prendre
    { const sql = faireSql();
      const r = await chrome('b-999m', paye('extension'), sql, 'reponse');
      ok(r.code === 403 && r.corps && r.corps.ok === false && !sql.appels.length, `B. 9,99 € : un message par Chrome refusé, rien pris (reçu ${r.code})`); }
    // Gratuit, essai, impayé : refusés, rien pris
    for (const [nom, ab] of [['Gratuit', paye('gratuit')], ['9,99 € en essai', { plan: 'extension', statut: 'trialing', fin_periode: fin }], ['9,99 € impayé', { plan: 'extension', statut: 'past_due', fin_periode: fin }], ['aucun abonnement', null]]) {
      const sql = faireSql(); const r = await chrome('b-' + nom, ab, sql);
      ok(r.code === 403 && r.corps && r.corps.ok === false && !sql.appels.length, `B. ${nom} : Chrome refusé, rien pris (reçu ${r.code})`);
    }
    // « pas su » (abonnement illisible) : 503, rien pris
    { const sql = faireSql(); const r = await chrome('b-pas-su', undefined, sql);
      ok(r.code === 503 && r.corps && r.corps.ok === false && !sql.appels.length, `B. abonnement « pas su » : 503, fermé (reçu ${r.code})`); }
    // 19,99 € : ouvert, sans compteur
    { const sql = faireSql(); const r = await chrome('b-1999', paye('pro'), sql);
      ok(r.code === 200 && r.corps && r.corps.ok === true && r.corps.compte === false && !sql.appels.length, `B. 19,99 € : ouvert sans compteur (reçu ${r.code})`); }
    // la route : l'action « chrome » passe AVANT la porte de l'IA en ligne (elle n'appelle pas le modèle) et prend `iaOfferteUsage`
    const route = sansCommentaires(fs.readFileSync(f('api/_lib/ia-en-ligne.js'), 'utf8'));
    ok(/iaOfferteUsage\(droitsC\.plan, sorteC\)/.test(route), 'B. la route lit la règle partagée `iaOfferteUsage` (plan-regle.js)');
  }

  // ── C. L'APP ─────────────────────────────────────────────────────────────
  try {
    const N = await import(url('src/iaNavigateur.js'));
    await import(url('src/abonnement/porteIa.js'));
    const abo = await import(url('src/abonnement/etatAbonnement.js'));
    const MI = await import(url('src/publier/moteurIA.js'));
    let PO = null; try { PO = await import(url('src/abonnement/porteIaOffertes.js')); } catch (_) { PO = null; }
    ok(!!PO && typeof PO.porteChromeIci === 'function', 'C. src/abonnement/porteIaOffertes.js (porteChromeIci) présent');
    let sessions = 0;
    const faux = { LanguageModel: { availability: async () => 'available', create: async () => { sessions++; return { prompt: async () => '{}', destroy() {} }; } } };
    const sansChrome = {};
    const etat = (utilise, extra = {}) => ({ ok: true, plan: 'extension', offertes: true, actif: false, branche: false, illimite: false, annonces: { utilise, total: 10 }, reponses: { utilise: 0, total: 0 }, ...extra });
    // un faux réseau : la route, action « chrome » (réponse au choix) ; toute autre action ⇒ erreur
    const reseau = (rep) => { const n = { chrome: 0, autres: 0 }; return { n, fetcher: async (u, o) => { const c = JSON.parse(o.body); if (c.action === 'chrome') { n.chrome++; return { json: async () => rep(c) }; } n.autres++; return { json: async () => ({ ok: false, raison: 'pas-su' }) }; } }; };
    const essai = async ({ sorte = 'annonce', w = faux, e, rep = () => ({ ok: true, credit: true, utilise: 4, total: 20 }) }) => {
      const R0 = reseau(rep);
      const m = await MI.moteurIA({ sorte, w, fetcher: R0.fetcher, lireEnLigne: async () => e });
      let cree = null;
      if (m.api) { try { await m.api.create({}); await m.api.create({}); cree = true; } catch (_) { cree = false; } }
      return { m, n: R0.n, cree };
    };

    // « pas su » : aucun plan publié par le serveur
    sessions = 0;
    { const x = await essai({ e: etat(0) });
      ok(x.m.moteur !== 'chrome' && !x.m.api && sessions === 0 && x.n.chrome === 0, `C. « pas su » (plan pas lu) : Chrome fermé (moteur ${x.m.moteur})`); }
    // Gratuit
    abo.publierAbonnement({ plan: 'gratuit', acces: true });
    { const x = await essai({ e: { ok: true, offertes: false, actif: false, annonces: { utilise: 0, total: 0 } } });
      ok(x.m.moteur !== 'chrome' && !x.m.api && x.n.chrome === 0, `C. Gratuit : Chrome fermé (moteur ${x.m.moteur})`); }
    // 9,99 €
    abo.publierAbonnement({ plan: 'extension', acces: true, statut: 'active' });
    ok(N.apiModele(faux) === null, 'C. 9,99 € : la porte globale de Chrome reste fermée (messages, négociation…)');
    sessions = 0;
    { const x = await essai({ e: etat(3) });
      ok(x.m.moteur === 'chrome' && x.cree === true, `C. 9,99 € : une annonce (compteur 3/10) ⇒ l’IA de Chrome (moteur ${x.m.moteur}, session ${x.cree})`);
      ok(x.n.chrome === 1 && sessions === 2, `C. 9,99 € : la place prise au serveur UNE fois pour la génération, avant les sessions (${x.n.chrome} prise(s), ${sessions} session(s))`); }
    { const x = await essai({ sorte: 'categorie', e: etat(9) });
      ok(x.m.moteur === 'chrome' && x.cree === true && x.n.chrome === 1, 'C. 9,99 € : la catégorie de la 10e annonce ⇒ Chrome'); }
    sessions = 0;
    { const x = await essai({ e: etat(10) });
      ok(x.m.moteur !== 'chrome' && !x.m.api && x.m.offerte === 'epuise' && x.n.chrome === 0 && sessions === 0, `C. 9,99 € : 11e annonce (10/10) fermée, « epuise » (moteur ${x.m.moteur}, offerte ${x.m.offerte})`); }
    sessions = 0;
    { const x = await essai({ sorte: 'reponse', e: etat(0) });
      ok(x.m.moteur !== 'chrome' && !x.m.api && x.n.chrome === 0 && sessions === 0, `C. 9,99 € : un message ⇒ Chrome fermé (moteur ${x.m.moteur})`); }
    sessions = 0;
    { const x = await essai({ e: etat(2), rep: () => ({ ok: false, raison: 'quota', utilise: 10, total: 10 }) });
      ok(x.cree === false && sessions === 0, 'C. 9,99 € : le serveur refuse la place ⇒ aucune session de Chrome'); }
    sessions = 0;
    { const x = await essai({ e: etat(0, { offertes: false }) });
      ok(x.m.moteur !== 'chrome' && !x.m.api && sessions === 0, 'C. 9,99 € en essai (le serveur ne donne pas d’offertes) : Chrome fermé'); }
    { const x = await essai({ e: null });
      ok(x.m.moteur !== 'chrome' && !x.m.api, 'C. 9,99 € : compteur « pas su » (état illisible) ⇒ fermé'); }
    // 9,99 € SANS l'IA de Chrome : les 10 annonces passent par l'IA en ligne (la promesse reste vraie partout)
    { const x = await essai({ w: sansChrome, e: etat(3, { actif: true, branche: true }) });
      ok(x.m.moteur === 'en-ligne', `C. 9,99 € sans Chrome : l’IA en ligne reprend les annonces offertes (moteur ${x.m.moteur})`); }
    // 19,99 €
    abo.publierAbonnement({ plan: 'pro', acces: true, statut: 'active' });
    sessions = 0;
    { const x = await essai({ e: { ok: true, offertes: false, actif: false, annonces: { utilise: 0, total: 25 } } });
      ok(x.m.moteur === 'chrome' && x.cree === true && x.n.chrome === 0, `C. 19,99 € : Chrome ouvert, sans compteur (moteur ${x.m.moteur}, ${x.n.chrome} prise)`); }
    { const x = await essai({ sorte: 'reponse', e: null });
      ok(x.m.moteur === 'chrome', 'C. 19,99 € : un message ⇒ Chrome ouvert'); }
  } catch (e) { ko.push('C. app : ' + (e && e.message)); }
  return ko;
}

(async () => {
  const ko = await jouer(RACINE);
  if (ko.length) console.log('ROUGE audit-ia-offertes-chrome :\n  - ' + ko.join('\n  - '));
  else console.log('VERT audit-ia-offertes-chrome : Gratuit fermé ; 9,99 € = Chrome pour une annonce jusqu’à 20 (même compteur, serveur), fermé à la 21e et pour un message ; 19,99 € ouvert ; « pas su » fermé ; sans Chrome, l’IA en ligne.');
  if (!MUTER) process.exit(ko.length ? 1 : 0);
  if (ko.length) process.exit(1);
  let survivantes = 0;
  const { execFileSync } = require('child_process');
  for (const [nom, fic, avant, apres] of MUTATIONS) {
    const p = path.join(RACINE, fic);
    const t = fs.readFileSync(p, 'utf8');
    if (!t.includes(avant)) { console.log(`  ✗ mutation « ${nom} » : texte introuvable dans ${fic}`); survivantes++; continue; }
    const remettre = () => fs.writeFileSync(p, t);
    process.once('SIGINT', () => { remettre(); process.exit(130); });
    let rouge = false;
    try {
      fs.writeFileSync(p, t.replace(avant, apres));
      try { execFileSync(process.execPath, [__filename, '--racine', RACINE], { stdio: 'pipe' }); } catch (_) { rouge = true; }
    } finally { remettre(); }
    console.log(`  ${rouge ? '✓' : '✗'} mutation « ${nom} » ⇒ ${rouge ? 'rouge' : 'SURVIT'}`);
    if (!rouge) survivantes++;
  }
  console.log(survivantes ? `ROUGE : ${survivantes} mutation(s) survivante(s)` : `VERT : les ${MUTATIONS.length} mutations rendent le banc rouge`);
  process.exit(survivantes ? 1 : 0);
})();
