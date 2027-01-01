require('./_source-app.cjs').brancher();
// ════════════════════════════════════════════════════════════════════════════
//  eBAY → CHIFFRES (9 déc., lot ebay-chiffres — docs/passation/2026-12-09-ebay-chiffres.md)
//  On EXÉCUTE les vraies règles : src/ebay/chiffres.js (le module) et, extraites d'App.jsx dans un vm,
//  `ventesDeclarables` (LE propriétaire du CA déclaré), `montantRecuEbay`, `commandeEbayEngagee`,
//  `caDeclarableParMois` (ce que Argent publie dans `vinted_urssaf_mois`).
//   1. RELEVÉ = ARGENT AU CENTIME : sur des commandes INVENTÉES (versées, datées à la commande, minuit de
//      Paris, remboursement partiel, autre devise, annulée, compte écarté, déclarée un autre mois), le reçu
//      et le nombre du relevé de CHAQUE mois sont ceux de la part eBay publiée par Argent ; un écart est dit.
//   2. AUCUN PRIX PROPOSÉ : aucune sortie ne porte de prix, aucun texte ne conseille un prix.
//   3. PETIT ÉCHANTILLON DIT : sous 5 ventes datées d'un côté ⇒ « peu » (jamais un verdict) ; 50 annonces
//      eBay identiques : la date de mise en ligne et la marque ne passent que par LEUR identité.
//   4. LE CÂBLAGE : la section existe, l'écran consomme `ventesDeclarables` et la ligne publiée, aucune
//      nouvelle fonction api/, textes par tr() dans les cinq langues.
//  Usage : node scripts/audit-ebay-chiffres.cjs [--mutation]   (VRM_RACINE=<dossier> : juger un autre arbre)
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { pathToFileURL } = require('url');
const RACINE = process.env.VRM_RACINE ? path.resolve(process.env.VRM_RACINE) : path.join(__dirname, '..');
const MUTATION = process.argv.includes('--mutation');
const lire = (f, R = RACINE) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
const sans = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\'"`])\/\/[^\n]*/g, '$1');

function extraire(src, nom) {
  const m = new RegExp(`^(?:async )?function ${nom}\\(|^const ${nom}\\s*=\\s*`, 'm').exec(src);
  if (!m) return '';
  const estFn = /function/.test(m[0]); let prof = 0, vuCorps = false;
  for (let i = m.index; i < src.length; i++) {
    const c = src[i];
    if (c === '(' || c === '[' || c === '{') { prof++; if (c === '{') vuCorps = true; }
    else if (c === ')' || c === ']' || c === '}') { prof--; if (estFn && vuCorps && prof === 0 && c === '}') return src.slice(m.index, i + 1); }
    else if (!estFn && c === ';' && prof === 0) return src.slice(m.index, i + 1);
  }
  return '';
}

// Une copie de l'arbre (les fichiers que le module lit), avec une mutation éventuelle sur chiffres.js.
function copie(R, mut) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ebc-'));
  for (const f of ['src/ebay/chiffres.js', 'src/statsVentes.js', 'src/vendrePlus.js', 'src/lignesReleve.js', 'src/ceQuiRapporte.js', 'src/celluleCsv.js']) {
    const src = path.join(R, f); if (!fs.existsSync(src)) continue;
    fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    let t = fs.readFileSync(src, 'utf8');
    if (mut && mut.fichier === f) { const t2 = mut.fn(t); if (t2 === t) throw new Error('mutation sans effet : ' + mut.nom); t = t2; }
    fs.writeFileSync(path.join(dir, f), t);
  }
  fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  return dir;
}

