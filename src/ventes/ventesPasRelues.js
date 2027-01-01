// ═══════════════════════════════════════════════════════════════════════════
// « VENTES DE CE COMPTE LUES LE 21 NOV. · OUVRE MES VENTES » (11 déc., urgence ventes)
// ═══════════════════════════════════════════════════════════════════════════
// Vu en production le 11 déc. : la liste des ventes (`orders_sold`) du compte principal n'avait plus été relue depuis
// trois semaines ; ses ventes récentes n'étaient connues que par leurs e-mails, et « Dernières ventes » montrait des
// ventes anciennes d'autres comptes comme si tout était à jour. Une ancienne lecture ne passe JAMAIS pour à jour :
// un compte Vinted dont la liste des ventes est PROUVÉE en retard est nommé, avec la date de sa dernière lecture et le
// geste (ouvrir « Mes ventes » sur ce compte).
//
// Preuves (jamais une absence, jamais une durée seule — un compte qui ne vend pas n'est pas en retard) :
//   (a) une vente de CE compte connue par son e-mail APRÈS la dernière lecture de sa liste (`ventesEmailFraiches`,
//       src/venteEmailFraiche.js : `_acc`, `_t`) ;
//   (b) ses ANNONCES relues plus d'une heure après sa liste de ventes (`ventesEnRetard`, src/fraicheurComptes.js —
//       la règle de la ligne de fraîcheur, la même).
// Sans date de lecture connue ⇒ rien n'est dit ici (« pas su » ne vaut pas « en retard »). Un compte écarté par son
// choix ⇒ rien. Rend [{ uid, nom, lu, nEmail }], la plus ancienne lecture d'abord.
import { ventesEnRetard } from '../fraicheurComptes.js';

export function ventesPasRelues({ comptes, lectures, annonces = null, ventesEmail = null, ecarte = null, nomDe = null } = {}) {
  if (!Array.isArray(comptes) || !lectures || typeof lectures !== 'object') return [];
  const nEmail = new Map();
  for (const o of (Array.isArray(ventesEmail) ? ventesEmail : [])) {
    if (!o || !o._venteEmail) continue;
    const u = String((o._acc && o._acc.vinted_user_id) || '').trim(); if (!u) continue;
    const lu = Number(lectures[u]); const t = Number(o._t);
    if (!Number.isFinite(lu) || !Number.isFinite(t) || t <= lu) continue;
    nEmail.set(u, (nEmail.get(u) || 0) + 1);
  }
  const out = [];
  for (const a of comptes) {
    const u = String((a && a.vinted_user_id) || '').trim(); if (!u) continue;
    if (typeof ecarte === 'function' && ecarte(u)) continue;
    const lu = Number(lectures[u]); if (!Number.isFinite(lu) || lu <= 0) continue;
    const n = nEmail.get(u) || 0;
    const parAnnonces = !!(annonces && ventesEnRetard(lu, annonces[u]));
    if (!n && !parAnnonces) continue;
    const nom = String((typeof nomDe === 'function' ? nomDe(a) : '') || (a && a.login) || '').trim();
    // (29 déc., coutures) le site Vinted de CE compte (vinted.it, vinted.de…) : « Ouvrir mes ventes » ouvre SES ventes, pas celles de vinted.fr.
    out.push({ uid: u, nom, lu, nEmail: n, domaine: String((a && a.domain) || '') });
  }
  return out.sort((x, y) => x.lu - y.lu);
}

// ── (11 déc.) LES COMPTES QUE LA NOTE NOMME, PUBLIÉS pour le robot ─────────────────────────────────────────────────
// L'écran Ventes (Comptabilite, propriétaire de la règle) publie les uid qu'il vient de nommer ; le robot (src/conseils/
// LigneConseil.jsx) les lit et ne redit pas la fraîcheur de CES comptes sur Ventes et Ma journée (une seule voix).
// Rien de publié ⇒ un ensemble vide (le robot parle comme avant). Un événement `vrm:ventes-pas-relues` dit le changement.
// `silencieux` : posé PENDANT le calcul de l'écran (avant la première peinture), sans événement (on ne réveille pas un autre
// composant pendant un rendu) ; l'appel suivant, après le rendu, dit le changement.
let _publies = new Set(), _aDire = false;
export function publierPasRelues(liste, { silencieux = false } = {}) {
  const s = new Set((Array.isArray(liste) ? liste : []).map((x) => String((x && x.uid) || '')).filter(Boolean));
  const pareil = s.size === _publies.size && [...s].every((u) => _publies.has(u));
  if (silencieux) { if (!pareil) { _publies = s; _aDire = true; } return; }
  if (pareil && !_aDire) return;
  _publies = s; _aDire = false;
  try { window.dispatchEvent(new Event('vrm:ventes-pas-relues')); } catch (_) {}
}
export function pasReluesPublies() { return _publies; }
