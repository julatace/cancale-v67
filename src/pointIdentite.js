// ════════════════════════════════════════════════════════════════════════════
//  L'IDENTITÉ D'UN POINT RELAIS (1er déc. 2026, lot achats-suivi-complet) — séparée de src/statsPointsRelais.js (2 déc., budget
//  de démarrage) : la publication d'Achats (src/statsTransporteurs.js `ligneAchat`) la lit sans charger les statistiques.
//  Un point = l'identifiant chez SON transporteur, ou l'ADRESSE lue (n° + rue + code postal, sinon + ville). JAMAIS le nom seul.
// ════════════════════════════════════════════════════════════════════════════
const str = (v) => (v == null ? '' : String(v).trim());
const sansAccents = (s) => str(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const norm = (s) => sansAccents(s).replace(/[^a-z0-9]+/g, '');
const RUE_NUM = /^\s*\d{1,4}\s*(?:bis|ter)?\b/i;

// L'identité d'un point lu. carrier : la clé du transporteur ; pointId : l'identifiant chez lui ; rue, cp, ville : l'adresse lue.
// Rend { pid, padr } (chacun '' quand rien de sûr n'est lu).
export function identitePoint({ carrier = '', pointId = '', rue = '', cp = '', ville = '' } = {}) {
  const id = str(pointId);
  const pid = /^[A-Za-z0-9-]{3,20}$/.test(id) ? `id:${norm(carrier) || 'x'}:${id.toUpperCase()}` : '';
  const r = str(rue), c = /^\d{5}$/.test(str(cp)) ? str(cp) : '', v = norm(ville);
  const padr = r && RUE_NUM.test(r) && norm(r).length >= 5 ? (c ? `adr:${norm(r)}|${c}` : v ? `adr:${norm(r)}|~${v}` : '') : '';
  return { pid, padr };
}

