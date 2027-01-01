#!/usr/bin/env node
'use strict';
// 1er janv. 2027 — LE RÉSUMÉ DU PAQUET (chrome://extensions, fiche de la boutique) ne nomme que les sites OUVERTS
// (`PLATEFORMES_POUR_TOUS`, api/_lib/plateformes-ouvertes.js) et les nomme tous, dans les 5 langues ; 132 caractères au plus.
const fs = require('fs'), path = require('path'), R = path.resolve(__dirname, '..');
const { PLATEFORMES_POUR_TOUS: OUVERTES } = require(path.join(R, 'api/_lib/plateformes-ouvertes.js'));
const SITES = { vinted: /vinted/i, ebay: /ebay/i, leboncoin: /le ?bon ?coin/i, vestiaire: /vestiaire/i };
let ok = 0, ko = 0; const dit = (b, q, d) => { b ? ok++ : ko++; console.log((b ? '✅ ' : '❌ ') + q + (b || !d ? '' : ' — ' + d)); };
dit(Array.isArray(OUVERTES) && OUVERTES.length > 0 && OUVERTES.every((p) => SITES[p]), 'chaque site ouvert est connu de ce contrôle', JSON.stringify(OUVERTES));
const M = JSON.parse(fs.readFileSync(path.join(R, 'vinted-sync-extension/manifest.json'), 'utf8'));
dit(M.description === '__MSG_description__', 'le manifeste prend son résumé dans _locales', M.description);
const D = path.join(R, 'vinted-sync-extension/_locales'), L = fs.readdirSync(D).sort();
dit(['de', 'en', 'es', 'fr', 'it'].every((l) => L.includes(l)), 'les 5 langues sont là', L.join(', '));
for (const l of L) {
  const m = JSON.parse(fs.readFileSync(path.join(D, l, 'messages.json'), 'utf8')), t = Object.values(m).map((x) => x.message).join(' · '), r = m.description.message;
  const trop = Object.keys(SITES).filter((p) => !OUVERTES.includes(p) && SITES[p].test(t)), manque = OUVERTES.filter((p) => !SITES[p].test(r));
  dit(!trop.length && !manque.length && r.length <= 132, `${l} : le résumé nomme les sites ouverts, aucun autre (${r.length} caractères)`, `en trop : ${trop} · manque : ${manque} · « ${r} »`);
}
console.log(`\n${ko ? '❌' : '✅'} audit-resume-plateformes : ${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
