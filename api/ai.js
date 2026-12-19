// api/ai.js — plus aucun mode actif. Gardé parce que le plan Hobby plafonne à 12 fonctions (une ancienne app ou une
// ancienne extension qui l'appelle reçoit une réponse claire, jamais une erreur muette).
//
// ⚠️⚠️ (28 nov. 2026, lot ia-sans-cle) AUCUNE IA NE PASSE PLUS PAR LE SERVEUR. Julien : « je ne veux pas avoir à mettre
//    de clé, ni pour moi ni pour les utilisateurs, débrouille-toi ». Les anciens modes (rédaction d'annonce, `reply`,
//    `rangement`) sont RETIRÉS : l'IA tourne dans le navigateur (src/iaNavigateur.js), sinon l'assistant par règles.
// ⚠️⚠️ (18 déc. 2026, lot sans-cle-detourage) LE DÉTOURAGE NON PLUS. Julien : « si ça demande encore une clé, on
//    l'enlève ». L'ancien mode `detourage` (un service tiers payant, avec la clé du vendeur) est RETIRÉ : le détourage se
//    fait dans le navigateur (src/studioPhoto.js, modèle libre, photo jamais envoyée). Une ancienne extension qui
//    l'appelle reçoit 410 `retire` et garde la photo d'origine (sa règle : toute issue autre qu'un succès garde l'original).
//    Ne pas remettre de détourage serveur sans une décision de Julien (CLAUDE.md §2.9).

import './_lib/sans-bruit.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');   // (11 nov., B116) la réponse ne se met jamais en cache
  const detourage = !!(req.query && req.query.mode === 'detourage');
  res.status(410).json({ ok: false, ready: false, reason: 'retire', moteur: 'navigateur',
    message: detourage
      ? 'Le détourage se fait maintenant dans VRM (Studio photo), sans clé : mets ton extension à jour.'
      : "L'IA de VRM tourne maintenant dans ton navigateur, sans clé : recharge la page." });
}
