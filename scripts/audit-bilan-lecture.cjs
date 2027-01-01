#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  audit-bilan-lecture — « AJOUTÉ À VRM » après chaque lecture (8 déc. 2026, ext. 5.584 `bilanlecture`)
//
//  Julien : « je veux que on soit accompagné quand on branche l'extension à Kops, à Vinted, on doit voir en pop up les
//  informations ajoutées à VRM afin de voir s'il y a des anomalies » ; « une animation qui prend toutes les infos de Kops ».
//  Le VRAI background.js (scripts/_fond-vm.cjs). Valeurs INVENTÉES (le dépôt est public).
//   K  Kops : 1re passe ⇒ bilan envoyé à CET onglet (nouveaux = ceux écrits, comptes 7 dont 6 sans achat, écartés avec
//      leur raison, prix incertain = anomalie), lignes = identités écrites ; ligne `bilan_lecture_*` écrite.
//      2e passe identique ⇒ 0 nouveau, rien montré ; un état qui change ⇒ « 1 mis à jour », montré.
//      La base muette ⇒ nouveaux « pas su » (null, jamais 0) et l'anomalie dite.
//   V  vinted.fr : la moisson de la page ⇒ bilan du compte de l'onglet (pseudo), ventes et achats tirés de l'écriture,
//      l'élément sans n° de transaction compté « écarté · sans identité », états « à vérifier » comptés ;
//      jamais rangé ici ⇒ « pas su » (première lecture) ; ensuite les nouveaux comptés par identité ;
//      une lecture 404 ⇒ anomalie.
//   M  `--mutations` : chaque garde réaffaiblie dans une copie ⇒ ROUGE.
//  `--src <background.js>` juge un autre fichier (5.583 : rouge — le bilan n'existe pas).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');

const MUTATIONS = {
  // « nouveau » compté sur tout ce qui est lu, pas sur ce qui est écrit
  touslus: [["const v = !avant ? 'nouveau' : tiersEmpreinte(neuf) !== tiersEmpreinte(avant) ? 'maj' : 'inchange';", "const v = 'nouveau';"]],
  // une écriture ratée dirait 0 au lieu de « pas su »
  zero: [["nouveaux: { achats: rate ? null : trace.nouveaux }, maj: rate ? null : trace.maj", "nouveaux: { achats: trace.nouveaux }, maj: trace.maj"]],
  // la carte montrée à chaque passe (même sans rien de neuf)
  toujours: [["n.montrer = n.premier || bilanAChange(n) || n.anomalies.length > 0;", "n.montrer = true;"]],
  // l'écarté sans identité de Vinted ne serait plus compté
  ecart: [["if (ecart) ecartes['sans-identite'] = (ecartes['sans-identite'] || 0) + ecart;", ""]],
  // première lecture : « tout est nouveau » au lieu de « pas su »
  premiere: [["nouv[champ] = ent ? n : null;", "nouv[champ] = n;"]],
};
function sourceAJuger(nom) {
  const src = cheminSource();
  if (!nom) return src;
  let s = fs.readFileSync(src, 'utf8');
  for (const [de, vers] of MUTATIONS[nom]) {
    const n = s.split(de).length - 1;
    if (n !== 1) { console.log(`❌ mutation ${nom} : ancre trouvée ${n} fois`); process.exit(1); }
    s = s.replace(de, vers);
  }
  const f = path.join(os.tmpdir(), `vrm-mut-bilan-${nom}-${process.pid}.js`);
  fs.writeFileSync(f, s);
  return f;
}

const OWNER = '0a1b2c3d-2222-4333-8444-955566667777';
const SESSION = () => ({ vrmSession: { access_token: 'jeton.vrm.banc', refresh_token: 'r', user_id: OWNER, email: 'vrm@banc.invalid', expires_at: Date.now() + 864e5 } });
const SENDER = { id: 'x', tab: { id: 41, url: 'https://kops.gg/purchases' }, frameId: 0, url: 'https://kops.gg/purchases' };
const attendre = (ms = 30) => new Promise((r) => setTimeout(r, ms));
// 7 comptes d'achat, un seul a des achats (6 « sans achat »).
const COMPTES = Array.from({ length: 7 }, (_, i) => ({ pseudo: 'acheteur_banc_' + (i + 1), id: String(41000001 + i), etat: 'Actif' }));
const ACHAT = (tx, o) => Object.assign({ cle: 'tx:' + tx, tx: String(tx), items: [String(tx - 1000000000)], compte: 'acheteur_banc_1', compteId: '41000001', titre: 'Paire banc ' + tx, prixC: 2500, devise: 'EUR', statut: 'En livraison', photo: 'https://images.banc.invalid/' + tx + '.jpg' }, o || {});

