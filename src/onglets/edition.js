// ── src/onglets/edition.js — AJOUTER, RETIRER une place de la barre au choix (9 déc.) ─────────────────────────────────────
// Lu par la feuille « Modifier » seulement (src/onglets/ModifierBarre.jsx, à la demande) : rien de ceci au démarrage.
// La règle des places (5 au plus, « Plus » quand un des cinq d'aujourd'hui manque) : src/ongletsChoix.js.
import { ongletConnu, ongletPermis, plusNecessaire, PLACES_BARRE } from '../ongletsChoix.js';

// Peut-on AJOUTER cet écran à la liste ? 5 places en tout : 4 écrans + « Plus », sauf quand l'ajout rend les cinq d'aujourd'hui.
export function peutAjouter(ids, id) {
  if (!ongletConnu(id) || !ongletPermis(id) || ids.includes(id)) return false;   // (19 déc.) un site n'entre jamais dans la barre (groupe « Sites »)
  const apres = [...ids, id];
  return apres.length <= (plusNecessaire(apres) ? PLACES_BARRE - 1 : PLACES_BARRE);
}
// AJOUTER quand la barre est pleine : comme sur iPhone, le dernier écran de la barre laisse sa place (et une de plus si
// « Plus » doit paraître : les cinq d'aujourd'hui pleins, ajouter un autre écran = 3 d'aujourd'hui + lui + « Plus »).
export function ajouterA(ids, id) {
  if (!ongletConnu(id) || !ongletPermis(id) || ids.includes(id)) return [...ids];
  const l = [...ids];
  while (l.length && !peutAjouter(l, id)) l.pop();
  return [...l, id];
}
// On garde au moins un écran dans la barre (sinon il n'y aurait que « Plus »).
export const peutRetirer = (ids, id) => ids.includes(id) && ids.length > 1;
