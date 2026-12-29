#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
//  AUDIT — LES CHIFFRES ALIGNÉS (12 déc., lot chiffres-alignes)        node scripts/audit-chiffres-alignes.cjs [--prouve]
// ═════════════════════════════════════════════════════════════════════════════
// Une notion, une règle, un propriétaire (§5 « Les chiffres ») — cinq écarts trouvés par une revue extérieure :
//   P · le compte PERSONNEL sort de TOUS les totaux, comme un compte écarté (`comptesHorsTotauxLus`, src/rolesComptes.js) :
//       Statistiques (CA finalisé, en cours, CA par compte, annulations, détails), Répartitions, Argent (comptes, DAC7,
//       porte-monnaie, registres, justificatifs, rapport du mois), repères de prix eBay — aucun ne lit plus
//       `vinted_accounts_hidden` seul, et chacun se relit quand le rôle change (`CLES_HORS_TOTAUX`) ;
//   E · VENDU reçoit partout la même entrée `importees` (`importeesVendu`) : Argent « Vendu et reçu » comptait sans les
//       ventes Leboncoin / eBay / Vestiaire connues par e-mail qu'Aujourd'hui compte ;
//   V · Statistiques (CA finalisé, vente moyenne, en cours par compte) lit les ventes AU VERSEMENT (`ventesAuVersement`) ;
//   M · le prix du marché lit « finalisée » par `classifyOrderStatus` (« Order completed successfully » compris) ;
//   A · les achats : UNE population (`achatsRetenus` : sans transfert entre ses comptes, sans masqués, avec les importés)
//       et UN coût (`coutAchatRetenu` : reçu, sinon saisi, sinon l'article) pour Achats « Dépensé » et les registres.
// Les modules purs sont EXÉCUTÉS ; la règle de l'app est jugée sur le code sans commentaires.
// Aucune donnée réelle : tout est inventé ici.  --prouve : chaque mutation réaffaiblit une règle ⇒ l'audit DOIT rougir.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { execFileSync } = require('child_process');
const R = path.join(__dirname, '..');
const MUTS = {
  'perso-oublie': ['src/rolesComptes.js', '  for (const u of comptesPersonnels(regle)) s.add(u);\n', ''],
  'stats-cache-seul': ['src/ecrans/Stats.jsx', '    const hAcc = comptesHorsTotauxLus(load);\n    const sup = lireSupprimes();', "    const hAcc = new Set((load('vinted_accounts_hidden', []) || []).map(String));\n    const sup = lireSupprimes();"],
  'coque-cache-seul': ['src/App.jsx', 'const ventesComptees=!compteEcarte(a.vinted_user_id, horsTotS,', 'const ventesComptees=!compteEcarte(a.vinted_user_id, hiddenS,'],
  'dac7-cache-seul': ['src/ecrans/Compta.jsx', "    if (calc.etat !== 'lu') return { etat: 'passu', annee };\n    const hAcc = comptesHorsTotauxLus(load);", "    if (calc.etat !== 'lu') return { etat: 'passu', annee };\n    const hAcc = new Set((load('vinted_accounts_hidden', []) || []).map(String));"],
  'role-sans-relecture': ['src/ecrans/Stats.jsx', 'if (CLES_HORS_TOTAUX.includes(k) || k === CLE_SUPPRIMES)', "if (k === 'vinted_accounts_hidden' || k === CLE_SUPPRIMES)"],
  'argent-sans-email': ['src/ecrans/Compta.jsx', 'importees: importeesVendu(ventesEmailSitesCa)', 'importees: lireVentesImportees()'],
  'stats-liste-seule': ['src/App.jsx', 'for(const o of (ventesAuVersement(sold.items, versementsCa)||[]))', 'for(const o of sold.items)'],
  'marche-finalis': ['src/App.jsx', "if(classifyOrderStatus(o.status)==='completed') sold.push(o);", "if(/finalis/i.test(o.status||'')) sold.push(o);"],
  'transfert-compte': ['src/achatsRetenus.js', 'return !!((ventesTx && typeof ventesTx.has', 'return !!((false && ventesTx && typeof ventesTx.has'],
  'import-oublie': ['src/achatsRetenus.js', "  if (!importes || typeof importes !== 'object') return C;", '  return C;'],
  'recu-oublie': ['src/prixAchatPropose.js', "  if (m && m.source === 'recu') return", "  if (false && m && m.source === 'recu') return"],
  'registre-sans-population': ['src/ecrans/Compta.jsx', 'const out = achatsRetenus(captes, { ventesTx, masques: achatsMasques(), importes: imp })', 'const out = (captes)'],
  'depense-article': ['src/ecrans/Comptabilite.jsx', 'const depS = lu ? sommeConnue(mois, coutAchatLu) : null;', 'const depS = lu ? sommeConnue(mois, (o) => coutAchatNet(o, montantCommandeLu)) : null;'],
};
if (process.argv.includes('--prouve')) {
  let n = 0;
  for (const k of Object.keys(MUTS)) {
    let code = 0; try { execFileSync(process.execPath, [__filename, '--mutation=' + k], { stdio: 'pipe' }); } catch (e) { code = e.status; }
    console.log(`${code === 1 ? '✅' : '❌'} mutation « ${k} » ⇒ ${code === 1 ? 'ROUGE' : 'pas attrapée (' + code + ')'}`); if (code === 1) n++;
  }
  console.log(`${n}/${Object.keys(MUTS).length} mutations attrapées`); process.exit(n === Object.keys(MUTS).length ? 0 : 1);
}
let SRC = path.join(R, 'src');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1];
if (MUT) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'chiffres-alignes-'));
  process.on('exit', () => { try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) {} });
  fs.cpSync(path.join(R, 'src'), path.join(d, 'src'), { recursive: true, filter: (s) => !/node_modules/.test(s) });
  const [f, ...paires] = MUTS[MUT];
  const p = path.join(d, f); let s = fs.readFileSync(p, 'utf8');
  for (let i = 0; i < paires.length; i += 2) { if (!s.includes(paires[i])) { console.log('motif introuvable : ' + MUT + ' ' + i); process.exit(2); } s = s.replace(paires[i], paires[i + 1]); }
  fs.writeFileSync(p, s); SRC = path.join(d, 'src');
  console.log('⚠️  MUTATION « ' + MUT + ' » — doit rougir');
}
let ok = 0, ko = 0;
const dit = (c, m, d = '') => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || !d ? '' : ' — ' + d)); };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const lire = (f) => { try { return sansCommentaires(fs.readFileSync(path.join(SRC, f), 'utf8')); } catch (_) { return ''; } };
// (28 déc., decoupe) App.jsx découpé (src/ecrans/*.jsx) : son texte entier, chaque morceau recollé à sa place (tel qu'écrit, `tr()` gardés).
const APP = sansCommentaires(require('./_source-app.cjs').sourceAppCode(path.join(SRC, '..'))), COMPTA = lire('ecrans/Compta.jsx'), COMPTAB = lire('ecrans/Comptabilite.jsx'), STATS = lire('ecrans/Stats.jsx'), PLAT = lire('ecrans/Plateformes.jsx');
// Le corps d'une fonction de niveau module : de sa tête à la prochaine déclaration de niveau module.
const corps = (src, tete) => {
  const a = src.indexOf(tete); if (a < 0) return '';
  const re = /\n(?:export\s+)?(?:async\s+)?(?:function\s+[A-Za-z_$]|const\s+[A-Za-z_$][\w$]*\s*=|let\s+[A-Za-z_$])/g; re.lastIndex = a + tete.length;
  const m = re.exec(src); return src.slice(a, m ? m.index : src.length);
};
const tranche = (src, debut, fin) => { const a = src.indexOf(debut); const b = a < 0 ? -1 : src.indexOf(fin, a + debut.length); return a < 0 || b < 0 ? '' : src.slice(a, b); };

