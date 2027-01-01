// (26 déc.) LE « CLOUD » DANS LE PANNEAU DE L'EXTENSION : la MÊME règle que l'app (src/cloud/cloud.js), recopiée dans background.js
//  (<cloud-ext-regle>, `--recopie` la refabrique, sans ses commentaires), et le VRAI fond exécuté (_fond-vm.cjs) :
//   C1 la copie est à jour · C2 la liste : lecture projetée (jamais `select=data`), du compte de l'onglet seulement · C3 les états par
//   identité ; « pas su » ⇒ aucun geste · C4 « Remettre en vente » : rien sans confirmation, jamais pour une annonce en ligne ou pas
//   prouvée vendue, un seul départ par le moteur existant en `dupliquer` + `remise` (rien supprimé) · C5 une base muette ⇒ « pas su ».
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), FOND = path.join(R, 'vinted-sync-extension', 'background.js');
const DEB = '// <cloud-ext-regle>', FIN = '// </cloud-ext-regle>';
const regle = () => {
  let s = fs.readFileSync(path.join(R, 'src/cloud/cloud.js'), 'utf8').replace(/^export /gm, '').replace(/^\s*\/\/.*\n/gm, '').replace(/\s+\/\/ .*$/gm, '').replace(/\n{2,}/g, '\n');
  s = s.slice(0, s.indexOf("const CLE_AVERTI")).trim();
  return `${DEB} COPIE de src/cloud/cloud.js (règles pures), refabriquée par \`node scripts/audit-ext-cloud.cjs --recopie\` : ne pas modifier ici.\nconst CLOUD_REGLE = (() => {\n${s}\nreturn { REQUETE_CLOUD, SELECT_CLOUD, requeteDescription, ligneCloud, republications, listeCloud, comptesCloud, etatCloud, remiseDe };\n})();\n${FIN}`;
};
if (process.argv.includes('--recopie')) { const b = fs.readFileSync(FOND, 'utf8'), i = b.indexOf(DEB), j = b.indexOf(FIN); if (i < 0 || j < 0) { console.log('bloc introuvable'); process.exit(1); } fs.writeFileSync(FOND, b.slice(0, i) + regle() + b.slice(j + FIN.length)); console.log('recopié'); process.exit(0); }
const { faireFond } = require('./_fond-vm.cjs'); let ko = 0; const ok = (c, m, d) => { if (!c) ko++; console.log(`${c ? '✅' : '❌'} ${m}${c || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 400)}`); };
(async () => {
  const src = fs.readFileSync(FOND, 'utf8'); ok(src.includes(regle()), 'C1 — la règle recopiée est celle de l’app');
  const f = faireFond({ src: FOND, vinted: () => ({ status: 200, body: { code: 0 } }) }), X = f.ctx, VSet = require('vm').isContext(f.ctx) ? require('vm').runInContext('Set', f.ctx) : Set, lues = [], parties = [];
  const L = (id, x) => Object.assign({ id: `coffre_111_${id}`, t: 'Article ' + id, p: '30', b: 'Marque', s: '40', e: 'Bon état', np: '2', ph: 'https://images1.vinted.net/a.jpg', sv: '2026-12-01T10:00:00Z', fs: '2026-11-01T10:00:00Z', r: null }, x);
  let base = [L('5001'), L('5002'), L('5003'), L('5004', { r: '5005' }), L('5005')], enLigne = new VSet(['5001', '5004']), vendus = { echec: false, vendus: new VSet(['5002']) };
  X.sbGetTout = async (q) => { lues.push(q); return base; }; X.sbGet = async (q) => { lues.push(q); return base === null ? null : [{ d: 'Le texte entier', photos: ['https://images1.vinted.net/a.jpg', 'http://mauvais/x.jpg'] }]; };
  X.compteConnecte = async () => '111'; X.donneesInfosPage = async () => ({ parId: {}, fiches: { 5002: { accountId: '111', numero: 42 } } }); X.enLigneProuveDe = async () => enLigne; X.lireVentesProuvees = async () => vendus; X.executerCommande = async (c) => { parties.push(c); return { accepte: true, etape: 'fait' }; }; X.loginDe = async () => 'boutique';
  const moi = { tab: { id: 7, url: 'https://www.vinted.fr/' }, url: 'https://www.vinted.fr/', frameId: 0 };
  const v = await X.cloudVue({}, moi), par = Object.fromEntries((v.lignes || []).map((l) => [l.id, l]));
  ok(v.ok && lues.some((q) => /coffre/.test(q) && /111/.test(q)) && lues.every((q) => !/select=data(&|$)/.test(q) && !/select=id,data(&|$)/.test(q)), 'C2 — liste projetée, du compte de l’onglet', lues);
  ok(par['5001'] && par['5001'].etat === 'en-ligne' && par['5002'].etat === 'vendue' && par['5003'].etat === 'absente' && par['5005'].etat === 'republiee', 'C3 — en ligne · vendue · plus en ligne · republiée, par identité', par);
  ok(par['5002'].voie === 'auto' && par['5002'].num === '42' && !['auto'].includes(par['5001'].voie) && par['5003'].voie === 'main' && !par['5005'].voie, 'C3 — « Remettre en vente » pour la vendue seulement');
  const f1 = await X.cloudFiche({ id: '5002' }, moi); ok(f1.ok && f1.desc === 'Le texte entier' && f1.photos.length === 1, 'C2 — une sauvegarde ouverte : son texte et ses photos, à la demande', f1);
  const s = await X.cloudRemettre({ id: '5002' }, moi); ok(!s.ok && s.code === 'confirmation' && !parties.length, 'C4 — rien sans confirmation', s);
  for (const id of ['5001', '5003', '5005', 'x']) { const r = await X.cloudRemettre({ id, confirme: true }, moi); ok(!r.ok && !parties.length, `C4 — ${id} : refusée, rien n’est parti`, r); }
  const r = await X.cloudRemettre({ id: '5002', confirme: true }, moi); ok(r.ok && parties.length === 1 && parties[0].cmd === 'recreerVinted' && parties[0].dupliquer === true && parties[0].remise === true && parties[0].uid === '111' && parties[0].id === '5002' && parties[0].num === '42', 'C4 — la vendue : un départ, par le moteur existant, rien supprimé, avec son N°', parties);
  X.chargerCataloguesPlateformes = async () => {}; X.feuillesCatalogueVinted = () => [['1242', 'Hommes > Chaussures > Baskets']]; const sg = X.sbGet; X.sbGet = async (q) => (/catalogId/.test(q) ? [{ c: '1242' }] : sg(q));
  const rc = await X.cloudFiche({ id: '5003', recreer: true }, moi); ok(rc.ok && rc.champs && rc.champs.titre === 'Article 5003' && rc.champs.catalogId === '1242' && rc.champs.categorie === 'Hommes > Chaussures > Baskets' && rc.champs.prix === '30', 'C6 — « Recréer l’annonce » : la fiche gardée, prête pour le formulaire', rc);
  for (const id of ['5001', '5002', '5005']) { const r0 = await X.cloudFiche({ id, recreer: true }, moi); ok(!r0.ok && r0.code === 'etat', `C6 — ${id} (en ligne, vendue ou republiée) : jamais recréée d’ici`, r0); }
  // C7 (1er janv. 2027) « Tout enregistrer » arrêté en route (l'heure du Gratuit ou de Starter) : la page dit combien il en reste, dans la langue du vendeur.
  { const V = require('vm').createContext({ console, setTimeout, Promise, navigator: { language: 'fr' } }); V.globalThis = V; let langue = 'fr', clic = null;
    V.VRM_UI = { T: (k, x) => k + (x ? ':' + JSON.stringify(x) : ''), esc: String, langue: () => langue };
    require('vm').runInContext(require('fs').readFileSync(require('path').join(__dirname, '..', 'vinted-sync-extension', 'vrm-cloud.js'), 'utf8'), V);
    for (const [rep, att] of [[{ ok: false, code: 'partiel', reste: 120 }, 'cl9_tout_partiel:{"n":120}'], [{ ok: false, code: 'ecriture', raison: 'La base n’a pas répondu.' }, 'La base n’a pas répondu.'], [{ ok: true, n: 41 }, 'cl9_tout_ok:{"n":41}']]) {
      const c = V.VRM_CLOUD.creer({ rendre() {}, telephone: () => false, demander: (m, cb) => cb(m.action === 'cloudVue' ? { ok: true, n: null, lignes: [] } : rep) }); c.html();
      const b = { addEventListener: (_, f) => { clic = f; } }, E = { querySelectorAll: (q) => (q === '[data-cl9-tout]' ? [b] : []), querySelector: () => null };
      c.lier({ querySelector: () => E }); clic(); const h = c.html();
      ok(h.includes(`data-cl9-dit="${rep.ok ? 'ok' : 'ko'}">${att}<`), `C7 — « Tout enregistrer », ${rep.code || 'réussi'} : la page le dit`, (/data-cl9-dit[^<]*/.exec(h) || [])[0]); }
  }
  enLigne = null; const p = await X.cloudVue({}, moi); ok(p.ok && p.lignes.every((l) => l.etat === 'passu' && !l.voie), 'C5 — annonces pas lues en entier ⇒ « pas su », aucun geste');
  enLigne = new VSet(); vendus = { echec: true, vendus: new VSet() }; const q = await X.cloudVue({}, moi); ok(q.lignes.every((l) => l.etat === 'passu'), 'C5 — ventes pas lues ⇒ « pas su »');
  base = null; const n = await X.cloudVue({}, moi); ok(!n.ok && n.code === 'pas-su', 'C5 — base muette ⇒ « pas su », jamais une liste vide', n);
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\ntout vert'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + e.stack); process.exit(1); });
