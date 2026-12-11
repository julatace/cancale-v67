#!/usr/bin/env node
// ══ AUDIT : LE STATUT D'UNE COMMANDE VINTED SE LIT DANS TOUTES LES LANGUES (11 déc., urgence ventes) ═════════════════
// Mesuré le 11 déc. (lecture seule) : la nouvelle liste des commandes rend « Order completed successfully. The buyer
// accepted the item. », « Canceled. Refund processed. », « Not sent. Buyer refunded. », « Auto-refund completed. »,
// « Shipping label sent to seller. »… Les règles de texte de VRM (finalisée, remboursée, à poster, au relais) lisaient
// le français seulement. La règle : src/statutVinted.js `statutFr`, copiée dans l'extension.
// Ce que l'audit EXÉCUTE (les vraies fonctions, pas leur texte) :
//   L1 chaque état d'une vente, écrit en français, anglais, espagnol, italien et allemand, donne LE MÊME résultat aux
//      règles de l'app (`classifyOrderStatus`, `aExpedier`, `needsBordereau`, `isAtRelayStatus`, `PAS_UNE_VENTE`) que la
//      phrase française de Vinted ;
//   L2 les phrases anglaises MESURÉES en base (forme réelle, aucune donnée réelle) : finalisée = completed, remboursée
//      / annulée = cancelled, « Shipping label sent to seller » = à poster ;
//   L3 un texte inconnu ou déjà français est rendu TEL QUEL (rien deviné) ;
//   L4 le bloc `<statut-vinted-regle>` de l'extension est la copie AU CARACTÈRE PRÈS de celui de src/statutVinted.js,
//      et l'extension l'applique à chaque commande rangée (`commandeDeLaNouvelleListe`) ;
//   L5 l'app l'applique aux commandes lues (`ligneCommandes`, `fetchHarvestOrders`) et dans ses règles ; le widget et
//      les rappels aussi ;
//   M  MUTATION : sans la table (statutFr = identité), L1/L2 deviennent rouges.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const racine = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(racine, f), 'utf8');
let ko = 0;
const ok = (c, m) => { if (!c) { ko++; console.log('  ✗ ' + m); } };

const SRC = lire('src/statutVinted.js');
const bloc = (t) => { const a = t.indexOf('// <statut-vinted-regle>'), b = t.indexOf('// </statut-vinted-regle>'); return a >= 0 && b > a ? t.slice(a, b + '// </statut-vinted-regle>'.length) : null; };

// Les règles de l'app, prises dans src/App.jsx telles quelles (texte des fonctions), exécutées avec `statutFr`.
const APP = lire('src/App.jsx');
const extraire = (nom) => {
  const re = new RegExp('^const ' + nom + ' = ', 'm'); const m = re.exec(APP); if (!m) throw new Error('absente : ' + nom);
  const fin = APP.indexOf('\n', m.index), ligne = APP.slice(m.index, fin);
  // Une ligne entière qui se ferme (expression rationnelle, fonction d'une ligne) : elle seule.
  if (/;\s*(?:\/\/.*)?$/.test(ligne) && !/=>\s*\{\s*$/.test(ligne)) return ligne;
  // Sinon le corps entre accolades, du premier « { » à son « }; ».
  let j = APP.indexOf('{', m.index), prof = 0;
  for (; j < APP.length; j++) { if (APP[j] === '{') prof++; else if (APP[j] === '}') { prof--; if (prof === 0) break; } }
  return APP.slice(m.index, j + 1) + ';';
};
function regles(statutFr) {
  const code = [
    extraire('PAS_UN_ENVOI'), extraire('COLIS_DEJA_BOUGE'), "const tusDe = (o) => String((o && o.transaction_user_status) || '').toLowerCase();",
    extraire('isAwaitingShipStatus'), extraire('needsBordereau'), extraire('classifyOrderStatus'), extraire('isAtRelayStatus'),
    'const txnBloqueEnvoi = () => false; const txnPartiPlusFrais = () => false;', extraire('aExpedier'),
    'module.exports = { classifyOrderStatus, aExpedier, needsBordereau, isAtRelayStatus };',
  ].join('\n');
  const ctx = { module: { exports: {} }, statutFr };
  vm.runInNewContext(code, ctx);
  return ctx.module.exports;
}
function chargerStatutFr(texte) {
  const ctx = { module: { exports: {} } };
  vm.runInNewContext(texte.replace(/^export\s+\{[^}]*\};?\s*$/m, '') + '\nmodule.exports = { statutFr, commandeStatutFr, commandesStatutFr };', ctx);
  return ctx.module.exports;
}
const mutation = process.argv.includes('--mutation');
const S = chargerStatutFr(SRC);
const statutFr = mutation ? (s) => s : S.statutFr;
const R = regles(statutFr);
const PAS_UNE_VENTE = new RegExp(/^const PAS_UNE_VENTE = \/(.+)\/i;$/m.exec(APP)[1], 'i');

