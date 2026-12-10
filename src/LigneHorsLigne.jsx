import React from 'react';
import { tr } from './i18n/index.js';
// (9 déc., hors ligne propre) La ligne « Hors ligne » des feuilles de la cloche et des alertes : un point gris, deux mots, le détail
// en gris dessous. Jamais « à jour » : ce qui est montré est le dernier état connu.
export function LigneHorsLigne() {
  return (
    <p className="vrm-hl-ligne" data-ligne-hors-ligne="" role="status" style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap', margin: '4px 0 10px', fontSize: 15, lineHeight: '20px' }}>
      <span aria-hidden="true" style={{ alignSelf: 'center', width: 8, height: 8, borderRadius: '50%', background: 'var(--n-v3-gris, #8E8E95)', flex: 'none' }}/>
      <b style={{ fontWeight: 600 }}>{tr('fluide.horsLigne')}</b>
      <span style={{ color: 'var(--n-v3-gris, #8E8E95)', fontSize: 13 }}>{tr('fluide.horsLigne.detail')}</span>
    </p>
  );
}
