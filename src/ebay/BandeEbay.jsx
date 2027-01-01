// ── src/ebay/BandeEbay.jsx — LA BANDE DE CHIFFRES DE L'ONGLET eBAY (24 déc., propositions 27 et 29). ─────────────────────────────
// UNE bande compacte en haut de l'onglet, la même sur l'accueil et dans chaque partie (elle remplace l'accueil qui se redisait) :
// En ligne · À envoyer · Offres · Ventes ce mois. Chaque case est un bouton qui ouvre SA partie (`onAller(partie, sous)`). Le
// dessin est celui des compteurs v3 (src/natif/v3.css `.n-v3-compteurs`, cases de 52) — aucune nouvelle forme de bouton. Un
// chiffre pas su s'écrit « — » ; en cours de lecture, la case garde sa place (« — » grisé, `data-n="en-cours"`).
// Les règles : src/ebay/bandeChiffres.js (pures). Textes : clés existantes (aucune nouvelle à traduire).
import React from 'react';
import { tr, nombre } from '../i18n/index.js';
import { chiffresBandeEbay } from './bandeChiffres.js';

const LIBELLE = { enligne: 'ebe.tuile.enligne', expedier: 'ebe.tuile.expedier', offres: 'ebe.tuile.offres', mois: 'journee.ventesMois' };

// `actifSous` (29 déc., coutures) : la pilule ou le filtre de la partie ouverte — une case n'est « la page » que si elle mène à CE
// qu'on voit (Ventes filtrée « À envoyer » ≠ « Ventes ce mois », deux cases qui mènent à la même partie).
export default function BandeEbay({ donnees, onAller, actif = null, actifSous = null }) {
  const cases = chiffresBandeEbay(donnees || {});
  return (
    <div className="n-v3-compteurs vrm-ebe-bande" role="group" aria-label={tr('ebt.tableau.titre')} data-ebe-bande="" style={{ '--n-v3-cases': cases.length }}>
      {cases.map((c) => {
        const txt = c.n === undefined || c.n === null ? '—' : nombre(c.n) + (c.plus ? '+' : '');
        const lib = tr(LIBELLE[c.cle]);
        return (
          <button key={c.cle} type="button" className="n-v3-compteur vrm-ebe-bande-case" aria-label={lib + ' · ' + txt}
            aria-current={actif && actif === c.aller[0] && (c.aller[1] || null) === (actifSous || null) ? 'page' : undefined}
            onClick={onAller ? () => onAller(c.aller[0], c.aller[1]) : undefined}
            data-ebe-bande-case={c.cle} data-n={c.n === undefined ? 'en-cours' : c.n === null ? 'pas-su' : String(c.n)}>
            <b key={'n' + txt} className="n-v3-compteur-n" aria-hidden="true">{txt}</b>
            <span className="n-v3-compteur-l" aria-hidden="true">{lib}</span>
          </button>
        );
      })}
    </div>
  );
}
