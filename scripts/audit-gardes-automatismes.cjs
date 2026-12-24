// ════════════════════════════════════════════════════════════════════════════
//  LES GARDES DES AUTOMATISMES (24 déc., propositions 201 à 209 et 212) — la règle EXÉCUTÉE
//        node scripts/audit-gardes-automatismes.cjs [--mutation=nom]
//
//  Charge les VRAIS modules (src/gardesAutomatismes.js, src/automatisations/regle.js, src/offresSansReponse.js) et vérifie :
//   A. 201 une annonce RÉSERVÉE (lu) n'est jamais touchée, par un moteur ni par SA sélection ;
//   B. 202/203 une négociation PROUVÉE arrête tout ; « pas su » arrête un moteur, jamais SA sélection ;
//      Messages publie les négociations (`negos`), Annonces les relit (même vendeur, fraîches) ;
//   C. 204 une acceptation par article, la plus haute ; 205 un lot jugé sur la SOMME de ses prix mini ;
//   D. 206 un seul moteur de prix : la baisse par règle ne s'allume pas sur un compte dont le cycle tourne ;
//   E. 207 délai entre deux gestes, 208 annonce en édition, 209 vacances lues ;
//   F. 212 « Ne pas toucher » par identité (N° par sa clé, annonce site:id) — jamais le titre ; l'aperçu des baisses l'écarte ;
//   G. l'app s'en sert : la sélection d'Annonces (deux écrans), la fiche, SYNC_KEYS.
//  Mutations : `reservee` · `pasSuAuto` · `cycle` · `lot` · `uneParArticle` · `npt` · `negosPub` · `selection`.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
let RACINE = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
if (MUT) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gardes-mut-'));
  fs.cpSync(path.join(RACINE, 'src'), path.join(tmp, 'src'), { recursive: true });
  fs.cpSync(path.join(RACINE, 'api'), path.join(tmp, 'api'), { recursive: true });
  fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(tmp, 'node_modules'));
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  const remplace = (f, a, b) => { const p = path.join(tmp, f); const s = fs.readFileSync(p, 'utf8'); if (!s.includes(a)) { console.log('mutation introuvable : ' + a); process.exit(2); } fs.writeFileSync(p, s.replace(a, b)); };
  const G = 'src/gardesAutomatismes.js';
  if (MUT === 'reservee') remplace(G, "if (gaReservee(it)) return 'reservee';", '');
  if (MUT === 'pasSuAuto') remplace(G, "else if (auto) return 'negociation-pas-sue';", '');
  if (MUT === 'cycle') remplace('src/automatisations/regle.js', "return 'conflit-cycle';", '{}');
  if (MUT === 'lot') remplace(G, "if (!Number.isInteger(c) || c <= 0) return 'pas-su'; somme += c;", 'if (Number.isInteger(c)) somme += c;');
  if (MUT === 'uneParArticle') remplace(G, 'accepter.push(l[0]); differer.push(...l.slice(1));', 'accepter.push(...l);');
  if (MUT === 'npt') remplace(G, 'if (c && L.nums[c]) return true;', '');
  if (MUT === 'negosPub') remplace('src/offresSansReponse.js', "if (off0.item != null && /^\\d{1,20}$/.test(String(off0.item))) negos.push('vinted:' + String(off0.item));", '');
  if (MUT === 'selection') remplace('src/ecrans/Comptabilite.jsx', "raisonPas: raisonPasSelectionnable(etat) || (() =>", "raisonPas: raisonPasSelectionnable(etat) || '' || (() => '') || (() =>");
  RACINE = tmp;
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (n, f) => { try { await f(); } catch (e) { dit(false, n, 'a levé : ' + String(e && e.stack || e).slice(0, 400)); } };
const T0 = Date.UTC(2026, 11, 24, 12);
global.localStorage = { _m: {}, getItem(k) { return k in this._m ? this._m[k] : null; }, setItem(k, v) { this._m[k] = String(v); } };
global.window = { dispatchEvent() {}, addEventListener() {} };
global.CustomEvent = class { constructor(t, o) { this.type = t; this.detail = o && o.detail; } };

