// (20 déc., bancs-prix-20-25) LES PRIX DES OFFRES, LUS DE LA SOURCE UNIQUE — jamais recopiés dans un banc.
// La source : api/_lib/plan-offres.js (`PRIX_SOLO_CENTIMES`, `PRIX_PRO_CENTIMES`) et api/_lib/plan-regle.js
// (`MOIS_PAYES_ANNUEL`). Ces fichiers sont des modules ES : on lit leur TEXTE (un banc .cjs ne peut pas les
// importer de façon synchrone) et on refuse de deviner — une constante introuvable arrête le banc.
// Les textes suivent la forme écrite par le serveur (api/compte.js) : « 20,00 € / mois », « 200,00 € / an ».
'use strict';
const fs = require('fs');
const path = require('path');

const racine = path.join(__dirname, '..', '..');
const lire = (f) => fs.readFileSync(path.join(racine, f), 'utf8');
const constante = (texte, nom, f) => {
  const m = new RegExp(`export const ${nom}\\s*=\\s*(\\d+)\\s*;`).exec(texte);
  if (!m) throw new Error(`_prix-offres : ${nom} introuvable dans ${f}`);
  return Number(m[1]);
};

const offres = lire('api/_lib/plan-offres.js');
const regle = lire('api/_lib/plan-regle.js');
const EXTENSION_CENTIMES = constante(offres, 'PRIX_EXTENSION_CENTIMES', 'api/_lib/plan-offres.js');   // (21 déc.) l'offre Extension
const SOLO_CENTIMES = constante(offres, 'PRIX_SOLO_CENTIMES', 'api/_lib/plan-offres.js');
const PRO_CENTIMES = constante(offres, 'PRIX_PRO_CENTIMES', 'api/_lib/plan-offres.js');
const MOIS_PAYES_ANNUEL = constante(regle, 'MOIS_PAYES_ANNUEL', 'api/_lib/plan-regle.js');

// 2000 ⇒ « 20,00 » (deux décimales, virgule, comme le serveur).
const virgule = (c) => `${Math.floor(c / 100)},${String(c % 100).padStart(2, '0')}`;
// 2000 ⇒ « 20(?:,00)? » : un motif qui accepte « 20 € » et « 20,00 € » (la page d'accueil écrit l'un ou l'autre).
const motif = (c) => (c % 100 === 0 ? `${c / 100}(?:,00)?` : virgule(c).replace(',', '\\,'));
// 2000 ⇒ « €20.00 » (anglais).
const anglais = (c) => `€${Math.floor(c / 100)}.${String(c % 100).padStart(2, '0')}`;

const fabrique = (centimes, intervalle) => ({
  centimes,
  montant: centimes / 100,
  virgule: virgule(centimes),
  motif: motif(centimes),
  anglais: anglais(centimes),
  texte: `${virgule(centimes)} € / ${intervalle === 'year' ? 'an' : 'mois'}`,
  prix: { montant: centimes / 100, devise: 'eur', intervalle },
});

const EXTENSION = fabrique(EXTENSION_CENTIMES, 'month');
const SOLO = fabrique(SOLO_CENTIMES, 'month');
const PRO = fabrique(PRO_CENTIMES, 'month');
const SOLO_AN = fabrique(SOLO_CENTIMES * MOIS_PAYES_ANNUEL, 'year');
const PRO_AN = fabrique(PRO_CENTIMES * MOIS_PAYES_ANNUEL, 'year');
const MOIS_OFFERTS = 12 - MOIS_PAYES_ANNUEL;

module.exports = { EXTENSION, SOLO, PRO, SOLO_AN, PRO_AN, MOIS_OFFERTS, MOIS_PAYES_ANNUEL, virgule, motif, anglais };
