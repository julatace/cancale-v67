// ════════════════════════════════════════════════════════════════════════════
//  LES RETRAITS PAR JOUR (29 déc. 2026, lot notif-retraits) — module PUR, la SEULE règle de ces chiffres.
//  Julien : « je veux des statistiques aussi des retraits par jour ».
//  On compte les achats dont le RETRAIT est PROUVÉ (`ligne.retrait`, src/achats/achatsRetires.js : le transporteur, l'e-mail du
//  transporteur, le suivi Vinted de CET achat, SON toucher « Retiré », ou la règle des retraits sans date) — chacun une fois
//  (`achatsRetires`), jamais par ressemblance. Le JOUR est celui de Paris, à la date du retrait LUE ; une preuve sans date lue
//  n'entre dans AUCUN jour : elle est comptée à part (« dont N sans date de retrait lue »), jamais posée au jour du calcul.
//  Rend { jours: [{ jour, n, parSource }], aujourdhui, semaine, trente, parSource, sansDate, total } — `semaine` = du lundi
//  (Paris) à aujourd'hui ; `trente` = les 30 derniers jours, aujourd'hui compris. Un retrait daté dans le futur (horloge) n'entre
//  dans aucun jour ni dans « sans date » : il est compté `horsPeriode` avec ceux d'avant les 30 jours.
//  Consommé par l'écran Achats → Retirés (src/natif/ecrans/RetraitsJours.jsx) ; aucune lecture, aucune écriture ici.
// ════════════════════════════════════════════════════════════════════════════
import { jourParis, jourDecale } from '../dateParis.js';
import { finVintedDuTexte } from '../../api/_lib/retrait-notif-textes.js';

export const SOURCES_STATS = Object.freeze(['transporteur', 'vinted', 'email', 'clic']);
export const JOURS_STATS = 30;
const vide = () => Object.fromEntries(SOURCES_STATS.map((s) => [s, 0]));

// Le lundi (Paris) de la semaine d'un jour 'AAAA-MM-JJ'.
export function lundiDe(jour) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(jour || ''));
  if (!m) return '';
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return jourDecale(jour, -((d.getUTCDay() + 6) % 7));
}

// liste : des achats { cle, ligne: { retrait: { ms, source } } } (ceux de `achatsRetires`).
export function statsRetraits(liste, { maintenant = Date.now(), jours = JOURS_STATS } = {}) {
  const auj = jourParis(maintenant);
  const premier = jourDecale(auj, -(jours - 1));
  const lundi = lundiDe(auj);
  const parJour = new Map();
  for (let k = 0; k < jours; k++) parJour.set(jourDecale(premier, k), { n: 0, parSource: vide() });
  const parSource = vide();
  let sansDate = 0, total = 0, semaine = 0, horsPeriode = 0;
  const vus = new Set();
  for (const t of Array.isArray(liste) ? liste : []) {
    const r = t && t.ligne && t.ligne.retrait;
    if (!r) continue;
    const id = String(t.cle == null ? '' : t.cle);
    if (id && vus.has(id)) continue;
    if (id) vus.add(id);
    total++;
    const ms = Number(r.ms);
    if (!(Number.isFinite(ms) && ms > 0)) { sansDate++; continue; }
    const j = jourParis(ms);
    const src = SOURCES_STATS.includes(r.source) ? r.source : null;
    const c = parJour.get(j);
    if (!c || !src) { horsPeriode++; continue; }
    c.n++; c.parSource[src]++; parSource[src]++;
    if (j >= lundi && j <= auj) semaine++;
  }
  const L = [...parJour.entries()].map(([jour, c]) => ({ jour, n: c.n, parSource: c.parSource }));
  return { jours: L, aujourdhui: (parJour.get(auj) || { n: 0 }).n, semaine, trente: L.reduce((a, x) => a + x.n, 0), parSource, sansDate, horsPeriode, total, auj, lundi };
}

// LA PREUVE PAR LE SUIVI VINTED de CET achat (sa dernière étape DATÉE, lue par l'extension) : « Ton colis a été récupéré » ⇒ retiré,
// à SA date (`finVintedDuTexte`, la règle que le serveur suit pour sonner « Colis retiré — vu sur Vinted »). Livré à domicile,
// « livré » seul, une étape sans date ⇒ rien.
export function preuveVinted(nv, livraison = '') {
  if (livraison === 'domicile' || !nv || typeof nv !== 'object') return null;
  // `at` : le nombre de ms de `nouvelleVinted` (api/_lib/suivi-colis.js), ou une date ISO.
  const ms = typeof nv.at === 'number' ? nv.at : Date.parse(String(nv.at || ''));
  if (!Number.isFinite(ms) || ms <= 0) return null;
  return finVintedDuTexte(nv.t) === 'retire' ? { ms, source: 'vinted' } : null;
}
// La preuve d'un achat, complétée par Vinted : une preuve DATÉE garde la main ; sans date (la règle des retraits), la date lue
// par Vinted la remplace ; aucune preuve ⇒ celle de Vinted (ou rien).
export function avecPreuveVinted(p, v) {
  if (p && Number(p.ms) > 0) return p;
  return v || p || null;
}
