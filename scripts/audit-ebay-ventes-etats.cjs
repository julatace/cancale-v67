#!/usr/bin/env node
// ══ LES VENTES eBAY PAR ÉTAT (10 déc., onglet eBay → Ventes : En cours · Terminées · Annulées · Retours et litiges) ══
// Exécute la VRAIE règle (src/ebay/ventesEtats.js, copie posée à côté de l'original) sur des commandes INVENTÉES à la forme
// `getOrders` d'eBay. `--mutation=<nom>` réaffaiblit une règle (doit virer au rouge) ; `--mutation` seul : toutes, une à une.
//   V1 une commande est dans UNE case et une seule (la somme des quatre = le total) ;
//   V2 « Annulées » = la règle des ventes annulées (src/ventesAnnulees.js) : CANCELED ou FULLY_REFUNDED, rien d'autre ;
//   V3 remboursée EN PARTIE ⇒ Retours et litiges (jamais Annulées, jamais Terminées) ;
//   V4 partie avec une retenue eBay pas libérée ⇒ En cours (en route) ; partie, rien de retenu ou tout libéré ⇒ Terminées ;
//   V5 « pas su » (paiement à confirmer, annulation demandée, état inconnu) ⇒ En cours, visible ; à expédier d'abord ;
//   V6 50 commandes IDENTIQUES (même titre, même prix, même SKU) aux états différents : chacune rangée par SON état ;
//   V7 lecture en cours / pas su passent tels quels (undefined / null), jamais une liste vide.
const fs = require('fs'), path = require('path');
const R0 = path.join(__dirname, '..');
const arg = process.argv.find((a) => a.startsWith('--mutation'));
const MUTATIONS = {
  'rembourse-partiel-annule': ["return paiement === 'FULLY_REFUNDED' ? 'annulees' : 'retours';", "return 'annulees';"],
  'retenue-ignoree': ["if (e.kind === 'shipped') return retenueEnCours(o) ? 'encours' : 'terminees';", "if (e.kind === 'shipped') return 'terminees';"],
  'pas-su-cache': ["  return 'encours';   // à expédier", "  return e.peutExpedier ? 'encours' : 'annulees';   // à expédier"],
  'pas-su-vide': ['if (!Array.isArray(commandes)) return null;', "if (!Array.isArray(commandes)) return { encours: [], terminees: [], annulees: [], retours: [] };"],
  'ordre-perdu': ['r.encours.sort(', 'r.encours.filter('],
};
if (arg === '--mutation') {
  const { execFileSync } = require('child_process');
  let ok = true;
  for (const m of Object.keys(MUTATIONS)) {
    let rouge = false; try { execFileSync(process.execPath, [__filename, '--mutation=' + m], { stdio: 'pipe' }); } catch (_) { rouge = true; }
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ${rouge ? 'vire au rouge' : 'reste VERTE'}`);
    if (!rouge) ok = false;
  }
  process.exit(ok ? 0 : 1);
}
const mut = arg ? arg.slice('--mutation='.length) : '';
let ko = 0, n = 0;
const dit = (ok, l, d) => { n++; if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${l}${!ok && d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : ''}`); };

