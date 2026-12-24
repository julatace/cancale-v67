// ════════════════════════════════════════════════════════════════════════════
// AUDIT — « PAIRES QUI DORMENT », LE PLAN (27 nov., choix de Julien ; retenu le 11 oct.)
// Exécute la VRAIE règle (src/pairesDorment.js) sur un jeu inventé (jamais une donnée réelle) :
//   P1 plus de 21 jours en ligne (21 j pile n'y est pas) ; date pas lue ⇒ hors plan, comptée à part ;
//   P2 seulement « en ligne » (ni masquée, ni à confirmer, ni vendue, ni bloquée) ; un compte « achats » écarté ;
//   P3 rangées par l'argent qui dort (achat CONNU, du plus grand au plus petit), achat inconnu après (jamais un 0) ;
//   P4 le total = la somme des achats connus, la couverture « k sur n » à côté ;
//   P5 IDENTITÉ : 50 paires au MÊME titre (deux comptes) ⇒ 50 lignes, chacune SES chiffres, SA clé ; la courbe d'un autre
//      compte n'est jamais prise ;
//   P6 vues et favoris : le DERNIER jour LU de la courbe (jamais interpolé, un point vide ne compte pas), sinon le dressing,
//      sinon « pas lu » (null) ;
//   P7 la baisse va à SON plancher (prix mini, sinon achat + 10 %, à l'euro au-dessus) ; sans plancher ⇒ aucune baisse ;
//      déjà au plancher ⇒ aucune ; la garde du prix signale la grosse chute ;
//   P8 chaque geste passe par LA porte : non ⇒ éteint avec SON verdict ; tout le plan refusé ⇒ UNE raison en tête ;
//      republier et favoris : Vinted seulement ; favoris 0 ou pas lus ⇒ éteint ;
//   P9 le branchement : la vue n'envoie rien (aucune porte, aucun envoi dans PairesDorment.jsx) ; l'écran juge par
//      `agirMaintenant`, republie par `republierDansApp` (SA confirmation), baisse par `envoyerGeste` APRÈS `askConfirm`.
//   P10 (17 déc., articles-dorment) les QUATRE sites : une annonce eBay ou Vestiaire en ligne entre dans le plan ; « Publier
//      aussi » vise les sites où l'article n'a AUCUNE annonce présente (masquée / en pause / à confirmer comptent comme
//      présentes) ; sans N° ⇒ éteint ; déjà partout ⇒ éteint ; eBay : « Baisser » éteint et dit (« site »), jamais caché ;
//   P11 le tri « Plus anciens » : le plus longtemps en ligne d'abord, puis la clé (stable) ; « Argent » = l'ordre du plan ;
//   P12 la SÉLECTION : chaque geste ne garde que les cochées où IL est allumé (LA porte + le plancher de chaque ligne) ;
//      une clé inconnue n'est jamais devinée ; un compte fermé ne part jamais en série ; « à confirmer » jamais cochable.
// `--prouve` : chaque mutation de la règle doit rendre l'audit ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const R = process.env.PDO_RACINE || path.join(__dirname, '..');
const SRC = path.join(R, 'src', 'pairesDorment.js');
const J = 24 * 3600e3, NOW = Date.UTC(2026, 10, 27, 12);