async function juger(R, mut, journal = true) {
  let ko = 0, ok = 0;
  const dit = (bon, quoi, det) => { if (bon) { ok++; if (journal) console.log(`✅ ${quoi}`); } else { ko++; if (journal) console.log(`❌ ${quoi}${det ? ' — ' + det : ''}`); } };
  let dir = null, C = null;
  try { dir = copie(R, mut); C = await import(pathToFileURL(path.join(dir, 'src/ebay/chiffres.js')).href + '?m=' + (mut ? mut.nom : 'v')); }
  catch (e) { dit(false, 'src/ebay/chiffres.js se charge', e.message); }
  const APP = lire('src/App.jsx', R);
  const ctx = { Date, Math, Number, String, Object, Array, JSON, Map, Set, isFinite, parseFloat, isNaN, Intl, console,
    vcVenteAnnulee: () => false, montantRecuVc: () => ({ eur: null }), caBrutVc: () => ({ eur: null }), dateVersementVc: () => null, vcArgentVerse: () => false, dateVenteVc: () => null,
    venteFinalisee: (o) => !!o && o.status === 'Commande finalisée', montantCommandeLu: (o) => (o && o.price ? Number(o.price.amount) : null), tsCommande: (o) => Date.parse((o && o.date) || '') || 0,
    lbcAnnulee: () => false, lbcFinalisee: () => true };
  vm.createContext(ctx);
  const absents = [];
  for (const n of ['ymDeTs', 'indexDeclarations', 'moisDeclare', 'montantRecuEbay', 'commandeEbayEngagee', 'classifyOrderStatus', 'STATUT_FINALISEE_VERSEMENT', 'ETAT_VENTE_DEFINITIF', 'finaliseeAuVersement', 'ventesAuVersement', 'ventesDeclarables', 'caLigne', 'caDeclarableParMois']) {
    const t = extraire(APP, n); if (!t) { absents.push(n); continue; }
    try { vm.runInContext(t.replace(/^const /, 'var ') + `\n;this.${n} = ${n};`, ctx); } catch (e) { absents.push(n + ' (' + e.message + ')'); }
  }
  dit(!absents.length, 'les règles de l’app se lisent dans App.jsx (ventesDeclarables, montantRecuEbay, caDeclarableParMois…)', absents.join(', '));
  const need = ['releveMoisEbay', 'partPubliee', 'comparerVite', 'lignesEbayVendues', 'debutsEbay', 'csvReleveEbay', 'moisDuReleve'];
  const manque = C ? need.filter((n) => typeof C[n] !== 'function') : need;
  dit(!manque.length, 'le module expose ses règles', manque.join(', '));
  if (absents.length || manque.length) { if (dir) fs.rmSync(dir, { recursive: true, force: true }); return { ko: ko || 1, ok }; }

  // ── 1. RELEVÉ = ARGENT AU CENTIME ─────────────────────────────────────────
  if (journal) console.log('── 1. Le relevé du mois = la part eBay publiée par Argent, au centime');
  const e = (v, c = 'EUR') => ({ value: String(v), currency: c });
  const cmd = (id, o) => ({ orderId: id, orderPaymentStatus: 'PAID', creationDate: '2026-11-05T10:00:00Z', paymentSummary: { totalDueSeller: e('105.00') }, totalMarketplaceFee: e('5.00'), lineItems: [{ legacyItemId: '1100000' + id.slice(-3), title: 'Baskets inventées ' + id }], ...o });
  const ebay = [
    cmd('E-001', { creationDate: '2026-11-28T10:00:00Z', _versementEbay: '2026-12-02' }),                                    // vendue nov., VIRÉE vers la banque en déc. ⇒ nov. (15 déc. : le virement ne date rien)
    cmd('E-002', { paymentSummary: { totalDueSeller: e('60.10') }, totalMarketplaceFee: e('7.33') }),                       // datée à la commande (nov.)
    cmd('E-003', { creationDate: '2026-11-30T23:30:00Z' }),                                                                  // 0 h 30 à Paris : décembre
    cmd('E-004', { orderPaymentStatus: 'PARTIALLY_REFUNDED' }),                                                              // à part, mois pas su
    cmd('E-005', { paymentSummary: { totalDueSeller: e('80', 'USD') } }),                                                    // autre devise : à part, nov.
    cmd('E-006', { cancelStatus: { cancelState: 'CANCELED' } }),                                                             // annulée : nulle part
    cmd('E-007', { _compte: 'cle-ecartee' }),                                                                                // compte écarté : nulle part
    cmd('E-008', { _versementEbay: '2026-11-20', paymentSummary: { totalDueSeller: e('33.33') }, totalMarketplaceFee: e('3.30') }),   // déclarée en DÉCEMBRE
    ...Array.from({ length: 40 }, (_, i) => cmd('E-1' + String(i).padStart(2, '0'), { paymentSummary: { totalDueSeller: e((19.99 + i * 0.37).toFixed(2)) }, totalMarketplaceFee: e((1.11 + i * 0.07).toFixed(2)), _versementEbay: '2026-11-' + String(3 + (i % 25)).padStart(2, '0') })),
  ];
  const excluAutre = (site, o) => site === 'ebay' && o && o._compte === 'cle-ecartee';
  const declare = { '2026-12': { ids: ['ebay:E-008'], ca: 30.03 } };
  const vinted = [{ transaction_id: 9001, status: 'Commande finalisée', price: { amount: '45' }, date: '2026-11-03T10:00:00Z', title: 'x' }];
  // Ce que publie Argent (src/ecrans/Comptabilite.jsx) : `caDeclarableParMois(lignes)` → `par: { k: { n, ca: r2(ca) } }`, toutes plateformes.
  const r2 = (x) => Math.round(x * 100) / 100;
  const declTout = ctx.ventesDeclarables({ vinted, ebay, excluAutre, versements: { 9001: '2026-11-04T10:00:00Z' }, declare });
  const map = ctx.caDeclarableParMois(declTout.lignes);
  const ligne = { mois: Object.values(map).map((m) => ({ ym: m.ym, n: m.n, ca: r2(m.ca), par: Object.fromEntries(Object.entries(m.par).map(([k, v]) => [k, { n: v.n, ca: r2(v.ca) }])) })), sources: { Vinted: 'lu', eBay: 'lu' } };
  // Ce que fait l'écran : `ventesDeclarables({ ebay, excluAutre, declare })` (eBay seul) + la sponsorisation lue.
  const declEbay = ctx.ventesDeclarables({ ebay, excluAutre, declare });
  const finances = { 'E-001': { autresFrais: 1.5 }, 'E-002': { autresFrais: 0 } };
  for (let i = 0; i < 40; i++) finances['E-1' + String(i).padStart(2, '0')] = { autresFrais: i % 3 ? 0.42 : 0 };
  const mois = C.moisDuReleve(declEbay, '2026-12');
  dit(JSON.stringify(mois) === '["2026-12","2026-11"]', 'les mois du relevé : ceux où la règle a posé une vente eBay (le plus récent d’abord)', JSON.stringify(mois));
  for (const ym of ['2026-11', '2026-12', '2026-10']) {
    const pub = C.partPubliee(ligne, ym);
    const R = C.releveMoisEbay({ decl: declEbay, ym, finances, publie: pub, ymDe: ctx.ymDeTs });
    const attendu = ligne.mois.find((m) => m.ym === ym);
    const pe = attendu && attendu.par.eBay ? attendu.par.eBay : { n: 0, ca: 0 };
    // (18 déc., décision de Julien — B1) Argent publie le CA au PRIX DE VENTE : le relevé lui compare `cCa` (reçu + frais eBay
    // lus, au centime), le reçu restant le net.
    dit(R && R.cCa === Math.round(pe.ca * 100) && R.cCa === R.cRecu + R.cFrais && R.n === pe.n && R.accord === true, `${ym} : prix de vente ${R ? (R.cCa / 100).toFixed(2) : '—'} € (reçu ${R ? (R.cRecu / 100).toFixed(2) : '—'} € + frais) · ${R ? R.n : '—'} ventes = Argent (${pe.ca.toFixed(2)} € · ${pe.n})`, R && JSON.stringify({ c: R.cCa, n: R.n, accord: R.accord }));
  }
  const Rn = C.releveMoisEbay({ decl: declEbay, ym: '2026-11', finances, publie: C.partPubliee(ligne, '2026-11'), ymDe: ctx.ymDeTs });
  const ids = Rn.lignes.map((l) => l.orderId);
  dit(ids.includes('E-001') && !ids.includes('E-003') && !ids.includes('E-006') && !ids.includes('E-007') && !ids.includes('E-008'), 'novembre : vendue en nov. dedans (virée en déc.) ; minuit de Paris, annulée, compte écarté, déclarée en déc. dehors', JSON.stringify(ids.filter((x) => !/^E-1/.test(x))));
  dit(Rn.partiel === true && Rn.aPart.length === 1 && Rn.aPart[0].orderId === 'E-005' && Rn.aPartSansMois === 1, 'autre devise ⇒ à part et NOMMÉE (« au moins ») ; remboursement partiel ⇒ hors de tout mois, dit', JSON.stringify({ p: Rn.partiel, a: Rn.aPart, s: Rn.aPartSansMois }));
  const fraisAtt = Rn.lignes.reduce((t, l) => t + l.cFrais, 0);
  dit(Rn.cFrais === fraisAtt && Rn.cFrais === Math.round(declEbay.lignes.filter((l) => l.plateforme === 'eBay' && l.ym === '2026-11').reduce((t, l) => t + l.frais, 0) * 100), 'frais eBay = les frais LUS que la règle porte sur chaque ligne', String(Rn.cFrais));
  dit(Rn.nPub === Rn.n && Rn.cPub === 150 + Math.round(40 / 3 * 0) + [...Array(40).keys()].filter((i) => i % 3).length * 42, 'sponsorisation = celle qu’eBay rattache à chaque commande (Finances), couverture N sur N', `${Rn.cPub} · ${Rn.nPub}/${Rn.n}`);
  const Rsans = C.releveMoisEbay({ decl: declEbay, ym: '2026-11', finances: { 'E-001': { autresFrais: 1.5 } }, publie: null, ymDe: ctx.ymDeTs });
  dit(Rsans.nPub === 1 && Rsans.pubComplete === false && Rsans.accord === null, 'sponsorisation lue pour 1 sur N ⇒ « au moins », jamais complète ; Argent pas publié ⇒ accord « pas su »', JSON.stringify({ n: Rsans.nPub, c: Rsans.pubComplete, a: Rsans.accord }));
  const faux = { ...ligne, mois: ligne.mois.map((m) => (m.ym === '2026-11' ? { ...m, par: { ...m.par, eBay: { n: m.par.eBay.n, ca: m.par.eBay.ca + 0.01 } } } : m)) };
  dit(C.releveMoisEbay({ decl: declEbay, ym: '2026-11', finances, publie: C.partPubliee(faux, '2026-11'), ymDe: ctx.ymDeTs }).accord === false, 'un centime d’écart avec Argent ⇒ « écart » dit (jamais lissé)');
  dit(C.releveMoisEbay({ decl: undefined, ym: '2026-11' }) === undefined && C.releveMoisEbay({ decl: null, ym: '2026-11' }) === null, 'trois états : en cours ⇒ undefined, commandes pas lues ⇒ null (« — »), jamais 0');
  dit(C.partPubliee({ mois: [], sources: { eBay: 'pasSu' } }, '2026-11') === null && C.partPubliee(null, '2026-11') === null, 'Argent n’a pas lu eBay ⇒ la part publiée est « pas sue », jamais 0');
  const csv = C.csvReleveEbay(Rn, (k, v) => k + (v ? JSON.stringify(v) : ''));
  dit(csv.startsWith('﻿') && csv.split('\r\n').filter((l) => /^2026-/.test(l)).length === Rn.n && csv.includes('ebc.auMoins'), 'CSV : une ligne par vente, « au moins » quand une vente est à part, textes par tr()', String(csv.split('\r\n').length));

  // ── 2. AUCUN PRIX PROPOSÉ ─────────────────────────────────────────────────
  if (journal) console.log('── 2. Aucun prix proposé');
  const cles = new Set();
  const parcours = (x, d = 0) => { if (!x || typeof x !== 'object' || d > 6) return; for (const [k, v] of Object.entries(x)) { cles.add(k); parcours(v, d + 1); } };
  parcours(Rn);
  const vite0 = C.comparerVite([], [], 'modele'); parcours(vite0);
  const prixK = [...cles].filter((k) => /prix|price|conseil|suggest|propos/i.test(k));
  dit(!prixK.length, 'aucune sortie ne porte de prix (proposé, conseillé, suggéré)', prixK.join(', '));
  const textes = sans(lire('src/ebay/chiffres.js', R) + lire('src/ebay/ChiffresEbay.jsx', R)) + lire('src/i18n/langues/fr/chiffresEbay.js', R);
  dit(!/conseill|sugg[eé]r|recommand|prix (id[ée]al|cible|juste|propos)|baisse ton prix|monte ton prix/i.test(textes), 'aucun texte ne conseille un prix (CLAUDE.md §3 : « prix conseillé » refusé)');

  // ── 3. PETIT ÉCHANTILLON DIT, IDENTITÉ ────────────────────────────────────
  if (journal) console.log('── 3. Petit échantillon dit, identité');
  const J = 86400000, T0 = Date.parse('2026-11-01T10:00:00Z');
  const cle = (t, it) => ({ modele: /dunk/i.test(t) ? 'Dunk Low' : /samba/i.test(t) ? 'Samba' : '', taille: String((it && it.size) || ''), marque: '' });
  // 50 annonces eBay IDENTIQUES (même titre) : 2 seulement ont une date de mise en ligne lue, 1 seule est reliée à une annonce Vinted.
  const cmd50 = Array.from({ length: 50 }, (_, i) => ({ orderId: 'D-' + i, orderPaymentStatus: 'PAID', creationDate: new Date(T0 + 10 * J).toISOString(), lineItems: [{ legacyItemId: String(2200000 + i), title: 'Nike Dunk Low Panda 42' }] }));
  const debuts = C.debutsEbay([{ items: [{ itemId: '2200003', depuis: new Date(T0).toISOString() }, { itemId: '2200007', depuis: new Date(T0 + 4 * J).toISOString() }, { itemId: 'pas-un-id', depuis: new Date(T0).toISOString() }] }]);
  const L50 = C.lignesEbayVendues(cmd50, { debuts, liens: { 2200007: { pairId: '77' } }, items: { 77: { brand: 'Nike', size: '42' } }, engagee: () => true, cles: cle });
  const datees = L50.filter((l) => l.enLigne != null).map((l) => l.itemId);
  dit(L50.length === 50 && JSON.stringify(datees) === '["2200003","2200007"]', '50 annonces identiques : seules les 2 dont la date est LUE par leur n° sont datées', JSON.stringify(datees));
  const marques = L50.filter((l) => l.marqueLue).map((l) => l.itemId);
  dit(JSON.stringify(marques) === '["2200007"]', 'la marque LUE ne passe que par l’annonce Vinted RELIÉE à CETTE annonce (jamais aux 49 jumelles)', JSON.stringify(marques));
  const vint = Array.from({ length: 7 }, (_, i) => ({ plateforme: 'Vinted', ts: T0 + (20 + i) * J, enLigne: T0, modele: 'Dunk Low', marqueLue: 'Nike', taille: '42' }));
  const Cp = C.comparerVite(L50, vint, 'modele');
  const gp = Cp && Cp.groupes.find((g) => g.k === 'Dunk Low');
  dit(Cp && Cp.global.verdict === 'peu' && gp && gp.verdict === 'peu' && gp.ebay.nDelai === 2 && gp.vinted.nDelai === 7, '2 ventes eBay datées contre 7 : « 2 ventes, pas assez pour comparer », aucun verdict', JSON.stringify(gp));
  dit(Cp.nonDateesEbay === 48, 'les ventes eBay sans date de mise en ligne lue sont COMPTÉES et dites (48)', String(Cp.nonDateesEbay));
  const vite5 = Array.from({ length: 5 }, (_, i) => ({ plateforme: 'eBay', ts: T0 + (3 + i) * J, enLigne: T0, modele: 'Samba', marqueLue: '', taille: '' }));
  const vint5 = Array.from({ length: 5 }, (_, i) => ({ plateforme: 'Vinted', ts: T0 + (9 + i) * J, enLigne: T0, modele: 'Samba', marqueLue: '', taille: '' }));
  const C5 = C.comparerVite(vite5, vint5, 'modele');
  dit(C5.groupes[0] && C5.groupes[0].verdict === 'ebay' && C5.groupes[0].ebay.mediane === 5 && C5.groupes[0].vinted.mediane === 11, '5 contre 5 : la médiane de chaque site, le verdict suit les faits (eBay 5 j, Vinted 11 j)', JSON.stringify(C5.groupes[0]));
  dit(C.comparerVite(undefined, vint5) === undefined && C.comparerVite(null, vint5) === null, 'trois états : en cours ⇒ undefined, pas lu ⇒ null');
  dit(C.lignesEbayVendues([{ orderId: 'X', orderPaymentStatus: 'PAID', creationDate: '2026-11-01T00:00:00Z', lineItems: [{ title: 'Nike Dunk Low' }] }], { cles: cle }).length === 0, 'une vente sans n° d’annonce n’entre pas (aucune identité, jamais par le titre)');

  if (dir) fs.rmSync(dir, { recursive: true, force: true });
  return { ko, ok };
}

