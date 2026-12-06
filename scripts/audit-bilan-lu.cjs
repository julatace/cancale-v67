#!/usr/bin/env node
// ── audit-bilan-lu — LE BILAN DE LA SEMAINE DIT VRAI SUR CE QUI MANQUE (1er déc., bug-bilan-lu) ──
// Mesuré au journal des notifications (lecture seule, 1er déc.) : le bilan du dimanche 29 nov. disait
// « Vendu : au moins aucune vente — sans <compte> (lu samedi), <compte> (lu samedi)… » alors que la dernière
// lecture des ventes de ces comptes datait du samedi 21 et du lundi 23 (8 jours) — « samedi » se lisait « hier » ;
// et « au moins aucune vente » est la phrase que §5 interdit (« au moins 0 » ne se dit jamais).
// Exécute la VRAIE règle (api/_lib/bilan-semaine.js : calculerBilan + texteBilan), données inventées.
//   B1 une lecture de 8 jours ⇒ « lu le 21 nov. » (jamais le seul jour de la semaine) ;
//   B2 une lecture d'hier ⇒ le jour de la semaine (« lu samedi »), comme avant ;
//   B3 vendu partiel nul ⇒ « Vendu : — il manque … », jamais « au moins aucune vente » ;
//   B4 reçu partiel nul ⇒ « Reçu : — », jamais « au moins 0 € » ; B5 un partiel NON nul garde « au moins ».
'use strict';
const path = require('path');
const R = path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? ' — ' + d : '')); } };
(async () => {
  const B = await import('file://' + path.join(R, 'api/_lib/bilan-semaine.js'));
  const maintenant = Date.parse('2026-11-29T18:20:00Z');               // dimanche soir
  const sem = B.semaineCourante(maintenant);
  const base = (cap) => ({ ...sem, maintenant, comptes: [{ uid: '901', login: 'compte_banc' }], commandes: { 901: { orders: [], cap } },
    masquesTx: new Set(), masquesComptes: new Set(), panneau: {}, lbc: [], ebay: [], vestiaire: [], versements: {} });
  const vieux = B.calculerBilan(base('2026-11-21T12:53:45.000Z'));     // samedi 21 nov. : 8 jours
  const m1 = (vieux.vendu.manque || []).join(' | ');
  dit(/compte_banc \(lu le 21 nov\.\)/.test(m1) && !/samedi/.test(m1), 'B1 lecture de 8 jours ⇒ « lu le 21 nov. »', m1);
  const hier = B.calculerBilan(base('2026-11-28T10:00:00.000Z'));      // samedi 28 nov. : la veille
  const m2 = (hier.vendu.manque || []).join(' | ');
  dit(/compte_banc \(lu samedi\)/.test(m2), 'B2 lecture d’hier ⇒ « lu samedi »', m2);
  const t = B.texteBilan(vieux, sem).corps;
  dit(!/au moins aucune/i.test(t) && /Vendu : — il manque compte_banc \(lu le 21 nov\.\)/.test(t), 'B3 vendu partiel nul ⇒ « Vendu : — il manque … »', t.split('\n')[0]);
  const t2 = B.texteBilan({ vendu: { etat: 'partiel', n: 0, eur: 0, manque: ['x'] }, recu: { etat: 'partiel', eur: 0, manque: ['x'] }, colis: { etat: 'pas-su' }, dorment: { etat: 'pas-su' } }, sem).corps;
  dit(!/au moins 0/i.test(t2) && /Reçu : —/.test(t2), 'B4 reçu partiel nul ⇒ « Reçu : — »', t2.split('\n')[1]);
  const t3 = B.texteBilan({ vendu: { etat: 'partiel', n: 2, eur: 90, manque: ['x'] }, recu: { etat: 'partiel', eur: 40, manque: ['x'] }, colis: { etat: 'pas-su' }, dorment: { etat: 'pas-su' } }, sem).corps;
  dit(/Vendu : au moins 2 ventes · 90 €/.test(t3) && /Reçu : au moins 40 €/.test(t3), 'B5 un partiel non nul garde « au moins »', t3.split('\n').slice(0, 2).join(' / '));
  console.log(`\n${ko ? '❌' : '✅'} audit-bilan-lu : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
