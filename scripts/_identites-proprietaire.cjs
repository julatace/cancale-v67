// scripts/_identites-proprietaire.cjs — (12 déc., nettoyage des données personnelles)
// Les audits qui interdisent les identifiants du propriétaire de l'installation (pseudos,
// adresses, identifiant de compte) ne les écrivent plus en clair : ils comparent une
// EMPREINTE (sha-256 tronquée, préfixe fixe) de chaque mot du texte lu. Le dépôt est public ;
// la règle reste la même, la liste ne s'y lit plus.
'use strict';
const crypto = require('crypto');
const empreinte = (mot) => crypto.createHash('sha256').update('vrm-identite|' + String(mot || '').toLowerCase()).digest('hex').slice(0, 24);
const EMPREINTES = new Set(['1a51dfe74e284b0b422eb84b', '3d4834056d10dd092c55c6bb', '4dc2db06c708abf305f43a17', '50a36a0514d5c96b69c7e9b7', '657eeacb94221fb94057570b', '767b471d9773701334d8f998', '8044adf26037dd3069d47a2a', '81ff1d0d2061bdfa0723cb8b', '8545fb7d876efb6ed2750a25', '9b74e8d22b2e060a6560830c', 'a0b810e53f042498988531fa', 'a5ff973e2a126bbe46de1052', 'b128c8ce6454fb4971c9b29d', 'c699baee4522ac13e83c86a6', 'ce6cf662fb94a8ef2d8acd16', 'd60cbba799b923b11ff0b856', 'd965197fdc85335cd93edb7a', 'dc16b8afe15eee16aa0f3747', 'e808faeeaaf62a4c9149b78a', 'ec1f686b948afe4bd33da7dd', 'edd68fe551b16a92f4ff3a36', 'f20e9def448ff2a3ee9dcee5', 'f47d4063ae49c87683a40cc8', 'fac35e428faf3a0018d77977']);
// L'adresse de CONTACT publique de VRM (décision de Julien du 31 oct. : pages légales,
// CGV, point de contact DSA) — la seule permise, là où elle est publiée.
const EMPREINTE_CONTACT = 'fac35e428faf3a0018d77977';
// Les mots d'un texte, et pour une adresse e-mail sa partie locale (avec et sans « +étiquette »).
const mots = (texte) => {
  const out = new Set();
  for (const m of String(texte || '').toLowerCase().match(/[a-z0-9._+@-]+/g) || []) {
    const t = m.replace(/^[._-]+|[._-]+$/g, '');
    if (!t) continue;
    out.add(t);
    const at = t.indexOf('@');
    if (at > 0) { const local = t.slice(0, at); out.add(local); out.add(local.split('+')[0]); }
  }
  return [...out];
};
const nommeProprietaire = (texte) => mots(texte).some((m) => EMPREINTES.has(empreinte(m)));
const estContactPublic = (adresse) => empreinte(String(adresse || '').trim()) === EMPREINTE_CONTACT;
module.exports = { empreinte, nommeProprietaire, estContactPublic, mots, EMPREINTES };