(async () => {
  const f = path.join(R0, 'src', 'ebay', 'ventesEtats.js');
  let tmp = null;
  try {
    if (!fs.existsSync(f)) { dit(false, 'src/ebay/ventesEtats.js existe'); return; }
    let src = fs.readFileSync(f, 'utf8');
    if (mut) { const [a, b] = MUTATIONS[mut] || []; if (!a || !src.includes(a)) { console.error('mutation inconnue ou ancre absente :', mut); process.exit(2); } src = src.replace(a, b); }
    tmp = path.join(R0, 'src', 'ebay', `.audit-ventes-etats-${process.pid}.mjs`);
    fs.writeFileSync(tmp, src);
    const M = await import('file://' + tmp);
    const VA = await import('file://' + path.join(R0, 'src', 'ventesAnnulees.js'));
    const { etatCommandeEbay } = await import('file://' + path.join(R0, 'api', '_lib', 'ebay-etat-commande.js'));
    const base = (id, x = {}) => ({ orderId: 'O-' + id, creationDate: '2026-12-01T10:00:00Z', orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'NOT_STARTED',
      cancelStatus: { cancelState: 'NONE_REQUESTED' }, lineItems: [{ title: 'Nike Air Max 90 · 42', sku: 'VRM-7', legacyItemId: '1234567890' }],
      pricingSummary: { total: { value: '80.00', currency: 'EUR' } }, ...x });
    const hold = (etat) => ({ paymentSummary: { payments: [{ paymentHolds: [{ holdState: etat, releaseDate: '2026-12-08T00:00:00Z' }] }] } });
    const CAS = [
      ['à expédier', base(1), 'encours'],
      ['expédition partielle', base(2, { orderFulfillmentStatus: 'IN_PROGRESS' }), 'encours'],
      ['partie, retenue en cours', base(3, { orderFulfillmentStatus: 'FULFILLED', ...hold('HELD') }), 'encours'],
      ['partie, retenue libérée', base(4, { orderFulfillmentStatus: 'FULFILLED', ...hold('RELEASED') }), 'terminees'],
      ['partie, aucune retenue', base(5, { orderFulfillmentStatus: 'FULFILLED' }), 'terminees'],
      ['annulée', base(6, { cancelStatus: { cancelState: 'CANCELED' } }), 'annulees'],
      ['remboursée en entier (pas partie)', base(7, { orderPaymentStatus: 'FULLY_REFUNDED' }), 'annulees'],
      ['remboursée en entier (partie)', base(8, { orderPaymentStatus: 'FULLY_REFUNDED', orderFulfillmentStatus: 'FULFILLED' }), 'annulees'],
      ['remboursée en partie (partie)', base(9, { orderPaymentStatus: 'PARTIALLY_REFUNDED', orderFulfillmentStatus: 'FULFILLED' }), 'retours'],
      ['remboursée en partie (pas partie)', base(10, { orderPaymentStatus: 'PARTIALLY_REFUNDED' }), 'retours'],
      ['paiement à confirmer', base(11, { orderPaymentStatus: 'PENDING' }), 'encours'],
      ['annulation demandée', base(12, { cancelStatus: { cancelState: 'CANCEL_REQUESTED' } }), 'encours'],
      ['état d\'expédition inconnu', base(13, { orderFulfillmentStatus: '' }), 'encours'],
    ];
    for (const [nom, o, att] of CAS) dit(M.etatVenteEbay(o) === att, `V0 ${nom} ⇒ ${att}`, { lu: M.etatVenteEbay(o) });

    // V2 : la même définition d'« annulée » que le propriétaire.
    const A = VA.ventesAnnulees({ ebay: CAS.map((c) => c[1]), R: { etatEbay: etatCommandeEbay } });
    const annProp = new Set(A.lignes.filter((l) => l.plateforme === 'eBay').map((l) => l.id));
    const annIci = new Set(CAS.map((c) => c[1]).filter((o) => M.etatVenteEbay(o) === 'annulees').map((o) => o.orderId));
    dit(annProp.size === annIci.size && [...annProp].every((x) => annIci.has(x)), 'V2 « Annulées » = exactement les annulées de src/ventesAnnulees.js', { proprietaire: [...annProp], ici: [...annIci] });

    // V1 / V6 : 50 commandes identiques, chacune dans UNE case.
    const cinquante = Array.from({ length: 50 }, (_, i) => { const c = CAS[i % CAS.length][1]; return { ...JSON.parse(JSON.stringify(c)), orderId: 'X-' + i }; });
    const r = M.rangerVentesEbay(cinquante);
    const tous = [...r.encours, ...r.terminees, ...r.annulees, ...r.retours].map((o) => o.orderId);
    dit(tous.length === 50 && new Set(tous).size === 50, 'V1 la somme des quatre cases = le total, aucune commande en double', { n: tous.length });
    const mal = cinquante.find((o, i) => !r[CAS[i % CAS.length][2]].includes(o));
    dit(!mal, 'V6 50 commandes identiques (titre, prix, SKU) : chacune rangée par SON état, jamais par ressemblance', mal && mal.orderId);
    const ordre = r.encours.map((o) => M.sousEtatEnCours(o));
    const premierAutre = ordre.findIndex((x) => x !== 'envoyer');
    dit(premierAutre > 0 && ordre.slice(premierAutre).every((x) => x !== 'envoyer'), 'V5 En cours : les commandes à expédier d\'abord', ordre);
    dit(M.rangerVentesEbay(undefined) === undefined && M.rangerVentesEbay(null) === null, 'V7 en cours ⇒ undefined, pas su ⇒ null (jamais une liste vide)');
  } catch (e) { dit(false, 'l\'audit tourne', String(e && e.stack || e)); }
  finally { if (tmp) { try { fs.unlinkSync(tmp); } catch (_) {} } }
  console.log(`\n${ko ? '❌' : '✅'} audit-ebay-ventes-etats${mut ? ' [mutation ' + mut + ']' : ''} : ${n - ko}/${n}`);
  process.exit(ko ? 1 : 0);
})();
