// ── src/ventes/ChoixComptes.jsx — « TOUS LES COMPTES ⌄ » À CÔTÉ DE « TOUTES · 180 » (31 déc., lot v19-ventes) ──────────────
// Julien : « il faudrait pouvoir trier par compte aussi ». Le choix existait, deux feuilles plus loin (« Tous ⌄ » puis « Comptes »), et
// sa puce sort de l'écran dès qu'on touche Litiges. Ici il est visible dans CHAQUE onglet. Même feuille, même choix retenu, même règle
// (src/natif/FiltrePlateformes.jsx) : ce bouton ne fait qu'ouvrir la feuille des comptes. Un seul compte ⇒ rien.
import React from 'react';
import { tr } from '../i18n/index.js';
import { ouvrirFiltreSitesComptes } from '../natif/FiltrePlateformes.jsx';
import { IconeCompte } from '../natif/RangeeArticle.jsx';
import './ventes-coherentes.css';

export function ChoixComptesVentes({ comptes = [], choix = [] }) {
  if ((comptes || []).length < 2) return null;
  const seul = choix.length === 1 ? comptes.find((c) => c.cle === choix[0]) : null;
  const mot = !choix.length ? tr('fsc.tousComptes') : seul && seul.libelle ? seul.libelle : tr('fsc.nComptes', { n: choix.length });
  return <button type="button" className="vco-comptes" data-vco-comptes={String(comptes.length)} data-vco-comptes-choisis={choix.length ? choix.join(',') : undefined} aria-haspopup="dialog" aria-label={tr('fsc.comptes') + ' : ' + mot}
    onClick={() => ouvrirFiltreSitesComptes('ventes', 'comptes')}><IconeCompte taille={15}/><span>{mot}</span>
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6"/></svg></button>;
}