const MUTATIONS = {
  seuil_large: (s) => s.replace('if (!(jours > s)) continue;', 'if (!(jours >= s)) continue;'),
  date_devinee: (s) => s.replace('if (!datees.length) { sansDate++; continue; }', 'if (!datees.length) { sansDate++; }'),
  masquee_admise: (s) => s.replace("x && x.etat === 'enligne' && str(x.id)", "x && ['enligne', 'masquee'].includes(x.etat) && str(x.id)"),
  achat_zero: (s) => s.replace('const achatC = centimes(a.achat);', 'const achatC = centimes(a.achat) ?? 0;'),
  tri_age: (s) => s.replace('if (x.achatC != null && y.achatC != null && x.achatC !== y.achatC) return y.achatC - x.achatC;', ''),
  courbe_autre_compte: (s) => s.replace("if (!r || !str(r.id).startsWith(pre) || !Array.isArray(r[k])) continue;", 'if (!r || !Array.isArray(r[k])) continue;'),
  courbe_point_vide: (s) => s.replace('if (!pointValide(x) || (x[1] === null && x[2] === null)) continue;', 'if (!pointValide(x)) continue;'),
  favoris_zero: (s) => s.replace("const r = l.favoris == null ? 'favoris-pas-lus' : l.favoris === 0 ? 'sans-favori'", "const r = l.favoris === 0 ? 'sans-favori'"),
  sans_porte: (s) => s.replace("const porte = (site, geste, par) => { const v = j(site, l.compte, geste, par) || { ok: false, raison: 'passu' }; return v.ok ? null : v; };", 'const porte = () => null;'),
  achat_plancher: (s) => s.replace("const plancher = gardePlancher(centimes(a.prixMini), { prixC:", "const plancher = achatC ? { c: Math.ceil(achatC * 1.1), de: 'achat' } : gardePlancher(centimes(a.prixMini), { prixC:"),
  prix_du_moment: (s) => s.replace("prixC: prixReferenceDe(prixRefs, str(annonce.site) + ':' + str(annonce.id), prixC)", 'prixC: prixC'),
  sous_plancher: (s) => s.replace('Math.max(100, Math.ceil(plancher.c / 100) * 100)', 'Math.max(100, Math.floor(plancher.c / 100) * 100 - 500)'),
  aussi_sans_numero: (s) => s.replace("g('aussi', !str(l.numero) ? 'sans-numero' : !ail.length", "g('aussi', !ail.length"),
  aussi_presente_ignoree: (s) => s.replace("const PRESENTE = new Set(['enligne', 'masquee', 'pause', 'aconfirmer']);", "const PRESENTE = new Set(['enligne']);"),
  ebay_baisse_cachee: (s) => s.replace("  else if (l.site === 'ebay') g('baisser', 'site', null, { versC: null, aConfirmer: false });", ''),
  tri_jours_inverse: (s) => s.replace('return l.sort((x, y) => y.jours - x.jours ||', 'return l.sort((x, y) => x.jours - y.jours ||'),
  selection_sans_porte: (s) => s.replace('if (g && g.ok) par[k].push(l); else eteintes[k]++;', 'if (g && (g.ok || g.verdict)) par[k].push(l); else eteintes[k]++;'),
  selection_cle_devinee: (s) => s.replace('const choisies = (Array.isArray(lignes) ? lignes : []).filter((l) => l && set.has(l.cle));', 'const choisies = (Array.isArray(lignes) ? lignes : []).filter((l) => l && (set.has(l.cle) || [...set].some((c) => String(c).split("|")[0] === l.article.titre)));'),
  cle_par_titre: (s) => s.replace("export const cleLignePlan = (article, annonce) => str(article && article.cle) + '|' + str(annonce && annonce.site) + ':' + str(annonce && annonce.compte) + ':' + str(annonce && annonce.id);", "export const cleLignePlan = (article) => str(article && article.titre);"),
};

async function charger(src) {
  const f = path.join(path.dirname(SRC), `.pdo-audit-${process.pid}-${Math.random().toString(36).slice(2)}.js`);
  fs.writeFileSync(f, src);
  try { return await import(pathToFileURL(f).href); } finally { try { fs.unlinkSync(f); } catch (_) {} }
}
// Un article dans la forme de src/articles/modele.js.
// (23 déc., Julien : « Prix d'achat plus 10 %, tu enlèves totalement cette règle ») le plancher est le PRIX MINI, sinon SA règle
//    générale — plus l'achat. Les cas d'avant gardent LEUR plancher, posé comme prix mini (achat 40 € ⇒ mini 44 €) ; `brut: true`
//    garde l'article tel quel (son prix d'achat seul, qui ne fait plus de plancher).
const miniDe = (achat) => { const n = Number(String(achat == null ? '' : achat).replace(',', '.')); return n > 0 ? Math.ceil(Math.round(n * 100) * 1.1) / 100 : null; };
const art = (cle, { titre = 'Nike Air Max 1 bleu marine 42', achat = null, prixMini = null, numero = '', annonces = [], brut = false } = {}) => ({ cle, titre, achat, prixMini: prixMini != null || brut ? prixMini : miniDe(achat), numero, annonces });
const ann = (id, { site = 'vinted', compte = '111', etat = 'enligne', jours = 40, prix = 80, vues = null, favoris = null, verif = '' } = {}) =>
  ({ site, id: String(id), compte, etat, depuis: jours == null ? null : NOW - jours * J - 3600e3, prix, vues, favoris, verif });

