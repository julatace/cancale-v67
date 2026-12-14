#!/usr/bin/env node
// ══════════════════════════════════════════════════════════════════════════════
// AUDIT — LITIGE SANS RETOUR : L'ARGENT VERSÉ FAIT LA VENTE (11 déc. 2026)
// ══════════════════════════════════════════════════════════════════════════════
// Julien : un acheteur ouvre un litige, doit renvoyer le colis, ne le renvoie jamais ; au bout du délai Vinted VERSE
// l'argent. La vente doit redevenir finalisée : dans le Vendu, dans le Reçu (au jour du versement), dans le bénéfice ;
// ni « retour », ni « annulée », jamais remise en stock. Récit et mesures : docs/passation/2026-12-11-litige-sans-retour.md.
//
// EXÉCUTE la vraie règle : le miroir serveur `api/_lib/ventes-regle.js` (identique au jeton près à App.jsx, exigé par
// audit-bilan-semaine.cjs) et `src/retoursStock.js`. Les cas :
//   L1 litige, aucun retour, puis versement prouvé ⇒ vendue (Vendu), reçue (Reçu) À LA DATE DU VERSEMENT, mois du versement ;
//   L2 litige, puis retour constaté (remboursée, `failed`, non réclamée) ⇒ pas une vente, même avec une date en face ;
//   L3 litige encore ouvert (aucun versement) ⇒ ni reçue, ni finalisée (inchangée) ;
//   L4 finalisée, puis un état de litige relu en retard (liste « Retour initié » lue APRÈS le versement, détail 440) ⇒
//      la finalisation reste ; retours → stock ne la reprend pas ;
//   L5 une liste « en cours » (livrée) versée depuis ⇒ reçue ; L6 l'identité est le n° de transaction seul ;
//   L7 les écrans et le serveur passent par la règle (Ventes/Comptabilité, coque, Argent, bilan de la semaine).
// `--prouve` : chaque mutation de la règle doit faire passer l'audit au ROUGE.
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const lire = (p) => { try { return fs.readFileSync(path.join(R, p), 'utf8'); } catch (_) { return ''; } };