async function fondKops(src, opts = {}) {
  const F = faireFond({ src, permis: () => true, permisAccorde: true, store: SESSION(), onglets: [{ id: 41, url: 'https://kops.gg/purchases', status: 'complete' }], lectureKO: opts.lectureKO || (() => false) });
  const enr = [];
  F.ctx.chrome.notifications = { create: (id, o, cb) => { if (cb) cb(id); }, clear() {}, onClicked: { addListener() {} } };
  F.ctx.chrome.alarms = { create() {}, get: async () => null, clear: async () => true, onAlarm: { addListener() {} } };
  F.ctx.chrome.scripting.registerContentScripts = async (l) => { enr.push(...JSON.parse(JSON.stringify(l))); };
  F.ctx.chrome.scripting.getRegisteredContentScripts = async () => enr;
  F.ctx.chrome.scripting.unregisterContentScripts = async () => {};
  F.recus = [];
  F.ctx.chrome.tabs.sendMessage = (id, m, cb) => { if (m && m.from === 'vrm-bilan-fond') F.recus.push({ id, m: JSON.parse(JSON.stringify(m)) }); if (typeof cb === 'function') cb(); };
  await F.envoyer({ from: 'vrm-tiers-page', action: 'activer' }, { id: 'x', url: 'chrome-extension://x/tiers.html', tab: { id: 3, url: 'chrome-extension://x/tiers.html' } });
  F.enr = enr;
  return F;
}
const passe = async (F, achats, extra) => { const n = F.recus.length; await F.envoyer(Object.assign({ from: 'vrm-tiers', action: 'achats', achats, complements: [], comptes: COMPTES, ecartes: {}, inconnue: '' }, extra || {}), SENDER); for (let i = 0; i < 40 && !F.recus.slice(n).some((x) => x.m.bilan); i++) await attendre(15); return F.recus.slice(n).map((x) => x.m.bilan && Object.assign({ tab: x.id, lignes: x.m.lignes }, x.m.bilan)).filter(Boolean).pop() || null; };
// (22 déc., train ext 11 — souk-offre) le fond envoie aussi `action: 'totaux'` (sans bilan) au même onglet : on garde le DERNIER bilan.

