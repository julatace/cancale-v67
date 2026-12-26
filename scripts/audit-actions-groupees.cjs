#!/usr/bin/env node
// ── audit-actions-groupees — « SÉLECTIONNER » COMME PHOTOS, LA BARRE DU BAS (17 déc., actions-groupees) ──────────────────
// Exécute les VRAIES règles sur des données INVENTÉES à la forme de `construireArticles` (src/articles/modele.js) :
//   A. LE PLANCHER (obligatoire) : prix mini, sinon achat + 10 % ; ni l'un ni l'autre ⇒ SAUTÉ et dit, jamais baissé ; une baisse
//      qui passerait dessous est REMONTÉE au plancher ; 500 articles au hasard : aucune commande sous le plancher, aucune hausse,
//      aucune sous 1 € (src/agir/groupees.js) ;
//   B. LA PORTE RÉELLE (src/agir/porte.js sur src/agir/peutAgir.js, faits inventés de _porte-agir.cjs) : un compte pas ouvert ⇒
//      sauté et dit, rien déposé pour lui ; 200 cochés ⇒ chaque commande au nom du compte de SON annonce, une par annonce ;
//      un refus au milieu (la base qui refuse la 3e) ⇒ dit pour CET article, les suivantes partent ; jamais « fait » sans
//      lecture (bilanSerie) ;
//   C. L'EXTENSION RÉELLE (vinted-sync-extension/background.js dans un vm, scripts/_fond-vm.cjs) accepte chaque commande telle
//      que déposée (`adistCommande`), et refuse une hausse ;
//   D. LE BRANCHEMENT : « Baisser » d'Annonces ouvre la feuille au plancher (plus l'ancienne feuille sans plancher), la barre a
//      quatre gestes et AUCUNE suppression, les gestes sont chargés à la demande.
//   node scripts/audit-actions-groupees.cjs [--mutation=NOM | --prouve]
'use strict';
const fs = require('fs'), path = require('path');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const F = (r) => path.join(RACINE, r);

const MUTATIONS = {
  'plafond-muet': ['src/agir/groupees.js', "    attendent += Math.max(0, n - place);", "    attendent += 0;"],
  'plafond-sans-reserve': ['src/agir/groupees.js', "    const place = Math.max(0, plafond - AG_RESERVE);", "    const place = plafond;"],
  'plafond-pas-dit': ['src/agir/ActionsGroupees.jsx', "{tr('ag.plafond', { n: plafondAg.attendent, max: plafondAg.max })}", "{''}"],
  'plancher-ignore': ['src/agir/groupees.js', "  const remonte = voulu < plancher.c;\n  const versC = remonte ? plancher.c : voulu;", "  const remonte = false;\n  const versC = voulu;"],
  'sans-plancher-baisse': ['src/agir/groupees.js', "  if (!plancher || !Number.isInteger(plancher.c)) return { etat: 'saute', raison: 'sans-plancher' };\n  if (!Number.isInteger(avantC)", "  if (!plancher || !Number.isInteger(plancher.c)) plancher = { c: 100 };\n  if (!Number.isInteger(avantC)"],
  'achat-sans-marge': ['src/agir/groupees.js', "return plancherBaisse({ min: a.prixMini, buyPrice: a.achat, numero: a.numero }, null);", "return a.prixMini != null ? { c: Math.round(a.prixMini * 100), de: 'mini' } : a.achat != null ? { c: Math.round(a.achat * 100), de: 'achat' } : null;"],
  'sans-porte': ['src/agir/groupees.js', "      const v = typeof juger === 'function' ? juger(x.site, l.compte, 'baisser') : null;", "      const v = { ok: true };"],
  'compte-melange': ['src/agir/groupees.js', "compte: x ? compteDe(x.site, x.compte) : '',", "compte: '41000001',"],
  'suppression-groupee': ['src/agir/groupees.js', "export const ACTIONS_GROUPEES = Object.freeze(['baisser', 'republier', 'masquer', 'modifier']);", "export const ACTIONS_GROUPEES = Object.freeze(['baisser', 'republier', 'masquer', 'modifier', 'supprimer']);"],
  'ancienne-baisse': ['src/ecrans/AnnoncesEgalite.jsx', "    if (k === 'baisser' || k === 'masquer') { setGroupe({ action: k, articles: choisis }); return; }", "    if (k === 'masquer') { setGroupe({ action: k, articles: choisis }); return; }"],
};

