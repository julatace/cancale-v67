#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LES PASSAGES DE 15 MIN SERVENT TOUS LES VENDEURS (5 déc. 2026,
//  chantier « VRM prêt pour des milliers de vendeurs », serveur)
// ════════════════════════════════════════════════════════════════════════════
// Les passages fréquents (résumés groupés, veille eBay, « Vendu ! » des sites,
// remises en main propre, republication programmée) parcouraient les vendeurs
// dans l'ordre de la base, par paquets de 8, et s'arrêtaient au budget de temps :
// à grande échelle, TOUJOURS les mêmes derniers vendeurs n'étaient jamais servis,
// et un vendeur lent tenait les 7 autres de son paquet.
//
//   P  `passerTour` (api/_lib/cron-lots.js), EXÉCUTÉ : l'ordre tourne d'un
//      passage à l'autre, tous servis en quelques passages ; un vendeur lent ne
//      bloque pas les autres ; budget tenu ; une exception ne fait rien tomber ;
//   R  la vraie route `api/ship-reminders.js?moment=groupe`, 40 vendeurs qui ont
//      une remise à rappeler, une horloge qui avance à chaque lecture : chaque
//      passage est coupé par son budget, et pourtant les 10 DERNIERS vendeurs de
//      la base sont servis en 4 passages (avant : jamais) ;
//   S  les cinq passages passent par `passerTour` (plus aucune boucle par paquets).
// Aucune donnée réelle : identifiants inventés. Aucun réseau.
// Preuve d'échec : `AUDIT_RACINE=<arbre de origin/main>` doit rendre rouge.
'use strict';
const path = require('path');
const fs = require('fs');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? ' — ' + d : '')); } };
const charge = (f) => import('file://' + path.join(R, f));

