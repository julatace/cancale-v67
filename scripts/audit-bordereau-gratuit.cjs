#!/usr/bin/env node
// audit-bordereau-gratuit (1er janv. 2027) — LE JOUR OÙ L'ABONNEMENT DEVIENT OBLIGATOIRE, LE GRATUIT GARDE CE QU'ON LUI PROMET.
// La base rend alors `acces:false, lecture:true` au plan Gratuit comme à un abonnement expiré. Le VRAI background.js
// (scripts/_fond-vm.cjs), la VRAIE règle du serveur (`decisionGeste`, `droitsDuPlan`, `planServeur` pour la forme) :
//   A. Gratuit jamais abonné : le bordereau d'une vente et celui d'un retour s'impriment ;
//   B. abonnement expiré, impayé, essai terminé (`finAncien`), Starter coupé : l'impression reste refusée (code « abonnement ») ;
//   C. propriétaire, abonné, serveur muet : rien n'est refusé ;
//   D. les autres gestes du Gratuit (republier, favori, offre auto, à la main) passent par le quota du SERVEUR, jamais par
//      « abonnement fini » ; quota épuisé ⇒ refusé, la raison dite.
// `--src <background.js>` : une autre copie (rouge sur le code d'avant). `--prouve` : les mutations rougissent. Tout est inventé.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process');
const parPage = require('./_imprimer-page.cjs');   // (2 janv. 2027) le chemin d'« Imprimer » : imprimerOuvrir, puis la page
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..'), SRC = cheminSource();
if (process.argv.includes('--prouve')) {
  const src = fs.readFileSync(SRC, 'utf8'); let rate = 0;
  for (const [nom, a, b] of [
    ['le Gratuit compte comme un abonnement fini', 'o.abonnementFini === true && o.proprietaire !== true', 'o.lectureSeule === true && o.proprietaire !== true'],
    ['plus aucun refus', 'o.abonnementFini === true && o.proprietaire !== true', 'false'],
    ['un essai terminé imprime', 'abonnementFini: GARDES_APP.abonnementFiniDe(j)', "abonnementFini: GARDES_APP.lectureSeuleDe(j) && j.plan !== 'gratuit'"],
  ]) {
    if (!src.includes(a)) { console.log('❌ mutation introuvable : ' + nom); rate++; continue; }
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'bgrat-')), f = path.join(d, 'background.js'); fs.writeFileSync(f, src.replace(a, b));
    const r = spawnSync(process.execPath, [__filename, '--src', f], { encoding: 'utf8' }); fs.rmSync(d, { recursive: true, force: true });
    console.log(`${r.status ? '✅ rouge' : '❌ VERT'} · ${nom}`); if (!r.status) rate++;
  }
  process.exit(rate ? 1 : 0);
}
let ko = 0, n = 0; const dit = (ok, nom, d) => { n++; if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${nom}${!ok && d !== undefined ? ' — ' + JSON.stringify(d) : ''}`); };
const U = '111', PDF = 'JVBERi0' + 'A'.repeat(200), T = Date.now();
const onglet = { tab: { id: 7, url: 'https://www.vinted.fr/' }, url: 'https://www.vinted.fr/', frameId: 0 };
const ACC = { vinted_user_id: U, login: 'compte_banc', domain: 'www.vinted.fr', access_token: 'jeton' };
(async () => {
  const regle = await import(path.join(R, 'api/_lib/plan-regle.js')), { offreDit } = { offreDit: (plan, plus) => ({ ok: true, obligatoire: true, proprietaire: false, acces: false, lecture: true, plan, droits: regle.droitsDuPlan(plan), quotas: null, finAncien: null, ...plus }) };
  const monde = (abo, { epuise = false } = {}) => {
    const f = faireFond({ src: SRC, connecte: U, store: { vrmCloisonne: true }, lignes: {
      main: { vinted_annonce_numeros: {} },
      [`harvest_${U}_orders_sold`]: { capturedAt: new Date(T).toISOString(), nItems: 1, payload: { my_orders: [{ transaction_id: 8010, item_id: 5001, conversation_id: 98010, title: 'Veste bleue', status: 'Le paiement a été validé', transaction_user_status: 'needs_action', date: new Date(T - 864e5).toISOString() }] } },
      [`harvest_${U}_label_8010`]: { pdfB64: PDF, tx: '8010' }, email_bordretour_8020: { pdfB64: PDF },
    }, vrm: async (e) => {
      if (e.mode === 'abonnement') return abo === null ? { status: 502, body: 'x' } : { status: 200, body: abo };
      if (e.mode === 'permis') {
        const r = regle.regleVentes({ plan: abo && abo.plan }), c = e.corps || {}, d = regle.decisionGeste(r, c.site, c.sorte, { cle: c.cle, verifier: c.verifier });
        f.permis.push({ ...c, d });
        if (!d.ok) return { status: 403, body: { ok: false, plan: 'gratuit', raison: d.raison } };
        if (d.quota && epuise) return { status: 429, body: { ok: false, plan: 'gratuit', raison: 'quota', quota: { action: d.quota } } };
        return { status: 200, body: { ok: true, plan: abo && abo.plan, quota: d.quota ? { action: d.quota } : null } };
      }
      return null;
    } }); f.permis = [];
    f.ctx.chrome.scripting.executeScript = async () => [];
    return f;
  };
  const imprimer = (f) => parPage(f, { txs: ['8010'] }, onglet);
  const retour = (f) => parPage(f, { retour: { tx: '8020', compte: U, titre: 'Veste' } }, onglet);
  const sort = (r) => !!(r && r.ok && r.pdfs && r.pdfs.length === 1);
  const refuse = (r) => !!(r && r.ok === false && r.code === 'abonnement');
  const G = offreDit('gratuit');
  { const a = await imprimer(monde(G)), b = await retour(monde(G)); dit(sort(a), 'A · Gratuit, abonnement obligatoire : le bordereau de la vente s’imprime', a && a.code); dit(sort(b), 'A · … et celui d’un retour', b && b.code); }
  for (const [nom, x] of [['Pro expiré (finAncien)', offreDit('gratuit', { finAncien: new Date(T - 864e5).toISOString(), statut: 'canceled' })], ['essai terminé (finAncien)', offreDit('gratuit', { finAncien: new Date(T - 3600e3).toISOString() })], ['Starter coupé par la base', offreDit('extension', { statut: 'unpaid' })]]) {
    const a = await imprimer(monde(x)), b = await retour(monde(x)); dit(refuse(a) && refuse(b), `B · ${nom} : impression refusée, vente et retour`, [a && (a.code || a.ok), b && (b.code || b.ok)]);
  }
  for (const [nom, x] of [['propriétaire', offreDit('illimite', { proprietaire: true })], ['abonné Pro', offreDit('pro', { acces: true, lecture: true })], ['serveur muet', null]]) dit(sort(await imprimer(monde(x))), `C · ${nom} : s’imprime`);
  const gestes = [
    ['republier', (f) => f.ctx.gardeStricte(U, ACC, { reserve: 5, actions: 1, sorte: 'republier', secu: { sorte: 'republication', mode: 'clic' } }), 'republication'],
    ['message aux favoris', (f) => f.ctx.garde(U, ACC, { compter: false, sorte: 'favori', rythme: true }), 'favori'],
    ['réponse à la main', (f) => f.ctx.gardeStricte(U, ACC, { reserve: 5, secu: { sorte: 'reponse', mode: 'clic' } }), null],
  ];
  for (const [nom, g, q] of gestes) {
    const f = monde(G), r = await g(f).catch((e) => ({ exception: String(e) })), offre = r && r.quoi === 'offre';
    dit(f.permis.length > 0 && !offre && !(r && r.code === 'abonnement'), `D · Gratuit, ${nom} : permis par le serveur`, r);
    if (q) { const e = monde(G, { epuise: true }), re = await g(e).catch((x) => ({ exception: String(x) })); dit(re && re.ok === false && re.raison === 'quota' && e.permis.some((p) => p.d.quota === q), `D · … quota « ${q} » épuisé : refusé, dit`, re); }
  }
  { const f = monde(G), r = await f.ctx.permisGeste('offre', 'vinted', { cle: 'accepte:1', compte: U }); dit(r.ok === true && f.permis[0].d.quota === 'offre', 'D · Gratuit, offre acceptée seule : permise sous son quota du jour', r); }
  console.log(ko ? `❌ audit-bordereau-gratuit : ${ko} rouge(s) sur ${n}` : `✅ audit-bordereau-gratuit : ${n} verts`); process.exit(ko ? 1 : 0);
})();
