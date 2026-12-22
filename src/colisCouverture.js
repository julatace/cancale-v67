// ── « À ENVOYER » : CE QUE LA PUBLICATION A LU (21 déc. 2026, lot aposter-pas-su) ─────────────────────────────────────────
// Mesuré : quand la base refusait toutes les lignes de ventes, Colis publiait « 0 à envoyer » (`vrm_colis_aposter`) — « rien
// lu » présenté comme « rien » (§5). La règle, une seule, ici :
//   · tous les comptes Vinted lus          ⇒ la valeur telle quelle ;
//   · une partie des comptes pas lue       ⇒ le total connu + `vintedManque` (qui manque) : les lecteurs disent « au moins N »
//                                             et nomment le compte ;
//   · AUCUN compte Vinted lu               ⇒ `vinted: null`, `total: null` (« — ») — jamais 0.
// Un compte écarté des totaux (Comptes liés) ne compte ni comme lu ni comme manquant. Module PUR.

// `comptes` : les comptes Vinted demandés (uid) ; `ko` : ceux dont les ventes n'ont pas répondu (`failedUids`) ;
// `ecarte(uid)` : écarté des totaux ; `nomDe(uid)` : son pseudo (pour le dire).
export function couvertureVentesVinted({ comptes = [], ko = [], ecarte = () => false, nomDe = () => '' } = {}) {
  const vivants = [...new Set((comptes || []).map((u) => String(u || '')).filter((u) => u && !ecarte(u)))];
  const koSet = new Set((Array.isArray(ko) ? ko : []).map(String));
  const manque = vivants.filter((u) => koSet.has(u));
  const etat = !vivants.length ? 'sans' : manque.length === vivants.length ? 'aucun' : manque.length ? 'partiel' : 'tous';
  return { etat, manque: manque.map((uid) => { let nom = ''; try { nom = String(nomDe(uid) || ''); } catch (_) {} return { uid, nom: nom.slice(0, 60) }; }) };
}

// Pose la couverture sur la publication bâtie par Colis (renvoie une COPIE).
export function avecCouverture(v, couv) {
  const out = { ...v };
  if (!couv || couv.etat === 'sans' || couv.etat === 'tous') { out.vintedManque = []; return out; }
  out.vintedManque = couv.manque;
  if (couv.etat === 'aucun') {
    // Rien lu côté Vinted : aucun nombre (le total les compte tous) — les sites lus restent dans leur champ.
    out.vinted = null; out.total = null; out.enRetard = null; out.liste = null; out.sigListe = ''; out.parCompte = null;
  }
  return out;
}

// Lecteurs : les comptes Vinted qui manquent ([] = rien ne manque) et « au moins » pour un site (ou 'toutes').
export const manqueVinted = (pub) => (pub && Array.isArray(pub.vintedManque) ? pub.vintedManque.filter((m) => m && m.uid) : []);
export function aposterPartiel(pub, site = 'toutes') {
  if (!pub || typeof pub !== 'object') return false;
  if (site === 'vinted') return manqueVinted(pub).length > 0;
  if (site !== 'toutes') return false;
  return pub.ebay === null || pub.leboncoin === null || pub.vestiaire === null || manqueVinted(pub).length > 0;
}
// Les noms à dire (« shop_x », sinon « 1 compte Vinted »).
export const nomsManqueVinted = (pub) => manqueVinted(pub).map((m) => m.nom || '').filter(Boolean);
