// Audit (1er janv. 2027) : L'ARGENT D'UN VENDEUR eBAY, DE LA COMMANDE À LA DÉCLARATION. Commandes INVENTÉES aux formes de `getOrders`
// (pricingSummary, paymentSummary.payments, totalMarketplaceFee, ebayCollectAndRemitTaxes) ; chaque total attendu est calculé À LA MAIN.
// Exécute les vraies règles : api/_lib/ventes-regle.js (le miroir au jeton près d'App.jsx, audit-bilan-semaine), registres, DAC7, précompte.
//   node scripts/audit-ebay-de-a-a-z.cjs [--mutation]      (RACINE=<dossier> pour juger un autre arbre)
const path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const R = process.env.RACINE || path.join(__dirname, '..');
const mod = (f) => import(pathToFileURL(path.join(R, f)).href);
let ok = 0, ko = 0;
const dit = (c, t, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + t + (c ? '' : ' — ' + JSON.stringify(d).slice(0, 500))); };
const { cmd, JEU } = require('./_vendeur-ebay-invente.cjs');
(async () => {
  const V = await mod('api/_lib/ventes-regle.js'), G = await mod('src/registres.js'), D = await mod('src/dac7Comptes.js'), A = await mod('src/ebay/argentDevise.js'), F = await mod('src/fraisPlateformes.js');
  const s = (l, k) => Math.round(l.reduce((t, x) => t + x[k] * 100, 0)) / 100;
  const jeu = JEU(), decl = V.ventesDeclarables({ ebay: jeu });
  const n = (x) => Number(String(x.id).split('-').pop());
  const un = (k) => { const l = decl.lignes.find((x) => n(x) === k); return l ? [l.eur, l.ca, l.ym] : null; };
  const attendu = { 1: [90, 100, '2026-12'], 2: [90, 100, '2026-12'], 3: [90, 100, '2026-12'], 4: [90, 100, '2026-12'], 5: [90, 100, '2026-12'], 6: [70, 80, '2026-12'], 7: [90, 100, '2027-01'], 8: [90, 100, '2027-01'] };
  for (const k of Object.keys(attendu)) dit(JSON.stringify(un(Number(k))) === JSON.stringify(attendu[k]), `A${k} reçu, CA et mois de la commande ${k} = ${attendu[k].join(' / ')}`, un(Number(k)));
  const de = (ym) => decl.lignes.filter((l) => l.ym === ym);
  dit(de('2026-12').length === 6 && s(de('2026-12'), 'ca') === 580 && s(de('2026-12'), 'eur') === 520, 'B1 décembre : 6 ventes, CA 580 €, reçu 520 €', [de('2026-12').length, s(de('2026-12'), 'ca'), s(de('2026-12'), 'eur')]);
  dit(de('2027-01').length === 2 && s(de('2027-01'), 'ca') === 200, 'B2 janvier : 2 ventes, CA 200 €', de('2027-01').length);
  const parts = decl.ecartees.filter((x) => x.manque).map(n).sort((a, b) => a - b);
  dit(parts.join() === '9,12,13', 'C1 remboursée en partie, en livres, frais pas lus : à part et dites ; rien d’autre', parts);
  dit([10, 11, 14].every((k) => !decl.lignes.some((l) => n(l) === k)), 'C2 remboursée, annulée, pas payée : dans aucun total');
  const dec = G.livreDesRecettes({ decl, periode: '2026-12' }), jan = G.livreDesRecettes({ decl, periode: '2027-01' });
  dit(dec.total === 580 && dec.n === 9 && dec.sansMontant === 3 && !dec.complet, 'D1 registre de décembre : 580 €, 3 lignes sans montant, pas « complet »', [dec.total, dec.n, dec.sansMontant]);
  dit(jan.total === 200 && jan.n === 2 && jan.horsPeriode.length === 0, 'D2 registre de janvier : 200 €, aucune vente de décembre à part', [jan.total, jan.n, jan.horsPeriode.length]);
  const l7 = jan.lignes.find((l) => n(l) === 7);
  dit(!!l7 && l7.date === '02/01/2027' && new Date(l7.tsVente).toISOString().slice(0, 10) === '2026-12-31', 'D3 la vente à cheval : encaissée le 2 janvier, vendue le 31 décembre', l7 && [l7.date, l7.tsVente]);
  dit(decl.lignes.find((x) => n(x) === 7).dateeAu === 'paiement' && decl.lignes.find((x) => n(x) === 1).dateeAu === 'commande', 'D4 la ligne dit « payée le » quand le paiement change le mois');
  const idx = D.indexComptesVentes({ ebay: jeu }), dac = (annee) => D.dac7ParCompte({ decl, annee, compteDe: (id) => idx.get(id) || null, etats: { eBay: 'lu' }, maintenant: Date.parse('2027-01-10T10:00:00Z') });
  const c26 = (dac(2026).cartes || []).find((c) => c.plateforme === 'eBay'), c27 = (dac(2027).cartes || []).find((c) => c.plateforme === 'eBay');
  dit(!!c26 && c26.n === 6 && !!c27 && c27.n === 2, 'E1 DAC7 : 6 ventes en 2026, 2 en 2027', [c26 && c26.n, c27 && c27.n]);
  const ecarts = jeu.filter((o) => { const a = V.montantRecuEbay(o), b = A.recuEbayEn(o, 'EUR'); return a.eur !== b.montant || a.brut !== b.brut; });
  dit(ecarts.length === 0 && V.montantRecuEbay(jeu[2]).brut === 100, 'F1 la règle des comptes en devise rend les mêmes montants', ecarts.map((o) => o.orderId));
  const fr = F.fraisParPlateforme({ ebay: jeu.slice(0, 5), de: Date.parse('2026-01-01'), a: Date.parse('2027-01-01'), R: { commandeEbayEngagee: V.commandeEbayEngagee } });
  const eb = (fr.sites || []).find((x) => x.plateforme === 'eBay');
  dit(!!eb && eb.pct === 10 && eb.base === 500, 'G1 frais eBay : 10 % de 500 €, même quand le dû est déjà net', eb);
  const exact = V.montantRecuEbay(cmd(15, '2026-12-10T10:00:00Z', 93));
  dit(exact.eur === 83 && !exact.fraisDejaRetires, 'H1 un dû qui ne tombe pas juste n’est jamais dit « déjà net »', exact);
  console.log(`\n${ko ? '❌' : '✅'} audit-ebay-de-a-a-z : ${ok} verts, ${ko} rouge(s)`);
  if (process.argv.includes('--mutation')) {
    const os = require('os'), { spawnSync } = require('child_process');
    let rate = 0;
    for (const [nom, f, a, b] of [['frais retirés deux fois', 'api/_lib/ventes-regle.js', 'of (fC > 0 ? [false, true] : [false])', 'of [false]'], ['date de la commande', 'api/_lib/ventes-regle.js', 'if (t0 && q > t', 'if (false && q > t'], ['« net » au plus proche', 'api/_lib/ventes-regle.js', '(n || t) && e > 2', 'false']]) {
      const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-az-'));
      fs.cpSync(path.join(R, 'src'), path.join(d, 'src'), { recursive: true }); fs.cpSync(path.join(R, 'api'), path.join(d, 'api'), { recursive: true }); fs.copyFileSync(path.join(R, 'package.json'), path.join(d, 'package.json')); fs.symlinkSync(path.join(R, 'node_modules'), path.join(d, 'node_modules'));
      const t = fs.readFileSync(path.join(d, f), 'utf8'), pose = t.includes(a); fs.writeFileSync(path.join(d, f), t.replace(a, b));
      const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, RACINE: d }, encoding: 'utf8' });
      const rouge = pose && r.status === 1 && /^KO /m.test(r.stdout); if (!rouge) rate++;
      console.log((rouge ? 'OK  ' : 'KO  ') + `M mutation « ${nom} » ⇒ rouge`); fs.rmSync(d, { recursive: true, force: true });
    }
    if (rate) process.exit(1);
  }
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('KO  a levé', e); process.exit(1); });
