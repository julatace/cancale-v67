#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « L'ARGENT eBAY DANS LA DEVISE DU COMPTE » (23 déc. 2026, international-ebay-23dec)
//  Exécute les VRAIES règles (src/ebay/argentDevise.js, src/ebay/tableau.js `verseMois`, `montantRecuEbay` lu dans App.jsx)
//  et lit le code qui les branche (App.jsx → ArgentEbay).
//   D1  en euros, `recuEbayEn(o, 'EUR')` rend EXACTEMENT `montantRecuEbay(o)` (montant, raison, port retiré) : la France ne bouge pas ;
//   D2  un compte en livres compte ses commandes en livres ; une commande en euros sur ce compte est À PART (jamais convertie) ;
//       un compte en euros n'est pas compté ici (déjà dans ventesFaites) ; une commande n'est comptée qu'une fois ;
//   D3  un total PAR devise : livres et dollars jamais additionnés ;
//   D4  §2.8 en livres aussi : le port payé par l'acheteur n'est pas une recette ;
//   D5  `verseMois` d'un compte en livres compte les versements en livres ; en euros, rien ne change ;
//   D6  l'onglet Argent d'un compte reçoit SA devise (App.jsx) et ne filtre plus sur l'euro en dur (EspaceEbay.jsx) ;
//   D7  `montantRecuEbay` (compte en euros) écarte toujours une commande en livres (la règle d'avant, gardée).
//  `--prouve` : chaque contrôle est réaffaibli sur une copie et doit passer au ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');

const MUTATIONS = {
  'devise-ignoree': ['src/ebay/argentDevise.js', "const dev = String(devise || '').toUpperCase();", "const dev = String((o && o.paymentSummary && o.paymentSummary.totalDueSeller && o.paymentSummary.totalDueSeller.currency) || devise || '').toUpperCase();", 'D2'],
  'totaux-melanges': ['src/ebay/argentDevise.js', 'const q = acc[l.devise] || (acc[l.devise] = { c: 0, n: 0 });', "const q = acc.TOUT || (acc.TOUT = { c: 0, n: 0 });", 'D3'],
  'port-compte': ['src/ebay/argentDevise.js', 'if (pC > 0 && Math.abs(dC - (sC + pC)) < Math.abs(dC - sC)) portC = pC;', '', 'D4'],
  'verse-euro': ['src/ebay/tableau.js', "if (p.montant.c !== dev) {", "if (p.montant.c !== 'EUR') {", 'D5'],
  'onglet-euro': ['src/ebay/EspaceEbay.jsx', "c.devise === dev && c.sur && !c.rembourse) : [];", "c.devise === 'EUR' && c.sur && !c.rembourse) : [];", 'D6'],
  'euro-recompte': ['src/ebay/argentDevise.js', "if (!dev || dev === 'EUR') continue;", 'if (!dev) continue;', 'D2'],
};
const mut = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);
const tmp = [];
const texte = (f) => { const m = MUTATIONS[mut]; const s = lire(f); if (m && m[0] === f) { if (!s.includes(m[1])) { console.error('ancre absente : ' + m[1]); process.exit(2); } return s.replace(m[1], m[2]); } return s; };
async function charger(f) {
  const m = MUTATIONS[mut];
  if (!m || m[0] !== f) return import('file://' + path.join(R, f));
  const p = path.join(R, path.dirname(f), `.audit-devise-${process.pid}-${path.basename(f, '.js')}.mjs`);
  fs.writeFileSync(p, texte(f)); tmp.push(p);
  return import('file://' + p);
}

let ko = 0, n = 0;
const dit = (ok, l, d) => { n++; if (!ok) ko++; console.log(`${ok ? 'OK  ' : 'KO  '}${l}${!ok && d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 300) : ''}`); };