function cablage(R) {
  let ko = 0, ok = 0;
  const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`✅ ${quoi}`); } else { ko++; console.log(`❌ ${quoi}${det ? ' — ' + det : ''}`); } };
  console.log('── 4. Le câblage');
  const nav = sans(lire('src/navigationTache.js', R));
  dit(/'ventes\.ebay':[^\n]*\['chiffres',/.test(nav) && /chiffres: \['ventes', 'ebay\.chiffres'\]/.test(nav), 'Ventes · eBay → Chiffres (section et lien `?tab=plat_ebay&section=chiffres`)');
  const app = sans(lire('src/App.jsx', R));
  dit(/sec==='chiffres'&&[\s\S]{0,200}<ChiffresEbay cmdTous=\{ebayCmdTous\}/.test(app), 'l’espace eBay monte ChiffresEbay sur les commandes de TOUS les comptes');
  const ecran = sans(lire('src/ebay/ChiffresEbay.jsx', R));
  dit(/ventesDeclarables\(\{ ebay, excluAutre, declare: lireDeclarations\(\) \}\)/.test(ecran), 'le relevé CONSOMME `ventesDeclarables` (exclus, déclarations) — rien n’est recalculé');
  dit(/partPubliee\(ligneUrssaf, ym\)/.test(ecran) && /useLigneUrssaf\(\)/.test(ecran), 'le relevé est COMPARÉ à la ligne publiée par Argent (`vinted_urssaf_mois`)');
  dit(/_versementEbay: dates\[o\.orderId\]/.test(ecran) && /datesVersementEbay/.test(ecran), 'daté au VERSEMENT comme Argent (`ebay_versements.dates` → `_versementEbay`)');
  const compta = sans(lire('src/ecrans/Comptabilite.jsx', R));
  dit(/par: Object\.fromEntries\(Object\.entries\(m\.par\)\.map\(\(\[k, v\]\) => \[k, \{ n: v\.n, ca: r2\(v\.ca\) \}\]\)\)/.test(compta) && /Object\.values\(caDeclarableParMois\(lignes\)\)/.test(compta), 'Argent publie la part par plateforme comme ce contrôle la refait (`caDeclarableParMois`, `r2`)');
  dit(/<OuVendreCoque annonces=\{\[\]\}[^>]*sansTitre\/>/.test(app), '« Où cette paire te rapporte le plus » = la calculette existante (src/ouVendre.js), aucune règle recopiée');
  // (29 déc.) Statistiques compte le délai depuis la PREMIÈRE mise en ligne (b2189f340d, chaîne repriseDe) : la règle
  // n'est plus « dateMiseEnLigneMs » écrit en dur, mais les MÊMES outils des deux côtés — l'objet passé à
  // `lignesDuReleve` par Statistiques doit être celui de « Ce qui part vite » (sinon deux délais pour une vente).
  const outilsDe = (src, re) => { const m = src.match(re); return m ? m[1].replace(/\s+/g, ' ').trim() : null; };
  const oStats = outilsDe(sans(lire('src/ecrans/Stats.jsx', R) + '\n' + lire('src/argent/releveStats.js', R)), /lignesDuReleve\(releve, extras, autres, (\{ clesVenteStats, dateMiseEnLigneMs(?:: \w+)? \})\)/);
  const oEbay = outilsDe(ecran, /lignesDuReleve\(r, extras, null, (\{ clesVenteStats, dateMiseEnLigneMs(?:: \w+)? \})\)/);
  dit(oStats && oEbay && oStats === oEbay, 'Vinted : les MÊMES lignes que Statistiques (`lignesDuReleve`, une règle)', `Statistiques ${oStats} · eBay ${oEbay}`);
  const apis = fs.readdirSync(path.join(R, 'api')).filter((f) => f.endsWith('.js'));
  dit(apis.length <= 12, `aucune nouvelle fonction api/ (${apis.length} ≤ 12)`);
  const fr = lire('src/i18n/langues/fr/chiffresEbay.js', R);
  const clesFr = [...fr.matchAll(/^\s*"([^"]+)":/gm)].map((m) => m[1]);
  const manquent = [];
  for (const l of ['en', 'es', 'it', 'de']) { const t = lire(`src/i18n/langues/${l}/chiffresEbay.js`, R); for (const k of clesFr) if (!t.includes(`"${k}":`)) manquent.push(l + ':' + k); if (!new RegExp(`\\.\\.\\.ecran_chiffres_ebay,`).test(lire(`src/i18n/langues/${l}.js`, R))) manquent.push(l + '.js'); }
  dit(clesFr.length > 40 && !manquent.length, `textes par tr() dans les cinq langues (${clesFr.length} clés)`, manquent.slice(0, 5).join(', '));
  const utilisees = [...new Set([...ecran.matchAll(/tr\('((?:ebc|ov)\.[a-zA-Z.]+)'/g)].map((m) => m[1]))];
  const absentes = utilisees.filter((k) => (k.endsWith('.') ? !clesFr.some((c) => c.startsWith(k)) : !clesFr.includes(k)) && !lire('src/i18n/langues/fr/securite-ventes.js', R).includes(`"${k}"`));
  dit(!absentes.length, 'chaque clé appelée par l’écran existe', absentes.join(', '));
  dit(/id: 'ebay-chiffres'/.test(lire('src/nouveautes.js', R)), '« Quoi de neuf » : la ligne du lot');
  return { ko, ok };
}

const MUTATIONS = [
  { nom: 'le relevé recalcule le reçu sur le dû au vendeur (frais oubliés)', fichier: 'src/ebay/chiffres.js', fn: (t) => t.replace('const recu = cts(l.eur), frais = cts(l.frais)', 'const recu = cts(l.eur) + (cts(l.frais) || 0), frais = cts(l.frais)') },
  { nom: 'le relevé prend les lignes de la commande, plus du mois de la règle', fichier: 'src/ebay/chiffres.js', fn: (t) => t.replace("if (!l || l.plateforme !== 'eBay' || l.ym !== ym) continue;", "if (!l || l.plateforme !== 'eBay' || (mDe0 && l.tsVente && mDe0(l.tsVente) !== ym) || l.ym > ym) continue;").replace('const lignes = [];\n  let cRecu', 'const mDe0 = typeof ymDe === \'function\' ? ymDe : null;\n  const lignes = [];\n  let cRecu') },
  { nom: 'l’accord oublie de comparer le nombre', fichier: 'src/ebay/chiffres.js', fn: (t) => t.replace('(pub.c === cRecu && pub.n === lignes.length)', '(Math.abs(pub.c - cRecu) <= 1)') },
  { nom: 'une vente à part n’est plus dite (« au moins » perdu)', fichier: 'src/ebay/chiffres.js', fn: (t) => t.replace('partiel: aPart.length > 0,', 'partiel: false,') },
  { nom: 'le seuil de comparaison tombe à 1 vente', fichier: 'src/ebay/chiffres.js', fn: (t) => t.replace('if (ne < min || nv < min) return \'peu\';', 'if (ne < 1 || nv < 1) return \'peu\';') },
  { nom: 'la date de mise en ligne est prise de l’annonce jumelle (même titre)', fichier: 'src/ebay/chiffres.js', fn: (t) => t.replace('const d = debuts && Number.isFinite(debuts[itemId]) ? debuts[itemId] : null;', 'const d = debuts ? (Object.values(debuts).find(Number.isFinite) ?? null) : null;') },
  { nom: 'un prix conseillé est ajouté au relevé', fichier: 'src/ebay/chiffres.js', fn: (t) => t.replace("ym, lignes, n: lignes.length,", "ym, lignes, n: lignes.length, prixConseille: lignes.length ? Math.round(cRecu / lignes.length) : null,") },
];

(async () => {
  const r = await juger(RACINE, null, true);
  const c = cablage(RACINE);
  let ko = r.ko + c.ko, ok = r.ok + c.ok;
  if (MUTATION) {
    console.log('── Mutations (chacune doit rendre ce contrôle ROUGE)');
    for (const mu of MUTATIONS) {
      let m;
      try { m = await juger(RACINE, mu, false); } catch (e) { m = { ko: 0, err: e.message }; }
      if (m.ko > 0) { ok++; console.log(`✅ mutation « ${mu.nom} » ⇒ rouge (${m.ko})`); } else { ko++; console.log(`❌ mutation « ${mu.nom} » reste verte${m.err ? ' — ' + m.err : ''}`); }
    }
  }
  console.log(`\n${ko ? '❌' : '✅'} ebay-chiffres : ${ko} rouge(s), ${ok} vert(s)`);
  process.exit(ko ? 1 : 0);
})();
