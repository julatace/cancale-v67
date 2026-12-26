// (23 déc. 2026, décision de Julien) L'AVERTISSEMENT d'un article SANS PROTECTION : ni prix minimum, ni règle générale.
// C'est le SEUL cas où VRM avertit (`sansProtection`, src/plancherPrix.js) : sur la fiche de l'article, jamais en carte de
// reproche ailleurs. « Poser » ouvre le champ du prix mini ; « Règle générale » mène au choix « Comment protéger tes prix ? »
// (Réglages, data-reglage-id="proteger-prix") quand l'écran sait y aller, sinon le chemin est dit.
import React from 'react';
import './protegerPrix.css';
import { tr } from '../i18n/index.js';
import { Bouton } from '../natif/index.js';
import { sansProtection, regleGeneraleApp } from '../plancherPrix.js';

// `miniC` : le prix mini de l'article (centimes) ou null ; `regle` : SA règle (défaut : celle de cet appareil).
export function doitAvertir(miniC, regle = regleGeneraleApp()) { return sansProtection(Number.isInteger(miniC) ? miniC : null, regle); }

// Le lien profond standard vers la rangée « Comment protéger tes prix ? » (LIENS_PROFONDS, src/parametres/categories.js).
export function allerRegleGenerale() { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=settings&reglage=proteger-prix' })); } catch (_) {} }

export default function AlerteSansMini({ miniC = null, regle, onPoser = null, onRegle = allerRegleGenerale }) {
  const r = regle === undefined ? regleGeneraleApp() : regle;
  if (!doitAvertir(miniC, r)) return null;
  return (
    <div className="vrm-protp-alerte" role="note" data-sans-prix-mini="">
      <p className="vrm-protp-alerte-texte">{tr('protp.alerte')}</p>
      <div className="vrm-protp-gestes">
        {typeof onPoser === 'function' ? <Bouton onClick={onPoser} attrs={{ 'data-sans-mini-poser': '' }}>{tr('protp.alerte.poser')}</Bouton> : null}
        {typeof onRegle === 'function'
          ? <Bouton variante="texte" onClick={onRegle} attrs={{ 'data-sans-mini-regle': '' }}>{tr('protp.alerte.regle')}</Bouton>
          : <span className="vrm-protp-note" data-sans-mini-chemin="">{tr('protp.alerte.chemin')}</span>}
      </div>
    </div>);
}