// Chaque état : la phrase française de Vinted, puis les autres langues ; `tus` = le champ machine porté par la ligne.
const ETATS = [
  { nom: 'finalisée', tus: 'completed', fr: "Commande finalisée - l'acheteur a validé la commande",
    autres: ['Order completed successfully. The buyer accepted the item.', 'Pedido completado. El comprador ha aceptado el artículo.', "Ordine completato. L'acquirente ha accettato l'articolo.", 'Bestellung abgeschlossen. Der Käufer hat den Artikel akzeptiert.'] },
  { nom: 'remboursée', tus: 'failed', fr: 'Remboursement effectué',
    autres: ['Not sent. Buyer refunded.', 'Auto-refund completed.', 'No enviado. Reembolso al comprador.', "Non spedito. L'acquirente è stato rimborsato.", 'Nicht versendet. Käufer erstattet.'] },
  { nom: 'annulée', tus: 'failed', fr: 'Commande annulée - remboursement effectué',
    autres: ['Canceled. Refund processed.', 'Cancelado. Reembolso procesado.', 'Annullato. Rimborso elaborato.', 'Storniert. Erstattung bearbeitet.'] },
  { nom: 'bordereau', tus: 'needs_action', fr: 'Bordereau envoyé au vendeur',
    autres: ['Shipping label sent to seller.', 'Etiqueta de envío enviada al vendedor.', 'Etichetta di spedizione inviata al venditore.', 'Versandetikett an den Verkäufer gesendet.'] },
  { nom: 'payée', tus: '', fr: 'Le paiement a été validé',
    autres: ['Payment successful.', 'Pago realizado.', 'Pagamento riuscito.', 'Zahlung erfolgreich.'] },
  { nom: 'expédiée', tus: 'waiting', fr: "Commande expédiée et en cours d'acheminement !",
    autres: ['Order shipped and on its way!', 'Pedido enviado y en camino.', 'Ordine spedito e in viaggio!', 'Bestellung versendet und unterwegs!'] },
  { nom: 'au relais', tus: 'waiting', fr: 'Le colis est prêt à être retiré au point relais',
    autres: ['The order is ready for pick-up at the post office/pick-up point.', 'El pedido está listo para recoger en el punto de recogida.', 'Il pacco è pronto per il ritiro al punto di ritiro.', 'Das Paket ist abholbereit an der Abholstelle.'] },
  { nom: 'livrée', tus: 'waiting', fr: 'Commande livrée !',
    autres: ['Package delivered.', 'Paquete entregado.', 'Pacco consegnato.', 'Paket zugestellt.'] },
  { nom: 'retour', tus: 'waiting', fr: 'Retour initié',
    autres: ['Return initiated.', 'Devolución iniciada.', 'Reso avviato.', 'Rücksendung eingeleitet.'] },
  { nom: 'suspendue', tus: '', fr: 'Transaction suspendue - en attente de vérification.',
    autres: ['Transaction suspended - pending verification.', 'Transacción suspendida.', 'Transazione sospesa.', 'Transaktion ausgesetzt.'] },
  { nom: 'paiement échoué', tus: '', fr: 'Le paiement a échoué',
    autres: ['Payment failed.', 'Pago fallido.', 'Pagamento non riuscito.', 'Zahlung fehlgeschlagen.'] },
];
const sortie = (s, tus) => {
  const o = { transaction_id: 1, status: s, ...(tus ? { transaction_user_status: tus } : {}) };
  const sansTus = { transaction_id: 1, status: s };
  return JSON.stringify([R.classifyOrderStatus(s), R.aExpedier(o), R.aExpedier(sansTus), R.needsBordereau(s), R.isAtRelayStatus(statutFr(s)), PAS_UNE_VENTE.test(statutFr(s))]);
};
console.log('L1 — chaque état dans cinq langues donne le résultat de la phrase française');
for (const e of ETATS) {
  const ref = sortie(e.fr, e.tus);
  for (const t of e.autres) ok(sortie(t, e.tus) === ref, `${e.nom} : « ${t} » ⇒ ${sortie(t, e.tus)} ≠ ${ref} (français)`);
}
console.log('L2 — les phrases anglaises mesurées en base');
ok(R.classifyOrderStatus('Order completed successfully. The buyer accepted the item.') === 'completed', 'finalisée (anglais) ≠ completed');
ok(R.classifyOrderStatus('Order completed!') === 'completed', '« Order completed! » ≠ completed');
for (const t of ['Canceled. Refund processed.', 'Not sent. Buyer refunded.', 'Auto-refund completed.']) ok(R.classifyOrderStatus(t) === 'cancelled', `« ${t} » ≠ cancelled (comptée comme vendue)`);
ok(R.aExpedier({ transaction_id: 1, status: 'Shipping label sent to seller.' }) === true, '« Shipping label sent to seller » sans champ machine : pas à poster');
ok(R.aExpedier({ transaction_id: 1, status: 'Order shipped and on its way!' }) === false, '« Order shipped » sans champ machine : à poster');
ok(R.isAtRelayStatus(statutFr('The order is ready for pick-up at the post office/pick-up point.')) === true, '« ready for pick-up » : pas au relais');
console.log('L3 — rien deviné');
ok(S.statutFr('Commande finalisée - l\'acheteur a validé la commande') === "Commande finalisée - l'acheteur a validé la commande", 'un texte français changé');
ok(S.statutFr('Zzz quelque chose') === 'Zzz quelque chose', 'un texte inconnu changé');
ok(S.statutFr('') === '' && S.statutFr(null) === null, 'vide / null changé');
{ const o = { transaction_id: 2, status: 'Package delivered.' }; const n = S.commandeStatutFr(o); ok(n !== o && n.statut_lu === 'Package delivered.' && n.status === 'Commande livrée !' && o.status === 'Package delivered.', 'commandeStatutFr : texte lu perdu ou objet lu modifié'); }
{ const l = [{ status: 'Commande livrée !' }]; ok(S.commandesStatutFr(l) === l, 'liste déjà française : pas le même objet'); }
console.log('L4 — l\'extension porte la même règle et l\'applique');
const BG = lire('vinted-sync-extension/background.js');
ok(bloc(SRC) && bloc(BG) === bloc(SRC), 'le bloc <statut-vinted-regle> de background.js diffère de src/statutVinted.js');
ok(/const o = \{ transaction_id: tx, status: statutFr\(el\.status\) \};/.test(BG), 'commandeDeLaNouvelleListe ne ramène pas le statut au français');
console.log('L5 — l\'app, le widget et les rappels l\'appliquent');
ok(/data\.payload = payloadStatutFr\(r\.payload\)/.test(APP), 'ligneCommandes ne ramène pas les statuts au français');
ok(/return payloadStatutFr\(r\.data\?\.payload\)/.test(APP), 'fetchHarvestOrders ne ramène pas les statuts au français');
ok(/const s = \(typeof statutFr === 'function' \? statutFr\(status \|\| ''\)/.test(APP), 'classifyOrderStatus ne lit pas statutFr');
ok(/commandesStatutFr\(row\.my_orders\)/.test(lire('api/widget.js')), 'api/widget.js lit les statuts bruts');
ok((lire('api/ship-reminders.js').match(/commandesStatutFr\(l\.orders\)/g) || []).length >= 3, 'api/ship-reminders.js lit les statuts bruts');

if (mutation) { console.log(ko ? `MUTATION rouge comme attendu (${ko})` : 'MUTATION : ✗ restée verte — l\'audit ne prouve rien'); process.exit(ko ? 0 : 1); }
console.log(ko ? `\n✗ ${ko} écart(s)` : '\n✓ audit-statuts-langues : vert');
process.exit(ko ? 1 : 0);
