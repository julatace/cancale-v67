// ── src/aide/OrdinateurAllume.jsx — Paramètres → Aide → « Un ordinateur toujours allumé » (20 déc. 2026) ──
// Cinq étapes numérotées (src/aide/ordinateurAllume.js), une phrase chacune, en entier (jamais coupée).
// Aucun bouton : c'est une aide à lire.
import React from 'react';
import { tr } from '../i18n/index.js';
import { ETAPES_ORDI_ALLUME } from './ordinateurAllume.js';
import './ordinateur-allume.css';

export default function OrdinateurAllume() {
  return (
    <div className="n-oaa" data-ordinateur-allume="">
      <ol className="n-oaa-etapes">
        {ETAPES_ORDI_ALLUME.map((cle, i) => (
          <li key={cle} className="n-oaa-etape" data-oaa-etape={String(i + 1)}>
            <span className="n-oaa-n" aria-hidden="true">{i + 1}</span>
            <span className="n-oaa-t">{tr(cle)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
