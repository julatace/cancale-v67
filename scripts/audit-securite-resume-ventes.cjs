// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « LE RÉSUMÉ DES VENTES REMPLACE LA LISTE ENTIÈRE » (17 déc., securite-serveur, S2)
//
//  Le widget relisait `my_orders` entier de chaque compte concerné à chaque rafraîchissement, le filet du prix
//  d'achat celui de chaque vendeur à chaque passage (égress : le risque des 5,7 Go, §4.4). L'écrivain
//  (api/_lib/commandes-leger.js `appliquerEnvoi`) pose maintenant, pour les ventes, `resume.tx` (tous les n°) et
//  `resume.recentes` (date, prix, état, titre des 7 derniers jours) + `recentesOk`. Exécute le vrai écrivain :
//  W1 liste entière : `tx` = tous les n°, dans l'ordre ; `recentes` = les ventes récentes seulement ; ok ;
//  W2 squelette (migration 042) : un tenant-lieu récent reprend SON entrée de l'ancien résumé ;
//  W3 tenant-lieu récent sans ancienne entrée ⇒ `recentesOk:false` (le lecteur relira la liste) ;
//  W4 achats : ni `tx` ni `recentes` ;
//  W5 MÊME RÉSULTAT : `ventesSansPrix` (la règle du filet) sur `recentes` = sur la liste entière, pour chaque
//     heure de lecture de 0 à 4 jours après l'écriture.
//  Les lecteurs (widget, cron) sont exécutés par audit-colis-ventes-email (§2) et audit-saisie-rapide (K8–K9).
//  Mutations : --mutation=sanstx · --mutation=placeholder ⇒ ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
let ko = 0, n = 0;
const dit = (bon, quoi, detail) => { n++; if (!bon) ko++; console.log(`  ${bon ? '✅' : '❌'} ${quoi}${detail ? ' — ' + detail : ''}`); };
const MUTS = {
  sanstx: ["...(vente ? { dates, tx: tous, recentes, recentesOk } : {})", "...(vente ? { dates, recentes, recentesOk } : {})"],
  placeholder: ["        else recentesOk = false;\n", "\n"],
};