(async () => {
  const imp = (f) => import(require('url').pathToFileURL(path.join(SRC, f)).href);
  let RC, AR, RG, IC;
  try { RC = await imp('rolesComptes.js'); RG = await imp('registres.js'); IC = await imp('importAchatsCsv.js'); }
  catch (e) { dit(false, 'les modules se chargent (src/rolesComptes.js, src/registres.js)', e.message); console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(1); }
  // La règle des achats (src/achatsRetenus.js) : absente ⇒ chaque contrôle A est rouge (un banc ne meurt pas, il rapporte).
  try { AR = await imp('achatsRetenus.js'); } catch (e) { dit(false, 'A0 src/achatsRetenus.js se charge (la règle des achats qui comptent)', e.message); AR = null; }
  const essai = (f) => { try { return f(); } catch (_) { return false; } };

  // ── P : le compte personnel hors de TOUS les totaux ──────────────────────────
  const base = { vinted_accounts_hidden: ['111'], vrm_roles_comptes: { 222: 'perso', 333: 'achats', 444: 'vente' } };
  const lu = typeof RC.comptesHorsTotauxLus === 'function' ? RC.comptesHorsTotauxLus((k, d) => (k in base ? base[k] : d)) : null;
  dit(!!lu && lu.has('111') && lu.has('222') && !lu.has('333') && !lu.has('444'), 'P1 `comptesHorsTotauxLus` : l’écarté ET le personnel, jamais le compte d’achats ni de vente', lu ? [...lu].join(',') : 'absente');
  const luKO = typeof RC.comptesHorsTotauxLus === 'function' ? RC.comptesHorsTotauxLus(() => { throw new Error('x'); }) : null;
  dit(!!luKO && luKO.size === 0, 'P2 rien de lisible ⇒ rien d’écarté de plus (pas su ne retire rien)');
  dit(Array.isArray(RC.CLES_HORS_TOTAUX) && RC.CLES_HORS_TOTAUX.includes('vinted_accounts_hidden') && RC.CLES_HORS_TOTAUX.includes('vrm_roles_comptes'), 'P3 `CLES_HORS_TOTAUX` nomme les deux clés synchronisées');
  // Chaque TOTAL lit la population par la règle, jamais `vinted_accounts_hidden` seul.
  const SITES = [
    ['Statistiques — le prédicat de l’écran (CA par compte, Boost, Offres, rythme)', STATS, 'function useCompteEcarte('],
    ['Statistiques — taux d’annulation, détails', STATS, 'function StatsDetaillees('],
    ['Répartitions des ventes', APP, 'function RepartitionsVentes('],
    ['Argent — « Comptes · N » (ordinateur)', APP, 'function ArgentNav('],
    ['Argent — « Comptes · N » (Mois)', COMPTA, 'function ArgentMoisV2('],
    ['Argent — Vendu et reçu', COMPTA, 'function CaParPeriodeCarte('],
    ['Argent — CA déclaré / URSSAF', COMPTA, 'function useDeclarablesCompta('],
    ['Registre des achats / export comptable', COMPTA, 'const registreAchatsDe = ('],
    ['Justificatifs d’achat du mois', COMPTA, 'function JustificatifsMois('],
    ['DAC7 par compte', COMPTA, 'function Dac7ComptesCarte('],
    ['Porte-monnaie par compte', COMPTA, 'function PorteMonnaieCompta('],
    ['Rapport du mois (en-tête)', COMPTA, 'const assembleRapportMois = async ('],
    ['Repères de prix eBay (achats)', PLAT, 'function EbayAchatsOnglet('],
  ];
  for (const [nom, src, tete] of SITES) {
    const c = corps(src, tete);
    const seul = /load\(\s*'vinted_accounts_hidden'/.test(c);
    dit(!!c && !seul && /comptesHorsTotauxLus\(\s*load\s*\)/.test(c), `P4 ${nom} : la population des totaux (écartés ET personnels)`, !c ? 'introuvable' : seul ? '`vinted_accounts_hidden` lu seul' : 'règle absente');
  }
  const coque = tranche(APP, 'const comptesCa=[];', 'if(actif && list.ok');
  dit(/const horsTotS=comptesHorsTotauxLus\(load\)/.test(APP) && /ventesComptees=!compteEcarte\(a\.vinted_user_id,\s*horsTotS,/.test(coque),
    'P5 Statistiques (coque) : CA finalisé, en cours, CA par compte comptent sans les comptes personnels');
  // Se relire quand le RÔLE change (sinon le chiffre reste celui d'avant le choix).
  const ecoute = (src) => [...src.matchAll(/if \(([^)]*'vinted_accounts_hidden'[^)]*)\) setTick/g)].map((m) => m[1]);
  dit(!ecoute(STATS).length && /CLES_HORS_TOTAUX\.includes\(k\)/.test(corps(STATS, 'function useCompteEcarte(')), 'P6 Statistiques se relit sur `vinted_accounts_hidden` ET `vrm_roles_comptes`', ecoute(STATS).join(' | '));
  dit(!ecoute(COMPTA).length && (COMPTA.match(/CLES_HORS_TOTAUX\.includes\(k\)/g) || []).length >= 3, 'P7 Argent se relit sur les deux clés (Vendu et reçu, déclaré, porte-monnaie)', ecoute(COMPTA).join(' | '));

  // ── E : VENDU a la même entrée partout ──────────────────────────────────────
  const appelsVendu = [APP, COMPTA, COMPTAB].flatMap((s) => [...s.matchAll(/ventesFaites\(\{([\s\S]{0,900}?)\}\)/g)].map((m) => m[1]));
  const sansEmail = appelsVendu.filter((a) => /importees:\s*lireVentesImportees\(\)\s*[,}]/.test(a));
  dit(appelsVendu.length >= 3 && !sansEmail.length, `E1 chaque calcul de VENDU (${appelsVendu.length}) reçoit les ventes connues par e-mail des autres sites`, sansEmail.map((a) => a.slice(0, 80)).join(' | '));
  const ca = corps(COMPTA, 'function CaParPeriodeCarte(');
  dit(/useVentesEmailSites\(/.test(ca) && /importees:\s*importeesVendu\(ventesEmailSitesCa\)/.test(ca) && /importees:\s*importeesVendu\(ventesEmailSitesCoque\)/.test(APP),
    'E2 Argent « Vendu et reçu » et Aujourd’hui : la MÊME entrée (`importeesVendu`)');
  const decl = (ca.match(/ventesDeclarables\(\{[\s\S]{0,600}?\}\)/) || [''])[0];
  dit(!!decl && !/importeesVendu|ventesEmailSites/.test(decl), 'E3 le REÇU (daté au versement) ne voit jamais une vente connue par e-mail');
  { const ctx = {}; const f = tranche(APP, 'const importeesVendu = ', '\n');
    try { vm.runInNewContext('const lireVentesImportees=()=>[{id:"i1"}];' + f + '\nthis.f=importeesVendu;', ctx); } catch (_) {}
    const r = ctx.f ? ctx.f({ vendu: [{ id: 'lbc:9' }] }) : null, r0 = ctx.f ? ctx.f(null) : null;
    dit(!!r && r.length === 2 && r0 && r0.length === 1, 'E4 `importeesVendu` : importées + vendues par e-mail ; pas lues ⇒ les importées seules'); }

  // ── V : Statistiques au versement ───────────────────────────────────────────
  dit(/const versP=fetchVersementsVinted\(\)/.test(APP) && /for\(const o of \(ventesAuVersement\(sold\.items, versementsCa\)\|\|\[\]\)\)/.test(coque) && !/for\(const o of sold\.items\)/.test(coque),
    'V1 « Finalisé », vente moyenne, en cours par compte : une vente VERSÉE est finalisée (`ventesAuVersement`), comme Ventes et Argent');

  // ── M : le prix du marché lit « finalisée » par la règle ─────────────────────
  { const ctx = {}; const f = tranche(APP, 'const classifyOrderStatus = (status) => {', '\n};');
    try { vm.runInNewContext('const statutFr=(s)=>s;' + f + '\n};this.c=classifyOrderStatus;', ctx); } catch (_) {}
    const en = 'Order completed successfully. The buyer accepted the item.';
    dit(!!ctx.c && ctx.c(en) === 'completed' && !/finalis/i.test(en), 'M1 « Order completed successfully » est finalisée pour la règle (et `/finalis/` ne le voit pas)');
    const pqm = tranche(APP, "const so=await sb('app_data?id=like.harvest_*_orders_sold", 'const g = grouperPrixMarche(');
    dit(!!pqm && /classifyOrderStatus\(o\.status\)==='completed'\) sold\.push\(o\)/.test(pqm) && !/\/finalis\/i\.test/.test(pqm), 'M2 le prix du marché retient les ventes par `classifyOrderStatus`', pqm ? '' : 'introuvable'); }

  // ── A : les achats, une population, un coût ──────────────────────────────────
  const recPas = (tx, prixC, totalC) => ({ cle: 'k' + tx, tx: String(tx), titre: 'Article inventé ' + tx, prixC, totalC, commandee: '2026-12-03T10:00:00Z', compte: 'acheteur-invente', compteId: '900' });
  const captes = [
    { transaction_id: 91000001, title: 'Article A', date: '2026-12-02T10:00:00Z', price: { amount: '40.0', currency_code: 'EUR' }, status: 'Transaction finalisée', _uid: '900', compte: 'x' },
    { transaction_id: 91000002, title: 'Article B (transfert)', date: '2026-12-02T11:00:00Z', price: { amount: '55.0', currency_code: 'EUR' }, status: 'Transaction finalisée', _uid: '900', compte: 'x' },
    { transaction_id: 91000003, title: 'Article C (masqué)', date: '2026-12-02T12:00:00Z', price: { amount: '10.0', currency_code: 'EUR' }, status: 'Transaction finalisée', _uid: '900', compte: 'x' },
  ];
  const importes = { k7: recPas(91000007, 3000, 3480), k1: recPas(91000001, 4000, 4500) };
  if (AR) {
  const ret = AR.achatsRetenus(captes, { ventesTx: new Set(['91000002']), masques: new Set(['91000003']), importes });
  const txs = ret.map((o) => String(o.transaction_id)).sort().join(',');
  dit(txs === '91000001,91000007', 'A1 achats retenus : sans le transfert (sa transaction est une de SES ventes), sans le masqué, avec l’importé nouveau', txs);
  dit(AR.achatsRetenus(captes, { ventesTx: null, masques: null, importes: null }).length === 3, 'A2 ventes pas sues ⇒ aucun transfert écarté (rien de deviné)');
  const v = { trouve: true, somme: 'juste', paye: 4699, lignes: [{ libelle: 'Article', centimes: 4000 }, { libelle: 'Protection', centimes: 699 }] };
  dit(AR.montantAchat(captes[0], { ventilation: v }).montant === 46.99 && AR.montantAchat(captes[0], {}).montant === 40 && AR.montantAchat(captes[0], { liees: [{ buyPrice: '38' }] }).montant === 38
    && AR.montantAchat(captes[0], { ventilation: v, liees: [{ buyPrice: '38' }] }).montant === 46.99 && AR.montantAchat(captes[0], { liees: [{ buyPrice: '38', buyGros: { id: 'g1' } }] }).montant === 40,
    'A3 le coût : reçu juste > prix saisi relié > article seul ; un prix d’achat en gros n’est jamais un « saisi »');
  // (29 déc., revue achats) un LOT relié en partie : la somme des saisies n'est pas le coût de l'achat.
  { const lot = { transaction_id: 91000099, title: 'Lot 4 paires', price: { amount: '100.00', currency_code: 'EUR' }, status: '' };
    const p2 = AR.montantAchat(lot, { liees: [{ buyPrice: '25' }, { buyPrice: '25' }] }), p4 = AR.montantAchat(lot, { liees: [{ buyPrice: '25' }, { buyPrice: '25' }, { buyPrice: '30' }, { buyPrice: '30' }] });
    const sansN = AR.montantAchat({ ...lot, title: 'Lot sneakers' }, { liees: [{ buyPrice: '25' }] }), nb = AR.montantAchat({ ...lot, title: 'Nike' }, { liees: [{ buyPrice: '25' }], nombre: 3 });
    dit(p2.montant === 100 && p2.source === 'article' && p2.saisi === 50 && p4.montant === 110 && p4.source === 'saisi' && sansN.montant === 100 && nb.montant === 100,
      'A3b un lot relié en partie (2 sur 4) : l’article, pas la somme partielle ; relié en entier : les saisies', { p2, p4, sansN, nb }); }
  dit(AR.coutAchatRetenu({ ...captes[0], status: 'Remboursement effectué' }, { ventilation: v }) === 0 && AR.coutAchatRetenu({ ...captes[0], _rembPartiel: { montant: 10 } }, { ventilation: v }) === 36.99
    && AR.coutAchatRetenu({ transaction_id: 9, price: null, status: '' }, {}) === null, 'A4 remboursé = 0, partiel = le reste du reçu, prix pas lu = null (jamais 0)');
  // Le registre et « Dépensé » donnent le MÊME total sur la même population.
  const imp7 = ret.find((o) => String(o.transaction_id) === '91000007');
  const reg = RG.registreDesAchats({ achats: ret, fiches: {}, periode: '2026-12', ventilationDe: (tx, o) => (String(tx) === '91000001' ? v : null) || IC.ventilationImport(o) });
  const totReg = reg ? reg.lignes.filter((l) => l.plateforme === 'Vinted').reduce((t, l) => t + (l.montant || 0), 0) : null;
  const totDep = ret.reduce((t, o) => t + (AR.coutAchatRetenu(o, { ventilation: (String(o.transaction_id) === '91000001' ? v : null) || IC.ventilationImport(o) }) || 0), 0);
  dit(reg && Math.round(totReg * 100) === Math.round(totDep * 100) && Math.round(totReg * 100) === 4699 + 3480 && !!imp7,
    'A5 le registre et « Dépensé » : le même total (reçu Vinted 46,99 + total importé 34,80)', `registre ${totReg} · dépensé ${totDep}`);
  } else for (const k of ['A1', 'A2', 'A3', 'A4', 'A5']) dit(false, k + ' la règle des achats qui comptent', 'src/achatsRetenus.js absent');
  const regA = corps(COMPTA, 'const lireAchatsRegistre = async (');
  dit(/ventilationDe: \(tx, o\) =>[^\n]*\|\| ventilationImport\(o\)/.test(corps(COMPTA, 'const registreAchatsDe = (')), 'A6b le registre lit le reçu d’un achat IMPORTÉ (son total) quand Vinted n’en a pas envoyé');
  dit(/achatsRetenus\(captes,\s*\{\s*ventesTx,\s*masques:\s*achatsMasques\(\),\s*importes:\s*imp\s*\}\)/.test(regA) && /_ventesTxPasSu/.test(COMPTA),
    'A6 le registre et l’export comptable lisent la population d’Achats (transferts et masqués dehors, importés dedans ; ventes pas sues NOMMÉES)');
  dit(/achatHorsComptes\(id,\s*\{\s*ventesTx:\s*soldTxns,\s*masques:\s*masquesA\s*\}\)/.test(COMPTAB) && /achatsRetenus\(out,\s*\{\s*ventesTx:\s*soldTxns,\s*masques:\s*masquesA,\s*importes:\s*imp\s*\}\)/.test(COMPTAB),
    'A7 l’écran Achats passe par la même règle (`achatHorsComptes`, `achatsRetenus`)');
  const brut = (COMPTAB.match(/coutAchatNet\(o,\s*(?:montantCommandeLu|montantCommande|M)\)/g) || []);
  dit(/const depS = lu \? sommeConnue\(mois, coutAchatLu\)/.test(COMPTAB) && /sommeConnue\(vrais, coutAchatLu\)/.test(COMPTAB) && /sommeConnue\(moisV, coutAchatLu\)/.test(COMPTAB) && !brut.length,
    'A8 « Dépensé » (carte, case, vitrine) et les achats publiés jour par jour comptent le coût du registre', brut.join(' | '));
  // (29 déc., revue achats) le coût relit les fiches de l'ÉCRAN (un lien, un prix saisi pendant la session comptent tout de suite).
  { const i = COMPTAB.indexOf('const coutAchatLu = useMemo('), b = i >= 0 ? COMPTAB.slice(i, COMPTAB.indexOf('const entreeAvecPaye', i)) : '';
    dit((b.match(/const fiches = numeros \|\| \{\};/g) || []).length === 2 && (b.match(/\}, \[indexRecusAchat, numeros\]\);/g) || []).length === 2 && !/load\('vinted_annonce_numeros'/.test(b),
      'A9 le coût d’un achat suit les fiches de l’écran (pas une copie du chargement)'); }

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