async function verifier(cheminRegle, cheminRetours, { muet = false } = {}) {
  let ok = 0, ko = 0;
  const dit = (c, m, d) => { if (c) ok += 1; else ko += 1; if (!muet || !c) console.log(`${c ? '✅' : '❌'} ${m}${!c && d ? ` — ${d}` : ''}`); };
  let V, Rt;
  try { V = await import(pathToFileURL(cheminRegle).href + '?t=' + Math.random()); } catch (e) { dit(false, 'la règle se charge', e.message); return { ok, ko, charge: false }; }
  try { Rt = await import(pathToFileURL(cheminRetours).href + '?t=' + Math.random()); } catch (e) { dit(false, 'retoursStock se charge', e.message); return { ok, ko }; }
  const auVers = typeof V.ventesAuVersement === 'function' ? V.ventesAuVersement : (l) => l;
  const acc = { vinted_user_id: '111', login: 'compte-a' };
  const vente = (tx, status, tus, extra = {}) => ({ transaction_id: tx, item_id: 9000 + tx, status, transaction_user_status: tus, date: '2026-11-05T12:16:42Z', price: { amount: '80.0', currency_code: 'EUR' }, title: 'Paire', _acc: acc, ...extra });
  const VERS = '2026-11-26T09:23:35.406Z';
  const faites = (ventes, versements) => V.ventesFaites({ vinted: ventes, lbc: [], ebay: [], vestiaire: [], versements });
  const decl = (ventes, versements) => V.ventesDeclarables({ vinted: ventes, lbc: [], ebay: [], vestiaire: [], versements });
  const aVendu = (r, tx) => r.lignes.some((l) => l.tx === String(tx));
  const ligneRecu = (r, tx) => r.lignes.find((l) => l.id === 'vinted:' + tx);

  // L1 — litige, aucun retour, versé
  {
    const v = [vente(1, 'Retour initié', 'waiting')];
    const f = faites(v, { 1: VERS }), d = decl(v, { 1: VERS });
    dit(aVendu(f, 1), 'L1 litige puis versement : dans le VENDU');
    const l = ligneRecu(d, 1);
    dit(!!l && l.ts === Date.parse(VERS), 'L1 dans le REÇU, daté au jour du VERSEMENT', l ? new Date(l.ts).toISOString() : 'absente');
    dit(!!l && l.ym === '2026-11' && l.eur === 80, 'L1 mois du versement et montant de la vente', l && `${l.ym} ${l.eur}`);
    const o = auVers(v, { 1: VERS })[0];
    dit(V.classifyOrderStatus(o.status) === 'completed' && V.venteFinalisee(o), 'L1 la vente est « finalisée » (plus « retour »)', o.status);
    dit(o._statutListe === 'Retour initié' && o._finaliseeAuVersement === VERS, 'L1 la ligne garde ce que disait la liste et la date du versement');
    dit(Rt.etapeRetourVinted(o, { s: 230, ss: '' }) === null && Rt.etapeRetourVinted(o, { s: 440, ss: '' }) === null, 'L1 retours → stock : rien ne revient (pas de remise en stock)');
    const s = vente(2, 'Transaction suspendue - en attente de vérification.', null);
    dit(aVendu(faites([s], { 2: VERS }), 2) && !!ligneRecu(decl([s], { 2: VERS }), 2), 'L1 une suspension levée par le versement : vendue et reçue');
  }
  // L2 — retour constaté : jamais levé
  {
    const cas = [['Remboursement effectué', 'failed'], ['Remboursement effectué', null], ['Not sent. Buyer refunded.', 'waiting'], ['Canceled. Refund processed.', 'failed'], ['Commande non réclamée - Retournée à l\'expéditeur.rice', 'waiting'], ['Commande expédiée et en cours d\'acheminement !', 'failed'], ['Commande annulée - article indisponible', 'waiting'], ['Le paiement a échoué', null]];
    cas.forEach(([st, tus], i) => {
      const tx = 20 + i, v = [vente(tx, st, tus)], vs = { [tx]: VERS };
      dit(aVendu(faites(v, vs), tx) === aVendu(faites(v, {}), tx) && !ligneRecu(decl(v, vs), tx) && auVers(v, vs)[0] === v[0], `L2 retour constaté « ${st} » (${tus}) : jamais levé — ni reçu, Vendu inchangé, même avec un versement en face`);
      if (V.classifyOrderStatus(st) === 'cancelled') dit(!aVendu(faites(v, vs), tx), `L2 « ${st} » : hors du Vendu`);
    });
    const r = vente(30, 'Remboursement effectué', 'failed');
    const e = Rt.etapeRetourVinted(auVers([r], { 30: VERS })[0], { s: 440, ss: '' });
    dit(e && e.etape === 'rembourse', 'L2 le retour remboursé reste un retour (retours → stock)', JSON.stringify(e));
  }
  // L3 — litige ouvert : rien ne change
  {
    const v = [vente(40, 'Retour initié', 'waiting')];
    for (const vs of [{}, { 40: '' }, { 40: null }, { 40: 'pas su' }, { 41: VERS }, null, undefined]) {
      dit(!ligneRecu(decl(v, vs || {}), 40) && !aVendu(faites(v, vs || undefined), 40) && auVers(v, vs)[0] === v[0], `L3 litige ouvert, versements ${JSON.stringify(vs)} : ni reçue ni finalisée, inchangée`);
    }
    const e = Rt.etapeRetourVinted(v[0], { s: 440, ss: '' });
    dit(e && e.etape === 'initie', 'L3 le litige ouvert reste suivi comme retour initié (jamais remis en stock seul)', JSON.stringify(e));
  }
  // L4 — finalisée puis état de litige relu en retard
  {
    const fin = vente(50, "Commande finalisée - l'acheteur a validé la commande", 'completed');
    const d = decl([fin], { 50: VERS });
    dit(!!ligneRecu(d, 50) && aVendu(faites([fin], { 50: VERS }), 50), 'L4 la finalisation lue reste (Vendu, Reçu)');
    dit(Rt.etapeRetourVinted(fin, { s: 440, ss: '' }) === null, 'L4 un détail 440 relu en retard ne la fait pas revenir');
    const tard = vente(51, 'Retour initié', 'waiting', { _lueA: '2026-11-27T08:00:00Z' });
    dit(!!ligneRecu(decl([tard], { 51: VERS }), 51) && aVendu(faites([tard], { 51: VERS }), 51), 'L4 une liste « Retour initié » lue APRÈS le versement ne défait pas la finalisation');
  }
  // L5 — liste « en cours » versée depuis
  {
    const v = [vente(60, 'Commande livrée ! ', 'waiting')];
    dit(!!ligneRecu(decl(v, { 60: VERS }), 60), 'L5 une vente « livrée » sur une liste figée, versée depuis : reçue au versement');
    dit(!ligneRecu(decl(v, {}), 60) && aVendu(faites(v, {}), 60), 'L5 sans versement : vendue, pas encore reçue');
  }
  // L6 — identité
  {
    const a = vente(70, 'Retour initié', 'waiting', { title: 'Même titre' }), b = vente(71, 'Retour initié', 'waiting', { title: 'Même titre' });
    const out = auVers([a, b], { 70: VERS });
    dit(V.classifyOrderStatus(out[0].status) === 'completed' && out[1] === b, 'L6 deux ventes au même titre : seule celle dont le n° est versé change');
    const sansTx = { ...vente(72, 'Retour initié', 'waiting'), transaction_id: null, id: null };
    dit(auVers([sansTx], { 72: VERS })[0] === sansTx, 'L6 une vente sans n° de transaction ne change jamais');
    const em = vente(74, 'Vendue — vue par e-mail, pas encore relue sur Vinted', null, { _venteEmail: true });
    dit(auVers([em], { 74: VERS })[0] === em && !ligneRecu(decl([em], { 74: VERS }), 74), 'L6 une vente vue par e-mail seulement reste hors du CA déclaré (décision du 6 nov.)');
    const vs = [vente(73, 'Commande livrée !', 'waiting')];
    dit(auVers(vs, {}) === vs, 'L6 rien de versé ⇒ le même tableau (aucun rendu de plus)');
  }
  return { ok, ko, charge: true };
}

