// ── « RELIÉ » : le bouton Relier d'un article DÉJÀ relié à son achat, en VERT (1er déc., lot relier-filtres) ──────────────
// Julien : « quand un article est déjà relié à un achat, le bouton Relier de cet article doit être VERT ». Le vert est celui du
// jeton « fait » (--n-vert / --n-vert-fond / --n-vert-bord, le vert de l'accent en sombre), une coche, « Relié » (tr).
// ⚠️ Ce composant ne DÉCIDE rien : l'appelant ne le rend QUE si SON lien existe (la même source que le reliage : `buyFromId`
// de la fiche, de la vente, de l'annonce d'un autre site ou de la fiche « En attente »). « Pas su » ⇒ l'appelant garde son
// bouton neutre — jamais vert. Le toucher montre l'achat relié et permet de délier (confirmé) : `onClick` de l'appelant.
import React from 'react';
import { tr } from '../i18n/index.js';
import './relie.css';

export function Coche({ taille = 14 }) {
  return <svg className="vrm-relie-coche" width={taille} height={taille} viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
export default function BoutonRelie({ titre = '', detail = '', onClick = null, attrs = null, className = '' }) {
  const nom = tr('relie.aria', { titre: String(titre || '').slice(0, 80) });
  const corps = <><Coche/><span className="vrm-relie-mot">{tr('relie.court')}</span>{detail ? <span className="vrm-relie-detail">{detail}</span> : null}</>;
  const cls = 'vrm-relie' + (detail ? ' a-detail' : '') + (className ? ' ' + className : '');
  if (!onClick) return <span className={cls} data-relie="1" title={nom} {...(attrs || {})}>{corps}</span>;
  return <button type="button" className={cls} data-relie="1" aria-label={nom} title={nom} onClick={(e) => { e.stopPropagation(); onClick(e); }} {...(attrs || {})}>{corps}</button>;
}
