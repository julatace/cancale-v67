// ── src/natif/RangeeArticle.jsx — les petites pièces des cases d'articles comme Kops (18 déc. 2026, lot rangees-articles) ──────
// Partagées par le tableau de travail (TableauTravail : Achats, Ventes, Annonces) et les rangées d'Achats v3 (AchatsV3), sans que
// l'un charge l'autre. Une VUE : aucune lecture, aucune règle métier.
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import './rangees-articles.css';

// (18 déc., rangees-articles — Julien, capture de la page Achats de Kops : « le même visuel pour les cases avec les articles ») LE
// MOMENT D'UNE LIGNE comme Kops : « il y a 26 min », « il y a 4 h » dans la journée, sinon la date courte (« 11 nov. », l'année si
// elle n'est pas celle-ci). `ms` pas su ⇒ null (la cellule dit « — ») ; un moment à venir (horloge décalée) ⇒ la date, jamais
// « il y a -3 min ».
export function quandRelatif(ms, maintenant = Date.now()) {
  // Un nombre (ms) ou une date écrite (« 2026-12-17 », ISO — Leboncoin, eBay) : la même lecture ; illisible ⇒ null.
  const t = ms instanceof Date ? ms.getTime() : typeof ms === 'number' ? ms : /^\d+$/.test(String(ms || '').trim()) ? Number(ms) : Date.parse(String(ms || ''));
  if (ms == null || ms === '' || !Number.isFinite(t) || t <= 0) return null;
  const s = Math.round((maintenant - t) / 1000);
  if (s >= 0 && s < 60) return tr('tableau.quand.instant');
  if (s >= 0 && s < 3600) return tr('tableau.quand.min', { n: Math.floor(s / 60) });
  if (s >= 0 && s < 86400) return tr('tableau.quand.h', { n: Math.floor(s / 3600) });
  try { const d = new Date(t); const o = { day: 'numeric', month: 'short' }; if (d.getFullYear() !== new Date(maintenant).getFullYear()) o.year = 'numeric'; return d.toLocaleDateString(localeCourante(), o); } catch (_) { return null; }
}
// La cellule du moment : le relatif écrit, la date entière au survol et au lecteur d'écran (`title`).
export function CelluleQuand({ ms, maintenant = Date.now() }) {
  const q = quandRelatif(ms, maintenant);
  if (!q) return null;
  const t = ms instanceof Date ? ms.getTime() : typeof ms === 'number' ? ms : /^\d+$/.test(String(ms).trim()) ? Number(ms) : Date.parse(String(ms));
  let entier = '';
  try { entier = new Date(t).toLocaleString(localeCourante(), { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (_) { /* rien */ }
  return <time className="n-tt-quand" dateTime={new Date(t).toISOString()} title={entier || undefined} data-tt-quand={String(Math.round(t))}>{q}</time>;
}
// La petite silhouette du compte (Kops : « 👤 pseudo »), au trait, décorative (le pseudo est écrit).
export const IconeCompte = ({ taille = 13 }) => <svg className="n-tt-qui-ic" viewBox="0 0 16 16" width={taille} height={taille} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><circle cx="8" cy="5.5" r="2.75"/><path d="M2.75 14c.6-2.7 2.7-4.25 5.25-4.25S12.65 11.3 13.25 14"/></svg>;
// Pour une colonne de tableau : la cellule du moment, ou null quand il n'est pas su (le tableau écrit alors « — »).
export const quandOuRien = (ms, maintenant = Date.now()) => (quandRelatif(ms, maintenant) ? <CelluleQuand ms={ms} maintenant={maintenant}/> : null);