// `montantRecuEbay` tel qu'il est écrit dans App.jsx (la règle de l'app, jamais recopiée ici).
function regleApp() {
  const app = lire('src/App.jsx');
  const i = app.indexOf('const montantRecuEbay = (o) => {');
  if (i < 0) return null;
  const j = app.indexOf('\n};\n', i);
  return new Function(app.slice(i, j + 3) + '\nreturn montantRecuEbay;')();
}
const m = (v, c) => ({ value: String(v), currency: c });
const cmd = (id, du, frais, dev, extra = {}) => ({ orderId: id, orderPaymentStatus: 'PAID', creationDate: '2026-12-01T10:00:00.000Z', paymentSummary: { totalDueSeller: du == null ? undefined : m(du, dev) }, totalMarketplaceFee: frais == null ? undefined : m(frais, extra.deviseFrais || dev), ...extra });

async function auditer() {
  const A = await charger('src/ebay/argentDevise.js');
  const T = await charger('src/ebay/tableau.js');
  const montantRecuEbay = regleApp();

  // D1 — les mêmes commandes, la même réponse en euros.
  const jeu = [
    cmd('1', 100, 12.5, 'EUR'),
    cmd('2', 100, null, 'EUR'),
    cmd('3', null, 2, 'EUR'),
    cmd('4', 50, 5, 'GBP'),
    cmd('5', 80, 9, 'EUR', { deviseFrais: 'USD' }),
    cmd('6', 107.99, 10, 'EUR', { pricingSummary: { priceSubtotal: m(100, 'EUR'), deliveryCost: m(7.99, 'EUR') } }),
    cmd('7', 100, 10, 'EUR', { pricingSummary: { priceSubtotal: m(100, 'EUR'), deliveryCost: m(7.99, 'EUR'), deliveryDiscount: m(-7.99, 'EUR') } }),
    { orderId: '8' },
  ];
  const diff = [];
  for (const o of jeu) {
    const a = montantRecuEbay ? montantRecuEbay(o) : null, b = A.recuEbayEn(o, 'EUR');
    const bb = { eur: b.montant, raison: b.raison === A.RAISON.montant ? 'montant reçu inconnu' : b.raison === A.RAISON.frais ? 'frais eBay inconnus' : b.raison, ...(b.brut != null ? { brut: b.brut } : {}), ...(b.portRetire ? { portRetire: b.portRetire } : {}), ...(b.taxeRetiree ? { taxeRetiree: b.taxeRetiree } : {}), ...(b.fraisDejaRetires ? { fraisDejaRetires: true } : {}) };
    if (!a || JSON.stringify(a) !== JSON.stringify(bb)) diff.push({ id: o.orderId, app: a, devise: bb });
  }
  dit(!!montantRecuEbay && diff.length === 0, 'D1 en euros, recuEbayEn = montantRecuEbay sur 8 commandes (montant, raison, port retiré)', diff);

  // D2 — un compte en livres, un compte en euros.
  const deviseDe = (o) => (o._compte === 'uk' ? 'GBP' : 'EUR');
  const ebay = [
    cmd('g1', 60, 6, 'GBP', { _compte: 'uk' }),
    cmd('g1', 60, 6, 'GBP', { _compte: 'uk' }),            // la même identité, vue deux fois
    cmd('g2', 40, 4, 'EUR', { _compte: 'uk' }),            // un euro sur un compte en livres ⇒ à part
    cmd('f1', 99, 9, 'EUR', { _compte: 'fr' }),            // compte en euros ⇒ pas ici
    cmd('g3', 30, 3, 'GBP', { _compte: 'uk', orderPaymentStatus: 'PARTIALLY_REFUNDED' }),
  ];
  const h = A.ventesEbayHorsEuro(ebay, { deviseDe });
  dit(h.lignes.length === 1 && h.lignes[0].montant === 54 && h.lignes[0].devise === 'GBP'
    && h.nonComptees.length === 2 && h.nonComptees.some((x) => /^devise EUR$/.test(x.raison)) && !h.lignes.some((l) => l.tx === 'f1'),
  'D2 compte en livres : 54 £ comptés une fois ; l’euro sur ce compte et le remboursement partiel à part ; le compte en euros ignoré', h);

  // D3
  const tot = A.totauxParDevise([{ ts: 10, montant: 10.1, devise: 'GBP' }, { ts: 11, montant: 0.2, devise: 'GBP' }, { ts: 12, montant: 5, devise: 'USD' }]);
  dit(tot.GBP && tot.GBP.montant === 10.3 && tot.GBP.n === 2 && tot.USD && tot.USD.montant === 5 && Object.keys(tot).length === 2, 'D3 un total par devise (10,30 £ · 5 $), jamais additionnés', tot);

  // D4
  const p = A.recuEbayEn(cmd('p', 107.99, 10, 'GBP', { pricingSummary: { priceSubtotal: m(100, 'GBP'), deliveryCost: m(7.99, 'GBP') } }), 'GBP');
  dit(p.montant === 90 && p.portRetire === 7.99, 'D4 §2.8 en livres : 107,99 − port 7,99 − frais 10 = 90 £', p);

  // D5
  const maintenant = Date.parse('2026-12-20T12:00:00Z');
  const vers = [{ statut: 'SUCCEEDED', date: '2026-12-05T10:00:00Z', montant: { v: 120, c: 'GBP' } }, { statut: 'SUCCEEDED', date: '2026-12-06T10:00:00Z', montant: { v: 30, c: 'EUR' } }];
  const vg = T.verseMois(vers, maintenant, 'GBP'), ve = T.verseMois(vers, maintenant);
  dit(vg && vg.eur === 120 && vg.autres.length === 1 && vg.autres[0].c === 'EUR' && ve.eur === 30 && ve.autres[0].c === 'GBP',
    'D5 versements du mois : 120 £ pour le compte en livres (30 € à part) ; en euros, 30 € (120 £ à part), comme avant', { vg, ve });

  // D6
  const app = texte('src/App.jsx'), esp = texte('src/ebay/EspaceEbay.jsx').replace(/\/\/[^\n]*/g, '');
  const i = esp.indexOf('export function ArgentEbay('), corps = i >= 0 ? esp.slice(i, esp.indexOf('\n}\n', i)) : '';
  dit(/devise=\{marcheEbayDeRef\(ref\)\.devise\}/.test(app) && /recu=\{opts\.aller\?recuEbayDuCompte\(ref\):null\}/.test(app)
    && corps && !/'EUR'/.test(corps.replace("devise = 'EUR'", '').replace("String(devise || 'EUR')", '')) && /verseMois\(a\.versements, maintenant, dev\)/.test(corps),
  'D6 l’onglet Argent reçoit la devise du compte et ne filtre plus sur l’euro en dur');

  // D7
  const r7 = montantRecuEbay ? montantRecuEbay(cmd('x', 50, 5, 'GBP')) : null;
  dit(r7 && r7.eur === null && r7.raison === 'devise GBP', 'D7 compte en euros : une commande en livres reste écartée et dite (règle d’avant)', r7);
}

(async () => {
  if (process.argv.includes('--prouve')) {
    const { execFileSync } = require('child_process');
    let vus = 0;
    for (const [k, [, , , ctrl]] of Object.entries(MUTATIONS)) {
      let sortie = '';
      try { sortie = execFileSync(process.execPath, [__filename, '--mutation=' + k], { encoding: 'utf8' }); } catch (e) { sortie = String(e.stdout || ''); }
      const rouge = new RegExp('^KO  ' + ctrl, 'm').test(sortie);
      console.log(`${rouge ? 'OK ' : 'KO '} mutation ${k} ⇒ ${ctrl} ${rouge ? 'rouge' : 'reste vert'}`);
      if (rouge) vus++;
    }
    const total = Object.keys(MUTATIONS).length;
    console.log(`\n${vus === total ? '✅' : '❌'} audit-ebay-devise --prouve : ${vus}/${total}`);
    process.exit(vus === total ? 0 : 1);
  }
  try { await auditer(); } finally { for (const p of tmp) try { fs.unlinkSync(p); } catch (_) {} }
  console.log(`\n${ko ? '❌' : '✅'} audit-ebay-devise : ${n - ko} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { for (const p of tmp) try { fs.unlinkSync(p); } catch (_) {} console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
