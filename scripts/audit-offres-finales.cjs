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
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

// ── --prouve : chaque mutation dans une COPIE de l'arbre doit rougir ─────────
const MUTATIONS = [
  ['Extension à 15 €', 'api/_lib/plan-offres.js', 'export const PRIX_EXTENSION_CENTIMES = 1000;', 'export const PRIX_EXTENSION_CENTIMES = 1500;'],
  ['Tout VRM à 19,99 €', 'api/_lib/plan-offres.js', 'export const PRIX_PRO_CENTIMES = 2000;', 'export const PRIX_PRO_CENTIMES = 1999;'],
  ['une 4e offre vendue', 'api/_lib/plan-offres.js', "export const OFFRES_VENDUES = Object.freeze(['gratuit', 'extension', 'pro']);", "export const OFFRES_VENDUES = Object.freeze(['gratuit', 'extension', 'solo', 'pro']);"],
  ['Gratuit : 2 comptes', 'api/_lib/plan-offres.js', 'gratuit: Object.freeze({ comptesVinted: 1,', 'gratuit: Object.freeze({ comptesVinted: 2,'],
  ['Extension : CRM compris', 'api/_lib/plan-offres.js', "extension: Object.freeze({ comptesVinted: 5, republications: null, favoris: null, offresJour: null, kops: false, crm: false,", "extension: Object.freeze({ comptesVinted: 5, republications: null, favoris: null, offresJour: null, kops: false, crm: true,"],
  ['Extension : Kops compris', 'api/_lib/plan-offres.js', "extension: Object.freeze({ comptesVinted: 5, republications: null, favoris: null, offresJour: null, kops: false,", "extension: Object.freeze({ comptesVinted: 5, republications: null, favoris: null, offresJour: null, kops: true,"],
  ['Gratuit : favoris par semaine', 'api/_lib/plan-regle.js', "  favori: Object.freeze({ plafond: LG.favoris, periode: 'mois' }),", "  favori: Object.freeze({ plafond: LG.favoris, periode: 'semaine' }),"],
  ['accès pas lu = libre', 'api/_lib/offres-serveur.js', "  if (!acc || typeof acc !== 'object') return { ok: false, status: 503, plan: null, raison: 'pas-su', message: PHRASES.pasSu };", "  if (!acc || typeof acc !== 'object') return { ok: true, status: 200, plan: null, quota: null };"],
  ['compte non dit = permis', 'api/_lib/offres-serveur.js', "    if (!uidValide(compte)) return { ok: false, status: 403, plan: p.plan, raison: 'compte-inconnu', message: PHRASES.compteInconnu };", "    if (!uidValide(compte)) return { ok: true, status: 200, plan: p.plan, quota: null };"],
  ['registre des comptes muet = permis', 'api/_lib/offres-serveur.js', "    if (dc === 'pas-su') return { ok: false, status: 503, plan: p.plan, raison: 'pas-su', message: PHRASES.pasSu };", "    if (dc === 'pas-su') return { ok: true, status: 200, plan: p.plan, quota: null };"],
  ['l’extension ne dit plus le compte', 'vinted-sync-extension/background.js', "{ verifier: !!opts.sansPrendre, cle: opts.cle, compte: uid }", "{ verifier: !!opts.sansPrendre, cle: opts.cle }"],
  ['CRM eBay ouvert à tous', 'api/ebay.js', "droitsDuPlan(pCrm.plan).crm !== true", "false"],
  ['solo encore payable', 'api/_lib/plan-regle.js', 'export const PLANS_PAYANTS = Object.freeze(OFFRES_VENDUES.filter((p) => p !== PLAN_GRATUIT));', "export const PLANS_PAYANTS = Object.freeze(['extension', 'solo', 'pro']);"],
  ['essai sur l’Extension aussi', 'api/_lib/plan-regle.js', 'export const PLANS_ESSAI = Object.freeze([PLAN_PRO]);', 'export const PLANS_ESSAI = Object.freeze([PLAN_EXTENSION, PLAN_PRO]);'],
  ['CGV à 15 €', 'public/legal/cgv.html', '10,00 €', '15,00 €'],
  // (21 déc. soir) numéros VRM, écrans de l'Extension, tableau, essai dit une fois
  ['Extension : numéros VRM compris', 'api/_lib/plan-offres.js', "app: 'essentiel', numerosVrm: false,", "app: 'essentiel', numerosVrm: true,"],
  ['tampon : N° VRM pour tous', 'src/abonnement/numerosOffre.js', "  if (numerosVrmPermis(plan)) return { numero: n, sansNumVrm: false };", "  return { numero: n, sansNumVrm: false };"],
  ['attribution des N° sans garde de l’offre', 'src/App.jsx', "  if (!attributionPermise((reglePlanCourante() || {}).plan, { moi: numeroEcritActif() })) return false;", ''],
  ['impression : N° VRM toujours tamponné', 'src/ecrans/Impression.js', '  const numero = nt.numero;', '  const numero = numeroVrm;'],
  ['Extension : Ventes nettes', 'src/abonnement/offresApp.js', "export const ECRANS_EXTENSION = Object.freeze(['colis',", "export const ECRANS_EXTENSION = Object.freeze(['ventes', 'colis',"],
  ['tarifs : plus de ligne « offres acceptées »', 'src/tarifs/Tarifs.jsx', "    ['offres', ...OFFRES_VENDUES.map(", "    ['offresX', ...OFFRES_VENDUES.map("],
  ['tarifs : l’essai redit dans le haut', 'src/tarifs/Tarifs.jsx', '          <p className="vt-surtitre">', '          <p data-offre-essai="">{phraseEssaiPrix(tr, prix)}</p><p className="vt-surtitre">'],
];
if (process.argv.includes('--prouve')) {
  let attrapees = 0;
  const copier = (dest) => {
    for (const d of ['api', 'scripts', 'src', path.join('public', 'legal'), path.join('supabase', 'migrations')]) fs.cpSync(path.join(RACINE_DEPOT, d), path.join(dest, d), { recursive: true });
    fs.mkdirSync(path.join(dest, 'vinted-sync-extension'), { recursive: true });
    fs.copyFileSync(path.join(RACINE_DEPOT, 'vinted-sync-extension', 'background.js'), path.join(dest, 'vinted-sync-extension', 'background.js'));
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
  const L = { gratuit: L0.gratuit || {}, extension: L0.extension || {}, pro: L0.pro || {} };
  dit(JSON.stringify(O.OFFRES_VENDUES) === JSON.stringify(['gratuit', 'extension', 'pro']), 'S1 trois offres vendues, dans l’ordre : Gratuit, Extension, Tout VRM (plus d’offre à 15 €)', JSON.stringify(O.OFFRES_VENDUES));
  dit(O.PRIX_EXTENSION_CENTIMES === 1000 && O.PRIX_PRO_CENTIMES === 2000, 'S2 prix : Extension 10,00 €, Tout VRM 20,00 €', `${O.PRIX_EXTENSION_CENTIMES} · ${O.PRIX_PRO_CENTIMES}`);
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
  dit(dr('gratuit').app === 'apercu' && dr('extension').app === 'essentiel' && dr('extension').compta === false && dr('extension').crm === false && dr('extension').kops === false && dr('pro').app === 'complete' && dr('pro').kops === true,
    'S7 droits : Gratuit aperçu ; Extension une petite partie de VRM, sans compta, CRM ni Kops ; Tout VRM tout');
  dit(JSON.stringify(R.PLANS_PAYANTS) === JSON.stringify(['extension', 'pro']) && JSON.stringify(R.PLANS_ESSAI) === JSON.stringify(['pro']),
    'S8 deux offres se paient (Extension, Tout VRM) ; l’essai de 3 jours : Tout VRM seul', `${JSON.stringify(R.PLANS_PAYANTS)} · ${JSON.stringify(R.PLANS_ESSAI)}`);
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
    if (u.includes('/rpc/vrm_quota_prendre')) return rep(200, 1);
    if (u.includes('/rest/v1/quotas_gratuits')) return rep(200, []);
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
    const a = await dec(ACC, 'republier', '101', { verifier: true });
    const b = await dec(ACC, 'republier', '202', { verifier: true });
    const a2 = await dec(ACC, 'republier', '101', { verifier: true });
    dit(a.ok === true && b.ok === false && b.raison === 'comptes' && b.comptes && b.comptes.plafond === 1 && a2.ok === true,
      'D3 Gratuit : le 1er compte Vinted agit, un 2e est refusé (plafond 1), le 1er garde sa place', JSON.stringify([a, b, a2].map((x) => [x.ok, x.raison])));
    base.plan = 'extension'; base.places = [];
    const r5 = [];
    for (const c of ['301', '302', '303', '304', '305', '306']) r5.push(await dec(ACC, 'republier', c, { verifier: true }));
    dit(r5.slice(0, 5).every((x) => x.ok === true) && r5[5].ok === false && r5[5].raison === 'comptes' && r5[5].comptes.plafond === 5,
      'D4 Extension : 5 comptes Vinted agissent sans quota, le 6e est refusé', JSON.stringify(r5.map((x) => [x.ok, x.raison])));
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

  // ── P : les portes ───────────────────────────────────────────────────────
  const bg = sansCommentaires(lire('vinted-sync-extension/background.js'));
  dit(/permisGeste\(sorte, siteDiscretion\(uid\), \{[^}]*compte: uid/.test(bg) && /permisGeste\('clic', 'vinted', \{ compte: uid \}\)/.test(bg),
    'P1 l’extension dit au serveur QUEL compte Vinted agit (les places de l’offre se comptent côté serveur)');
  const nKops = (bg.match(/await tiersKopsPermis\(outil\)/g) || []).length;
  dit(/async function tiersKopsPermis\(/.test(bg) && /permisGeste\('kops'/.test(bg) && nKops >= 3, 'P2 chaque lecture de Kops demande la porte « kops » au serveur', `appels : ${nKops}`);
  const eb = sansCommentaires(lire('api/ebay.js'));
  dit(/if \(\/\^crm\/\.test\(action\)\)/.test(eb) && /droitsDuPlan\(pCrm\.plan\)\.crm !== true\) \{ res\.status\(403\)/.test(eb),
    'P3 le CRM eBay (actions crm*) est refusé (403) hors Tout VRM');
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
    const cles = ['offres.nom.gratuit', 'offres.nom.extension', 'offres.nom.pro', 'offres.inclus.comptes', 'offres.inclus.comptesJusqua', 'offres.inclus.sansCrmKops', 'offres.inclus.kopsCrm', 'offres.limite.quota', 'offres.limite.comptes'];
    const manque = cles.filter((k) => !s.includes(`"${k}"`) && !s.includes(`'${k}'`));
    dit(manque.length === 0, `E3 ${l} : les textes des trois offres sont traduits`, manque.join(', '));
  }
  const cgv = lire('public/legal/cgv.html');
  dit(cgv.includes('10,00 €') && cgv.includes('20,00 €') && cgv.includes('Tout VRM') && !/15,00\s*€/.test(cgv) && /21 décembre 2026/.test(cgv),
    'E4 CGV du 21 décembre 2026 : Extension 10,00 €, Tout VRM 20,00 €, plus de 15,00 €');
  const nv = lire('src/nouveautes.js');
  dit(/id:\s*'offres-finales'/.test(nv), 'E5 « Quoi de neuf » dit les trois offres');

  // ── N : (21 déc. soir) numéros VRM, écrans de l'Extension, tableau des tarifs ──
  dit(L.gratuit.numerosVrm === false && L.extension.numerosVrm === false && L.pro.numerosVrm === true && L.extension.achatsRelies === false && L.pro.achatsRelies === true && L.gratuit.offresJour === 2,
    'N1 numéros VRM et achats reliés : Tout VRM seul ; Gratuit : 2 offres acceptées par jour', JSON.stringify(['gratuit', 'extension', 'pro'].map((p) => [L[p].numerosVrm, L[p].achatsRelies, L[p].offresJour])));
  dit(dr('extension').numerosVrm === false && dr('pro').numerosVrm === true && dr('extension').achatsRelies === false, 'N2 droitsDuPlan rend numerosVrm et achatsRelies');
  let NO = {};
  try { NO = await imp('src/abonnement/numerosOffre.js'); } catch (e) { dit(false, 'N3 src/abonnement/numerosOffre.js se charge', e.message); }
  if (NO.numeroDuTampon) {
    const t = NO.numeroDuTampon;
    const a = t({ plan: 'pro', numero: '124' }), b = t({ plan: 'extension', numero: '124' }), c = t({ plan: 'extension', numero: '124', numeroEcrit: '57' }),
      d = t({ plan: 'extension', numero: '124', moi: true }), e = t({ plan: null, numero: '124' });
    dit(a.numero === '124' && !a.sansNumVrm && b.numero === '' && b.sansNumVrm && c.numero === '57' && d.numero === '124' && e.numero === '124',
      'N3 tampon : Tout VRM ⇒ N° de VRM ; Extension ⇒ SON numéro écrit (ou « je numérote moi-même »), sinon rien (le titre) ; pas su ⇒ comme avant', JSON.stringify([a, b, c, d, e]));
    dit(NO.attributionPermise('extension') === false && NO.attributionPermise('extension', { moi: true }) === true && NO.attributionPermise('pro') === true && NO.attributionPermise(null) === true,
      'N3 VRM ne donne aucun N° tout seul hors Tout VRM (sauf « je numérote moi-même »)');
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
  dit(['colis', 'cat_bord', 'retraits'].every((t) => EE.includes(t)) && !['ventes', 'sales', 'achats', 'annonces', 'compta', 'dashboard', 'journee'].some((t) => EE.includes(t)),
    'N5 Extension : Colis et bordereaux nets ; Ventes, Achats, Annonces, compta, stats floutés', JSON.stringify(EE));
  const tf = sansCommentaires(lire('src/tarifs/Tarifs.jsx'));
  dit(/\['offres', \.\.\.OFFRES_VENDUES/.test(tf) && /\['bordereaux', \.\.\.OFFRES_VENDUES/.test(tf) && /\['numeros', \.\.\.OFFRES_VENDUES/.test(tf),
    'N6 /tarifs « Côte à côte » : offres acceptées, bordereaux (ton numéro ou titre / N° VRM), numéros VRM + compta + achats reliés');
  dit((tf.match(/data-offre-essai=/g) || []).length === 1 && (tf.match(/phraseEssaiPrix\(/g) || []).length === 1 && /<h2 id="vt-essai"[^>]*data-offre-essai=/.test(tf) && !/tr\('tarifs\.essai\.titre'/.test(tf), 'N7 /tarifs dit l’essai UNE fois (dans sa section)');
  const inc2 = sansCommentaires(lire('src/abonnement/offresInclus.js'));
  dit(/\['offres\.inclus\.offresJour', \{ n: L\.offresJour \}\]/.test(inc2), 'N8 la carte Gratuit dit « 2 offres acceptées par jour » (nombre de la source)');

  console.log(`${ko === 0 ? '✅' : '❌'} audit-offres-finales : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko === 0 ? 0 : 1);
})();