function verifierBranchements(dit) {
  const app = lire('src/App.jsx'), cpt = lire('src/ecrans/Comptabilite.jsx'), compta = lire('src/ecrans/Compta.jsx'), bs = lire('api/_lib/bilan-semaine.js');
  const sc = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
  dit(/const vinted = ventesAuVersement\(vintedListe, versements\);[\s\S]{0,200}const lignes = \[\], aDater/.test(sc(app)), 'L7 `ventesDeclarables` passe par la règle');
  dit(/const vinted = ventesAuVersement\(vintedListe, versements\);[\s\S]{0,80}const lignes = \[\], vus/.test(sc(app)), 'L7 `ventesFaites` passe par la règle');
  dit(/const sales = useMemo\(\(\) => \{\s*const items = ventesAuVersement\(salesBrut && salesBrut\.items, versements\)/.test(sc(cpt)), 'L7 Ventes / Colis / Argent / bénéfice / retours (Comptabilite) lisent les ventes PASSÉES par la règle');
  dit(/ventesFaites\(\{ vinted: ventesListe[^\n]*versements: versements/.test(sc(cpt)), 'L7 VENDU de Comptabilité reçoit les versements');
  dit(/ventesFaites\(\{ vinted: ventesCoqueEmail[^\n]*versements: versementsCoque/.test(sc(app)), 'L7 VENDU de la coque (Ma journée, widget) reçoit les versements');
  dit(/ventesFaites\(\{ vinted: ventesVendu[^\n]*versements: versements/.test(sc(compta)), 'L7 VENDU d’Argent reçoit les versements');
  dit(/ventesFaites\(\{[^\n]*versements: e\.versements/.test(sc(bs)), 'L7 VENDU du bilan de la semaine (serveur) reçoit les versements');
}

const MUTATIONS = [
  ['retour constaté levé', (s) => s.replace("if (String(o.transaction_user_status || '') === 'failed') return false;", '').replace('return !ETAT_VENTE_DEFINITIF.test(String(o.status || \'\'));', 'return true;')],
  ['remboursée levée', (s) => s.replace('rembours|refund|', '')],
  ['failed levé', (s) => s.replace("if (String(o.transaction_user_status || '') === 'failed') return false;", '')],
  ['date pas vérifiée', (s) => s.replace("if (typeof versement !== 'string' || !/^\\d{4}-\\d{2}-\\d{2}/.test(versement) || isNaN(Date.parse(versement))) return false;", 'if (!versement) return false;')],
  ['Vendu sans la règle', (s) => s.replace(/const vinted = ventesAuVersement\(vintedListe, versements\);\n(\s*const lignes = \[\], vus)/, 'const vinted = vintedListe;\n$1')],
  ['Reçu sans la règle', (s) => s.replace(/const vinted = ventesAuVersement\(vintedListe, versements\);\n(\s*const lignes = \[\], aDater)/, 'const vinted = vintedListe;\n$1')],
  ['identité par titre', (s) => s.replace("const v = versements[String(tx)];", "const v = versements[String(tx)] || Object.values(versements)[0];")],
  ['vente e-mail levée', (s) => s.replace('  if (o._venteEmail) return false;\n', '')],
  ['statut sans « finalisée »', (s) => s.replace("const STATUT_FINALISEE_VERSEMENT = 'Commande finalisée - argent versé';", "const STATUT_FINALISEE_VERSEMENT = 'Argent versé';")],
];

(async () => {
  const regle = path.join(R, 'api/_lib/ventes-regle.js'), retours = path.join(R, 'src/retoursStock.js');
  if (process.argv.includes('--prouve')) {
    // Le mutant est écrit À CÔTÉ du miroir (ses imports relatifs restent justes), puis effacé quoi qu'il arrive.
    const src = fs.readFileSync(regle, 'utf8');
    const mutant = path.join(path.dirname(regle), `_mutant-litige-${process.pid}.js`);
    let attrapees = 0;
    try {
      for (const [nom, m] of MUTATIONS) {
        const mut = m(src);
        if (mut === src) { console.log(`❌ mutation « ${nom} » ne s'applique pas (le texte a changé)`); continue; }
        fs.writeFileSync(mutant, mut);
        const r = await verifier(mutant, retours, { muet: true, mutant: true });
        if (r.ko > 0 && r.charge) attrapees += 1;
        console.log(`${r.ko > 0 && r.charge ? '✅' : '❌'} mutation « ${nom} » ${r.ko > 0 && r.charge ? `attrapée (${r.ko} rouge${r.ko > 1 ? 's' : ''})` : 'PAS attrapée'}`);
      }
    } finally { try { fs.unlinkSync(mutant); } catch (_) {} }
    console.log(`\n${attrapees}/${MUTATIONS.length} mutations attrapées`);
    process.exit(attrapees === MUTATIONS.length ? 0 : 1);
  }
  const r = await verifier(regle, retours);
  let ok = r.ok, ko = r.ko;
  verifierBranchements((c, m, d) => { if (c) ok += 1; else ko += 1; console.log(`${c ? '✅' : '❌'} ${m}${!c && d ? ` — ${d}` : ''}`); });
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
