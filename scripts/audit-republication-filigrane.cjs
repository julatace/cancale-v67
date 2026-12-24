// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « REPUBLIÉE : LA FICHE CONTINUE » (24 déc. 2026, lot republication-filigrane)
//  Julien : « quand je republie — à la main ou par VRM — avec un filigrane, l'extension reconnaît que j'ai republié celle-là ;
//  tu reprends l'ancien achat qui correspondait à l'ancienne annonce et tu le relies à la nouvelle — c'est le même numéro, donc tu
//  fais tout le lien, tu continues la fiche. Et si l'ancienne n'a pas été supprimée : "attention, elle est encore en ligne" et,
//  si l'extension est allumée, elle propose de la supprimer. »
//  EXÉCUTE les vraies règles (aucune donnée réelle, tout est inventé) :
//   F  `ficheContinuee` (src/repriseNumero.js) : une vraie republication (`recreeDe` + même N°) ⇒ achat, prix d'achat, prix mini
//      repris ; 50 articles IDENTIQUES (titre, marque, taille, même photo) SANS `recreeDe` ⇒ rien ; avec `recreeDe` ⇒ chacun SON
//      achat ; N° différent ⇒ rien ; une saisie (prix « 0 », un autre achat) jamais écrasée ; `recreeDe` vers soi ⇒ rien.
//   C  la chaîne de la republication à la main : la marque lue ⇒ lien (`liensParMarque`) ⇒ reprise (`repriseNumerosRecreation`) ⇒
//      fiche continuée ; une reprise posée par un chemin qui ne copie que le N° (photo VRM) ⇒ l'achat suit quand même.
//   W  le bloc <fiche-continuee> de Comptabilite.jsx, EXÉCUTÉ (vm) : il écrit les champs, note « fiche continuée », se tait au
//      2e passage ; il est placé AVANT l'écriture (`if (changed)`) et l'annonce le dit (`direFichesContinuees`).
//   S  « Supprimer l'ancienne » : la garde de Comptabilite.jsx (`enLigneNonVendueRC`) EXÉCUTÉE avec la vraie `aDire` : ancienne
//      en ligne non vendue ⇒ carte « encore en ligne » ; vente prouvée par identité ou marquée vendue par Vinted ⇒ aucune carte ;
//      `supprimerAncienne` ne part JAMAIS sans SA confirmation (son « Non » ⇒ rien envoyé).
//   L  `liensParAchat` : l'ancienne et sa republication (même N°, même achat) = UN article (un lot n'est pas « rempli » deux fois).
//   I  l'île : la reprise qui a copié l'achat dit « Fiche continuée, achat repris ».
//  `--src <arbre>` : juge une autre copie (le code d'avant : rouge).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const fs = require('fs');
const vm = require('vm');
const iSrc = process.argv.indexOf('--src');
const RACINE = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${!c && d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 300) : ''}`); };
const imp = async (f) => { try { return await import('file://' + path.join(RACINE, f)); } catch (e) { return { __err: String(e && e.message || e) }; } };
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

(async () => {
  const R = await imp('src/repriseNumero.js'), RC = await imp('src/reconnu/ancienne.js'), SA = await imp('src/suggestionsAchat.js');
  const S = await imp('src/reconnu/supprimerAncienne.js'), AN = await imp('src/reconnu/annoncer.js'), RM = await imp('src/republierMain.js');
  const I = await imp('src/i18n/index.js');
  for (const f of ['atelierVente', 'egalite', 'republie-telephone']) { const d = await imp(`src/i18n/langues/fr/${f}.js`); if (d && d.default && I && typeof I.ajouterSourceApp === 'function') I.ajouterSourceApp(d.default); }
  const cleNum = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };
  const FC = R && typeof R.ficheContinuee === 'function' ? R.ficheContinuee : null;
  dit(!!FC, 'F · la règle `ficheContinuee` existe (src/repriseNumero.js)', R && R.__err);
  const fc = (o) => (FC ? FC(o) : {});

  // ── F · la règle pure ───────────────────────────────────────────────────────
  console.log('— F · la fiche continuée : par identité seulement');
  {
    const numeros = {
      20001: { numero: '123', title: 'Nike Air Max 90 blanche 42', buyFromId: '7000000001', buyFrom: { price: '40' }, buyPrice: '40', buyPriceSource: 'recu', buyPriceRecuTx: '7000000001', min: '55', minAt: '2026-12-01T10:00:00.000Z' },
      30001: { numero: '0123', title: 'Nike Air Max 90 blanche 42', recreeDe: '20001', auto: true },
    };
    const r = fc({ presents: ['30001'], numeros, cle: cleNum });
    const p = r['30001'] || {};
    dit(p.buyFromId === '7000000001' && p.buyPrice === '40' && p.buyPriceSource === 'recu' && p.min === '55' && p.continueeDe === '20001',
      'F1 · vraie republication (`recreeDe` + même N°, « 0123 » ≡ « 123 ») ⇒ achat relié, prix d’achat (et sa source), prix mini repris', r);
  }
  { // F2 · 50 articles identiques, chacun SON achat ; nouvelles annonces SANS identité ⇒ rien.
    const numeros = {}, presents = [];
    for (let i = 0; i < 50; i++) {
      numeros[20100 + i] = { numero: String(200 + i), title: 'Nike Air Max 90 blanche 42', brand: 'Nike', size: '42', photo: 'https://images1.vinted.net/t/01/f800/meme.jpeg', buyFromId: String(7100000000 + i), buyPrice: '40' };
      numeros[30100 + i] = { numero: String(900 + i), title: 'Nike Air Max 90 blanche 42', brand: 'Nike', size: '42', photo: 'https://images1.vinted.net/t/01/f800/meme.jpeg', auto: true };
      presents.push(String(30100 + i));
    }
    const r = fc({ presents, numeros, cle: cleNum });
    dit(Object.keys(r).length === 0, 'F2 · 50 articles IDENTIQUES (titre, marque, taille, même photo) sans `recreeDe` ⇒ aucun achat relié à aucune', Object.keys(r).length);
    // Même N° que l'ancienne mais sans `recreeDe` (le N° seul n'est pas une identité de republication) ⇒ rien.
    const n2 = JSON.parse(JSON.stringify(numeros)); for (let i = 0; i < 50; i++) n2[30100 + i].numero = String(200 + i);
    dit(Object.keys(fc({ presents, numeros: n2, cle: cleNum })).length === 0, 'F2 · … même avec le même N° (sans `recreeDe`) ⇒ rien (le N° seul ne relie pas un achat)');
    // F3 · avec `recreeDe` (identité posée par VRM) ⇒ chacune SON achat, jamais celui d'une autre.
    const n3 = JSON.parse(JSON.stringify(numeros)); for (let i = 0; i < 50; i++) { n3[30100 + i].numero = String(200 + i); n3[30100 + i].recreeDe = String(20100 + i); }
    const r3 = fc({ presents, numeros: n3, cle: cleNum });
    const justes = presents.filter((id, i) => r3[id] && r3[id].buyFromId === String(7100000000 + i)).length;
    dit(justes === 50 && Object.keys(r3).length === 50, 'F3 · les 50 republiées (chacune son `recreeDe`) ⇒ chacune SON achat (50/50), aucun échangé', justes);
    // F3b · `recreeDe` vers l'ancienne d'un AUTRE N° (N° différent) ⇒ rien.
    const n4 = JSON.parse(JSON.stringify(n3)); n4[30100].recreeDe = '20101';
    dit(!fc({ presents: ['30100'], numeros: n4, cle: cleNum })['30100'], 'F4 · `recreeDe` vers une ancienne d’un AUTRE N° ⇒ rien (même carton exigé)');
  }
  {
    const anc = { numero: '12', buyFromId: '7000000002', buyPrice: '35', min: '50' };
    const r0 = fc({ presents: ['2'], numeros: { 1: anc, 2: { numero: '12', recreeDe: '1', buyPrice: '0' } }, cle: cleNum });
    dit(r0['2'] && r0['2'].buyPrice === undefined && r0['2'].buyFromId === '7000000002', 'F5 · un prix d’achat SAISI sur la nouvelle (même « 0 ») n’est jamais écrasé ; l’achat manquant est relié', r0);
    const r1 = fc({ presents: ['2'], numeros: { 1: anc, 2: { numero: '12', recreeDe: '1', buyFromId: '7999999999', buyPrice: '30', min: '45', minAt: '2026-12-02T00:00:00.000Z' } }, cle: cleNum });
    dit(!r1['2'], 'F5 · un AUTRE achat posé sur la nouvelle (et son prix, son prix mini) reste : rien n’est écrit', r1);
    dit(!fc({ presents: ['1'], numeros: { 1: { ...anc, recreeDe: '1' } }, cle: cleNum })['1'], 'F6 · `recreeDe` vers elle-même ⇒ rien');
    dit(!fc({ presents: ['2'], numeros: { 2: { numero: '12', recreeDe: '1' } }, cle: cleNum })['2'], 'F6 · ancienne inconnue (fiche pas lue) ⇒ rien');
    const absent = fc({ presents: [], numeros: { 1: anc, 2: { numero: '12', recreeDe: '1' } }, cle: cleNum });
    dit(!absent['2'], 'F6 · une annonce qui n’est plus présente n’est pas touchée');
  }

  // ── C · la chaîne de la republication à la main ─────────────────────────────
  console.log('— C · republication filigranée : marque lue ⇒ lien ⇒ N° ⇒ fiche continuée');
  if (RM && typeof RM.liensParMarque === 'function' && R && typeof R.repriseNumerosRecreation === 'function') {
    const at = new Date(Date.now() - 5 * 3600e3).toISOString();
    const suivis = {}, numeros = {}, marques = {}, items = [];
    for (let i = 0; i < 50; i++) {   // 50 articles identiques republiés à la main, chacun SA marque
      const anc = String(20200 + i), nv = String(30200 + i), mid = 500000 + i * 97;
      suivis[anc] = { uid: '111', num: String(300 + i), titre: 'Nike Air Max 90 blanche 42', at, marqueId: mid, marquees: true, marqueesAt: at, photosAt: at };
      numeros[anc] = { numero: String(300 + i), auto: true, accountId: '111', buyFromId: String(7200000000 + i), buyPrice: String(30 + i) };
      numeros[nv] = { numero: String(950 + i), auto: true, accountId: '111' };   // N° neuf posé avant la lecture : la reprise le remet
      marques[nv] = 'k' + mid; items.push(nv);
    }
    const lM = RM.liensParMarque(suivis, { marques, compteDe: () => '111', fiches: {} });
    const eff = RM.suivisAvecMarques ? RM.suivisAvecMarques(suivis, lM) : suivis;
    const recrees = {}; for (const [anc, s] of Object.entries(eff)) if (s && s.nouvelId) recrees[String(s.nouvelId)] = anc;
    const rep = R.repriseNumerosRecreation({ enLigneIds: items, numeros, recrees, cle: cleNum });
    const apres = { ...numeros, ...rep };
    const fcC = fc({ presents: items, numeros: apres, cle: cleNum });
    for (const id of Object.keys(fcC)) apres[id] = { ...apres[id], ...fcC[id] };
    const bons = items.filter((nv, i) => apres[nv] && apres[nv].numero === String(300 + i) && apres[nv].buyFromId === String(7200000000 + i) && apres[nv].buyPrice === String(30 + i)).length;
    dit(bons === 50, 'C1 · 50 articles identiques republiés à la main (chacun SA marque) ⇒ chacun SON N°, SON achat, SON prix d’achat (50/50)', bons);
    // C2 · la marque d'une annonce sans suivi (jamais republiée par VRM) ⇒ aucun lien, rien repris.
    const m2 = { ...marques, 39999: 'k999999' };
    const l2 = RM.liensParMarque(suivis, { marques: m2, compteDe: () => '111', fiches: {} });
    dit(!Object.values(l2 || {}).some((v) => String(v && (v.nouvelId || v)) === '39999'), 'C2 · une marque qu’aucun dossier ne porte ⇒ aucun lien (rien deviné)');
  } else dit(false, 'C · `liensParMarque` / `repriseNumerosRecreation` trouvées', RM && RM.__err);
  { // C3 · une reprise posée par un chemin qui ne copie que le N° (photo fabriquée par VRM, `recreeOrigine: 'photo-vrm'`).
    const numeros = { 20300: { numero: '77', buyFromId: '7300000000', buyFrom: { price: '42' }, buyPrice: '42' }, 30300: { numero: '77', recreeDe: '20300', recreeOrigine: 'photo-vrm', auto: true } };
    const r = fc({ presents: ['30300'], numeros, cle: cleNum });
    dit(r['30300'] && r['30300'].buyFromId === '7300000000' && r['30300'].buyPrice === '42', 'C3 · reprise par la photo VRM (seul le N° posé) ⇒ l’achat et le prix suivent quand même', r);
  }

  // ── W · le bloc de l'écran, exécuté ─────────────────────────────────────────
  console.log('— W · Comptabilite.jsx <fiche-continuee>');
  const COMPTA = lire('src/ecrans/Comptabilite.jsx');
  const d0 = COMPTA.indexOf('<fiche-continuee>'), d1 = COMPTA.indexOf('// </fiche-continuee>');
  const bloc = d0 > 0 && d1 > d0 ? COMPTA.slice(COMPTA.indexOf('\n', d0) + 1, d1) : '';
  dit(!!bloc, 'W · le bloc <fiche-continuee> est trouvé');
  if (bloc) {
    const nextNum = { 20400: { numero: '88', buyFromId: '7400000000', buyPrice: '50' }, 30400: { numero: '88', recreeDe: '20400', auto: true } };
    const ctx = vm.createContext({ ficheContinuee: FC || (() => ({})), items: [{ id: '30400' }], nextNum, cleNum, changed: false });
    let r = null; try { r = vm.runInContext(`(() => { ${bloc}\n return { continuees, changed, nextNum }; })()`, ctx); } catch (e) { r = { erreur: String(e && e.message) }; }
    dit(r && !r.erreur && r.nextNum['30400'].buyFromId === '7400000000' && r.changed === true && r.continuees.length === 1 && r.continuees[0].numero === '88',
      'W1 · exécuté : la nouvelle reçoit l’achat, `changed`, « N° 88 · fiche continuée » noté', r);
    const ctx2 = vm.createContext({ ficheContinuee: FC || (() => ({})), items: [{ id: '30400' }], nextNum: r && r.nextNum ? r.nextNum : nextNum, cleNum, changed: false });
    let r2 = null; try { r2 = vm.runInContext(`(() => { ${bloc}\n return { continuees, changed }; })()`, ctx2); } catch (e) { r2 = { erreur: String(e && e.message) }; }
    dit(r2 && !r2.erreur && r2.changed === false && r2.continuees.length === 0, 'W2 · 2e passage : rien ne change, rien n’est redit (la passe converge)', r2);
    const code = sansCommentaires(COMPTA);
    const iBloc = code.indexOf('ficheContinuee({'), iSave = code.indexOf("setNumeros(nextNum); save('vinted_annonce_numeros', nextNum);");
    dit(iBloc > 0 && iSave > iBloc, 'W3 · le bloc tourne AVANT l’écriture des fiches (`if (changed)`)');
    dit(/if \(continuees\.length\) direFichesContinuees\(continuees\)/.test(code) && /function direFichesContinuees\(/.test(code), 'W4 · l’appareil qui a écrit le dit une fois (`direFichesContinuees`)');
  }

  // ── S · « Supprimer l'ancienne » ────────────────────────────────────────────
  console.log('— S · l’ancienne encore en ligne : jamais si vendue, jamais sans SON clic');
  {
    const g0 = COMPTA.indexOf('const ancienneVendueRC = '), g1 = COMPTA.indexOf('const presentsRep = ', g0);
    const garde = g0 > 0 && g1 > g0 ? COMPTA.slice(g0, g1) : '';
    dit(!!garde && /enLigne: enLigneNonVendueRC/.test(COMPTA), 'S · la garde « prouvée non vendue » est trouvée et passée à `aDire`');
    const at = new Date(Date.now() - 3600e3).toISOString();
    const suivis = { 20500: { uid: '111', num: '91', at, marqueId: 600001, marquees: true, marqueesAt: at, photosAt: at } };
    const cas = (vendueId, vinted) => {
      const ctx = vm.createContext({ enLigneRC: (id) => (String(id) === '20500' ? true : null), numVentesParIdentite: { parItem: vendueId ? { [vendueId]: 'tx1' } : {} }, venduesVinted: new Set(vinted ? [vinted] : []) });
      let enL = null; try { enL = vm.runInContext(`(() => { ${garde}\n return enLigneNonVendueRC; })()`, ctx); } catch (_) { enL = null; }
      if (!enL || !RC || typeof RC.aDire !== 'function') return null;
      return RC.aDire({ itemId: '30500', uid: '111', code: 'k600001', suivis, fiches: {}, numeros: {}, enLigne: enL, cle: cleNum });
    };
    const a = cas(null, null), b = cas('20500', null), c = cas(null, '20500');
    dit(a && a.ancien === '20500' && a.numero === '91', 'S1 · ancienne PROUVÉE en ligne, non vendue ⇒ « L’ancienne annonce est encore en ligne » (N° 91)', a);
    dit(b && b.ancien === '' && b.numero === '91', 'S2 · ancienne VENDUE (transaction de CETTE annonce) ⇒ aucune carte « supprimer », « N° 91 reconnu » seul', b);
    dit(c && c.ancien === '' && c.numero === '91', 'S3 · ancienne marquée vendue par Vinted ⇒ aucune carte « supprimer »', c);
    if (S && typeof S.supprimerAncienne === 'function') {
      const envois = [];
      const deps = (oui) => ({ agir: () => ({ ok: true }), envoyer: async (x) => { envois.push(x); return { id: 'cmd1' }; }, confirmer: async () => oui, load: () => ({}), save: () => {}, dire: () => {} });
      const non = await S.supprimerAncienne({ ancien: '20500', uid: '111', numero: '91' }, deps(false));
      dit(non && non.fait === false && envois.length === 0, 'S4 · son « Non » à la confirmation ⇒ RIEN n’est envoyé à l’extension', { non, envois });
      const oui = await S.supprimerAncienne({ ancien: '20500', uid: '111', numero: '91' }, deps(true));
      dit(oui && oui.fait === true && envois.length === 1 && envois[0].args.id === '20500' && envois[0].confirme === true, 'S5 · son « Oui » ⇒ UNE commande, l’identité de l’ANCIENNE', envois);
      const ferme = await S.supprimerAncienne({ ancien: '20500', uid: '111', numero: '91' }, { ...deps(true), agir: () => ({ ok: false }) });
      dit(ferme && ferme.fait === false && envois.length === 1, 'S6 · extension pas connectée pour CE compte ⇒ rien ne part (la phrase « supprime-la toi-même »)', ferme);
    } else dit(false, 'S · `supprimerAncienne` trouvée', S && S.__err);
  }

  // ── L · un article = un N° pour les liens d'achat ───────────────────────────
  console.log('— L · liens d’achat comptés par article');
  if (SA && typeof SA.liensParAchat === 'function') {
    const m = SA.liensParAchat({ 20600: { numero: '5', buyFromId: '7600000000' }, 30600: { numero: '005', buyFromId: '7600000000', recreeDe: '20600' } }, { tx9: { numero: '5', buyFromId: '7600000000' } });
    dit(m.get('7600000000') === 1, 'L1 · l’ancienne, sa republication et sa vente (même N°, même achat) = UN article lié', m.get('7600000000'));
    const m2 = SA.liensParAchat({ 1: { numero: '5', buyFromId: '7600000001' }, 2: { numero: '6', buyFromId: '7600000001' }, 3: { buyFromId: '7600000001' }, 4: { buyFromId: '7600000001' } }, {});
    dit(m2.get('7600000001') === 4, 'L2 · un lot : deux N° différents + deux articles sans N° ⇒ 4 articles', m2.get('7600000001'));
  } else dit(false, 'L · `liensParAchat` trouvée', SA && SA.__err);

  // ── I · l'île ───────────────────────────────────────────────────────────────
  console.log('— I · « Fiche continuée, achat repris »');
  if (AN && typeof AN.evenementsDe === 'function') {
    const tr = I && I.tr ? I.tr : (k) => k;
    const ev = AN.evenementsDe({ repub: [{ id: 'repub:30700:12', item: '30700', uid: '111', numero: '12', ancien: '', achat: true }] });
    const t = ev[0] ? AN.textesEvenement(ev[0]) : {};
    dit(ev[0] && ev[0].achat === true && t.t2 === tr('rec.ficheContinuee') && t.t2 !== 'rec.ficheContinuee', 'I1 · la reprise qui a copié l’achat ⇒ « ' + tr('rec.ficheContinuee') + ' »', t);
    const ev2 = AN.evenementsDe({ repub: [{ id: 'repub:30701:13', item: '30701', uid: '111', numero: '13', ancien: '' }] });
    dit(ev2[0] && AN.textesEvenement(ev2[0]).t2 === '', 'I2 · sans achat relié ⇒ rien de promis');
    dit(/achat: !!String\(reprises\[nid\]\.buyFromId/.test(COMPTA), 'I3 · la numérotation passe « achat » quand la reprise a copié un achat relié');
  } else dit(false, 'I · `evenementsDe` trouvée', AN && AN.__err);

  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