async function audit(src, bavard) {
  let ko = 0;
  const dit = (c, m, d) => { if (!c) ko++; if (bavard) console.log((c ? '✅ ' : '❌ ') + m + (!c && d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); };
  let M;
  try { M = await charger(src); } catch (e) { dit(false, 'la règle se charge', e.message); return ko || 1; }
  const P = (arts, o = {}) => M.planPairesDorment(arts, { maintenant: NOW, ...o });

  // ── P1 / P2 ──
  const jeu = [
    art('a1', { achat: 30, annonces: [ann(1001, { jours: 22 })] }),
    art('a2', { achat: 60, annonces: [ann(1002, { jours: 21 })] }),
    art('a3', { achat: 45, annonces: [ann(1003, { jours: null })] }),
    art('a4', { achat: 90, annonces: [ann(1004, { jours: 80, etat: 'masquee' })] }),
    art('a5', { achat: 70, annonces: [ann(1005, { jours: 80, etat: 'aconfirmer' })] }),
    art('a6', { achat: 75, annonces: [ann(1006, { jours: 80, etat: 'vendue' })] }),
    art('a7', { achat: 20, annonces: [ann(1007, { jours: 50, compte: '999' })] }),
    art('a8', { achat: null, annonces: [ann(1008, { jours: 120, prix: 150 })] }),
    art('a9', { achat: 30, annonces: [ann(1009, { jours: 60 })] }),
    art('a10', { achat: '12,50', annonces: [ann('lb10', { site: 'leboncoin', compte: 'lbc1', jours: 30, prix: 40 })] }),
  ];
  const r = P(jeu, { comptesExclus: new Set(['999']) });
  const ids = r ? r.lignes.map((l) => l.id) : [];
  dit(r && ids.includes('1001') && !ids.includes('1002'), 'P1 plus de 21 j : 22 j entre, 21 j pile n’entre pas', ids);
  dit(r && !ids.includes('1003') && r.sansDate === 1, 'P1 date de mise en ligne pas lue ⇒ hors plan, comptée à part (1)', r && r.sansDate);
  dit(r && !['1004', '1005', '1006'].some((x) => ids.includes(x)), 'P2 masquée, à confirmer, vendue : jamais dans le plan', ids);
  dit(r && !ids.includes('1007'), 'P2 un compte « achats » est écarté', ids);
  // ── P3 / P4 ──
  dit(r && ids.join(',') === '1009,1001,lb10,1008', 'P3 rangées par l’achat connu (30 € à 120 j avant 30 € à 22 j, puis 12,50 €), achat inconnu après', ids);
  const l8 = r && r.lignes.find((l) => l.id === '1008');
  dit(l8 && l8.achatC === null, 'P3 achat inconnu ⇒ null (« — »), jamais 0', l8 && l8.achatC);
  dit(r && r.argentC === 3000 + 3000 + 1250 && r.achatsConnus === 3 && r.n === 4, 'P4 total = 72,50 € (achats connus), couverture 3 sur 4', r && { a: r.argentC, k: r.achatsConnus, n: r.n });
  dit(M.planPairesDorment(null) === null, 'P4 rien lu ⇒ null (jamais un plan vide)');

  // ── P5 IDENTITÉ : 50 paires au même titre, deux comptes ──
  const cinquante = [];
  for (let i = 0; i < 50; i++) cinquante.push(art('vinted#' + (5000 + i), { achat: 10 + i, annonces: [ann(5000 + i, { compte: i % 2 ? '111' : '222', jours: 30 + i, vues: i, favoris: i % 3 })] }));
  const sel = M.selectCourbesPlan(cinquante.map((a) => a.annonces[0].id));
  const rows = [
    // compte 111, navigateur chrome : la courbe de 5001 ; compte 222 : une courbe AU MÊME identifiant 5001 (jamais prise pour 111).
    { id: 'courbes_annonces_111_chrome', [sel.alias['5001']]: [[20400, 7, 2, 8000, 600], [20410, 9, 3, 8000, 700]] },
    { id: 'courbes_annonces_222_chrome', [sel.alias['5001']]: [[20419, 999, 99, 8000, 700]] },
  ];
  const r5 = P(cinquante, { courbes: { rows, alias: sel.alias } });
  const cles = new Set(r5.lignes.map((l) => l.cle));
  dit(r5.n === 50 && cles.size === 50, 'P5 50 paires au même titre ⇒ 50 lignes, 50 clés distinctes', { n: r5.n, cles: cles.size });
  dit(r5.lignes.every((l) => l.achatC === Math.round((10 + Number(l.id) - 5000) * 100) && l.article.annonces[0].id === l.id), 'P5 chaque ligne porte l’achat de SA paire (jamais celui d’une jumelle)');
  const l5001 = r5.lignes.find((l) => l.id === '5001');
  dit(l5001 && l5001.vues === 9 && l5001.favoris === 3 && l5001.source === 'courbe', 'P5 la courbe d’un AUTRE compte au même identifiant n’est jamais prise (9 vues, pas 999)', l5001 && { v: l5001.vues, f: l5001.favoris });
  dit(r5.lignes.filter((l) => l.id !== '5001').every((l) => l.vues === Number(l.id) - 5000 && l.source === 'lecture'), 'P5 sans courbe : les vues lues du dressing de SA paire');

  // ── P6 COURBES ──
  const s6 = M.selectCourbesPlan(['7001', '7002', '7003']);
  const rows6 = [
    { id: 'courbes_annonces_111_chrome', [s6.alias['7001']]: [[20400, 5, 1, null, 600], [20412, null, null, 9000, 900]], [s6.alias['7002']]: [[20405, 3, 0, null, 100]] },
    { id: 'courbes_annonces_111_edge', [s6.alias['7001']]: [[20408, 6, 1, null, 800]] },
  ];
  const r6 = P([art('c1', { annonces: [ann(7001, { vues: 50, favoris: 9 })] }), art('c2', { annonces: [ann(7002, { vues: 40, favoris: 4 })] }), art('c3', { annonces: [ann(7003, { vues: null, favoris: null })] })], { courbes: { rows: rows6, alias: s6.alias } });
  const g6 = (id) => r6.lignes.find((l) => l.id === id);
  dit(g6('7001').vues === 6 && g6('7001').favoris === 1, 'P6 le dernier jour LU qui porte des vues (deux navigateurs) — un point sans vues ni favoris ne compte pas', g6('7001'));
  dit(g6('7002').vues === 3 && g6('7002').favoris === 0 && g6('7002').source === 'courbe', 'P6 favoris 0 LU reste 0 (lu), la courbe gagne sur le dressing');
  dit(g6('7003').vues === null && g6('7003').favoris === null && g6('7003').source === '', 'P6 rien lu ⇒ null (« — »), jamais 0');
  dit(M.selectCourbesPlan(['abc', '12']) === null && /p0:data->a->%227001%22/.test(s6.select) && !/select=data\b/.test(s6.select), 'P6 la lecture est PROJETÉE par annonce (jamais la ligne entière), identifiants vérifiés');

  // ── P7 BAISSE AU PLANCHER ──
  const r7 = P([
    art('b1', { achat: 40, annonces: [ann(8001, { prix: 60 })] }),                 // plancher 44 € ⇒ 44 € (−27 %, sans alerte)
    art('b2', { achat: 40, prixMini: 55, annonces: [ann(8002, { prix: 80 })] }),   // prix mini 55 € ⇒ 55 €
    art('b3', { annonces: [ann(8003, { prix: 80 })] }),                            // ni l'un ni l'autre ⇒ aucune
    art('b4', { achat: 50, annonces: [ann(8004, { prix: 55 })] }),                 // plancher 55 € ⇒ déjà au plancher
    art('b5', { achat: '40,10', annonces: [ann(8005, { prix: 200 })] }),           // 44,11 € ⇒ 45 € ; chute > 40 % ⇒ à confirmer
  ]);
  const b = (id) => r7.lignes.find((l) => l.id === id);
  dit(b('8001').baisseC === 4400 && b('8002').baisseC === 5500, 'P7 vers SON plancher : son prix mini (44 €, 55 €)', [b('8001').baisseC, b('8002').baisseC]);
  dit(b('8005').baisseC === 4500 && b('8005').baisseC >= b('8005').plancher.c, 'P7 à l’euro AU-DESSUS du plancher (45 €), jamais dessous', b('8005'));
  dit(b('8005').aConfirmer === true && b('8001').aConfirmer === false, 'P7 la garde du prix signale la grosse chute (200 € → 45 €)', [b('8005').aConfirmer, b('8001').aConfirmer]);
  const okPartout = () => ({ ok: true, voie: 'ici' });
  const gB = (id) => M.gestesLignePlan(b(id), okPartout).find((g) => g.k === 'baisser');
  dit(gB('8003').ok === false && gB('8003').raison === 'sans-plancher' && b('8003').baisseC === null, 'P7 ni prix mini ni achat ⇒ aucune baisse (« Pose un prix mini »)', gB('8003'));
  { const brutA = [art('z1', { achat: 40, brut: true, annonces: [ann(8101, { prix: 60 })] })];
    const z = P(brutA).lignes.find((l) => l.id === '8101');
    const zr = P(brutA, { regleGenerale: { v: 1, pct: 75 } }).lignes.find((l) => l.id === '8101');
    const zref = P(brutA, { regleGenerale: { v: 1, pct: 75 }, prixRefs: { 'vinted:8101': 10000 } }).lignes.find((l) => l.id === '8101');
    dit(z && z.baisseC === null && !z.plancher && zr && zr.baisseC === 4500 && zr.plancher.de === 'regle' && zref && zref.baisseC === null,
      'P7b (23 déc.) le prix d’achat seul ne fait plus de plancher ; SA règle générale (75 % de 60 € = 45 €) oui ; sur le PRIX DE RÉFÉRENCE (100 € ⇒ 75 € ≥ 60 €) ⇒ aucune baisse', JSON.stringify([z && z.baisseC, zr && zr.baisseC, zref && zref.baisseC])); }
  dit(gB('8004').ok === false && gB('8004').raison === 'au-plancher', 'P7 déjà au plancher ⇒ aucune baisse', gB('8004'));

  // ── P8 LA PORTE ──
  const r8 = P([
    art('d1', { achat: 40, annonces: [ann(9001, { compte: 'A', favoris: 3, vues: 10 })] }),
    art('d2', { achat: 40, annonces: [ann(9002, { compte: 'B', favoris: 3, vues: 10 })] }),
    art('d3', { achat: 40, annonces: [ann(9003, { compte: 'A', favoris: 0, vues: 10 })] }),
    art('d4', { achat: 40, annonces: [ann(9004, { compte: 'A', favoris: null, vues: null })] }),
    art('d5', { achat: 40, annonces: [ann('lb5', { site: 'leboncoin', compte: 'lbcA', favoris: 3 })] }),
  ]);
  const appels = [];
  const juge = (site, compte, geste, par) => { appels.push([site, compte, geste, par]); return compte === 'A' || compte === 'lbcA' ? { ok: true, voie: 'ici' } : { ok: false, raison: 'pas-ouvert', cle: 'agir.raison.pas-ouvert', vars: {} }; };
  const G = (id) => M.gestesLignePlan(r8.lignes.find((l) => l.id === id), juge);
  const gA = G('9001'), gBn = G('9002');
  dit(gA.filter((g) => g.k !== 'aussi').map((g) => g.k + ':' + (g.ok ? 1 : 0)).join(',') === 'republier:1,baisser:1,favoris:1', 'P8 compte A connecté : Republier, Baisser, Favoris allumés', gA);
  dit(gBn.filter((g) => g.k !== 'aussi').every((g) => !g.ok && g.verdict && g.verdict.raison === 'pas-ouvert'), 'P8 compte B pas connecté : les trois éteints, avec le verdict de la porte', gBn);
  dit(appels.some((x) => x[2] === 'republier' && x[3] === 'file') && appels.some((x) => x[2] === 'baisser' && x[3] === 'file') && appels.some((x) => x[2] === 'favoris' && x[3] === 'panneau'), 'P8 la porte est interrogée pour CHAQUE geste (republier/baisser par la file, favoris par le panneau)', appels.slice(0, 6));
  dit(G('9003').find((g) => g.k === 'favoris').raison === 'sans-favori' && G('9004').find((g) => g.k === 'favoris').raison === 'favoris-pas-lus', 'P8 favoris : 0 lu ⇒ « Aucun favori » ; pas lus ⇒ « Favoris pas lus » (jamais un envoi sur un doute)');
  dit(G('lb5').map((g) => g.k).join(',') === 'baisser,aussi', 'P8 Leboncoin : « Baisser » et « Publier aussi » (republier et favoris n’existent que sur Vinted)', G('lb5'));
  const tousNon = () => ({ ok: false, raison: 'aucune', cle: 'agir.raison.aucune', vars: {} });
  dit(M.lectureSeulePlan(r8.lignes, tousNon) && M.lectureSeulePlan(r8.lignes, tousNon).raison === 'aucune' && M.lectureSeulePlan(r8.lignes, juge) === null, 'P8 extension connectée nulle part ⇒ UNE raison en tête (lecture seule) ; un compte connecté ⇒ aucune');
  dit(M.gestesLignePlan(r8.lignes[0], null).every((g) => !g.ok), 'P8 porte absente ⇒ « pas su » ⇒ rien d’allumé');

  // ── P10 LES QUATRE SITES, « PUBLIER AUSSI » ──
  const r10 = P([
    art('e1', { achat: 30, numero: '12', annonces: [ann('eb1', { site: 'ebay', compte: 'eb', jours: 40, prix: 90 })] }),
    art('v1', { achat: 30, numero: '13', annonces: [ann('vc1', { site: 'vestiaire', compte: 'vc', jours: 35, prix: 90 })] }),
    art('m1', { achat: 30, numero: '14', annonces: [ann(10001, { jours: 50 }), ann('lbm', { site: 'leboncoin', compte: 'l', etat: 'pause' }), ann('ebm', { site: 'ebay', compte: 'eb', etat: 'aconfirmer' })] }),
    art('t1', { achat: 30, numero: '15', annonces: [ann(10002, { jours: 50 }), ann('lbt', { site: 'leboncoin', compte: 'l' }), ann('ebt', { site: 'ebay', compte: 'eb' }), ann('vct', { site: 'vestiaire', compte: 'vc', etat: 'masquee' })] }),
    art('s1', { achat: 30, numero: '', annonces: [ann(10003, { jours: 50 })] }),
    art('x1', { achat: 30, numero: '16', annonces: [ann(10004, { jours: 50 }), ann('lbx', { site: 'leboncoin', compte: 'l', etat: 'vendue' })] }),
  ]);
  const L10 = (id) => r10.lignes.find((l) => l.id === id);
  const A10 = (id) => M.gestesLignePlan(L10(id), okPartout).find((g) => g.k === 'aussi');
  dit(L10('eb1') && L10('vc1'), 'P10 une annonce eBay et une Vestiaire en ligne entrent dans le plan (les quatre sites)', r10.lignes.map((l) => l.id));
  dit(A10('eb1') && A10('eb1').ok && (A10('eb1').sites || []).join(',') === 'vinted,leboncoin,vestiaire', 'P10 « Publier aussi » vise les sites où l’article n’est pas', A10('eb1'));
  dit(A10('10001') && (A10('10001').sites || []).join(',') === 'vestiaire', 'P10 en pause / à confirmer = présente : jamais « publier » là où l’article est déjà', A10('10001'));
  dit(A10('10002') && !A10('10002').ok && A10('10002').raison === 'partout-deja', 'P10 déjà sur les quatre sites (une masquée compte) ⇒ éteint, « Déjà partout »', A10('10002'));
  dit(A10('10003') && !A10('10003').ok && A10('10003').raison === 'sans-numero', 'P10 sans N° ⇒ éteint (l’atelier part du N°, jamais d’un titre)', A10('10003'));
  dit(A10('10004') && (A10('10004').sites || []).includes('leboncoin'), 'P10 vendue ailleurs n’est pas « présente » : le site redevient une cible', A10('10004'));
  const bEb = M.gestesLignePlan(L10('eb1'), okPartout).find((g) => g.k === 'baisser');
  dit(bEb && !bEb.ok && bEb.raison === 'site', 'P10 eBay : « Baisser » éteint et dit (jamais caché, jamais par la file)', bEb);

  // ── P11 LE TRI ──
  const r11 = P([
    art('k1', { achat: 90, annonces: [ann(11001, { jours: 25 })] }),
    art('k2', { achat: 10, annonces: [ann(11002, { jours: 200 })] }),
    art('k3', { achat: null, annonces: [ann(11003, { jours: 90 })] }),
    art('k4', { achat: 50, annonces: [ann(11004, { jours: 90 })] }),
  ]);
  const ordre = (t) => M.trierPlan(r11.lignes, t).map((l) => l.id).join(',');
  dit(ordre('jours') === '11002,11003,11004,11001', 'P11 « Plus anciens » : 200 j, puis 90 j (clé stable), puis 25 j', ordre('jours'));
  dit(ordre('argent') === r11.lignes.map((l) => l.id).join(',') && ordre('argent') === '11001,11004,11002,11003', 'P11 « Argent » = l’ordre du plan (achat connu décroissant)', ordre('argent'));
  dit(r11.lignes.map((l) => l.id).join(',') === '11001,11004,11002,11003', 'P11 trier ne touche pas le plan (nouvelle liste)');

  // ── P12 LA SÉLECTION ──
  const r12 = P([
    art('s1', { achat: 40, numero: '21', annonces: [ann(12001, { compte: 'A', prix: 80, favoris: 2 })] }),
    art('s2', { achat: 40, numero: '22', annonces: [ann(12002, { compte: 'B', prix: 80, favoris: 2 })] }),
    art('s3', { numero: '23', annonces: [ann(12003, { compte: 'A', prix: 80 })] }),
    art('s4', { achat: 40, numero: '24', annonces: [ann(12004, { compte: 'A', prix: 80, etat: 'aconfirmer' })] }),
  ]);
  const cle = (id) => r12.lignes.find((l) => l.id === id).cle;
  const juge12 = (site, compte) => (compte === 'A' ? { ok: true, voie: 'ici' } : { ok: false, raison: 'pas-ouvert' });
  const S = M.selectionPlan(r12.lignes, new Set([cle('12001'), cle('12002'), cle('12003'), 'vinted#inconnu|vinted:A:99999', 'Nike Air Max 1 bleu marine 42']), juge12);
  const ids12 = (k) => S.par[k].map((l) => l.id).join(',');
  dit(S.n === 3, 'P12 une clé inconnue (ou un titre) n’est jamais devinée : 3 cochées', S.n);
  dit(ids12('baisser') === '12001' && S.eteintes.baisser === 2, 'P12 Baisser : seulement A avec un plancher (B fermé, sans plancher ⇒ éteintes)', { b: ids12('baisser'), e: S.eteintes.baisser });
  dit(ids12('republier') === '12001,12003', 'P12 Republier : un compte fermé (B) ne part jamais en série', ids12('republier'));
  dit(ids12('aussi') === '12001,12002,12003', 'P12 Publier aussi : chaque cochée avec un N° (l’atelier passe la porte site par site)', ids12('aussi'));
  dit(!r12.lignes.some((l) => l.id === '12004'), 'P12 « à confirmer » (lecture > 24 h) n’est jamais dans le plan, donc jamais cochable');
  dit(S.par.baisser.every((l) => l.baisseC >= l.plancher.c), 'P12 la série de baisses ne descend jamais sous le plancher');
  return ko;
}

// ── P9 LE BRANCHEMENT (statique, sur le code tel qu'il est) ──
function branchement(bavard) {
  let ko = 0;
  const dit = (c, m) => { if (!c) ko++; if (bavard) console.log((c ? '✅ ' : '❌ ') + m); };
  const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8').replace(/\/\/[^\n]*/g, ''); } catch (_) { return ''; } };
  const V = lire('src/natif/ecrans/PairesDorment.jsx'), E = lire('src/ecrans/AnnoncesEgalite.jsx'), A = lire('src/natif/ecrans/Annonces.jsx');
  dit(V && !/agir\/porte|envoyerGeste|republierDansApp|ouvrirPanneau|fetch\(/.test(V), 'P9 la vue n’envoie rien (ni porte, ni envoi, ni panneau)');
  // (14 déc., republier-main-cote — Julien : « quand tu appuies sur publier, tu choisis avec l'extension ou à la main ») Republier n'est
  // plus jugé ici : il ouvre LE CHOIX (src/agir/ChoixRepublier.jsx), qui passe la porte pour l'option « Avec l'extension ».
  dit(/const jugerPlan = \([^)]*\) => \(geste === 'republier' \? \{ ok: true \} : agirMaintenant\(/.test(E), 'P9 l’écran juge chaque geste par LA porte (`agirMaintenant`) ; Republier ouvre le choix (qui passe la porte)');
  dit(/const republierPlan = \(l\) => \{[^}]*demanderActionAnnonces\('republier', \[\{ uid: String\(l\.compte \|\| ''\), id: String\(l\.id\) \}\]\)/.test(E) && !/republierDansApp\(/.test(E), 'P9 Republier : LE CHOIX (extension / à la main) sur CETTE annonce, SON compte — aucun envoi direct');
  const iC = E.indexOf("title: tr('pdo.baisse.titre'"), iE = E.indexOf("geste: 'baisser', distGeste: 'prix'");
  dit(iC > 0 && iE > iC && /if \(!oui\) return;/.test(E.slice(iC, iE)), 'P9 Baisser : la file `prix` APRÈS SA confirmation (`askConfirm`), rien si « Non »');
  dit(/page: 'favoris', ids: \[l\.id\]/.test(E), 'P9 Favoris : la page favoris du panneau, CETTE annonce');
  dit(/const aussiPlan = [\s\S]{0,400}vrm:publier-partout', \{ detail: \{ nums \} \}/.test(E) && /onAussi=\{\(l\) => aussiPlan\(\[l\]\)\}/.test(E), 'P9 Publier aussi : l’atelier « Publier sur un autre site » existant, par le N° (rien ne part d’ici)');
  const iS = E.indexOf('const seriePlan'), iSC = E.indexOf("tr('pdo.serieBaisse.titre'", iS), iSE = E.indexOf("envoyerSerie('baisser', 'prix'", iS);
  dit(iS > 0 && iSC > iS && iSE > iSC && /if \(!oui\) return;/.test(E.slice(iSC, iSE)) && /l\.baisseC >= l\.plancher\.c/.test(E.slice(iS, iSC)), 'P9 série Baisser : UNE confirmation, puis la file `prix` (qui repasse la porte), jamais sous le plancher');
  dit(/onSerie=\{seriePlan\}/.test(E) && !/envoyerSerie|agirMaintenant/.test(V), 'P9 la sélection : la vue appelle `onSerie`, l’écran envoie');
  dit(/dorment && dorment\.entree/.test(A) && /<VueAnnonces (?:\w+=\{\w+\} )*dorment=/.test(E), 'P9 l’entrée est posée sur le segment « Dorment » d’Annonces (téléphone et tableau)');
  return ko;
}

(async () => {
  const src = fs.readFileSync(SRC, 'utf8');
  if (process.argv.includes('--prouve')) {
    let tenues = 0;
    for (const [nom, m] of Object.entries(MUTATIONS)) {
      const mut = m(src);
      if (mut === src) { console.log('❌ mutation ' + nom + ' : ne s’applique pas (le code a changé)'); process.exitCode = 1; continue; }
      let k; try { k = await audit(mut, false); } catch (e) { k = 1; }
      if (k > 0) { tenues++; console.log('✅ mutation ' + nom + ' ⇒ rouge (' + k + ')'); } else { console.log('❌ mutation ' + nom + ' ⇒ resté VERT'); process.exitCode = 1; }
    }
    console.log(`\n${tenues}/${Object.keys(MUTATIONS).length} mutations rougissent`);
    return;
  }
  const k = (await audit(src, true)) + branchement(true);
  console.log(k ? `\n❌ ${k} contrôle(s) rouge(s)` : '\n✅ audit-paires-dorment : tout est vert');
  process.exitCode = k ? 1 : 0;
})();
