// ═══════════════════════════════════════════════════════════════════════════
// « CE QUE L'EXTENSION A RANGÉ » : LES ARRIVÉES (20 déc.) — règles PURES et petite mémoire de CET appareil
// ═══════════════════════════════════════════════════════════════════════════
// Julien, mot pour mot : « quand on se reconnecte à l'application, et que l'extension pendant ce temps-là a capté des
// informations, je veux une animation des achats qui sont arrivés […] avec le petit commentaire du robot et après une fois
// qu'on est dans l'application, on voit tout ça se répartir dans les différents onglets […] dès qu'on est dans l'onglet qui
// correspond, on voit les dernières choses qui ont été ajoutées, en surbrillance […] pour faire une distinction entre ce qui
// a été ajouté et ce qui était déjà là ».
// LA SOURCE est le journal de l'extension (`capte_journal_*`, src/capteNotif/arrivee.js) que la coque lit DÉJÀ à l'ouverture,
// au retour et en direct (src/capteNotif/FeuilleArrivee.jsx) : aucune lecture de plus. Une entrée = { site, compte, sorte,
// identité, heure de la capture } ; « ajouté » se PROUVE par cette heure (après la dernière visite de CET appareil) et par
// l'identité (jamais par un titre, jamais par ressemblance — CLAUDE.md §5).
// Deux mémoires, sur CET appareil seulement (localStorage, chaque accès sous try/catch ; absentes ⇒ rien n'est surligné) :
//   · `vrm_arrivees_vu`      : l'heure de la capture la plus récente déjà prise en compte ici. Absente (premier passage) ⇒
//                              rien n'est nouveau, elle est posée en silence ;
//   · `vrm_arrivees_onglets` : par onglet, les nouveautés pas encore VUES dans cet onglet (« depuis ta dernière visite de
//                              CET onglet ») — le nombre qui se pose sur l'onglet, et ce qui est surligné quand on l'ouvre.
// Rien n'est écrit en base.
import { lienDe, cleEntree } from '../capteNotif/arrivee.js';

export const CLE_VU = 'vrm_arrivees_vu';
export const CLE_ONGLETS = 'vrm_arrivees_onglets';
export const EVT_ARRIVEES = 'vrm:arrivees';
// Ce qui ARRIVE (un élément nouveau) : pas les dates de réception, les codes, les numéros ni les refus (ils parlent d'un
// élément déjà là, ou d'aucun).
export const SORTES_ARRIVEES = Object.freeze(['achats', 'annonces', 'bordereaux', 'ventes', 'messages', 'offres']);
export const PAR_ONGLET = 200;
const GARDE_MS = 14 * 864e5;
const RE_ID = /^[\w:.@+-]{1,120}$/;

// L'onglet d'une nouveauté : celui de SON lien (la même règle que les notifications, api/_lib/lien-notif.js).
export function ongletDe(e) {
  const m = /[?&]tab=([a-z_]+)/.exec(String(lienDe(e) || ''));
  return m ? m[1] : null;
}

// Les nouveautés nées APRÈS `vu` (une heure de capture), d'une sorte qui arrive, d'un compte non exclu. `vu` absent ⇒ rien.
export function nouvellesDepuis(entrees, vu, exclu = () => false) {
  if (!Array.isArray(entrees) || !(Number(vu) > 0)) return [];
  return entrees.filter((e) => e && SORTES_ARRIVEES.includes(e.s) && Number(e.t) > Number(vu) && RE_ID.test(String(e.id)) && !exclu(e.p, e.c))
    .sort((a, b) => b.t - a.t);
}
export function plusRecente(entrees, avant = 0) {
  let m = Number(avant) || 0;
  for (const e of entrees || []) if (Number(e && e.t) > m) m = Number(e.t);
  return m || null;
}

// La forme sûre de la mémoire des onglets (tout ce qui ne la respecte pas est jeté, jamais une erreur).
export function ongletsPropres(o, maintenant = Date.now()) {
  const out = {};
  if (!o || typeof o !== 'object' || Array.isArray(o)) return out;
  for (const [tab, l] of Object.entries(o)) {
    if (!/^[a-z_]{2,30}$/.test(tab) || !Array.isArray(l)) continue;
    const vus = new Set(), garde = [];
    for (const e of l) {
      if (!e || !SORTES_ARRIVEES.includes(e.s) || !RE_ID.test(String(e.id)) || !(Number(e.t) > maintenant - GARDE_MS)) continue;
      const k = cleEntree(e); if (vus.has(k)) continue; vus.add(k);
      garde.push({ p: String(e.p), c: String(e.c), s: e.s, id: String(e.id), t: Number(e.t) });
    }
    if (garde.length) out[tab] = garde.sort((a, b) => b.t - a.t).slice(0, PAR_ONGLET);
  }
  return out;
}
// Ajoute des nouveautés à leurs onglets (une fois par identité).
export function ajouterAuxOnglets(onglets, neuves, maintenant = Date.now()) {
  const o = ongletsPropres(onglets, maintenant);
  for (const e of neuves || []) {
    const tab = ongletDe(e); if (!tab) continue;
    (o[tab] = o[tab] || []).push({ p: e.p, c: e.c, s: e.s, id: String(e.id), t: Number(e.t) });
  }
  return ongletsPropres(o, maintenant);
}
export const compteParOnglet = (onglets) => Object.fromEntries(Object.entries(onglets || {}).map(([k, l]) => [k, Array.isArray(l) ? l.length : 0]).filter(([, n]) => n > 0));