(async () => {
  const src = fs.readFileSync(path.join(R, 'api', 'ship-reminders.js'), 'utf8');

  // ══ P. passerTour ══
  const L = await charge('api/_lib/cron-lots.js');
  if (typeof L.passerTour !== 'function') dit(false, 'P0 `passerTour` existe dans api/_lib/cron-lots.js');
  else {
    const owners = Array.from({ length: 40 }, (_, i) => 'v' + String(i).padStart(2, '0'));
    // Une horloge simulée : chaque vendeur coûte 10 « ms », budget 150 ⇒ ~16 vendeurs par passage.
    const passe = async (cle) => { let t = 0; const vus = []; const r = await L.passerTour({ owners, cle, budgetMs: 150, parallele: 1, debut: 0, maintenant: () => t, traiter: async (o) => { t += 10; vus.push(o); return { o }; } }); return { vus, r }; };
    const p1 = await passe('x|1'), p2 = await passe('x|2');
    dit(p1.r.budgetAtteint && p1.vus.length < owners.length, 'P1 le budget coupe bien un passage', `${p1.vus.length} servis`);
    dit(p1.vus.join() !== p2.vus.join(), 'P2 l’ordre change d’un passage à l’autre');
    const union = new Set();
    for (let k = 1; k <= 8; k++) (await passe('x|' + k)).vus.forEach((o) => union.add(o));
    dit(union.size === owners.length, 'P3 en 8 passages coupés, TOUS les vendeurs sont servis', `${union.size}/${owners.length}`);
    const p1b = await passe('x|1');
    dit(p1b.vus.join() === p1.vus.join(), 'P4 le même créneau garde le même ordre (relance = même ordre)');
    // Un vendeur lent ne tient pas les autres.
    let lacher; const lent = new Promise((ok2) => { lacher = ok2; });
    const faits = [];
    const enCours = L.passerTour({ owners: ['a', 'b', 'c', 'd', 'e', 'f'], cle: 'hol', budgetMs: 1e9, parallele: 2, traiter: async (o) => { if (faits.length === 0 && !faits.lent) { faits.lent = o; await lent; } faits.push(o); return o; } });
    await new Promise((r) => setTimeout(r, 20));
    const pendant = faits.length;
    lacher(); const fin = await enCours;
    dit(pendant === 5 && fin.resultats.length === 6, 'P5 un vendeur lent : les 5 autres passent pendant qu’il travaille', `pendant ${pendant}`);
    const e = await L.passerTour({ owners: ['a', 'b', 'c'], cle: 'err', budgetMs: 1e9, traiter: async (o) => { if (o === 'b') throw new Error('x'); return { etat: 'ok' }; } });
    dit(e.resultats.length === 3 && e.resultats.filter((x) => x.etat === 'echec').length === 1, 'P6 une exception compte un échec, les autres passent');
    const v = await L.passerTour({ owners: [], cle: 'vide', budgetMs: 10, traiter: async () => 1 });
    dit(v.resultats.length === 0 && !v.budgetAtteint, 'P7 aucun vendeur : rien, sans erreur');
  }

  // ══ T. automatismes eBay, alertes eBay, factures : un vendeur à la fois, l'ordre tourne ══
  {
    const OW = Array.from({ length: 30 }, (_, i) => 'w' + String(i).padStart(2, '0'));
    const derniers = OW.slice(-5);
    const AU = await charge('api/_lib/ebay-automatismes.js');
    const AL = await charge('api/_lib/ebay-alertes.js');
    const uAu = new Set(), uAl = new Set();
    for (let h = 0; h < 24; h++) {   // une journée de passages horaires
      const maintenant = Date.parse('2026-12-05T08:00:00Z') + h * 3600000;
      let t = 0;
      const vusAu = [];
      await AU.passageAutomatismesEbay({ lire: async () => OW.map((o) => ({ owner: o })), maintenant, budgetMs: 100, horloge: () => t,
        acces: async (o) => { t += 10; vusAu.push(o); return false; }, lireComptes: async () => ({}), comptesActifs: () => [], lireDonnee: async () => null, modifierDonnee: async () => null, lireReglageVendeur: async () => null, accessToken: async () => null });
      vusAu.forEach((o) => uAu.add(o));
      t = 0;
      await AL.passageAlertesEbay({ lire: async () => OW.map((o) => ({ owner: o, veilles: [] })), maintenant, budgetMs: 100, horloge: () => t,
        lireDonnee: async (id, o) => { t += 10; uAl.add(o); return {}; }, modifierDonnee: async () => null, jetonApplication: async () => null });
    }
    dit(uAu.size === OW.length && derniers.every((o) => uAu.has(o)), 'T1 automatismes eBay : en une journée de passages coupés, TOUS les vendeurs servis (les 5 derniers compris)', `${uAu.size}/30`);
    dit(uAl.size === OW.length && derniers.every((o) => uAl.has(o)), 'T2 alertes eBay : en une journée de passages coupés, TOUS les vendeurs servis (les 5 derniers compris)', `${uAl.size}/30`);
    const fa = fs.readFileSync(path.join(R, 'api', '_lib', 'factures-auto.js'), 'utf8');
    const corpsFa = fa.slice(fa.indexOf('export async function passageFacturesAuto'));
    dit(/ordreDuJour\(/.test(corpsFa.slice(0, 900)), 'T3 factures automatiques : l’ordre tourne à chaque passage');
  }

  // ══ S. les cinq passages passent par passerTour ══
  const corps = (nom) => { const i = src.indexOf('async function ' + nom + '('); if (i < 0) return ''; const j = src.indexOf('\nasync function ', i + 10); return src.slice(i, j < 0 ? undefined : j); };
  for (const nom of ['passageGroupe', 'passageVeilleEbay', 'passageVentesSites', 'passageRemises', 'passageRepubProgramme']) {
    const c = corps(nom);
    dit(c && /passerTour\(/.test(c) && !/i \+= VENDEURS_EN_PARALLELE/.test(c), `S ${nom} : ordre tournant, file (plus de paquets dans l’ordre de la base)`);
  }

  // ══ R. la vraie route ══
  const NM = path.join(__dirname, '..', 'node_modules');
  const OWNERS = Array.from({ length: 40 }, (_, i) => `${String(i).padStart(8, '0')}-0000-4000-8000-000000000000`);
  const M = await charge('api/_lib/remises-main-propre.js');
  const s = M.remiseSaisie({ tx: '7001', num: '124', jour: '2026-11-12', heure: '15:00', lieu: 'Gare' }, Date.parse('2026-11-12T08:00:00Z'), 'mbanc00003').remise;
  const remises = { [s.id]: s };
  const mainDe = { rev: 1, vrm_remises: remises, vrm_remise_fin: M.finRemises(remises) };
  const vrai = Date.now; let decalage = 0;
  Date.now = () => vrai() + decalage;
  let servis = []; let chargeGroupe = false; const debuts = new Map();
  const rep = (c, st = 200) => new Response(typeof c === 'string' ? c : JSON.stringify(c), { status: st, headers: { 'content-type': 'application/json' } });
  global.fetch = async (url, o = {}) => {
    const u = new URL(String(url)); const q = u.searchParams; const m = (o.method || 'GET').toUpperCase();
    if (u.pathname.includes('/rpc/')) return rep(true);
    if (!u.pathname.endsWith('/rest/v1/app_data')) return rep([]);
    const id = (q.get('id') || '').replace(/^eq\./, ''); const owner = (q.get('owner') || '').replace(/^eq\./, ''); const sel = q.get('select') || '';
    if (m !== 'GET') return rep([], 201);
    if (sel === 'owner' && q.get('limit') === '1') return rep([{ owner: OWNERS[0] }]);
    if (id === 'main' && sel === 'owner' && [...q.keys()].some((k) => /vrm_remise_fin/.test(k))) return rep(OWNERS.map((x) => ({ owner: x })));
    if (chargeGroupe && id === 'push_journal' && sel === 'owner') return rep(OWNERS.map((x) => ({ owner: x })));
    if (chargeGroupe && owner) { const cleD = (/vrm_remises/.test(sel) ? 'r|' : 'g|') + owner; if (!debuts.has(cleD)) debuts.set(cleD, decalage); }
    if (chargeGroupe && owner && !/vrm_remises/.test(sel)) { decalage += 2000; }   // chaque lecture d'un résumé « coûte » 2 s
    if (id === 'main' && owner && /vrm_remises/.test(sel)) {
      servis.push(owner); decalage += 4000;       // chaque vendeur « coûte » 4 s
      const out = {}; for (const part of sel.split(',')) { const mm = /^([a-zA-Z0-9_]+):data->>?(.+)$/.exec(part); if (mm) out[mm[1]] = mainDe[mm[2]] === undefined ? null : mainDe[mm[2]]; }
      return rep([out]);
    }
    return rep([]);
  };
  process.env.CRON_SECRET = 'secret-banc'; process.env.SUPABASE_SERVICE_KEY = 'cle-de-service-de-banc';
  delete process.env.VAPID_PRIVATE_KEY;
  try { require(path.join(NM, 'web-push')).sendNotification = async () => ({ statusCode: 201 }); } catch (_) {}
  const route = (await charge('api/ship-reminders.js')).default;
  const appel = async () => {
    const r = { code: 0, corps: null, setHeader() {}, status(c) { r.code = c; return r; }, json(b) { r.corps = b; return r; }, send(b) { r.corps = b; return r; }, end() { return r; } };
    await route({ method: 'GET', headers: { authorization: 'Bearer secret-banc' }, query: { moment: 'groupe' } }, r);
    return r;
  };
  const union = new Set(); const parPassage = [];
  for (const h of ['2026-11-12T13:01:00Z', '2026-11-12T13:16:00Z', '2026-11-12T13:31:00Z', '2026-11-12T13:46:00Z']) {
    process.env.VRM_NOTIF_HORLOGE = h; servis = []; decalage = 0;
    const r = await appel();
    parPassage.push({ n: new Set(servis).size, budget: r.corps && r.corps.remises && r.corps.remises.budgetAtteint, code: r.code });
    servis.forEach((o) => union.add(o));
  }
  // R3 : l'appel entier reste dans la durée de la fonction, et les remises gardent leur part
  //      même quand les résumés groupés ont du travail pour tout le monde.
  chargeGroupe = true; servis = []; decalage = 0; process.env.VRM_NOTIF_HORLOGE = '2026-11-12T13:20:00Z';
  const rG = await appel();
  const dureeSimulee = decalage;
  chargeGroupe = false;
  Date.now = vrai;
  const dernierDebut = Math.max(...debuts.values());
  dit(dernierDebut <= 240000 && rG.corps && rG.corps.remises && new Set(servis).size > 0, 'R3 route : aucun vendeur ne COMMENCE après l’échéance commune de 240 s (résumés puis remises), et les remises gardent leur part', `dernier début ${dernierDebut / 1000} s · durée simulée ${dureeSimulee / 1000} s · remises servies ${new Set(servis).size}`);
  dit(parPassage.every((p) => p.budget === true && p.n < OWNERS.length), 'R1 route : chaque passage est coupé par son budget (la charge est réelle)', JSON.stringify(parPassage));
  const derniers = OWNERS.slice(-10);
  dit(derniers.every((o) => union.has(o)), 'R2 route : les 10 DERNIERS vendeurs de la base sont servis en 4 passages', `${derniers.filter((o) => union.has(o)).length}/10 · total ${union.size}/40`);

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
