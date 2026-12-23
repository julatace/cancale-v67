// ── src/natif/texteCommun.jsx — LA MÊME PHRASE UNE FOIS (7 déc. 2026, lot telephone-moins-texte) ──────────────────────────
// Julien, sur ses captures iPhone : « ok bien mais pour le téléphone trop de texte » (« date limite à lire » sur CHAQUE ligne).
// CLAUDE.md §7 : « une même phrase sur chaque ligne est UNE phrase (dans l'en-tête du groupe) ».
//  · `texteCommun(liste, f)` : le texte que rendent au moins DEUX éléments (`f(x)`, texte non vide), s'il est le seul texte non
//    vide qu'ils portent tous ; sinon `''` (rien n'est factorisé : deux états différents restent écrits sur leur ligne).
//  · `PointDit` : ce que la ligne disait, réduit à un point (ambre = un geste à faire) ; le lecteur d'écran et le survol
//    disent le texte entier — rien n'est perdu, l'en-tête l'écrit une fois.
// Une VUE : aucune règle, aucun calcul de date ; le texte vient de l'écran tel qu'il était.
import React from 'react';
import './texte-commun.css';

export function texteCommun(liste, f) {
  const textes = (liste || []).map((x) => { try { return String(f(x) || '').trim(); } catch (_) { return ''; } }).filter(Boolean);
  if (textes.length < 2) return '';
  return textes.every((t) => t === textes[0]) ? textes[0] : '';
}

export function PointDit({ texte = '', ambre = false, attrs = null }) {
  if (!texte) return null;
  return <span className="n-point-dit" data-n-ton={ambre ? 'ambre' : 'neutre'} role="img" aria-label={texte} title={texte} {...(attrs || {})}/>;
}

export default texteCommun;