(async () => {
  const G = await import('file://' + path.join(RACINE, 'src', 'gardesAutomatismes.js'));
  const OSR = await import('file://' + path.join(RACINE, 'src', 'offresSansReponse.js'));
  let REG = null;
  await essaie('chargement de regle.js', async () => { REG = await import('file://' + path.join(RACINE, 'src', 'automatisations', 'regle.js')); });

  await essaie('A. 201 réservée', async () => {
    dit(G.gaRaisonGeste({ it: { id: 123456, is_reserved: true }, negociations: new Set(), maintenant: T0 }) === 'reservee', 'A1 un moteur ne touche pas une annonce réservée (is_reserved lu)');
    dit(G.raisonSelection({ it: { id: 123456, reserved: true }, id: '123456' }) === 'reservee', 'A2 SA sélection non plus (forme de l’app : `reserved`)');
    dit(G.gaRaisonGeste({ it: { id: 123456, is_reserved: false }, negociations: new Set(), maintenant: T0 }) === null, 'A3 une annonce libre passe');
    dit(G.gaRaisonGeste({ it: { id: 123456 }, negociations: new Set(), maintenant: T0 }) === null, 'A4 un champ absent ne vaut pas « réservée » (rien deviné)');
  });

  await essaie('B. 202/203 négociation', async () => {
    const n = new Set(['vinted:777777']);
    dit(G.gaRaisonGeste({ it: { id: 777777 }, negociations: n, maintenant: T0 }) === 'negociation', 'B1 une négociation prouvée arrête un moteur');
    dit(G.raisonSelection({ it: { id: 777777 }, id: '777777', negociations: n }) === 'negociation', 'B2 … et SA sélection');
    dit(G.gaRaisonGeste({ it: { id: 777777 }, negociations: null, maintenant: T0 }) === 'negociation-pas-sue', 'B3 négociations pas lues ⇒ un moteur s’abstient (pas su ≠ personne)');
    dit(G.raisonSelection({ it: { id: 777777 }, id: '777777', negociations: null }) === null, 'B4 pas lues ⇒ SA sélection reste libre (c’est lui qui choisit)');
    const conv = new Map([['42_9001', { prix: '45', tx: '1', oid: '5', ts: T0 - 3600000, titre: 'Article A', item: '777777', side: 'seller', opp: '8', msgs: [{ entity: { user_id: '99' }, created_at_ts: (T0 - 600000) / 1000 }] }]]);
    const res = OSR.offresSansReponse({ vinted: conv, maintenant: T0 });
    dit(Array.isArray(res.negos) && res.negos.includes('vinted:777777'), 'B5 Messages compte la négociation même s’il a écrit après l’offre (elle reste ouverte)', JSON.stringify(res.negos));
    dit(res.n === 0, 'B5b … alors que « sans réponse » l’écarte (il a répondu) : deux notions, deux listes', String(res.n));
    dit(OSR.offresSansReponse({ vinted: null, maintenant: T0 }).negos == null, 'B6 Vinted pas lu ⇒ `negos` absent (jamais une liste vide)');
    localStorage._m = {};
    OSR.publierOffresSansReponse(res, { owner: 'moi', maintenant: T0 });
    const pub = JSON.parse(localStorage.getItem(OSR.CLE_PUB_OSR));
    const lu = G.negociationsPubliees(pub, { owner: 'moi', maintenant: T0 + 60000 });
    dit(lu && lu.has('vinted:777777'), 'B7 publié puis relu par Annonces (même vendeur, frais)');
    dit(G.negociationsPubliees(pub, { owner: 'autre', maintenant: T0 }) === null, 'B8 un autre vendeur ⇒ pas su');
    dit(G.negociationsPubliees(pub, { owner: 'moi', maintenant: T0 + 7 * 3600000 }) === null, 'B9 plus de 6 h ⇒ pas su');
  });

  await essaie('C. 204 / 205 offres', async () => {
    const r = G.gaUneParArticle([{ item: '1001', montantC: 4000, at: 1, conv: 'a' }, { item: '1001', montantC: 4500, at: 2, conv: 'b' }, { item: '1002', montantC: 3000, at: 3, conv: 'c' }, { item: '1001', montantC: 4500, at: 0.5, conv: 'd' }]);
    dit(r.accepter.length === 2 && r.accepter.some((o) => o.conv === 'd') && r.accepter.some((o) => o.conv === 'c'), 'C1 une acceptation par article : la plus haute (égalité : la plus ancienne)', JSON.stringify(r.accepter.map((o) => o.conv)));
    dit(r.differer.length === 2 && !r.differer.some((o) => o.conv === 'd'), 'C2 les autres offres du même article attendent');
    dit(G.gaLotCouvert({ offreC: 9000, items: ['1', '2'], minsC: { 1: 5000, 2: 4000 } }) === 'ok', 'C3 un lot couvert par la SOMME des prix mini ⇒ ok');
    dit(G.gaLotCouvert({ offreC: 6000, items: ['1', '2'], minsC: { 1: 5000, 2: 4000 } }) === 'sous', 'C4 une offre au-dessus d’UN prix mini mais sous la somme ⇒ « sous »');
    dit(G.gaLotCouvert({ offreC: 9000, items: ['1', '2'], minsC: { 1: 5000 } }) === 'pas-su', 'C5 un article du lot sans prix mini ⇒ pas su (aucune acceptation)');
    dit(G.gaLotCouvert({ offreC: 9000, items: [], minsC: {} }) === 'pas-su', 'C6 les articles de l’offre pas lus ⇒ pas su');
  });

  await essaie('D. 206 un moteur de prix', async () => {
    const bleam = { comptes: { 42: { cycle: { actif: true, at: 5 } } } };
    const regles = { comptes: { 42: { actif: true, at: 3 } } };
    dit(G.gaMoteursPrix(regles, bleam, '42').agit === 'regle', 'D1 deux allumés : celui allumé le PREMIER agit seul');
    dit(G.gaMoteursPrix({ comptes: { 42: { actif: true } } }, bleam, '42').agit === null, 'D2 deux allumés sans heure lisible ⇒ aucun (pas su ne choisit pas)');
    if (!REG) return;
    const store = { vinted_bleam: bleam, vinted_baisse_regle: null };
    const load = (k, d) => (k in store ? store[k] : d); let ecrit = 0; const save = (k, v) => { ecrit++; store[k] = v; };
    const a = REG.automatisme('baisse');
    const r = REG.ecrireBascule({ a, actif: true, uids: ['42'], confirme: true, load, save, maintenant: T0 });
    dit(r === 'conflit-cycle' && ecrit === 0, 'D3 allumer la baisse par règle sur un compte dont le cycle tourne ⇒ refusé, RIEN écrit', r);
    const r2 = REG.ecrireBascule({ a, actif: true, uids: ['43'], confirme: true, load, save, maintenant: T0 });
    dit(r2 === '' && ecrit === 1, 'D4 sur un autre compte (sans cycle) ⇒ allumé', r2);
    const r3 = REG.ecrireBascule({ a, actif: false, uids: ['42'], confirme: true, load, save, maintenant: T0 });
    dit(r3 === '', 'D5 éteindre n’est jamais refusé', r3);
    const r4 = REG.ecrireBascule({ a, actif: true, uids: ['42'], confirme: true, load: (k, d) => (k === 'vinted_bleam' ? undefined : load(k, d)), save, maintenant: T0 });
    dit(r4 === 'lecture', 'D6 `vinted_bleam` pas lu ⇒ rien écrit (« lecture »)', r4);
  });

  await essaie('E. 207 / 208 / 209', async () => {
    const n = new Set();
    dit(G.gaRaisonGeste({ it: { id: 555555 }, negociations: n, derniers: { 'vinted:555555': T0 - 3600000 }, maintenant: T0 }) === 'geste-recent', 'E1 un geste automatique il y a 1 h ⇒ le suivant attend (6 h)');
    dit(G.gaRaisonGeste({ it: { id: 555555 }, negociations: n, derniers: { 'vinted:555555': T0 - 7 * 3600000 }, maintenant: T0 }) === null, 'E2 il y a 7 h ⇒ permis');
    dit(G.gaRaisonGeste({ it: { id: 555555 }, negociations: n, enEdition: new Set(['vinted:555555']), maintenant: T0 }) === 'en-edition', 'E3 l’annonce qu’il modifie dans un onglet ⇒ aucun geste');
    dit(G.gaRaisonGeste({ it: { id: 555555 }, negociations: n, vacances: true, maintenant: T0 }) === 'vacances', 'E4 vacances lues sur Vinted ⇒ pause');
    dit(G.gaRaisonGeste({ it: { id: 555555 }, negociations: n, vacances: null, maintenant: T0 }) === null, 'E5 vacances pas sues ⇒ rien conclu');
  });

  await essaie('F. 212 « Ne pas toucher »', async () => {
    let v = G.avecNePasToucher(null, { numero: 'B 007', annonces: [{ site: 'vinted', id: '123456' }] }, true, T0);
    dit(G.gaProtege(v, { numero: 'b7' }), 'F1 le N° par sa clé : « B 007 » protège « b7 »');
    dit(G.gaProtege(v, { annonces: [{ site: 'vinted', id: 123456 }] }), 'F2 l’annonce vinted:123456 protégée');
    dit(!G.gaProtege(v, { numero: 'B70' }) && !G.gaProtege(v, { annonces: [{ site: 'ebay', id: '123456' }] }), 'F3 un autre N°, un autre site au même numéro ⇒ pas protégé (identité exacte)');
    dit(!G.gaProtege(v, { numero: '', annonces: [], titre: 'Nike' }), 'F4 jamais par le titre');
    dit(G.gaRaisonGeste({ it: { id: 123456 }, negociations: new Set(), nePasToucher: v, maintenant: T0 }) === 'ne-pas-toucher', 'F5 un moteur ne la touche pas');
    v = G.avecNePasToucher(v, { numero: '7B', annonces: [] }, false, T0);
    dit(G.gaProtege(v, { numero: 'B7' }), 'F6 retirer un AUTRE N° ne retire pas celui-ci');
    v = G.avecNePasToucher(v, { numero: 'B7', annonces: [{ site: 'vinted', id: '123456' }] }, false, T0);
    dit(!G.gaProtege(v, { numero: 'B7' }) && !G.gaProtege(v, { annonces: [{ site: 'vinted', id: '123456' }] }), 'F7 SON toucher le rend aux automatismes');
    dit(!G.aUneIdentite({ numero: '', annonces: [] }), 'F8 sans identité : pas d’interrupteur (rien à protéger sûrement)');
    if (REG) {
      const items = [{ id: 123456, price: { amount: '100', currency_code: 'EUR' }, created_at_ts: (T0 - 40 * 864e5) / 1000 }, { id: 654321, price: { amount: '100', currency_code: 'EUR' }, created_at_ts: (T0 - 40 * 864e5) / 1000, is_reserved: true }, { id: 111111, price: { amount: '100', currency_code: 'EUR' }, created_at_ts: (T0 - 40 * 864e5) / 1000 }];
      const fiches = { 123456: { numero: '7', min: '50' }, 654321: { numero: '8', min: '50' }, 111111: { numero: '9', min: '50' } };
      const npt = G.avecNePasToucher(null, { numero: '7' }, true, T0);
      const l = REG.baissesPrevues({ items, fiches, achatParNum: {}, cmds: [], regle: { pct: 10, jours: 14 }, uid: '1', maintenant: T0, nePasToucher: npt });
      const par = Object.fromEntries(l.map((x) => [x.id, x]));
      dit(par['123456'].non === 'ne-pas-toucher' && par['654321'].non === 'reservee' && Number.isInteger(par['111111'].vouluC), 'F9 l’aperçu des baisses écarte « Ne pas toucher » et la réservée, garde les autres', JSON.stringify(l.map((x) => [x.id, x.non || x.vouluC])));
    }
  });

  await essaie('G. l’app s’en sert', async () => {
    const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8').replace(/\/\/[^\n]*/g, '');
    const C = lire('src/ecrans/Comptabilite.jsx');
    dit(/raisonPas: raisonPasSelectionnable\(etat\) \|\| \(\(\) => \{ const c = cleRaisonSelection\(raisonSelection\(/.test(C), 'G1 Annonces (sélection) : une annonce gardée ne se coche pas, la raison est dite');
    const E = lire('src/ecrans/AnnoncesEgalite.jsx');
    dit(/!v\.verif && !gardeArticle\(a\)/.test(E) && /const g = gardeArticle\(a\); return g \? tr\(g\)/.test(E), 'G2 Annonces (tableau) : même règle, même raison');
    const F = lire('src/FichePaire.jsx');
    dit(/'data-fd-npt-interrupteur'/.test(F) && /nePasToucher\.onChange/.test(F), 'G3 la fiche porte l’interrupteur « Ne pas toucher »');
    const A = fs.readFileSync(path.join(RACINE, 'src/App.jsx'), 'utf8');
    const sync = A.slice(A.indexOf('const SYNC_KEYS = ['), A.indexOf('];', A.indexOf('const SYNC_KEYS = [')));
    dit(sync.includes("'vrm_ne_pas_toucher'"), 'G4 la liste est synchronisée (ligne main : extension et serveur eBay la lisent)');
    dit(/v !== true && !\(await askConfirm/.test(A), 'G5 rendre l’article aux automatismes demande SA confirmation ; protéger ne demande rien');
  });

  console.log(`\n${ok} ✅ · ${ko} ❌${MUT ? ' (mutation ' + MUT + ')' : ''}`);
  process.exit(ko ? 1 : 0);
})();