(async () => {
  const src = path.join(R, 'api/_lib/commandes-leger.js');
  let t = fs.readFileSync(src, 'utf8');
  if (MUT) { const m = MUTS[MUT]; if (!m || !t.includes(m[0])) { console.error('mutation introuvable'); process.exit(2); } t = t.replace(m[0], m[1]); }
  const copie = path.join(R, 'api/_lib', `.cl-${process.pid}.mjs`);
  fs.writeFileSync(copie, t);
  let L;
  try { L = await import(pathToFileURL(copie).href); } finally { fs.unlinkSync(copie); }
  const { empreinteCommande } = await import(pathToFileURL(path.join(R, 'src/commandesFusion.js')).href);
  const P = await import(pathToFileURL(path.join(R, 'src/prixAchatVente.js')).href);
  const H = 3600e3, J = 24 * H, W = Date.parse('2026-12-17T10:00:00Z');
  const cmd = (tx, ageH, extra = {}) => ({ transaction_id: tx, date: new Date(W - ageH * H).toISOString(), price: { amount: String(20 + tx % 50) + '.0', currency_code: 'EUR' }, status: 'Bordereau envoyé', title: 'Paire ' + tx, transaction_user_status: 'needs_action', ...extra });
  const cmds = [cmd(9001, 1), cmd(9002, 30, { status: 'Commande annulée' }), cmd(9003, 60), cmd(9004, 100), cmd(9005, 200), cmd(9006, 24 * 30)];
  const envoi = (type, cs) => ({ type, uid: '3150000000', fenetre: cs.map((c) => `${c.transaction_id}:${empreinteCommande(c)}`).join(','), commandes: cs, ae: [], complet: true, luA: W });

  const v = L.appliquerEnvoi(null, envoi('orders_sold', cmds), W);
  const r = v.data && v.data.resume;
  dit(r && JSON.stringify(r.tx) === JSON.stringify(cmds.map((c) => String(c.transaction_id))), 'W1 `tx` = tous les n°, dans l’ordre', JSON.stringify(r && r.tx));
  dit(r && r.recentesOk === true && JSON.stringify(Object.keys(r.recentes).sort()) === '["9001","9002","9003","9004"]', 'W1 `recentes` = les ventes des 7 derniers jours, ok', JSON.stringify(r && Object.keys(r.recentes || {})));
  dit(r && r.recentes['9001'] && r.recentes['9001'].price.amount === cmds[0].price.amount && r.recentes['9001'].status === cmds[0].status && r.recentes['9001'].title === 'Paire 9001' && r.recentes['9001'].date === cmds[0].date && !('transaction_user_status' in r.recentes['9001']), 'W1 une entrée = n°, date, prix, état, titre (rien d’autre)');

  // W2/W3 : chemin du squelette — la fenêtre (2 commandes du haut) seule est entière ; le reste, des tenants-lieu.
  const sq = { sq: cmds.map((c) => [String(c.transaction_id), c.date]), mo: {}, cap: new Date(W - J).toISOString(), rev: '3', pg: null, resume: r };
  const avant = L.avantDepuisSquelette(sq).avant;
  const fen = [cmd(9001, 1, { status: 'Colis déposé' }), cmds[1]];
  const v2 = L.appliquerEnvoi(avant, { ...envoi('orders_sold', fen), complet: false, pagination: { current_page: 1, total_pages: 3, per_page: 2, total_entries: cmds.length } }, W + 2 * H);
  const r2 = v2.data && v2.data.resume;
  dit(r2 && r2.recentesOk === true && r2.recentes['9003'] && r2.recentes['9003'].price.amount === cmds[2].price.amount && r2.recentes['9001'].status === 'Colis déposé' && (r2.tx || []).length === cmds.length,
    'W2 squelette : la fenêtre relue, les tenants-lieu récents reprennent leur entrée', JSON.stringify(r2 && { ok: r2.recentesOk, k: Object.keys(r2.recentes || {}), n: r2.tx && r2.tx.length }));
  const v3 = L.appliquerEnvoi(L.avantDepuisSquelette({ ...sq, resume: { txns: [] } }).avant, { ...envoi('orders_sold', fen), complet: false, pagination: { current_page: 1, total_pages: 3, per_page: 2, total_entries: cmds.length } }, W + 2 * H);
  dit(v3.data && v3.data.resume.recentesOk === false, 'W3 tenant-lieu récent sans ancienne entrée ⇒ recentesOk:false (le lecteur relit la liste)', JSON.stringify(v3.data && v3.data.resume.recentesOk));

  const a = L.appliquerEnvoi(null, envoi('orders_purchased', cmds), W);
  dit(a.data && a.data.resume.tx === undefined && a.data.resume.recentes === undefined, 'W4 achats : ni tx ni recentes');

  // W5 : la règle du filet donne la même chose sur le résumé et sur la liste.
  const paires = cmds.map((c, i) => ({ tx: String(c.transaction_id), uid: '3150000000', item: String(500 + i) }));
  const fiches = Object.fromEntries(paires.map((p, i) => [p.item, { numero: String(100 + i), title: 'Fiche ' + i }]));
  const regle = (ventes, maintenant) => JSON.stringify(P.ventesSansPrix({ paires, ventes, fiches, prixDe: () => null, annulee: (o) => /annul/i.test(String(o.status)), montant: (o) => Number(o.price && o.price.amount), maintenant }));
  let pareil = true, vu = 0;
  for (let h = 0; h <= 96; h += 1) { const m = W + h * H; const x = regle(Object.values(r.recentes), m), y = regle(v.data.payload.my_orders, m); if (x !== y) pareil = false; if (x !== '[]') vu++; }
  dit(pareil && vu > 0, 'W5 ventesSansPrix(résumé) = ventesSansPrix(liste entière), de 0 à 4 jours après l’écriture', `heures non vides : ${vu}`);
  console.log(`\n${ko ? '❌' : '✅'} ${n - ko}/${n}${MUT ? ` (mutation ${MUT})` : ''}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
