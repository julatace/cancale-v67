// ── CE QUE LA NUMÉROTATION A RETENU POUR « EN ATTENTE » (29 nov.) ─────────────────────────────────────────────────
// La numérotation (src/ecrans/Comptabilite.jsx) est le SEUL propriétaire (§11) des annonces et ventes qui attendent
// SON toucher (« C'est celle-ci ? ») et de celles reconnues par une identité ; l'écran En attente les lit ici.
// Rien n'est rangé en base ici : c'est l'état de la passe en cours (les réponses, elles, sont synchronisées).
let _etat = { annonces: [], ventes: [], reconnues: [], at: 0 };
const _ecoutes = new Set();
const cleDe = (l) => l.map((x) => x.cible + ':' + (x.candidats || []).map((c) => c.fiche.id).join('|')).join(',');
export function poserAConfirmer(sorte, liste) {
  const l = Array.isArray(liste) ? liste : [];
  if (cleDe(l) === cleDe(_etat[sorte] || [])) return;
  _etat = { ..._etat, [sorte]: l, at: Date.now() };
  _ecoutes.forEach((f) => { try { f(_etat); } catch (_) {} });
}
export function poserReconnues(liste) {
  const l = Array.isArray(liste) ? liste : [];
  if (!l.length) return;
  const deja = new Set(_etat.reconnues.map((x) => x.cible));
  const neuves = l.filter((x) => !deja.has(x.cible));
  if (!neuves.length) return;
  _etat = { ..._etat, reconnues: [...neuves, ..._etat.reconnues].slice(0, 50), at: Date.now() };
  _ecoutes.forEach((f) => { try { f(_etat); } catch (_) {} });
}
export const lireAConfirmer = () => _etat;
export const ecouterAConfirmer = (f) => { _ecoutes.add(f); return () => _ecoutes.delete(f); };
