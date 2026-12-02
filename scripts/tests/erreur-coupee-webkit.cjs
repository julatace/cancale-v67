// Le classement des « erreurs » WebKit du banc toucher-webkit (1er déc.) : une lecture coupée PAR LA NAVIGATION DU BANC
// n'est pas une erreur de l'app ; tout le reste en est une. Sans navigateur (la règle seule, scripts/bancs/_erreur-coupee.cjs).
'use strict';
const assert = require('assert/strict');
const path = require('path');
const { chargementCoupeParLeBanc: c, APRES_NAV_MS } = require(path.join(__dirname, '..', 'bancs', '_erreur-coupee.cjs'));
const CORS = 'Fetch API cannot load http://localhost:4000/version-app.json due to access control checks.';
const ARRETE = 'Context is stopped';
const cas = [
  // [message, état, coupé par le banc ?, pourquoi]
  [ARRETE, { navBanc: true }, true, 'contexte arrêté PENDANT le goto du banc'],
  [ARRETE, { navBanc: false, depuisFinNav: 400 }, true, 'contexte arrêté rendu 0,4 s après la fin du goto du banc'],
  [ARRETE, { navBanc: false, depuisFinNav: APRES_NAV_MS + 1 }, false, 'contexte arrêté loin de toute navigation du banc : faute'],
  [ARRETE, {}, false, 'contexte arrêté sans aucune navigation du banc : faute'],
  ['InvalidStateError: Context is stopped', { navBanc: true }, true, 'même message, préfixe du type'],
  [CORS, { navBanc: true }, true, 'lecture coupée par le goto (30 nov.)'],
  [CORS, { navBanc: false, depuisFinNav: 100 }, false, 'refus CORS hors du goto : faute (règle du 30 nov. inchangée)'],
  ['TypeError: undefined is not an object (evaluating \'a.b\')', { navBanc: true }, false, 'une vraie erreur pendant le goto reste une faute'],
  ['Context is stopped, but something else broke', { navBanc: true }, false, 'un message qui ne fait que COMMENCER pareil reste une faute'],
];
let ko = 0;
for (const [m, e, attendu, pourquoi] of cas) {
  const r = c(m, e);
  if (r !== attendu) { ko++; console.error(`❌ ${pourquoi} — rendu ${r}, attendu ${attendu}`); } else console.log(`✅ ${pourquoi}`);
}
assert.equal(ko, 0, `${ko} classement(s) faux`);
console.log('OK : chargements coupés par le banc écartés, toute autre erreur gardée.');
