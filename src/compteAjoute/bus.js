// ── src/compteAjoute/bus.js — LES LECTURES DE COMPTES, ANNONCÉES À L'ANIMATION (19 déc., lot compte-ajoute) ─────────────
// Chaque lecteur de comptes (table `vinted_accounts`, comptes des autres sites, comptes des outils, comptes ajoutés à la
// main) annonce ce qu'il a LU : `annoncerComptes(source, liste)`. Une lecture ratée (`null`) n'est pas annoncée.
// La DERNIÈRE liste de chaque source est gardée : l'animation (./CompteAjoute.jsx), montée après la session, la reprend.
// Rien ici ne lit ni n'écrit la base ; rien n'est décidé ici (./regle.js décide).
const dernieres = new Map();   // source ⇒ { liste, n }
const abonnes = new Set();
let suite = 0;

export function annoncerComptes(source, liste) {
  if (typeof source !== 'string' || !Array.isArray(liste)) return;
  const e = { source, liste: liste.slice(0, 500), n: ++suite };
  dernieres.set(source, e);
  for (const f of abonnes) { try { f(e); } catch (_) { /* rien */ } }
}
// À l'abonnement : les dernières lectures de chaque source, dans l'ordre où elles sont arrivées.
export function abonnerComptes(f) {
  abonnes.add(f);
  for (const e of [...dernieres.values()].sort((a, b) => a.n - b.n)) { try { f(e); } catch (_) { /* rien */ } }
  return () => abonnes.delete(f);
}
// Un autre compte VRM (déconnexion) : rien de l'ancien ne passe.
export function oublierComptesAnnonces() { dernieres.clear(); }