const arg = process.argv.slice(2);
const mut = (arg.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
if (arg.includes('--prouve')) {
  let ok = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' });
    const sortie = (r.stdout || '') + (r.stderr || '');
    const rouge = /^❌/m.test(sortie) && !/ancre de mutation introuvable/.test(sortie);
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ${rouge ? 'attrapée' : 'PAS attrapée'}`);
    if (rouge) ok++;
  }
  console.log(`\n${ok}/${Object.keys(MUTATIONS).length} mutations attrapées.`);
  process.exit(ok === Object.keys(MUTATIONS).length ? 0 : 1);
}

let verts = 0, rouges = 0;
const dit = (c, msg, d) => { if (c) { verts++; console.log('✅ ' + msg); } else { rouges++; console.log('❌ ' + msg + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); } };
const copies = [];
function source(rel) {
  if (!fs.existsSync(F(rel))) return { chemin: F(rel), texte: '' };
  const brut = fs.readFileSync(F(rel), 'utf8');
  if (!mut || !MUTATIONS[mut] || MUTATIONS[mut][0] !== rel) return { chemin: F(rel), texte: brut };
  const [, avant, apres] = MUTATIONS[mut];
  if (!brut.includes(avant)) { console.log('❌ ancre de mutation introuvable : ' + mut); process.exit(1); }
  const texte = brut.replace(avant, apres);
  const chemin = path.join(path.dirname(F(rel)), '__mut_' + process.pid + '_' + path.basename(rel));
  fs.writeFileSync(chemin, texte); copies.push(chemin);
  return { chemin, texte };
}
process.on('exit', () => { for (const c of copies) { try { fs.unlinkSync(c); } catch (_) {} } });
const importer = (rel) => import(pathToFileURL(source(rel).chemin).href);

// Un article à la forme de `construireArticles`.
const art = (n, { prix = 85, mini = null, achat = null, site = 'vinted', compte = '41000001', etat = 'enligne', verif = '', annonces = null } = {}) => ({
  cle: 'a' + n, numero: String(n), titre: 'Article ' + n, prixMini: mini, achat,
  annonces: annonces || [{ site, id: String(91000000 + n), compte, pseudo: 'boutique', prix, etat, verif, titre: 'Article ' + n }] });

(async () => {
  if (!fs.existsSync(F('src/agir/groupees.js'))) { dit(false, 'src/agir/groupees.js existe (la règle des actions groupées)'); finir(); return; }
  const G = await importer('src/agir/groupees.js');
  const oui = () => ({ ok: true });
  // ── A. LE PLANCHER ───────────────────────────────────────────────────────────────────────────────────────────────
  const pA = G.planBaisse([art(1, { prix: 85, mini: 70 })], { mode: 'pct', valeur: '30' }, oui);
  dit(pA.length === 1 && pA[0].etat === 'part' && pA[0].versC === 7000 && pA[0].remonte === true, 'A1 −30 % sur 85 € avec un prix mini de 70 € ⇒ 70 € (remontée au prix mini, dite)', pA);
  // (23 déc.) sans prix mini : SA règle générale sur le prix de référence ; le prix d'achat seul ne fait plus de plancher.
  const RG = { v: 1, pct: 74 };
  const pB = G.planBaisse([art(2, { prix: 60, achat: 40 })], { mode: 'pct', valeur: '50' }, oui, { regle: RG });
  const pB0 = G.planBaisse([art(2, { prix: 60, achat: 40 })], { mode: 'pct', valeur: '50' }, oui);
  const pBr = G.planBaisse([art(2, { prix: 60, achat: 40 })], { mode: 'pct', valeur: '50' }, oui, { regle: RG, prixRefs: { 'vinted:91000002': 10000 } });
  dit(pB[0] && pB[0].etat === 'part' && pB[0].versC === 4500 && pB[0].plancher.de === 'regle' && pB0[0] && pB0[0].etat !== 'part' && pBr[0] && pBr[0].etat !== 'part',
    'A2 sans prix mini : SA règle générale (74 % de 60 € ⇒ 45 €) ; l’achat seul ⇒ rien ; sur le prix de référence (100 € ⇒ 74 € ≥ 60 €) ⇒ rien', [pB[0], pB0[0] && pB0[0].raison, pBr[0] && pBr[0].raison]);
  const pC = G.planBaisse([art(3, { prix: 60 })], { mode: 'pct', valeur: '10' }, oui);
  dit(pC[0] && pC[0].etat === 'saute' && pC[0].raison === 'sans-plancher' && G.commandesBaisse(pC).length === 0, 'A3 ni prix mini ni achat ⇒ SAUTÉ (« sans plancher »), aucune commande', pC);
  const pD = G.planBaisse([art(4, { prix: 50, mini: 50 })], { mode: 'pct', valeur: '10' }, oui);
  dit(pD[0] && pD[0].etat === 'saute' && pD[0].raison === 'au-plancher', 'A4 déjà au plancher ⇒ sauté, dit', pD);
  const pE = G.planBaisse([art(5, { prix: 85, mini: 50 })], { mode: 'eur', valeur: '5' }, oui);
  dit(pE[0] && pE[0].versC === 8000 && !pE[0].remonte, 'A5 −5 € sur 85 € ⇒ 80 €', pE);
  const pF = G.planBaisse([art(6, { prix: 85, mini: 50 })], { mode: 'pct', valeur: '' }, oui);
  dit(pF[0] && pF[0].etat === 'saute' && G.commandesBaisse(pF).length === 0, 'A6 aucune baisse tapée ⇒ rien ne part', pF);
  // 500 articles au hasard : aucune commande sous le plancher, aucune hausse, jamais sous 1 €.
  let graine = 7; const hasard = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
  const lot = []; for (let i = 0; i < 500; i++) { const prix = Math.round((1 + hasard() * 300) * 100) / 100; const r = hasard();
    lot.push(art(1000 + i, { prix, mini: r < 0.3 ? Math.round(hasard() * prix * 100) / 100 || null : null, achat: r >= 0.3 && r < 0.7 ? Math.round(hasard() * prix * 100) / 100 || null : null, site: ['vinted', 'leboncoin', 'vestiaire'][i % 3] })); }
  let fautes = [];
  for (const reg of [{ mode: 'pct', valeur: '90' }, { mode: 'pct', valeur: '15' }, { mode: 'eur', valeur: '250' }, { mode: 'eur', valeur: '0,5' }]) {
    const p = G.planBaisse(lot, reg, oui);
    for (const c of G.commandesBaisse(p)) {
      const a = lot.find((x) => x.annonces[0].id === c.id); const mini = a.prixMini != null ? Math.round(a.prixMini * 100) : null; const achat = a.achat != null ? Math.ceil(Math.round(a.achat * 100) * 110 / 100) : null;
      const plancher = mini != null && mini > 0 ? mini : achat;
      const versC = Math.round(c.args.prix * 100), avantC = Math.round(c.args.prixAvant * 100);
      if (plancher == null || versC < plancher || versC >= avantC || versC < 100) fautes.push({ id: c.id, plancher, versC, avantC });
    }
    for (const l of p) if (l.etat === 'part' && !(l.article.prixMini > 0 || l.article.achat > 0)) fautes.push({ sansPlancher: l.id });
  }
  dit(!fautes.length, 'A7 500 articles × 4 réglages : aucune commande sous le plancher, aucune hausse, aucune sous 1 €, aucune sans plancher', fautes.slice(0, 5));
  dit(!G.ACTIONS_GROUPEES.includes('supprimer') && G.ACTIONS_GROUPEES.join() === 'baisser,republier,masquer,modifier', 'A8 quatre gestes groupés, AUCUNE suppression (§3)', G.ACTIONS_GROUPEES);
  const pM = G.planMasquer([art(7), art(8, { etat: 'masquee' }), art(9, { site: 'leboncoin', compte: 'lbcA' })], true, oui);
  dit(pM.map((l) => l.etat + ':' + (l.raison || '')).join() === 'part:,saute:deja,saute:pas-vinted', 'A9 masquer : en ligne ⇒ part ; déjà masquée ⇒ sautée ; hors Vinted ⇒ sautée, dit', pM.map((l) => [l.etat, l.raison]));
  const pM2 = G.planMasquer([art(8, { etat: 'masquee' })], false, oui);
  dit(pM2[0] && pM2[0].etat === 'part' && G.commandesMasquer(pM2)[0].args.id === '91000008', 'A10 démasquer : la masquée part, par SON identifiant', pM2);
  const pV = G.planBaisse([art(10, { prix: 85, mini: 50, verif: 'en_cours' })], { mode: 'pct', valeur: '10' }, oui);
  dit(pV[0] && pV[0].raison === 'verif', 'A11 une annonce que Vinted vérifie ⇒ sautée, dite', pV);

  // ── B. LA PORTE RÉELLE ───────────────────────────────────────────────────────────────────────────────────────────
  const { faitsInventes } = require('./_porte-agir.cjs');
  const P = await import(pathToFileURL(F('src/agir/peutAgir.js')).href);
  const Porte = await import(pathToFileURL(F('src/agir/porte.js')).href);
  const I = await import(pathToFileURL(F('src/agir/issueSerie.js')).href);
  if (typeof globalThis.window === 'undefined') globalThis.window = { dispatchEvent() {} };
  const deposes = []; let refuserNo = 0;
  Porte.poserEnvoiAgir({ deposer: async (c) => { deposes.push(c); if (refuserNo && deposes.length === refuserNo) throw new Error('base'); return { id: 'cmd' + deposes.length }; } });
  const juger = (s, c, g) => Porte.agirMaintenant(s, c, g, 'file');
  // Sans faits (extension pas sue) : tout est sauté, rien ne part.
  Porte.poserFaitsAgir(null);
  const p0 = G.planBaisse([art(20, { mini: 50 })], { mode: 'pct', valeur: '10' }, juger);
  dit(p0[0] && p0[0].etat === 'saute' && p0[0].raison === 'porte' && p0[0].verdict && p0[0].verdict.lecture, 'B1 sans extension (pas su) ⇒ sauté avec la raison de la porte, rien ne part', p0);
  Porte.poserFaitsAgir(faitsInventes(P));
  // Compte pas ouvert (41000002) : sauté et dit.
  const p1 = G.planBaisse([art(21, { mini: 50 }), art(22, { mini: 50, compte: '41000002' }), art(23, { mini: 50, site: 'leboncoin', compte: 'lbc-account:lbcA' })], { mode: 'pct', valeur: '10' }, juger);
  dit(p1.map((l) => l.etat).join() === 'part,saute,part' && p1[1].raison === 'porte' && p1[1].verdict && !p1[1].verdict.ok, 'B2 compte pas ouvert dans un onglet ⇒ sauté et dit ; Vinted et Leboncoin ouverts ⇒ partent', p1.map((l) => [l.etat, l.raison, l.compte]));
  // 200 cochés, deux comptes ouverts, un fermé.
  const deux = []; for (let i = 0; i < 200; i++) deux.push(art(3000 + i, { prix: 100, mini: 60, compte: i % 10 === 9 ? '41000002' : '41000001' }));
  const p2 = G.planBaisse(deux, { mode: 'pct', valeur: '10' }, juger);
  const r2 = G.resumePlan(p2);
  deposes.length = 0;
  const e2 = await Porte.envoyerSerie('baisser', 'prix', G.commandesBaisse(p2));
  dit(r2.part === 180 && r2.saute === 20 && deposes.length === 180 && deposes.every((c) => c.geste === 'prix' && c.site === 'vinted' && c.compte === '41000001' && c.args.prix === 90 && c.args.prixAvant === 100),
    'B3 200 cochés : 180 commandes « prix » (90 € vu 100 €) au nom du compte ouvert, 20 sautées et dites', { r2, n: deposes.length, ex: deposes[0] });
  dit(new Set(deposes.map((c) => c.args.id)).size === 180, 'B4 une commande par annonce (son identifiant), jamais deux', deposes.length);
  const b2 = I.bilanSerie(e2.parArticle, {});
  dit(b2.fait === 0 && b2.attente === 180, 'B5 déposé ≠ fait : rien n’est « fait » tant que l’extension ne l’a pas relu', b2);
  const vues = {}; vues[e2.parArticle[0].cle] = { etat: 'fait' }; vues[e2.parArticle[1].cle] = { etat: 'refuse', raison: 'captcha' };
  const b3 = I.bilanSerie(e2.parArticle, vues);
  dit(b3.fait === 1 && b3.refuse === 1, 'B6 « fait » seulement relu ; un refus de l’extension (captcha) dit pour CET article', b3);
  // Un refus au milieu : la base refuse la 3e ⇒ dite, les suivantes partent.
  deposes.length = 0; refuserNo = 3;
  const p3 = G.planBaisse([art(40, { mini: 50 }), art(41, { mini: 50 }), art(42, { mini: 50 }), art(43, { mini: 50 }), art(44, { mini: 50 })], { mode: 'pct', valeur: '10' }, juger);
  const e3 = await Porte.envoyerSerie('baisser', 'prix', G.commandesBaisse(p3));
  refuserNo = 0;
  dit(e3.n === 4 && e3.parArticle[2].ok === false && e3.parArticle[2].cle === p3[2].cle && e3.parArticle[3].ok && e3.parArticle[4].ok, 'B7 un refus au milieu ⇒ dit pour CET article, les suivantes partent', e3.parArticle.map((x) => [x.cle, x.ok, x.raison]));
  deposes.length = 0;
  const e4 = await Porte.envoyerSerie('supprimer', 'supprimer', [{ site: 'vinted', compte: '41000001', id: '91000001', args: { id: '91000001' } }]);
  dit(deposes.length === 0 && e4.n === 0, 'B8 une suppression en série ne part jamais (§3)', e4);

  // ── C. L'EXTENSION RÉELLE ────────────────────────────────────────────────────────────────────────────────────────
  try {
    const { faireFond } = require('./_fond-vm.cjs');
    const A = await import(pathToFileURL(F('src/aDistance.js')).href);
    const f = faireFond({ lignes: {} });
    const verif = (c) => { const n = A.nouvelleCommandeDistance({ geste: c.geste, site: c.site, compte: c.compte, args: c.args, owner: '0f0e0d0c-0000-4000-8000-000000000001', confirme: !!c.confirme, num: c.num || '' }); return n ? f.ctx.adistCommande(n.data) : { refus: 'app' }; };
    // Une commande BRUTE (sans passer par l'app) : l'empreinte calculée par l'extension elle-même.
    const brute = (c) => { const d = { v: 1, geste: c.geste, site: c.site, compte: c.compte, args: c.args, pour: '0f0e0d0c-0000-4000-8000-000000000001', demandeLe: Date.now(), expire: Date.now() + 3600e3, etat: 'attente' }; d.empreinte = f.ctx.adistEmpreinte(d); return f.ctx.adistCommande(d); };
    deposes.length = 0;
    const p5 = G.planBaisse([art(50, { prix: 85, mini: 70 }), art(51, { prix: 60, mini: 44, site: 'leboncoin', compte: 'lbcA', annonces: [{ site: 'leboncoin', id: '2900000051', compte: 'lbc-account:lbcA', prix: 60, etat: 'enligne' }] })], { mode: 'pct', valeur: '50' }, juger);
    await Porte.envoyerSerie('baisser', 'prix', G.commandesBaisse(p5));
    const pm = G.planMasquer([art(52)], true, juger);
    await Porte.envoyerSerie('masquer', 'masquer', G.commandesMasquer(pm));
    const v = deposes.map(verif);
    dit(deposes.length === 3 && v.every((x) => x && !x.refus) && v[0].args.prix === 70 && v[1].args.prix === 44, 'C1 le VRAI background.js accepte chaque commande déposée (Vinted 70 €, Leboncoin 44 €, masquer)', v);
    const h = brute({ geste: 'prix', site: 'vinted', compte: '41000001', args: { id: '91000099', prix: 90, prixAvant: 85 } });
    dit(h && h.refus === 'hausse', 'C2 et refuse une hausse (la file ne monte jamais un prix)', h);
  } catch (e) { dit(false, 'C le vrai background.js s’exécute', String(e && e.stack || e).slice(0, 300)); }
  Porte.poserEnvoiAgir(null); Porte.poserFaitsAgir(null);

  // ── E. LE PLAFOND D'ACTIONS DIT (23 déc., ext. 5.778, idée 6) ─────────────────────────────────────────────
  {
    const cm = (compte, n) => Array.from({ length: n }, (_, i) => ({ compte, id: String(i) }));
    const a1 = typeof G.attentePlafond === 'function' ? G.attentePlafond(cm('41000001', 60), () => null) : null;
    const a2 = a1 ? G.attentePlafond(cm('41000001', 30).concat(cm('41000002', 30)), (c) => (c === '41000002' ? 20 : null)) : null;
    const a3 = a1 ? G.attentePlafond(cm('41000001', 10), () => 50) : null;
    dit(a1 && a1.attendent === 15 && a1.max === 45, 'E1 60 baisses sur un compte (50/h, réserve 5) : au moins 15 attendent leur tour, dit', JSON.stringify(a1));
    dit(a2 && a2.attendent === 15 && a2.max === 15, 'E2 SA cadence par compte (20/h sur le second) : 15 attendent, le plus petit plafond est dit', JSON.stringify(a2));
    dit(a3 && a3.attendent === 0, 'E3 sous le plafond : rien à dire', JSON.stringify(a3));
    const agE = source('src/agir/ActionsGroupees.jsx').texte;
    dit(/attentePlafond\(cmds,/.test(agE) && /tr\('ag\.plafond', \{ n: plafondAg\.attendent, max: plafondAg\.max \}\)/.test(agE), 'E4 la feuille le DIT avant le lancement (« ag.plafond »)');
  }
  // ── D. LE BRANCHEMENT ────────────────────────────────────────────────────────────────────────────────────────────
  const eg = source('src/ecrans/AnnoncesEgalite.jsx').texte, an = fs.readFileSync(F('src/natif/ecrans/Annonces.jsx'), 'utf8');
  const ag = fs.existsSync(F('src/agir/ActionsGroupees.jsx')) ? fs.readFileSync(F('src/agir/ActionsGroupees.jsx'), 'utf8') : '';
  const sansComm = (s) => s.replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
  dit(/if \(k === 'baisser' \|\| k === 'masquer'\) \{ setGroupe\(/.test(sansComm(eg)), 'D1 « Baisser » d’Annonces ouvre la feuille au plancher (plus l’ancienne sans plancher)');
  dit(/lazySur\(\(\) => import\('\.\.\/agir\/ActionsGroupees\.jsx'\)\)/.test(eg) && /lazySur\(\(\) => import\('\.\.\/\.\.\/agir\/ActionsGroupees\.jsx'\)/.test(an) && !/^import [^\n]*ActionsGroupees/m.test(eg + an), 'D2 la barre et la feuille se chargent à la demande (aucun import au démarrage)');
  dit(/GESTES_GROUPE = \[\['baisser', 'baisser'\], \['republier', 'recreer'\], \['masquer', 'masquer'\], \['modifier', 'modifier'\]\]/.test(an) && !/supprimer/.test(sansComm(an.slice(an.indexOf('GESTES_GROUPE'), an.indexOf('GESTES_GROUPE') + 200))), 'D3 la barre : Baisser · Republier (l’atelier) · Masquer · Modifier ; aucune suppression');
  dit(/envoyerSerie\('baisser', 'prix', cmds\)/.test(ag) && /commandesBaisse\(plan\)/.test(ag) && /IssueOuSuivi/.test(ag) && /setPhase\('resume'\)/.test(ag), 'D4 la feuille : résumé avant le lancement, la file par la porte, « fait » relu (IssueOuSuivi)');
  finir();
})().catch((e) => { dit(false, 'l’audit s’exécute', String(e && e.stack || e).slice(0, 400)); finir(); });

function finir() {
  console.log(rouges ? `\n❌ audit-actions-groupees : ${rouges} rouge(s), ${verts} vert(s)` : `\n✅ audit-actions-groupees : ${verts} verts, 0 rouge`);
  process.exit(rouges ? 1 : 0);
}
