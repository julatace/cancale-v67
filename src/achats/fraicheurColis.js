// ── LE COLIS EST-IL ENCORE AU POINT ? (19 déc.) — la troisième question de src/achats/pointVerifie.js, à part : sans aucun état
// de module (la règle de l'étiquette d'un achat, `etapeAchat`, mémorisée, la lit — audit-cle-verifier). États de confiance :
// sur · partiel · perime · pas_su.
// LE COLIS Y EST-IL ENCORE ? `etats` : ce que disent TOUTES les identités du colis —
// [{ etat: 'au_point' | 'fini' | 'retour' | 'en_route' | 'incident', at: ms (l'heure du fait), lu: ms (l'heure de la lecture) }].
// Rend { statut: 'a_retirer' | 'fini' | 'reparti' | 'a_verifier', fiab, raison, ageJ }.
function ms(v) { const n = typeof v === 'number' ? v : Date.parse(String(v || '')); return Number.isFinite(n) && n > 0 ? n : null; }
export function etatColisVerifie(etats = [], { gardeJ = 7, maintenant = Date.now() } = {}) {
  const es = (Array.isArray(etats) ? etats : []).filter((e) => e && e.etat).map((e) => ({ ...e, at: ms(e.at), lu: ms(e.lu) }));
  // Un retrait / une livraison prouvés gagnent toujours, à n'importe quelle date (« un retiré reste retiré »).
  if (es.some((e) => e.etat === 'fini')) return { statut: 'fini', fiab: 'sur', raison: 'retiré', ageJ: null };
  const auPoint = es.filter((e) => e.etat === 'au_point');
  const arrivee = auPoint.map((e) => e.at).filter(Boolean).sort((a, b) => a - b)[0] || null;
  if (es.some((e) => e.etat === 'retour' && (arrivee == null || e.at == null || e.at >= arrivee))) return { statut: 'reparti', fiab: 'sur', raison: 'reparti chez l’expéditeur', ageJ: null };
  if (!auPoint.length) return { statut: 'a_verifier', fiab: 'pas_su', raison: 'aucune preuve que le colis est au point', ageJ: null };
  const dernierAuPoint = Math.max(...auPoint.map((e) => e.at || 0));
  const plusTard = es.filter((e) => (e.etat === 'en_route' || e.etat === 'incident') && e.at != null && e.at > dernierAuPoint);
  if (plusTard.length) return { statut: 'a_verifier', fiab: 'partiel', raison: plusTard.some((e) => e.etat === 'incident') ? 'le transporteur signale un incident après l’arrivée' : 'le transporteur le dit reparti en route après l’arrivée', ageJ: null };
  // La fraîcheur : la lecture la plus récente qui dit encore « au point » (sinon le fait lui-même).
  const frais = Math.max(...auPoint.map((e) => e.lu || e.at || 0));
  const ageJ = frais ? Math.floor((maintenant - frais) / 86400000) : null;
  if (ageJ == null) return { statut: 'a_verifier', fiab: 'pas_su', raison: 'on ne sait pas depuis quand', ageJ: null };
  if (ageJ > gardeJ) return { statut: 'a_verifier', fiab: 'perime', raison: `dernière nouvelle il y a ${ageJ} j`, ageJ };
  return { statut: 'a_retirer', fiab: 'sur', raison: '', ageJ };
}

