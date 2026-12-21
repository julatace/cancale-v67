// La feuille d'une démo (20 déc. 2026, demos-anim) : le lecteur (./DemoLecteur.jsx) dans une feuille, ouverte par
// `vrm:demo` (l'île de la première fois, le « ? » d'un écran, Réglages → Aide, la galerie du propriétaire).
// Regardée = notée vue (`vrm_demos_vues`), sauf `sansNoter` (la galerie du propriétaire rejoue sans rien ranger).
import React from 'react';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Feuille } from '../natif/Feuille.jsx';
import { DemoLecteur } from './DemoLecteur.jsx';
import { CLE_DEMOS, noterDemo, IDS_DEMOS } from './regle.js';
import { load, save, isCloudReady } from '../App.jsx';

export default function DemoFeuille({ id, onFermer, z = null, sansNoter = false }) {
  useLangue();
  React.useEffect(() => {
    if (sansNoter || !IDS_DEMOS.includes(id)) return;
    try { if (isCloudReady()) save(CLE_DEMOS, noterDemo(load(CLE_DEMOS, null), id, 'vu')); } catch (_) {}
  }, [id, sansNoter]);
  if (!IDS_DEMOS.includes(id)) return null;
  return (
    <Feuille ouverte onFermer={onFermer} titre={tr('demo.titre.' + id)} z={z} attrs={{ 'data-demo-feuille': id }}>
      <div className="demo-feuille-corps"><DemoLecteur id={id}/></div>
      <p className="demo-mention">{tr('demo.lecteur.marque')}</p>
    </Feuille>
  );
}
