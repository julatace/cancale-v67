// ═══════════════════════════════════════════════════════════════════════════
// LE PASSAGE À L'OFFRE DES CALCULS — CE QUE LE ROBOT REFAIT (24 déc. 2026, lot passage-1999) — module PUR
// ═══════════════════════════════════════════════════════════════════════════
// Julien (23 déc., 17 h 23) : « quand il passe à 19,99, on va tout recalculer depuis le début… avec une animation du robot ».
// Le SERVEUR dit le passage (`passageCalculs` de `/api/compte?mode=abonnement`, api/_lib/passage-calculs.js) ; l'app :
//   1. relance tous ses calculs (`relancerCalculs`, ./relance.js : l'app entière se remonte, chaque mémo se refait depuis
//      les données ; les écrans de calculs, fermés jusque-là, se montent) ;
//   2. le robot montre les étapes, chacune lue dans la ligne PUBLIÉE par son propriétaire (§5 « un seul propriétaire ») :
//      jamais un chiffre inventé ; une ligne absente ou illisible ⇒ « — » (`null`).
// ═══════════════════════════════════════════════════════════════════════════
import { calculsDansOffreApp } from '../../abonnement/calculsOffre.js';

const PLANS = ['gratuit', 'extension', 'solo', 'pro', 'illimite'];
const ID_RE = /^p\d{10,16}$/;

// Les mois distincts d'un objet `jours` ({ 'AAAA-MM-JJ': … } ou { 'AAAA-MM': … }) ; pas un objet ⇒ null (pas su).
export function moisDistincts(jours) {
  if (!jours || typeof jours !== 'object' || Array.isArray(jours)) return null;
  const cles = Object.keys(jours);
  if (cles.some((k) => !/^\d{4}-\d{2}(-\d{2})?$/.test(k))) return null;
  return new Set(cles.map((k) => k.slice(0, 7))).size;
}

// Les étapes, dans l'ordre où le robot les refait. `cle` : la ligne publiée lue ; `lire(v)` → { n, unite } · null (pas su).
export const ETAPES = Object.freeze([
  Object.freeze({ id: 'offre' }),
  Object.freeze({ id: 'ventes', cle: 'vrm_stats_ventes', lire: (v) => (v && Array.isArray(v.l) ? { n: v.l.length, unite: 'ventes' } : null) }),
  Object.freeze({ id: 'benefice', cle: 'vrm_benefice_jours', lire: (v) => { const n = moisDistincts(v && v.jours); return n == null ? null : { n, unite: 'mois' }; } }),
  Object.freeze({ id: 'urssaf', cle: 'vinted_urssaf_mois', lire: (v) => (v && Array.isArray(v.mois) ? { n: v.mois.length, unite: 'mois' } : null) }),
  Object.freeze({ id: 'achats', cle: 'vrm_achats_jours', lire: (v) => { const n = moisDistincts(v && v.jours); return n == null ? null : { n, unite: 'mois' }; } }),
  Object.freeze({ id: 'analyses' }),
]);

// Le passage À MONTRER : celui du serveur, valide, calculs OUVERTS (lus), pas déjà montré sur cet appareil. Sinon null.
export function passageAMontrer(x, dejaVu = '') {
  const p = x && typeof x === 'object' ? x.passageCalculs : null;
  if (!p || typeof p !== 'object' || !ID_RE.test(String(p.id || '')) || !PLANS.includes(p.de) || !PLANS.includes(p.vers)) return null;
  if (calculsDansOffreApp(x).etat !== 'oui') return null;
  if (String(dejaVu || '') === p.id) return null;
  return { id: p.id, de: p.de, vers: p.vers, le: String(p.le || '') };
}

// Le résultat d'une étape lue : { id, n, unite } (n = null ⇒ « — »).
export function resultatEtape(etape, valeur) {
  if (!etape.cle) return { id: etape.id, n: null, unite: null, fait: true };
  let r = null;
  try { r = etape.lire(valeur); } catch (_) { r = null; }
  return r && Number.isInteger(r.n) && r.n >= 0 ? { id: etape.id, n: r.n, unite: r.unite, fait: true } : { id: etape.id, n: null, unite: null, fait: true };
}