// Les attributs d'identité qui désignent l'élément d'une nouveauté dans SON écran (par identité seulement) :
//   · un achat : sa tuile ou sa rangée d'Achats, ou la rangée de SON colis au point relais, par SON n° de transaction
//     (`data-av-tuile`, `data-av-rangee-tx`, src/natif/ecrans/AchatsV3.jsx) ;
//   · une annonce : l'article d'Annonces par SON site et SON identifiant (`data-eg-article="vinted#123"`, src/articles/modele.js) ;
//   · une vente, un bordereau : la rangée de Ventes de CETTE transaction (`data-vn-rang`, src/natif/ecrans/Ventes.jsx).
// Les identités sont filtrées par RE_ID (lettres, chiffres, « :.@+- ») : jamais un guillemet dans un sélecteur.
export function selecteursDe(e) {
  const id = String(e && e.id || '');
  if (!RE_ID.test(id)) return [];
  if (e.s === 'achats') return [`[data-av-tuile="${id}"]`, `[data-av-rangee-tx="${id}"]`];
  if (e.s === 'annonces') return [`[data-eg-article="${e.p}#${id}"]`];
  if (e.s === 'ventes' || e.s === 'bordereaux') { const tx = id.split(':')[0]; return [`[data-vn-rang="${tx}"]`, `[data-vn-rang="${e.p}:${tx}"]`, `[data-vn-rang="${e.p}#${tx}"]`]; }
  return [];
}

// ── la mémoire de CET appareil ─────────────────────────────────────────────
const lire = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
const ecrire = (k, v) => { try { localStorage.setItem(k, v); } catch (_) { /* rien : la page marche sans */ } };
export const lireVu = () => { const v = Number(lire(CLE_VU)); return Number.isFinite(v) && v > 0 ? v : null; };
export function lireOnglets() { try { return ongletsPropres(JSON.parse(lire(CLE_ONGLETS) || 'null')); } catch (_) { return {}; } }
const abonnes = new Set();
const prevenir = () => { for (const f of [...abonnes]) { try { f(); } catch (_) { /* rien */ } } };
export function abonnerArrivees(f) { abonnes.add(f); return () => abonnes.delete(f); }
export const enAttenteDe = (tab) => lireOnglets()[tab] || [];
export const comptesOnglets = () => compteParOnglet(lireOnglets());

// Le dernier lot annoncé : la couche (chargée à la demande) qui arrive APRÈS l'annonce le prend encore (15 s), une fois.
let _dernier = null;
export function prendreDernierLot(maintenant = Date.now()) { const d = _dernier; _dernier = null; return d && maintenant - d.at < 15000 ? d : null; }
// Le journal vient d'être lu (toutes les entrées, tous les Chrome) : ce qui est né depuis la dernière visite de CET appareil
// rejoint ses onglets, la mémoire avance, et l'événement `vrm:arrivees` annonce le lot (le vol le montre). Mémoire absente ⇒
// posée en silence, rien n'est nouveau. Rend les nouveautés (pour les bancs).
export function noterJournal(entrees, { exclu = () => false, direct = false, maintenant = Date.now() } = {}) {
  if (!Array.isArray(entrees)) return [];                 // lecture ratée : rien ne bouge
  const vu = lireVu();
  const toutes = entrees.filter((e) => e && Number(e.t) > 0);
  if (!vu) { ecrire(CLE_VU, String(Math.round(plusRecente(toutes) || maintenant))); return []; }
  const neuves = nouvellesDepuis(toutes, vu, exclu);
  const fin = plusRecente(toutes.filter((e) => Number(e.t) > vu), vu);
  if (fin && fin > vu) ecrire(CLE_VU, String(Math.round(fin)));
  if (!neuves.length) return [];
  ecrire(CLE_ONGLETS, JSON.stringify(ajouterAuxOnglets(lireOnglets(), neuves, maintenant)));
  prevenir();
  _dernier = { neuves, direct: !!direct, at: maintenant };
  try { window.dispatchEvent(new CustomEvent(EVT_ARRIVEES, { detail: { neuves, direct: !!direct } })); } catch (_) { /* rien */ }
  return neuves;
}
// L'onglet a été vu (ouvert quelques secondes, ou ses nouveautés défilées) : elles ne sont plus nouvelles ici.
export function marquerOngletVu(tab) {
  const o = lireOnglets();
  if (!o[tab]) return;
  delete o[tab];
  ecrire(CLE_ONGLETS, JSON.stringify(o));
  prevenir();
}
