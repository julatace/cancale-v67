// SON RÉGLAGE DES OFFRES (26 déc.) — la règle : src/regleOffres.js. Séparé et léger : l'app le lit au démarrage (src/reglagesAutoLigne.js).
// Le bloc est recopié TEL QUEL dans vinted-sync-extension/background.js (node scripts/audit-regle-offres.cjs --recopie).
import { regleGeneralePct } from './plancherPrix.js';
// <regle-offres-reglage>
// SA RÈGLE, rangée dans `vrm_regle_prix` (la clé de l'app, § plancher) : { v: 1, choix, pct, bas, sous, at }.
//   pct  : accepter à partir de ce % du prix (30 à 100) ; null ⇒ seuls les articles avec un prix plancher posé.
//   bas  : le % sous lequel l'offre n'est ni acceptée ni négociée ; null ⇒ le plancher (mode simple), aucune limite (paliers).
//   sous : ce qui arrive à ces offres : 'laisser' (défaut) ou 'refuser' (avec SON message).
const RO_BAS_BORNES = [10, 99];
function roRegle(v) {
  const o = v && typeof v === 'object' && !Array.isArray(v) && v.v === 1 ? v : {};
  const pct = regleGeneralePct(o.v === 1 ? o : null), b = Number(o.bas);
  const bas = o.bas != null && Number.isInteger(b) && b >= RO_BAS_BORNES[0] && b <= RO_BAS_BORNES[1] && (pct == null || b < pct) ? b : null;
  return { pct, bas, sous: o.sous === 'refuser' ? 'refuser' : 'laisser' };
}
// Une demande d'écriture ⇒ { ok, valeur } · { ok: false, code, raison }. Un champ absent de la demande garde la valeur rangée (l'app n'écrit
// que `choix` et `pct`, l'extension `pct`, `bas`, `sous`) : aucune des deux n'efface ce que l'autre a réglé.
function roNormalise(demande, actuelle, maintenant, par) {
  const d = demande && typeof demande === 'object' && !Array.isArray(demande) ? demande : null;
  if (!d) return { ok: false, code: 'forme', raison: 'Réglage illisible.' };
  const a = actuelle && typeof actuelle === 'object' && actuelle.v === 1 ? actuelle : {};
  const a2 = roRegle(a), prend = (k, sinon) => (Object.prototype.hasOwnProperty.call(d, k) ? d[k] : sinon);
  const pct = prend('pct', a2.pct), sous = prend('sous', a2.sous);
  let bas = prend('bas', a2.bas);
  if (pct != null && regleGeneralePct({ v: 1, pct }) == null) return { ok: false, code: 'bornes', raison: 'Accepter : un nombre de 30 à 100 %.' };
  if (bas != null && !(Number.isInteger(bas) && bas >= RO_BAS_BORNES[0] && bas <= RO_BAS_BORNES[1])) return { ok: false, code: 'bornes', raison: 'Le bas : un nombre de 10 à 99 %.' };
  if (bas != null && pct != null && bas >= pct) { if (Object.prototype.hasOwnProperty.call(d, 'bas') && bas > pct) return { ok: false, code: 'ordre', raison: 'Le bas doit être sous le seuil d’acceptation.' }; bas = null; }
  if (sous !== 'laisser' && sous !== 'refuser') return { ok: false, code: 'forme', raison: 'Laisser ou refuser.' };
  const choix = d.choix === 'regle' || d.choix === 'mini' ? d.choix : pct != null ? 'regle' : 'mini';
  return { ok: true, valeur: { v: 1, choix, pct: pct == null ? null : pct, bas: bas == null ? null : bas, sous, at: Number(maintenant) || 0, par: par === 'app' ? 'app' : 'extension' } };
}
const RO_TOURS_DEFAUT = 4;
// SON réglage par compte (section `offresIA` de `vinted_bleam`), éteint par défaut ; allumé en ESSAI d'abord (rien n'est envoyé).
function roReglageIA(o) {
  const x = o && typeof o === 'object' && !Array.isArray(o) ? o : {}, t = Number(x.tours);
  return { actif: x.actif === true, essai: x.essai !== false, tours: Number.isInteger(t) && t >= 1 && t <= 6 ? t : RO_TOURS_DEFAUT, allumeAt: Number(x.allumeAt) > 0 ? Number(x.allumeAt) : null };
}
// </regle-offres-reglage>
export { RO_BAS_BORNES, roRegle, roNormalise, RO_TOURS_DEFAUT, roReglageIA };