async function juger(src) {
  const ko = [];
  const ok = (c, m) => { if (!c) ko.push(m); };
  // ── K : Kops ───────────────────────────────────────────────────────────────
  const F = await fondKops(src);
  ok(F.enr.some((s) => s.id === 'vrm-tiers-bilan' && (s.js || []).includes('vrm-bilan.js')), 'K0 · vrm-bilan.js pas enregistré sur l’outil : ' + JSON.stringify(F.enr.map((s) => s.id)));
  const b1 = await passe(F, [ACHAT(9100000001), ACHAT(9100000002, { montantIncertain: true })], { ecartes: { vente: 1, 'sans-identite': 2 }, ecartesIds: [{ tx: '9100000004', items: ['8100000004'], raison: 'vente' }] });
  ok(b1 && b1.tab === 41 && b1.source === 't3', 'K1 · aucun bilan envoyé à CET onglet de l’outil : ' + JSON.stringify(b1 && { tab: b1.tab, s: b1.source }));
  if (b1) {
    ok(b1.nouveaux && b1.nouveaux.achats === 2 && b1.maj === 0 && b1.lus === 2, 'K1 · nouveaux ≠ les 2 achats écrits : ' + JSON.stringify([b1.nouveaux, b1.maj, b1.lus]));
    ok(b1.comptes === 7 && b1.comptesZero === 6, 'K1 · comptes ≠ 7 dont 6 sans achat : ' + JSON.stringify([b1.comptes, b1.comptesZero]));
    ok(b1.ecartes && b1.ecartes.vente === 1 && b1.ecartes['sans-identite'] === 2, 'K1 · écartés sans leur raison : ' + JSON.stringify(b1.ecartes));
    const codes = (b1.anomalies || []).map((a) => a.code);
    ok(codes.includes('ecartes') && codes.includes('prix-non-pose'), 'K1 · anomalies écartés / prix incertain pas dites : ' + JSON.stringify(b1.anomalies));
    ok(b1.premier === true && b1.montrer === true, 'K1 · 1re fois : carte pas montrée : ' + JSON.stringify([b1.premier, b1.montrer]));
    const nv = (b1.lignes || []).filter((l) => l.v === 'nouveau'), ec = (b1.lignes || []).filter((l) => l.v === 'ecarte');
    ok(nv.length === 2 && nv.every((l) => /^\d+$/.test(l.tx) && /^https:/.test(l.photo)) && ec.length === 1 && ec[0].tx === '9100000004' && ec[0].raison === 'vente', 'K1 · lignes (identités écrites, écartée avec sa raison) fausses : ' + JSON.stringify(b1.lignes));
  }
  const L = F.lignes[`bilan_lecture_${OWNER}_t3__`];
  ok(L && L.type === 'bilan_lecture' && L.nouveaux && L.nouveaux.achats === 2 && !('lignes' in L) && !('premier' in L), 'K1 · ligne bilan_lecture_* absente ou trop lourde : ' + JSON.stringify(L && Object.keys(L)));
  ok(F.store.vrmBilanLecture && F.store.vrmBilanLecture['t3:'] && F.store.vrmBilanLecture['t3:'].at > 0, 'K1 · bilan pas gardé pour le panneau');
  const b2 = await passe(F, [ACHAT(9100000001), ACHAT(9100000002)]);
  ok(b2 && b2.nouveaux.achats === 0 && b2.maj === 1 && b2.montrer === true, 'K2 · le prix devenu sûr n’est pas « 1 mis à jour » : ' + JSON.stringify(b2 && [b2.nouveaux, b2.maj, b2.montrer]));
  const b3 = await passe(F, [ACHAT(9100000001), ACHAT(9100000002)]);
  ok(b3 && b3.nouveaux.achats === 0 && b3.maj === 0 && b3.montrer === false && (b3.lignes || []).every((l) => l.v === 'inchange'), 'K3 · passe identique : quelque chose montré ou compté : ' + JSON.stringify(b3 && [b3.nouveaux, b3.maj, b3.montrer]));
  const b4 = await passe(F, [ACHAT(9100000001, { statut: 'Livré' }), ACHAT(9100000003)]);
  ok(b4 && b4.nouveaux.achats === 1 && b4.maj === 1 && b4.montrer === true, 'K4 · 1 nouveau + 1 état changé mal comptés : ' + JSON.stringify(b4 && [b4.nouveaux, b4.maj]));
  const lst = await F.envoyer({ from: 'cancale-popup', action: 'bilanListe' }, { id: 'x' });
  ok(lst && lst.ok && Array.isArray(lst.bilans) && lst.bilans[0] && lst.bilans[0].source === 't3', 'K5 · le panneau ne lit pas le dernier bilan : ' + JSON.stringify(lst));
  // La base muette : rien n'est écrit ⇒ « pas su », jamais 0.
  const G = await fondKops(src, { lectureKO: (u) => /achats_tiers/.test(u) });
  const g1 = await passe(G, [ACHAT(9100000001)]);
  ok(g1 && g1.nouveaux.achats === null && g1.maj === null && g1.pasSu === 'lecture-ratee' && (g1.anomalies || []).some((a) => a.code === 'lecture-ratee'), 'K6 · base muette : nouveaux pas « pas su » : ' + JSON.stringify(g1 && [g1.nouveaux, g1.maj, g1.pasSu, g1.anomalies]));

  // ── V : vinted.fr (la moisson de la page) ──────────────────────────────────
  const UID = '424242', PID = 990001;
  const nouvelle = (tx, statut, tus) => ({ transaction_id: tx, title: 'Vente ' + tx, status: statut, transaction_user_status: tus, date: '2026-12-02T09:00:00+01:00', photo_url: 'https://images1.vinted.net/t/banc/' + tx + '.jpeg', price: { amount: '55.0', currency_code: 'EUR' } });
  const FINAL = "Commande finalisée - l'acheteur a validé la commande";
  let ventes = [nouvelle(7101, 'Bordereau envoyé au vendeur', 'needs_action'), nouvelle(7102, FINAL, 'completed'), nouvelle(7103, 'Statut jamais vu', 'autre'), Object.assign(nouvelle(0, FINAL, 'completed'), { transaction_id: null })];
  let achatsKO = 0;
  const V = faireFond({ src, connecte: UID, comptes: [{ vinted_user_id: UID, login: 'vendeuse_banc', domain: 'www.vinted.fr', access_token: 'j' }],
    lignes: { [`harvest_${UID}_profile`]: { type: 'profile', capturedAt: '2026-11-22T10:00:00.000Z', payload: { user: { id: PID, login: 'vendeuse_banc' } } } },
    onglets: [{ id: 7, url: 'https://www.vinted.fr/member/' + PID, status: 'complete' }],
    vinted: (r) => {
      const ch = r.chemin;
      if (/\/api\/v2\/users\/current/.test(ch)) return { status: 200, body: { user: { id: PID, login: 'vendeuse_banc' } } };
      if (/\/api\/v2\/wardrobe\//.test(ch)) return { status: 200, body: { items: [{ id: 5001, title: 'Paire', price: { amount: '40.0', currency_code: 'EUR' }, photos: [] }], pagination: { total_entries: 1, total_pages: 1 } } };
      if (/\/api\/v2\/my_orders/.test(ch)) return { status: 404, body: {} };
      if (/^\/escrow-orders\//.test(ch) && r.hote === 'api.vinted.fr') {
        const u = new URL('https://x' + ch);
        if (u.searchParams.get('type') === 'purchased') return achatsKO ? { status: achatsKO, body: {} } : { status: 200, body: { my_orders: [], pagination: { current_page: 1, per_page: 20, total_entries: 0, total_pages: 1 } } };
        return { status: 200, body: { my_orders: Number(u.searchParams.get('page')) > 1 ? [] : ventes, pagination: { current_page: 1, per_page: 20, total_entries: ventes.length, total_pages: 1 } } };
      }
      if (/\/api\/v2\/inbox/.test(ch)) return { status: 200, body: { conversations: [] } };
      return { status: 200, body: {} };
    } });
  V.recus = [];
  V.ctx.chrome.tabs.sendMessage = (id, m, cb) => { if (m && m.from === 'vrm-bilan-fond') V.recus.push({ id, m: JSON.parse(JSON.stringify(m)) }); if (typeof cb === 'function') cb(); };
  V.ctx.domaineVintedOuvert = async () => 'www.vinted.fr';
  const moisson = async () => { const n = V.recus.length; await V.ctx.pageActiveFetch(); for (let i = 0; i < 40 && V.recus.length === n; i++) await attendre(15); return V.recus.slice(n).map((x) => Object.assign({ tab: x.id, lignes: x.m.lignes }, x.m.bilan)).pop() || null; };
  const v1 = await moisson();
  ok(v1 && v1.tab === 7 && v1.source === 'vinted' && v1.compte === 'vendeuse_banc', 'V1 · aucun bilan du compte de l’onglet : ' + JSON.stringify(v1 && [v1.tab, v1.source, v1.compte]));
  if (v1) {
    ok(v1.nouveaux.ventes === null && v1.pasSu === 'premiere', 'V1 · jamais rangé ici : « tout est nouveau » au lieu de « pas su » : ' + JSON.stringify([v1.nouveaux, v1.pasSu]));
    ok(v1.ecartes && v1.ecartes['sans-identite'] === 1, 'V1 · la vente sans n° de transaction pas comptée « écartée » : ' + JSON.stringify(v1.ecartes));
    ok((v1.anomalies || []).some((a) => a.code === 'a-verifier' && a.n === 1), 'V1 · l’état jamais vu pas dit « à vérifier » : ' + JSON.stringify(v1.anomalies));
    ok(v1.lus >= 3 && (v1.lignes || []).filter((l) => l.tx).length === 3 && v1.lignes.every((l) => !l.tx || /^https:/.test(l.photo || 'https:')), 'V1 · lignes (identités) fausses : ' + JSON.stringify(v1.lignes));
  }
  ventes = ventes.concat([nouvelle(7104, FINAL, 'completed')]);
  V.ctx.__vrmDernierePage = 0; for (const k of Object.keys(V.store)) if (/lastActiveFetch|vrmMoisson|garde/i.test(k)) delete V.store[k];
  achatsKO = 0;
  const v2 = await moisson();
  ok(v2 && v2.nouveaux.ventes === 1 && v2.maj === 0 && v2.montrer === true, 'V2 · une vente neuve pas comptée « 1 nouvelle » : ' + JSON.stringify(v2 && [v2.nouveaux, v2.maj, v2.pasSu]));
  return ko;
}

(async () => {
  const src = cheminSource();
  console.log('source : ' + path.relative(process.cwd(), src));
  const ko = await juger(src);
  let rouges = ko.length;
  for (const k of ko) console.log('  ❌ ' + k);
  if (!ko.length) console.log('  ✅ K et V : le bilan dit ce que l’écriture a fait (Kops, vinted.fr), « pas su » jamais 0, montré quand il faut');
  if (process.argv.includes('--mutations')) {
    for (const nom of Object.keys(MUTATIONS)) {
      const k2 = await juger(sourceAJuger(nom));
      if (k2.length) console.log(`  ✅ mutation « ${nom} » ⇒ rouge (${k2.length})`); else { rouges++; console.log(`  ❌ mutation « ${nom} » reste VERTE`); }
    }
  }
  console.log(rouges ? `❌ audit-bilan-lecture : ${rouges} rouge(s)` : '✅ audit-bilan-lecture : vert');
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.log('❌ a levé : ' + (e && e.stack)); process.exit(1); });
