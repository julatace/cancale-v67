// Ce qui n'a rien à faire sur une image de vitrine : un « — », un écran vide, un chargement, un « pas lu ». Une seule liste,
// lue par le fabricant d'images ET par audit-web-store. Chaque texte de `textes` est celui d'UN élément visible.
'use strict';
const VIDES = [/^[—–-]$/, /^(?:—|–)\s/, /\b(undefined|null|NaN|\[object)\b/,
  // Suivi d'un nom (« Aucun bordereau à imprimer ») ; seul, « Aucun » est le bouton qui décoche tout.
  /^(aucune?|rien|pas encore de|no|nothing|ning[uú]n[oa]?|nada|nessun[ao]?|niente|keine?|nichts)\s+\S/i,
  /(pas lue?|pas su|non lu|not read|unknown|no le[ií]do|non letto|nicht gelesen|unbekannt)\b/i,
  /^(chargement|loading|cargando|caricamento|wird geladen|lädt)/i, /^0(?:[.,]00)?\s?[€£$]$/];
function trouverVides(textes) { return (textes || []).map((x) => String(x).trim()).filter((x) => VIDES.some((r) => r.test(x))); }
module.exports = { trouverVides, VIDES };
